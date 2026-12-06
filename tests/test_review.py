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

    def cli(self, action, *args, succeeds=True):
        result = subprocess.run(
            [sys.executable, str(SCRIPT), action, str(self.work / "project"), *map(str, args)],
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode == 0, succeeds, result.stderr)
        return result.stdout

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
