#!/usr/bin/env python3
import json, sys, tempfile
from pathlib import Path
from build_site import VERSION, sidebar

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "plugins/formroom/skills/formroom/scripts"))
from studio import board_data, make_board


def build():
    example = ROOT / "examples/reading-light"
    docs = ROOT / "docs"
    state = {
        "project": "0dac3258-7e24-4bbc-91e0-000000000002",
        "version": 0,
        "lang": "ru",
        "request": "Нужен сайт небольшой лампы для чтения. Покажите, как она меняет свет на странице книги, и дайте выбрать визуальное направление.",
        "brief": json.loads((example / "brief.json").read_text()),
    }
    dirs = board_data(example / "directions.json")
    for direction in dirs:
        direction["demoUrl"] = "demos/" + direction["id"] + ".html"
    with tempfile.TemporaryDirectory() as temp:
        file = make_board(state, dirs, Path(temp))
        page = file.read_text()
    head = f'<link rel="icon" href="../room/mark.png?v={VERSION}"><link rel="stylesheet" href="../assets/fonts.css"><link rel="stylesheet" href="../room/site.css?v={VERSION}"><script defer src="../room/site.js?v={VERSION}"></script><script defer src="../room/analytics.js?v={VERSION}"></script>'
    page = page.replace("<style>", head + "<style>", 1)
    style = "<style>body[data-page=board]{background:#fff}body[data-page=board] .board-shell{padding:0}body[data-page=board] .board-top{height:47px;justify-content:flex-end}body[data-page=board] .board-top .brand{display:none}body[data-page=board] .brief-head{padding-top:30px}body[data-page=board] .board-shell footer{padding-bottom:24px}body[data-page=board] .board-shell .route .render{border-radius:4px}body[data-page=board] .tools{margin-top:25px}</style>"
    page = page.replace("</head>", style + "</head>", 1)
    page = page.replace("<main>", '<div class="board-main">', 1).replace("</main>", "</div>", 1)
    page = page.replace(
        "<body>",
        '<body data-page="board">'
        + sidebar("board", "../")
        + '<main id="content" tabindex="-1">',
        1,
    )
    page = page.replace(
        '<script type="application/json"', '</main><script type="application/json"', 1
    )
    (docs / "moodboard/index.html").write_text(page, encoding="utf-8")


if __name__ == "__main__":
    build()
