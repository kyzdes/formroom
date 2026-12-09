"""Canonical discovery, collection membership and social previews in a project subpath."""

from collections import defaultdict
from html.parser import HTMLParser
import json
from pathlib import Path
import sys
import tempfile
import unittest
from urllib.parse import urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
sys.path.insert(0, str(ROOT / "tools"))
from gallery_seo import ROUTES, apply_seo, product_intro, sitemap_xml, work_path, write_work_cards

PUBLIC = "https://example.test/team/gallery/"
CATALOG = json.loads((DOCS / "catalog.json").read_text())
BRAND = {"brand": "Галерея проекта", "brand_en": "Project gallery", "public": PUBLIC}
# Simulate a previous version of the shell and keep a JS fixture containing a literal meta tag.
SHELL = ('<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Previous title</title>'
         '<meta content="Old description" name="description"><link href="previous/" rel="canonical">'
         '<meta content="https://old.example/" property="og:url"><meta name="twitter:card" content="summary">'
         '<script>const example = \'<meta name="description" content="sample">\';</script>'
         '</head><body><main>Page content</main></body></html>')


class Head(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.metadata = defaultdict(list)
        self.canonical = []
        self.title = []
        self.schemas = []
        self.in_title = False
        self.in_schema = False
        self.feed(source.partition("</head>")[0])

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag == "meta":
            key = attributes.get("name") or attributes.get("property")
            if key:
                self.metadata[key].append(attributes.get("content"))
        if tag == "link" and "canonical" in (attributes.get("rel") or "").split():
            self.canonical.append(attributes["href"])
        self.in_title = tag == "title"
        self.in_schema = tag == "script" and attributes.get("type") == "application/ld+json"

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if tag == "script":
            self.in_schema = False

    def handle_data(self, data):
        if self.in_title:
            self.title.append(data)
        if self.in_schema:
            self.schemas.append(json.loads(data))


class GalleryDiscovery(unittest.TestCase):
    def test_site_pages_and_canonical_sitemap(self):
        products = [item for item in CATALOG if item.get("format") == "product"]
        landings = [item for item in CATALOG if item.get("format") != "product"]
        collections = {"gallery": CATALOG, "products": products, "landings": landings}
        titles, descriptions = set(), set()
        for key, path in ROUTES.items():
            with self.subTest(key=key):
                members = collections.get(key, [])
                arguments = {"key": key, "items": members, **BRAND}
                rendered = apply_seo(SHELL, **arguments)
                self.assertEqual(apply_seo(rendered, **arguments), rendered)
                self.assertIn('<meta name="description" content="sample">', rendered)
                self.assertEqual(rendered.partition("</head>")[2], SHELL.partition("</head>")[2])
                head = Head(rendered)
                self.assertEqual(head.canonical, [PUBLIC + path])
                self.assertEqual(head.metadata["og:url"], head.canonical)
                self.assertEqual(head.metadata["twitter:title"], head.title)
                self.assertEqual(head.metadata["twitter:image"], [PUBLIC + "room/share.jpg"])
                self.assertEqual(head.metadata["og:description"], head.metadata["description"])
                self.assertEqual(len(head.metadata["description"]), 1)
                titles.add(head.title[0])
                descriptions.add(head.metadata["description"][0])
                node, = head.schemas
                self.assertEqual(node["inLanguage"], "ru")
                if key in collections:
                    self.assertEqual(node["@type"], "CollectionPage")
                    lst = node["mainEntity"]
                    expected = [PUBLIC + work_path(item) for item in members]
                    self.assertEqual([li["url"] for li in lst["itemListElement"]], expected)
                    self.assertEqual([li["position"] for li in lst["itemListElement"]], list(range(1, len(members) + 1)))
                    self.assertEqual(lst["numberOfItems"], len(members))
        self.assertEqual(len(titles), len(ROUTES))
        self.assertEqual(len(descriptions), len(ROUTES))
        expected = [PUBLIC + path for path in ROUTES.values()] + [PUBLIC + work_path(item) for item in CATALOG]
        xml = ElementTree.fromstring(sitemap_xml(CATALOG, PUBLIC))
        urls = [n.text for n in xml.findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
        self.assertEqual(urls, expected)
        self.assertEqual(len(set(urls)), len(urls))
        self.assertTrue(all(not urlsplit(url).query and not urlsplit(url).fragment for url in urls))
        for url in urls:
            self.assertNotIn("/names/", url)
            self.assertNotIn("/demos/", url)

    def test_selected_works_are_individual_designs_with_current_images(self):
        titles, descriptions = set(), set()
        for item in CATALOG:
            with self.subTest(series=item["id"]):
                source = (DOCS / work_path(item)).read_text()
                args = {"key": "work", "item": item, **BRAND}
                rendered = apply_seo(source, **args)
                self.assertEqual(apply_seo(rendered, **args), rendered)
                self.assertEqual(rendered.partition("</head>")[2], source.partition("</head>")[2])
                head = Head(rendered)
                canonical = PUBLIC + work_path(item)
                self.assertEqual(head.canonical, [canonical])
                self.assertEqual(head.metadata["og:url"], [canonical])
                self.assertEqual(head.metadata["og:locale"], ["en_GB"])
                self.assertIn(item["name"], head.title[0])
                desc, = head.metadata["description"]
                self.assertTrue(desc)
                image = "room/social/" + item["variant"] + ".jpg"
                self.assertEqual(head.metadata["og:image"], [PUBLIC + image])
                self.assertEqual(head.metadata["twitter:image"], [PUBLIC + image])
                self.assertTrue((DOCS / image).is_file())
                node, = head.schemas
                self.assertEqual(node["inLanguage"], "en")
                self.assertEqual(node["mainEntity"]["@type"], "CreativeWork")
                self.assertEqual(node["mainEntity"]["name"], item["name"])
                if item.get("format") == "product":
                    self.assertEqual(desc, product_intro(item))
                titles.add(head.title[0])
                descriptions.add(desc)
        self.assertEqual(len(titles), len(CATALOG))
        self.assertEqual(len(descriptions), len(CATALOG))

    def test_non_indexed_previews_and_json_escaping(self):
        names = Head(apply_seo(SHELL, key="names", **BRAND))
        self.assertEqual(names.metadata["robots"], ["noindex,follow"])
        self.assertEqual(names.schemas, [])
        demo = apply_seo(SHELL, key="demo", **BRAND)
        self.assertEqual(Head(demo).title, ["Previous title"])
        self.assertEqual(Head(demo).metadata["robots"], ["noindex,follow"])
        self.assertEqual(apply_seo(demo, key="demo", **BRAND), demo)
        item = dict(CATALOG[0], name='Print </script> & "Proof"')
        node, = Head(apply_seo(SHELL, key="gallery", items=[item], **BRAND)).schemas
        self.assertEqual(node["mainEntity"]["itemListElement"][0]["name"], item["name"])

    def test_share_card_uses_current_selected_capture_and_caches_identical_output(self):
        try:
            from PIL import Image
        except ImportError:
            self.skipTest("Pillow is required when generating new preview images")
        with tempfile.TemporaryDirectory() as tmp:
            docs = Path(tmp)
            wall = docs / "wall"
            wall.mkdir()
            art = Image.new("RGB", (960, 1600), "#0300ef")
            art.paste("#ff0801", (0, 0, 960, 504))
            art.save(wall / "chosen-second.webp")
            Image.new("RGB", (960, 600), "#16f711").save(wall / "chosen-first.webp")
            item = {"variant": "chosen", "state": "second"}
            write_work_cards([item], docs)
            card = docs / "room/social/chosen.jpg"
            before = card.stat().st_mtime_ns
            with Image.open(card) as image:
                self.assertEqual((image.format, image.size), ("JPEG", (960, 504)))
                self.assertGreater(image.getpixel((480, 450))[0], 240)
            write_work_cards([item], docs)
            self.assertEqual(card.stat().st_mtime_ns, before)
            item["state"] = "first"
            write_work_cards([item], docs)
            with Image.open(card) as image:
                self.assertGreater(image.getpixel((480, 450))[1], 230)


if __name__ == "__main__":
    unittest.main()
