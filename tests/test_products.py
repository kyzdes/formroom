"""Exercise the gallery's product filter and the main task in each shipped demo."""

import json
import struct

from test_gallery import DOCS, GalleryBrowser

CATALOG = json.loads((DOCS / "catalog.json").read_text())
PRODUCTS = [item for item in CATALOG if item.get("format") == "product"]


class ProductWorkspaces(GalleryBrowser):
    def setUp(self):
        self.page = self.browser.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
        self.page.set_default_timeout(4000)
        self.addCleanup(self.page.close)

    def open(self, series, view=None):
        suffix = "?view=" + view if view else ""
        self.page.goto(self.base + "examples/" + series + ".html" + suffix)
        self.page.locator("#workspace[data-ready=true]").wait_for()

    def action(self, action, value=None):
        selector = '[data-do="' + action + '"]'
        if value is not None:
            selector += '[data-val="' + str(value) + '"]'
        self.page.locator(selector + ":visible").first.click()

    def submit(self, form, **fields):
        root = self.page.locator('form[data-form="' + form + '"]')
        for name, value in fields.items():
            control = root.locator('[name="' + name + '"]')
            if control.evaluate("node => node.tagName") == "SELECT":
                control.select_option(value)
            else:
                control.fill(value)
        root.locator("button").click()

    def download(self, action, extension):
        with self.page.expect_download() as pending:
            self.action(action)
        file = pending.value
        self.assertTrue(file.suggested_filename.endswith(extension))
        content = file.path().read_bytes()
        self.assertTrue(content)
        return content

    def test_filters_and_all_workspaces(self):
        self.page.goto(self.base + "?format=product")
        self.assertEqual(self.page.locator(".project:visible").count(), len(PRODUCTS))
        picker = self.page.locator("#gallery-topic")
        picker.select_option("commerce")
        self.assertTrue(self.page.locator(".project:visible").count())
        self.assertIn("group=commerce", self.page.url)
        self.page.locator("[data-format-choice=landing]").click()
        self.assertEqual(picker.input_value(), "all")
        self.assertEqual(self.page.locator(".project:visible").count(), len(CATALOG) - len(PRODUCTS))
        self.page.locator("[data-format-choice=all]").click()
        self.assertEqual(self.page.locator(".project:visible").count(), len(CATALOG))
        errors = []
        self.page.on("pageerror", lambda error: errors.append(str(error)))
        self.page.on("response", lambda response: errors.append(response.url) if response.status >= 400 else None)
        for item in PRODUCTS:
            for width in (320, 390, 1440):
                self.page.set_viewport_size({"width": width, "height": 850})
                for view, _ in item["states"]:
                    with self.subTest(series=item["id"], width=width, view=view):
                        self.open(item["id"], view)
                        result = self.page.evaluate("""async () => {
                          await document.fonts.ready;
                          await Promise.all([...document.images].map(i=>i.decode()));
                          return [document.documentElement.scrollWidth-document.documentElement.clientWidth, document.querySelector('#workspace').dataset.view];
                        }""")
                        self.assertEqual(result, [0, view])
                        self.assertEqual(self.page.locator(".design-prompt p").text_content(), item["designPrompt"])
        self.assertEqual(errors, [])

    def test_actions_in_each_product(self):
        p = self.page
        act = self.action

        def scenario(series):
            if series == "afterframe":
                act("save")
                act("list")
                self.assertIn("Last Platform", p.locator("dialog").inner_text())
                p.locator("dialog [data-do=play]").click()
                p.wait_for_function("document.querySelector('video')?.currentTime > 0")
            elif series == "thread":
                act("new")
                self.submit("new", client="Third Street Press", person="Kim", fee="4500")
                p.get_by_role("button", name="Kim Third Street Press").click()
                self.submit("stage", stage="Signed")
                self.assertIn("Third Street Press", p.locator(".lane").last.inner_text())
            elif series == "oddments":
                act("detail", 0)
                act("add", 0)
                act("more", 0)
                self.assertIn("$296", p.locator("dialog").inner_text())
                act("checkout")
                self.assertIn("OD-001", p.locator("dialog h2").inner_text())
            elif series == "overprint":
                p.locator("[data-field=title]").fill("Harbour light")
                act("ink", 2)
                png = self.download("png", ".png")
                self.assertEqual(struct.unpack(">II", png[16:24]), (1760, 2200))
            elif series == "house":
                act("seat", "B1")
                act("reserve")
                act("close")
                self.assertTrue(p.locator('[data-do=seat][data-val=B1]').is_disabled())
                act("tickets")
                self.assertIn("B1", p.locator("dialog").inner_text())
            elif series == "trace":
                act("service", 1)
                act("ack", 1)
                self.assertTrue(p.locator("[data-do=ack]").is_disabled())
                self.assertEqual(len(self.download("export", ".csv").splitlines()), 49)
            elif series == "weft":
                act("detail", 1)
                act("add", 1)
                act("order")
                self.assertIn("Rose twill", p.locator("dialog").inner_text())
            elif series == "stepwell":
                act("pad", "0-0")
                act("play")
                p.locator('[data-do=play][aria-pressed=true]').wait_for()
                act("play")
                pattern = json.loads(self.download("export", ".json"))
                self.assertEqual(pattern["steps"][0][0], "0")
            elif series == "proofroom":
                act("new")
                self.submit("pin", note="Lift the left edge", spot="25,25")
                act("pin", 2)
                self.assertIn("Lift the left edge", p.locator("dialog").inner_text())
                p.locator("dialog [data-do=resolve]").click()
                self.assertIn("Lift the left edge", p.locator(".proof-note.closed").inner_text())
            elif series == "carriage":
                act("train", 1)
                act("book", 1)
                self.assertIn("Harbour express", p.locator("dialog").inner_text())
            elif series == "crumb":
                act("scale", 1)
                p.locator("[data-field=weigh]").first.check()
                self.assertIn(b"7 loaves", self.download("sheet", ".txt"))
            elif series == "parola":
                act("flip")
                act("grade", "known")
                self.assertIn("1 of 6 learned", p.locator(".phrase-ledger").inner_text())
            elif series == "ridgebook":
                before = p.locator(".terrain").evaluate("c => c.toDataURL()")
                p.locator("[data-field=stop]").nth(1).check()
                self.assertIn("High saddle", p.locator(".terrain").get_attribute("aria-label"))
                self.assertNotEqual(before, p.locator(".terrain").evaluate("c => c.toDataURL()"))
                self.assertIn(b"High saddle", self.download("save", ".txt"))
            elif series == "smallhours":
                act("new")
                self.submit("line", title="Typesetting", qty="2", rate="125")
                self.assertIn("$2,155", p.locator(".invoice-balance").inner_text())
                act("paid")
                self.assertEqual(p.locator(".invoice-balance").inner_text(), "$0")
            elif series == "soundings":
                p.locator("audio").evaluate("el => el.play()")
                p.wait_for_function("document.querySelector('audio').currentTime > 0")
                act("cue", 0)
                act("keep", 0)
                act("crate")
                self.assertIn("Wind through reeds", p.locator("dialog").inner_text())
            elif series == "dayhire":
                act("hire", 0)
                self.submit("hire", date="2030-02-18", days="3")
                self.assertIn("Rangefinder", p.locator("dialog").inner_text())
                act("close")
                act("hire", 0)
                self.submit("hire", date="2030-02-20", days="2")
                self.assertIn("Already reserved", p.locator("dialog").inner_text())
            elif series == "banquette":
                act("party", "Lena")
                act("table", 0)
                self.assertIn("Lena", p.locator('[data-do=table][data-val="0"]').inner_text())
                act("table", 0)
                act("clear", 0)
                self.assertEqual(p.locator('[data-do=party][data-val=Lena]').count(), 0)
            elif series == "typecase":
                p.locator("[data-field=phrase]").fill("New specimen")
                p.locator("[data-field=size]").fill("92")
                self.assertEqual(p.locator(".type-preview").inner_text(), "New specimen")
                self.assertIn(b"92px", self.download("css", ".css"))
            elif series == "dogear":
                act("read", 2)
                act("page", 1)
                act("mark")
                act("marks")
                self.assertIn("A Minor Chord", p.locator("dialog").inner_text())
            elif series == "parcelpress":
                act("send", 0)
                act("view", "dispatch")
                act("order", 0)
                self.assertIn(b"Rotterdam", self.download("label", ".txt"))
            elif series == "commonsky":
                act("star", 1)
                act("observe")
                self.submit("observe", note="Clear sky above town")
                act("log")
                self.assertIn("Clear sky above town", p.locator("dialog").inner_text())
            elif series == "framecut":
                p.locator("[data-field=length]").select_option("6")
                act("move", 1)
                cut = self.download("export", ".csv").decode()
                self.assertIn("2,Mixing vermilion,6", cut)
            elif series == "seedline":
                act("crop", 2)
                act("plant", 2)
                self.assertIn("Squash", p.locator('[data-do=plant][data-val="2"]').get_attribute("aria-label"))
            elif series == "shiftfolk":
                act("join", 0)
                self.assertTrue(p.locator('[data-do=join][data-val="5"]').is_disabled())
                self.assertTrue(p.locator('[data-do=join][data-val="6"]').is_disabled())
                act("mine")
                self.assertIn("Food pantry", p.locator("dialog").inner_text())
                act("close")
                act("view", "next")
                self.assertIn("Pantry handover", p.locator(".rota-board").inner_text())
            elif series == "matinee":
                act("vote", "green-beacon")
                self.assertIn("Your vote", p.locator('[data-do=vote][data-val=green-beacon]').inner_text())
                act("play", "green-beacon")
                p.wait_for_function("document.querySelector('video')?.currentTime > 0")
            elif series == "spoke":
                before = p.locator(".wheel").evaluate("c => c.toDataURL()")
                act("part", 1)
                self.assertNotEqual(before, p.locator(".wheel").evaluate("c => c.toDataURL()"))
                act("service", 1)
                self.assertIn("0 km since service", p.locator('[data-do=part][data-val="1"]').inner_text())
                act("ride")
                self.submit("ride", km="25")
                self.assertIn("1,265", p.locator("#workspace").inner_text())
            elif series == "slackwater":
                p.locator("[data-field=hour]").fill("11")
                act("save")
                act("list")
                self.assertIn("11.00", p.locator("dialog").inner_text())
            elif series == "pacecard":
                self.submit("goal", goal="45")
                self.assertIn("4:30", p.locator(".race-poster h1").inner_text())
                self.assertIn(b"45:00", self.download("export", ".csv"))
            elif series == "lotline":
                act("condition")
                self.assertIn("flip mechanism", p.locator("dialog").inner_text())
                act("close")
                act("offer")
                self.submit("bid", amount="180")
                self.assertIn("£180", p.locator(".bid-record").inner_text())
                act("view", "fan")
                self.assertEqual(p.locator(".hammer-price strong").inner_text(), "£220")
            elif series == "supper":
                p.locator('[data-field=payer]').first.select_option("0")
                bill = self.download("slip", ".txt").decode()
                self.assertIn("Charred peppers / £12.00 / Rae", bill)
                self.assertIn("Total £59.00", bill)
                shares = p.locator(".supper-totals b").all_text_contents()
                self.assertEqual(sum(int(s[1:].replace(".", "")) for s in shares), 5900)
            elif series == "roughcut":
                act("keepLine", 1)
                act("audition")
                p.locator(".tape-line.is-playing").first.wait_for()
                act("audition")
                captions = self.download("captions", ".vtt").decode()
                self.assertNotIn("bell rings", captions)
                self.assertIn("00:00:01.867 --> 00:00:04.307", captions)
            else:
                self.fail(f"Missing product workflow for {series}")

        for item in PRODUCTS:
            with self.subTest(product=item["id"]):
                self.open(item["id"], item["state"])
                scenario(item["id"])
                key = "rakurs/workspace/1/" + item["id"]
                saved = p.evaluate("k => localStorage.getItem(k)", key)
                self.assertIsNotNone(saved)
                p.reload()
                p.locator("#workspace[data-ready=true]").wait_for()
                self.assertEqual(p.evaluate("k => localStorage.getItem(k)", key), saved)
