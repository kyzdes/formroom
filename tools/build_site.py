#!/usr/bin/env python3
"""Build the static public shell and downloadable plugin using the checked-in originals."""

import argparse
import html
import json
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
GIT = "https://github.com/kyzdes/formroom"
PUBLIC = "https://kyzdes.github.io/formroom/"
RELEASE = GIT + "/releases/latest/download/formroom.zip"
CATEGORIES = {
    "all": "Все",
    "objects": "Предметы",
    "spaces": "Архитектура",
    "apps": "Приложения",
    "culture": "Культура",
    "outdoors": "Места и занятия",
    "research": "Исследования",
}
NAV = [
    ("gallery", "", "Галерея", "tiles"),
    ("method", "method/", "Как работает", "steps"),
    ("board", "moodboard/", "Мудборд", "panels"),
    ("get", "get/", "Скачать плагин", "down"),
]


def esc(s):
    return html.escape(str(s), quote=True)


def sidebar(key, prefix, total):
    links = []
    for k, path, label, icon in NAV:
        active = ' aria-current="page"' if k == key else ""
        count = f"<small>{total}</small>" if k == "gallery" else ""
        event = {"board": "open-board", "get": "to-download", "method": "open-method"}.get(k)
        attr = f' data-event="{event}"' if event else ""
        links.append(
            f'<a href="{prefix}{path or "index.html"}"{active}{attr}><i class="nav-icon {icon}" aria-hidden="true"></i>{label}{count}</a>'
        )
    logo = f'<a href="{prefix}index.html" class="wordmark" aria-label="Formroom, главная"><i class="form-mark" aria-hidden="true"></i>Formroom</a>'
    return f'''<a class="skip-main" href="#content">К содержанию</a><div class="mobile-bar">{logo}<button type="button" data-drawer aria-controls="rail" aria-expanded="false">Меню</button></div>
<aside class="rail" id="rail"><div class="rail-head">{logo}<button type="button" data-drawer-close aria-label="Закрыть меню">×</button></div>
<nav aria-label="Разделы сайта">{"".join(links)}</nav><div class="rail-foot"><p>Бесплатный плагин для <br>Codex и Claude Code</p><a href="{GIT}" data-event="github" target="_blank" rel="noopener">GitHub <span aria-hidden="true">↗</span></a></div></aside><button class="scrim" data-scrim type="button" aria-label="Закрыть меню" hidden></button>'''


def shell(key, title, prefix, body, total):
    url = PUBLIC + next(path for k, path, label, icon in NAV if k == key)
    return f'''<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f6f7f4">
<title>{esc(title)} — Formroom</title><meta name="description" content="54 работающих сайта и бесплатный плагин, с которым ИИ-агент проводит интервью, показывает три направления и собирает выбранный лендинг.">
<meta property="og:title" content="{esc(title)} — Formroom"><meta property="og:type" content="website"><meta property="og:url" content="{url}"><meta property="og:image" content="{PUBLIC}room/share.jpg"><link rel="canonical" href="{url}"><link rel="icon" href="{prefix}room/mark.png"><link rel="stylesheet" href="{prefix}assets/fonts.css"><link rel="stylesheet" href="{prefix}room/site.css"><script defer src="{prefix}room/site.js"></script><script defer src="{prefix}room/analytics.js"></script></head>
<body data-page="{key}">{sidebar(key, prefix, total)}<main id="content" tabindex="-1">{body}<footer class="site-foot"><span>Formroom</span><a href="{GIT}" data-event="github" target="_blank" rel="noopener">Исходный код ↗</a><a href="#content">Наверх ↑</a></footer></main></body></html>'''


def tile(d, i):
    vid = d["variant"]
    code = d["state"]
    name = esc(d["name"])
    sid = d["id"]
    base = "previews/" + vid + "-" + code
    href = f"examples/{vid}.html?{d['param']}={code}"
    loading = 'fetchpriority="high"' if i == 0 else ('loading="lazy"' if i > 1 else "")
    alts = json.dumps(d["states"], ensure_ascii=False, separators=(",", ":"))
    return f'''<article id="site-{sid}" class="project" data-group="{d["group"]}" data-index="{i}" data-series="{sid}" data-variant="{vid}" data-param="{d["param"]}" data-original="{code}" data-state="{code}" data-states="{esc(alts)}" style="--mount:{esc(d["color"])}">
<div class="mount"><a class="live" href="{href}" data-event="open-work" aria-label="Открыть сайт {name}"><div class="sheet"><img class="cover" src="{base}-desktop.webp" width="960" height="600" alt="{name} — {esc(d["title"])}" {loading} decoding="async"></div></a>
<button type="button" class="flip" aria-label="Сменить состояние превью {name}" title="Сменить состояние превью" data-flip><span aria-hidden="true">⇄</span></button></div>
<div class="caption"><div><a href="{href}" class="project-name" data-event="open-work">{name}</a><p>{esc(d["type"])}</p></div><span aria-hidden="true">↗</span></div></article>'''


def gallery(items):
    chips = "".join(
        f'<button type="button" data-group-filter="{k}" aria-pressed="{str(k == "all").lower()}">{v}</button>'
        for k, v in CATEGORIES.items()
    )
    return f'''<header class="gallery-head"><h1>Галерея сайтов<span class="count-sup" aria-label="{len(items)} сайта">{len(items)}</span></h1><p>Откройте сайт и попробуйте его в деле. Для своего проекта заберите бесплатный плагин арт-дирекции.</p></header>
<div class="gallery-tools"><div class="filters" aria-label="Тема проектов" role="group">{chips}</div><div class="view-mode" role="group" aria-label="Размер превью"><button data-device="desktop" aria-label="Превью компьютера" title="Компьютер" aria-pressed="true"><i class="screen" aria-hidden="true"></i></button><button data-device="mobile" aria-label="Превью телефона" title="Телефон" aria-pressed="false"><i class="phone" aria-hidden="true"></i></button></div></div>
<p class="sr" role="status" id="gallery-status"></p><div class="gallery-wall" id="gallery">{"".join(tile(d, i) for i, d in enumerate(items))}</div>
<section class="end-note"><div><h2>Сделайте свой сайт с агентом.</h2><p>Покажите ему идею, выберите направление на мудборде и доведите его до готового лендинга.</p></div><a class="cta" href="get/" data-event="to-download">Взять плагин <span aria-hidden="true">↗</span></a></section>'''


def method():
    steps = [
        (
            "Интервью",
            "Для кого сайт, что человек должен сделать и какое впечатление унести? Агент задаёт шесть коротких вопросов. Подойдут ссылки и скриншоты или описание любимой вещи, места, настроения.",
        ),
        (
            "Бриф",
            "Агент возвращает ваш запрос в одном абзаце. Рядом остаются факты, нужное действие и открытые вопросы. Если ответов пока нет, он может показать варианты на явно обозначенных предположениях.",
        ),
        (
            "Три направления",
            "У вариантов общая задача и одинаковые данные. Меняются устройство первого экрана, подача изображений, навигация, типографика и само действие посетителя. У каждого направления есть рабочее демо.",
        ),
        (
            "Мудборд и правки",
            "Сравните варианты на компьютере и телефоне, переключите состояние, отметьте понравившийся и оставьте замечания к конкретным деталям. Агент покажет следующую версию на той же доске.",
        ),
        (
            "Утверждение",
            "Когда направление готово, утвердите конкретную версию. Агент получит выбранный вариант, промпты и ваши комментарии. Затем он соберёт полный сайт.",
        ),
        (
            "Сборка и UX-проверка",
            "Агент связывает историю с действием, проверяет страницу на нескольких экранах и проходит путь посетителя до результата. У Spool это WAV вашего микса, у Pinfield — контактный лист выбранных кадров.",
        ),
    ]
    lines = "".join(f"<li><h2>{h}</h2><p>{p}</p></li>" for h, p in steps)
    return f"""<header class="page-head"><h1>Как работает <br>Formroom</h1><p>От первого разговора до сайта, который можно открыть и проверить самому.</p></header>
<div class="method-spread"><figure><img src="../assets/luma-room-amber.webp" alt="Лампа Luma 02 освещает открытую книгу"><figcaption>Luma 02. Один предмет для трёх направлений.</figcaption></figure><ol class="method-list">{lines}</ol></div><section class="end-note"><h2>Посмотрите на один бриф в трёх вариантах.</h2><a class="cta" href="../moodboard/" data-event="open-board">Открыть мудборд ↗</a></section>"""


def get():
    codex = "codex plugin marketplace add kyzdes/formroom\ncodex plugin add formroom@formroom"
    claude = (
        "claude plugin marketplace add kyzdes/formroom\nclaude plugin install formroom@formroom"
    )
    return f'''<header class="page-head"><h1>Плагин <br>Formroom</h1><p>Бесплатная мастерская арт-дирекции для вашего ИИ-агента. Интервью, три разных демо и мудборд с вашими правками входят в один процесс.</p></header>
<section class="install-grid"><div class="download-unit"><h2>Забрать плагин</h2><p>Версия 1.0.0 · MIT<br>Python 3.9+ для сборки мудбордов</p><a href="../downloads/formroom.zip" download class="cta" data-event="download-plugin">Скачать ZIP ↓</a><a href="{RELEASE}" class="under" data-event="release-download">Скачать с GitHub ↗</a></div>
<div class="terminal-unit"><h2>Установить через терминал</h2><div class="install-tabs" role="group" aria-label="Выбор агента"><button data-install="codex" aria-pressed="true">Codex</button><button data-install="claude" aria-pressed="false">Claude Code</button></div><pre id="command"><code>{esc(codex)}</code></pre><button class="copy" type="button" data-copy>Скопировать команды</button><span role="status" id="copy-result"></span><template id="cmd-codex">{esc(codex)}</template><template id="cmd-claude">{esc(claude)}</template></div></section>
<section class="first-brief"><h2>Первый запрос</h2><p>«Сделай с Formroom сайт для моей мастерской керамики. Хочу продавать нашу весеннюю серию. Начни с короткого интервью».</p><div><a href="../moodboard/" data-event="open-board">Попробовать мудборд ↗</a><a href="{GIT}#установка-из-zip" data-event="github">Установка из ZIP ↗</a></div></section>'''


def package():
    plugin = ROOT / "plugins/formroom"
    out = DOCS / "downloads/formroom.zip"
    out.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in sorted(plugin.rglob("*")):
            if not f.is_file() or f.name.startswith(".DS_") or "__pycache__" in f.parts:
                continue
            info = zipfile.ZipInfo(
                "formroom/" + f.relative_to(plugin).as_posix(), (2026, 1, 1, 0, 0, 0)
            )
            info.external_attr = 0o100644 << 16
            z.writestr(info, f.read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    print(out)


def main():
    data = json.loads((DOCS / "catalog.json").read_text())
    for key, path, title, body in [
        ("gallery", "index.html", "Галерея сайтов", gallery(data)),
        ("method", "method/index.html", "Как работает", method()),
        ("get", "get/index.html", "Скачать плагин", get()),
    ]:
        target = DOCS / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(
            shell(key, title, "" if key == "gallery" else "../", body, len(data)), encoding="utf-8"
        )
    package()
    (DOCS / ".nojekyll").touch()


if __name__ == "__main__":
    main()
