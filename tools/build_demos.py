from pathlib import Path
from build_site import with_metadata

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/moodboard/demos"


def build():
    OUT.mkdir(parents=True, exist_ok=True)
    layouts = {
        "room": """<header><b>Luma / 02</b><span>Portable light</span></header><main class="room-layout"><img class="room-photo" data-picture alt="Aluminium reading lamp lighting an open book"><div class="room-copy"><p>Reading edition</p><h1>Light for the<br>last page.</h1><div class="switch-pair" aria-label="Select the light"><button data-state="daylight">Daylight</button><button data-state="amber">Amber</button></div></div></main><footer><span>Brushed aluminium</span><span>Rechargeable reading light</span></footer>""",
        "folio": """<header><b>The Reading Room</b><span>Luma Editions</span></header><main class="spread"><div class="left-page"><p class="issue">Object studies / Luma 02</p><h1 data-folio-title>Beside the book.</h1><div class="folio-note"><p data-folio-copy></p><button data-turn>Turn the page <span aria-hidden="true">→</span></button></div></div><figure><img data-picture alt="The reading lamp in its room"><figcaption><span data-label>Daylight</span><span data-folio-page>Leaf 01 / 02</span></figcaption></figure></main><footer><span>A portable reading lamp</span><span>Object monograph / Two leaves</span></footer>""",
        "bench": """<header><b>Luma <em>lab</em></b><span>Object 02 / Optical study</span></header><main class="bench-layout"><div class="lab-top"><p>Elevation A–A</p><h1>Light section.</h1></div><div class="drawing"><canvas role="img" aria-label="Side elevation of a lamp casting adjustable light on a book"></canvas><span class="draw-tag">Brushed aluminium / Side elevation</span></div><div class="lab-panel"><div><p>Light field comparison</p><strong data-label>Daylight</strong></div><label>Daylight <input type="range" min="0" max="100" step="1" value="0" aria-label="Compare daylight and amber"> Amber</label><output data-pct>0%</output></div></main>""",
    }
    for name, layout in layouts.items():
        page = (
            '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Luma 02 · '
            + name
            + '</title><link rel="stylesheet" href="../../assets/fonts.css"><link rel="stylesheet" href="demo.css"><script defer src="demo.js"></script><script defer src="../../room/analytics.js"></script></head><body class="'
            + name
            + '">'
            + layout
            + '<a class="back" href="../">← Ракурс</a></body></html>'
        )
        (OUT / (name + ".html")).write_text(with_metadata(page, "demo"), encoding="utf-8")


if __name__ == "__main__":
    build()
