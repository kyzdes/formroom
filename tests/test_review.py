"""Regression checks for the installed review flow and sandboxed local prototypes."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "plugins/formroom/skills/formroom/scripts/studio.py"
SAMPLE = ROOT / "examples/reading-light"


class DesignReview(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.work = Path(self.temp.name)
        directions = json.loads((SAMPLE / "directions.json").read_text())
        for direction in directions["directions"]:
            direction.pop("demoUrl")
            direction["demoHtml"] = "reserve.html"
            for view in direction["views"]:
                for device in ("desktop", "mobile"):
                    view[device] = str((SAMPLE / view[device]).resolve())
        (self.work / "directions.json").write_text(json.dumps(directions))
        (self.work / "reserve.html").write_text(
            '<!doctype html><a href="#reserve">Reserve</a><p style="height:130vh"></p>'
            '<form id="reserve"><button>Request</button><output></output></form>'
            '<script>document.querySelector("form").onsubmit=e=>{e.preventDefault();'
            'document.querySelector("output").textContent="Reserved"}</script>'
        )
        self.cli("start", "--request", "Show a working reading light", "--lang", "en")
        self.cli("brief", SAMPLE / "brief.json")
        self.cli("board", self.work / "directions.json")

    def cli(self, action, *args, succeeds=True, target=None):
        result = subprocess.run(
            [sys.executable, str(SCRIPT), action, str(target or self.work / "project"), *map(str, args)],
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode == 0, succeeds, result.stderr)
        return result.stdout

    def test_product_commission_keeps_its_flow_and_review_decision(self):
        target = self.work / "booking"
        questions = self.cli("start", "--request", "Design one seat booking workspace", "--directions", 1, target=target)
        self.assertEqual(len(questions.strip().splitlines()), 6)
        brief = json.loads((SAMPLE / "brief.json").read_text())
        brief.update(surface="product", flow={"entry": "Two adjacent seats are available."})
        file = self.work / "booking-brief.json"
        file.write_text(json.dumps(brief))
        self.cli("brief", file, target=target, succeeds=False)
        brief["flow"]["result"] = "The ticket records seats B1 and B2."
        file.write_text(json.dumps(brief))
        self.cli("brief", file, target=target)
        source = self.work / "directions.json"
        self.cli("board", source, target=target, succeeds=False)
        records = json.loads(source.read_text())["directions"]
        single = self.work / "single.json"
        single.write_text(json.dumps({"directions": records[:1]}))
        self.cli("board", single, target=target)
        self.cli("handoff", target=target, succeeds=False)
        state = json.loads((target / "project.json").read_text())
        self.assertEqual(state["brief"]["flow"], brief["flow"])
        self.assertEqual(len(json.loads((target / "v1/directions.json").read_text())), 1)
        self.cli("reply", "--decision", "approved", "--version", 1, "--direction", records[0]["id"],
                 "--quote", "I approve this test version.", target=target)
        self.cli("handoff", target=target)
        self.assertIn(brief["flow"]["result"], (target / "handoff.md").read_text())
        single.write_text(json.dumps({"directions": records[:2]}))
        self.cli("board", single, "--reopen", "--directions", 2, target=target)
        self.cli("handoff", target=target, succeeds=False)
        self.assertEqual(len(json.loads((target / "v2/directions.json").read_text())), 2)

    def test_earlier_project_still_builds_three_directions(self):
        project = self.work / "project/project.json"
        state = json.loads(project.read_text())
        state.pop("directionCount", None)
        project.write_text(json.dumps(state))
        self.cli("board", self.work / "directions.json")
        directions = json.loads((self.work / "project/v2/directions.json").read_text())
        self.assertEqual(len(directions), 3)

    def test_approval_and_reopened_handoff(self):
        self.cli("handoff", succeeds=False)
        self.cli(
            "reply",
            "--version",
            1,
            "--decision",
            "approved",
            "--direction",
            "folio",
            "--quote",
            "I approve the Folio design in version 1.",
        )
        self.cli("handoff")
        project = self.work / "project"
        self.assertIn("](v1/moodboard.html)", (project / "handoff.md").read_text())
        self.assertIn("](moodboard.html)", (project / "v1/handoff.md").read_text())
        self.cli("board", self.work / "directions.json", "--reopen")
        self.assertFalse((project / "handoff.md").exists())
        self.assertTrue((project / "v1/handoff.md").exists())
        self.cli(
            "reply",
            "--version",
            1,
            "--decision",
            "approved",
            "--direction",
            "folio",
            "--quote",
            "I approve the Folio design in version 1.",
            succeeds=False,
        )
        self.cli("handoff", succeeds=False)

    def test_form_and_fragment_in_the_exported_file(self):
        try:
            from playwright.sync_api import sync_playwright
        except ImportError:
            self.skipTest("The browser check uses Playwright for Python and Chrome.")
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(channel="chrome")
            page = browser.new_page()
            page.goto((self.work / "project/v1/moodboard.html").as_uri())
            page.locator(".route-actions .plain").first.click()
            page.get_by_role("button", name="Run prototype").click()
            frame = page.frame_locator(".demo-frame")
            frame.get_by_role("link", name="Reserve").click()
            self.assertEqual(frame.locator(":target").get_attribute("id"), "reserve")
            frame.get_by_role("button", name="Request").click()
            self.assertEqual(frame.locator("output").inner_text(), "Reserved")
            browser.close()


if __name__ == "__main__":
    unittest.main()
