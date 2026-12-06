#!/usr/bin/env python3
"""Capture real desktop and phone sections from the selected live pages."""

import argparse
import io
import json
from pathlib import Path
from urllib.parse import urlencode

from PIL import Image
from playwright.sync_api import sync_playwright

DOCS = Path(__file__).resolve().parents[1] / "docs"
SETTINGS = {"desktop": (1440, 900, 3456, 960), "mobile": (390, 740, 1440, 390)}


def capture(page, url, destination, device):
    width, _, depth, output_width = SETTINGS[device]
    page.goto(url, wait_until="load")
    # Load the actual photographs below the fold without resizing the initial viewport.
    page.evaluate("""async () => {
      for (const image of document.images) image.loading = 'eager';
      await Promise.all([...document.images].filter(i => i.currentSrc || i.src).map(i => i.decode().catch(() => {})));
      await document.fonts.ready;
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    }""")
    height = min(depth, page.evaluate("document.documentElement.scrollHeight"))
    png = page.screenshot(
        full_page=True,
        clip={"x": 0, "y": 0, "width": width, "height": height},
        animations="disabled",
    )
    with Image.open(io.BytesIO(png)) as screenshot:
        output_height = round(screenshot.height * output_width / screenshot.width)
        thumbnail = screenshot.convert("RGB").resize(
            (output_width, output_height), Image.Resampling.LANCZOS
        )
        thumbnail.save(destination, quality=82, method=4)
        if device == "desktop":
            small = thumbnail.resize((480, round(output_height / 2)), Image.Resampling.LANCZOS)
            small.save(destination.with_name(destination.stem + "-480.webp"), quality=80, method=4)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", required=True, help="URL of the served site")
    parser.add_argument("--series", nargs="+", help="Regenerate only these series")
    parser.add_argument("--device", choices=("desktop", "mobile", "both"), default="both")
    args = parser.parse_args()
    catalog = json.loads((DOCS / "catalog.json").read_text())
    output = DOCS / "wall"
    output.mkdir(exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome")
        for device in SETTINGS if args.device == "both" else (args.device,):
            width, height, _, _ = SETTINGS[device]
            context = browser.new_context(
                viewport={"width": width, "height": height},
                device_scale_factor=1,
                reduced_motion="reduce",
                is_mobile=(device == "mobile"),
                has_touch=(device == "mobile"),
            )
            for project in catalog:
                if args.series and project["id"] not in args.series:
                    continue
                page = context.new_page()
                for state, _ in project["states"]:
                    name = project["variant"]
                    query = urlencode({project["param"]: state})
                    url = f"{args.base.rstrip('/')}/examples/{name}.html?{query}"
                    suffix = "-mobile" if device == "mobile" else ""
                    capture(page, url, output / f"{name}-{state}{suffix}.webp", device)
                page.close()
                print(project["name"], flush=True)
            context.close()
        browser.close()


if __name__ == "__main__":
    main()
