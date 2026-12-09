"""Check the masonry wall after resizing, filtering and switching device previews."""

import json
import threading
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None

DOCS = Path(__file__).resolve().parents[1] / "docs"


class QuietStaticServer(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@unittest.skipUnless(sync_playwright, "Gallery interaction checks use Playwright and Chrome")
class GalleryBrowser(unittest.TestCase):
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


class Gallery(GalleryBrowser):
    def test_pinfield_sheet_keeps_selected_work_from_both_drawers(self):
        page = self.browser.new_page(viewport={"width": 390, "height": 844})
        self.addCleanup(page.close)
        page.goto(self.base)
        self.assertEqual(page.locator(".project").evaluate_all(
            "items => items.slice(0, 3).map(item => item.dataset.series)"
        ), ["afterframe", "stepwell", "p08"])
        page.locator("#site-p19 .live").click()
        page.locator('[data-pin="pin-letter"]').click()
        page.locator('[data-ed-search="type"]').click()
        page.locator('[data-pin="proof-type"]').click()
        with page.expect_download() as result:
            page.locator("[data-lp-form] button[type=submit]").click()
        exported = result.value.path().read_text()
        self.assertIn("Warehouse R", exported)
        self.assertIn("Foundry blocks", exported)
        self.assertEqual(exported.count("data:image/webp;base64,"), 2)

    def test_iris_lighting_plan_stays_inside_the_phone(self):
        page = self.browser.new_page(is_mobile=True, has_touch=True, reduced_motion="reduce")
        self.addCleanup(page.close)
        for width in (320, 375, 390):
            page.set_viewport_size({"width": width, "height": 844})
            for state in ("a", "b"):
                with self.subTest(width=width, state=state):
                    page.goto(self.base + "examples/p28-contact.html?view=" + state)
                    diagram = page.locator(".light-diagram")
                    diagram.scroll_into_view_if_needed()
                    right, scroll_width, viewport = diagram.evaluate("""node => [
                        node.getBoundingClientRect().right, document.documentElement.scrollWidth,
                        document.documentElement.clientWidth
                    ]""")
                    self.assertEqual(viewport, width)
                    self.assertLessEqual(right, viewport + 1)
                    self.assertEqual(scroll_width, viewport)

    def test_spacing_in_every_topic(self):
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
                        const seam = parseFloat(style.rowGap);
                        const columnGap = parseFloat(style.columnGap);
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
                        return [count, deviation, seam, columnGap, document.documentElement.scrollWidth - innerWidth];
                    }""")
                    count, deviation, seam, column_gap, overflow = geometry
                    with self.subTest(width=width, device=device, topic=topic):
                        self.assertEqual(count, 3 if width >= 768 else 2)
                        self.assertLess(deviation, 1)
                        self.assertGreaterEqual(seam, 5)
                        self.assertGreaterEqual(column_gap, 6)
                        self.assertGreaterEqual(column_gap, seam)
                        self.assertLessEqual(overflow, 0)

    def test_open_work_in_preview_state(self):
        page = self.browser.new_page(reduced_motion="reduce")
        self.addCleanup(page.close)
        page.goto(self.base + "?group=apps&screen=mobile#site-spool")
        tile = page.locator("#site-spool")
        tile.locator("[data-flip]").click()
        self.assertTrue(tile.locator("img").evaluate(
            "img => new URL(img.src).pathname.endsWith('off-mobile.webp')"
        ))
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

    def test_name_preview_keeps_selection_separate_from_home(self):
        page = self.browser.new_page(viewport={"width": 1440, "height": 900})
        self.addCleanup(page.close)
        page.goto(self.base + "names/")
        logo = page.locator(".rail .wordmark")
        self.assertEqual(logo.inner_text(), "Eye Jam")
        self.assertEqual(page.get_by_role("radio").count(), 50)
        page.locator('[data-name-group="look"]').click()
        self.assertEqual(page.get_by_role("radio").count(), 10)
        page.locator('[data-name-group="all"]').click()
        for name in ("Plump", "Made You Look", "One More Scroll"):
            page.locator(".name-choices label").filter(has_text=name).click()
            self.assertEqual(logo.inner_text(), name)
        self.assertIn("name=one-more-scroll", page.url)
        page.goto(self.base + "names/")
        self.assertEqual(logo.inner_text(), "One More Scroll")
        page.goto(self.base + "names/?name=pocherk")
        self.assertEqual(logo.inner_text(), "Почерк")
        page.goto(self.base + "names/?name=jelly-press")
        page.set_viewport_size({"width": 390, "height": 844})
        self.assertEqual(page.locator(".mobile-bar .wordmark").inner_text(), "Jelly Press")
        page.locator("[data-drawer]").click()
        self.assertTrue(logo.is_visible())
        page.locator("[data-drawer-close]").click()
        page.locator("[data-device=mobile]").click()
        self.assertEqual(
            page.locator("#site-spool .cover").evaluate("img => new URL(img.src).pathname"),
            "/wall/spool-sleeve-on-mobile.webp",
        )
        page.locator("#site-spool .live").click()
        self.assertIn("/examples/spool-sleeve.html?", page.url)
        page.goto(self.base)
        self.assertEqual(page.locator(".mobile-bar .wordmark").inner_text(), "Ракурс")
