"""Check the masonry wall after resizing, filtering and switching device previews."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import threading
import unittest

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None

DOCS = Path(__file__).resolve().parents[1] / "docs"


class QuietStaticServer(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@unittest.skipUnless(sync_playwright, "Gallery interaction checks use Playwright and Chrome")
class Gallery(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(
            ("127.0.0.1", 0), partial(QuietStaticServer, directory=str(DOCS))
        )
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.addClassCleanup(cls.server.server_close)
        cls.addClassCleanup(cls.server.shutdown)
        cls.base = f"http://127.0.0.1:{cls.server.server_port}/"
        cls.playwright = sync_playwright().start()
        cls.addClassCleanup(cls.playwright.stop)
        cls.browser = cls.playwright.chromium.launch(channel="chrome")
        cls.addClassCleanup(cls.browser.close)

    def test_closed_seams_in_every_topic(self):
        page = self.browser.new_page(reduced_motion="reduce")
        self.addCleanup(page.close)
        page.goto(self.base)
        topics = page.locator("#gallery-topic option").evaluate_all(
            "options => options.map(o => o.value)"
        )
        for width in (320, 540, 768, 1024, 1440, 1920):
            page.set_viewport_size({"width": width, "height": 840})
            for device in ("desktop", "mobile"):
                page.locator(f'[data-device="{device}"]').click()
                for topic in topics:
                    page.locator("#gallery-topic").select_option(topic)
                    geometry = page.locator("#gallery").evaluate("""async grid => {
                        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
                        const box = grid.getBoundingClientRect();
                        const style = getComputedStyle(grid);
                        const count = style.gridTemplateColumns.split(' ').length;
                        const seam = parseFloat(style.gap);
                        const tiles = [...grid.querySelectorAll('.project:not([hidden])')].map(p => p.getBoundingClientRect());
                        let deviation = 0;
                        for (let i = 0; i < count; i++) {
                          const x = box.left + (i + .5) * box.width / count;
                          const column = tiles.filter(r => r.left <= x && x < r.right).sort((a,b) => a.top-b.top);
                          let end = box.top - seam;
                          for (const tile of column) {
                            deviation = Math.max(deviation, Math.abs(tile.top - end - seam));
                            end = tile.bottom;
                          }
                          deviation = Math.max(deviation, Math.abs(box.bottom - end));
                        }
                        return [deviation, seam, document.documentElement.scrollWidth - innerWidth];
                    }""")
                    deviation, seam, overflow = geometry
                    with self.subTest(width=width, device=device, topic=topic):
                        self.assertLess(deviation, 1)
                        self.assertLessEqual(seam, 2)
                        self.assertLessEqual(overflow, 0)

    def test_open_work_in_preview_state(self):
        page = self.browser.new_page(reduced_motion="reduce")
        self.addCleanup(page.close)
        page.goto(self.base + "?group=apps&screen=mobile#site-spool")
        tile = page.locator("#site-spool")
        tile.locator("[data-flip]").click()
        self.assertTrue(tile.locator("img").get_attribute("src").endswith("off-mobile.webp"))
        tile.locator(".live").click()
        self.assertEqual(
            page.locator("button[aria-label=Bass]").get_attribute("aria-pressed"), "false"
        )
        page.locator(".gallery-return a").first.click()
        self.assertTrue(page.url.endswith("#site-spool"))
        self.assertEqual(
            page.locator(".project:visible").count(),
            len(json.loads((DOCS / "catalog.json").read_text())),
        )
