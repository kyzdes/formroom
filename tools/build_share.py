"""Render the gallery identity and its sharing image from current, local artwork."""
from html import escape
from pathlib import Path
from tempfile import TemporaryDirectory
import io
import json

from PIL import Image
from playwright.sync_api import sync_playwright

from build_site import BRAND, DOCS, ROOT


def build():
    room = DOCS / "room"
    mark = (ROOT / "plugins/formroom/skills/formroom/assets/mark.svg").read_text()
    (room / "mark.svg").write_text(mark)
    works = json.loads((DOCS / "catalog.json").read_text())[:3]
    plates = "".join(
        f'<figure><img src="{(DOCS / "wall" / (p["variant"] + "-" + p["state"] + ".webp")).as_uri()}" alt=""><figcaption>{escape(p["name"])}</figcaption></figure>'
        for p in works
    )
    with TemporaryDirectory() as folder, sync_playwright() as playwright:
        template = Path(folder) / "image.html"
        browser = playwright.chromium.launch(channel="chrome")
        page = browser.new_page(device_scale_factor=1)

        def render(html, width, height, transparent=False):
            template.write_text('<!doctype html><meta charset="utf-8">' + html)
            page.set_viewport_size({"width": width, "height": height})
            page.goto(template.as_uri())
            page.evaluate("""async () => {
                await document.fonts.ready;
                await Promise.all([...document.images].map(i => i.decode()));
            }""")
            return page.screenshot(omit_background=transparent)

        for filename, size, backing in [("mark.png", 96, "transparent"), ("touch.png", 180, "#f7f6f2")]:
            icon = f'<style>*{{box-sizing:border-box}}body{{margin:0;background:{backing};height:100vh;display:grid;place-items:center}}svg{{width:82%;height:82%}}</style>{mark}'
            (room / filename).write_bytes(render(icon, size, size, True))

        card = f'''<html lang="ru"><link rel="stylesheet" href="{(DOCS / 'assets/fonts.css').as_uri()}"><link rel="stylesheet" href="{(room / 'editorial-fonts.css').as_uri()}">
<style>*{{box-sizing:border-box}}body{{margin:0;background:#f7f6f2;color:#25251f;font:20px Inter,Arial,sans-serif}}header{{margin:35px 50px 0;display:flex;align-items:center;gap:11px;font-weight:650;letter-spacing:-.06em;font-size:39px}}header svg{{width:52px;height:52px}}h1{{font:400 93px/1 'PT Serif',Georgia,serif;letter-spacing:-.06em;margin:24px 50px 29px}}em{{color:#343ec7}}section{{padding:0 50px;display:grid;grid-template-columns:1.04fr .96fr 1fr;gap:15px}}figure{{margin:0}}figure img{{display:block;width:100%;height:260px;object-fit:cover;object-position:top;border:1px solid #d5d4ce}}figcaption{{padding-top:10px;font-size:18px;font-weight:500}}footer{{margin:25px 50px 0;border-top:1px solid #bcbcb3;padding-top:15px;font-size:18px}}</style>
<header>{mark}<span>{escape(BRAND)}</span></header><h1>Атлас <em>веб-дизайна</em></h1><section>{plates}</section><footer>Интерактивные сайты и приложения, собранные с ИИ</footer></html>'''
        png = render(card, 1200, 630)
        Image.open(io.BytesIO(png)).convert("RGB").save(room / "share.jpg", quality=89, optimize=True)
        browser.close()


if __name__ == "__main__":
    build()
