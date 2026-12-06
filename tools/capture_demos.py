#!/usr/bin/env python3
"""Regenerate public example previews from their working prototypes (Playwright and Pillow)."""

import argparse, io
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", required=True, help="Address of the local site, ending in /")
    args = ap.parse_args()
    out = Path(__file__).resolve().parents[1] / "docs/moodboard/plates"
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        for device, size in [("desktop", (1440, 900)), ("mobile", (390, 740))]:
            context = browser.new_context(
                viewport={"width": size[0], "height": size[1]},
                device_scale_factor=1,
                reduced_motion="reduce",
                is_mobile=device == "mobile",
            )
            page = context.new_page()
            for route in ("room", "folio", "bench"):
                for mode in ("daylight", "amber"):
                    page.goto(
                        args.base.rstrip("/") + "/moodboard/demos/" + route + ".html?light=" + mode
                    )
                    page.wait_for_function("v=>document.body.dataset.light===v", arg=mode)
                    page.evaluate(
                        "async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}"
                    )
                    image = Image.open(io.BytesIO(page.screenshot(animations="disabled"))).convert(
                        "RGB"
                    )
                    if device == "desktop":
                        image.thumbnail((960, 600), Image.Resampling.LANCZOS)
                    image.save(
                        out / (route + "-" + mode + "-" + device + ".webp"), quality=86, method=5
                    )
            context.close()
        browser.close()
    print("Captured 12 real prototype states.")


if __name__ == "__main__":
    main()
