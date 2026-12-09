#!/usr/bin/env python3
"""Build the static public shell and downloadable plugin using the checked-in originals."""

import hashlib
import html
import json
import re
import zipfile
from pathlib import Path

from editorial_images import update_images

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
VERSION = json.loads((ROOT / "plugins/formroom/.codex-plugin/plugin.json").read_text())["version"]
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
    "commerce": "Торговля",
    "work": "Для команд",
    "media": "Кино и медиа",
    "tools": "Инструменты",
    "services": "Сервисы",
}
NAV = [
    ("gallery", "", "Галерея", "tiles"),
    ("method", "method/", "Как работает", "steps"),
    ("board", "moodboard/", "Мудборд", "panels"),
    ("get", "get/", "Скачать плагин", "down"),
]


def esc(s):
    return html.escape(str(s), quote=True)


NAMES = [
    ("rakurs", "Ракурс", "Рабочее название. Один бриф можно увидеть с разных сторон."),
    (
        "pocherk",
        "Почерк",
        "У каждого сайта свой характер. Его видно по шрифту, композиции и деталям.",
    ),
    (
        "proba",
        "Проба",
        "Слово из мастерской печатника. Можно примерить несколько версий до выбора.",
    ),
    (
        "kroy",
        "Крой",
        "Один материал даёт разные силуэты. У сайтов по одному брифу тоже бывает разный крой.",
    ),
]


def asset_version(relative):
    return hashlib.sha256((DOCS / relative).read_bytes()).hexdigest()[:10]


def sidebar(key, prefix):
    links = []
    for k, path, label, icon in NAV:
        active = ' aria-current="page"' if k == key else ""
        event = {"board": "open-board", "get": "to-download", "method": "open-method"}.get(k)
        attr = f' data-event="{event}"' if event else ""
        links.append(
            f'<a href="{prefix}{path or "index.html"}"{active}{attr}><i class="nav-icon {icon}" aria-hidden="true"></i>{label}</a>'
        )
    logo = f'<a href="{prefix}index.html" class="wordmark" aria-label="Ракурс, главная"><i class="angle-mark" aria-hidden="true"></i><span>Ракурс</span></a>'
    return f'''<a class="skip-main" href="#content">К содержанию</a><div class="mobile-bar">{logo}<button type="button" data-drawer aria-controls="rail" aria-expanded="false">Меню</button></div>
<aside class="rail" id="rail"><div class="rail-head">{logo}<button type="button" data-drawer-close aria-label="Закрыть меню">×</button></div>
<nav aria-label="Разделы сайта">{"".join(links)}</nav><div class="rail-foot"><p>Бесплатный плагин для <br>Codex и Claude Code</p><a href="{GIT}" data-event="github" target="_blank" rel="noopener">GitHub <span aria-hidden="true">↗</span></a></div></aside><button class="scrim" data-scrim type="button" aria-label="Закрыть меню" hidden></button>'''


def shell(key, title, prefix, body, *, name_preview=False):
    gallery_css = (
        f'<link rel="stylesheet" href="{prefix}room/gallery.css?v={asset_version("room/gallery.css")}">'
        if key == "gallery"
        else ""
    )
    url = PUBLIC + next(path for k, path, label, icon in NAV if k == key)
    extras = f'<script defer src="{prefix}room/analytics.js?v={asset_version("room/analytics.js")}"></script>'
    if name_preview:
        url = PUBLIC + "names/"
        extras = (
            f'<meta name="robots" content="noindex,follow">'
            f'<link rel="stylesheet" href="{prefix}room/names.css?v={asset_version("room/names.css")}">'
            f'<script defer src="{prefix}room/names.js?v={asset_version("room/names.js")}"></script>'
        )
    return f'''<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f6f7f4">
<title>{esc(title)} — Ракурс</title><meta name="description" content="Галерея сайтов и приложений. С бесплатным плагином для Codex и Claude Code можно попробовать до трёх дизайнов по своему брифу и собрать выбранный.">
<meta property="og:title" content="{esc(title)} — Ракурс"><meta property="og:type" content="website"><meta property="og:url" content="{url}"><meta property="og:image" content="{PUBLIC}room/share.jpg?v={asset_version("room/share.jpg")}"><link rel="canonical" href="{url}"><link rel="icon" href="{prefix}room/mark.png?v={VERSION}"><link rel="stylesheet" href="{prefix}assets/fonts.css"><link rel="stylesheet" href="{prefix}room/site.css?v={VERSION}">{gallery_css}<script defer src="{prefix}room/site.js?v={asset_version("room/site.js")}"></script>{extras}</head>
<body data-page="{key}">{sidebar(key, prefix)}<main id="content" tabindex="-1">{body}<footer class="site-foot"><span>Ракурс</span><a href="{GIT}" data-event="github" target="_blank" rel="noopener">Исходный код ↗</a><a href="#content">Наверх ↑</a></footer></main></body></html>'''


# Taller desktop crops show the product story and action below the hero.
DEPTH_BY_LAYOUT = {
    "cinema": 12,
    "sleeve": 14,
    "contact": 18,
    "wide": 11,
    "folio": 19,
    "plate": 16,
    "poster": 13,
    "instrument": 16,
    "pocket": 18,
    "stage": 14,
    "index": 16,
    "board": 15,
}


def tile(project, index, prefix):
    variant, state = project["variant"], project["state"]
    name, category = esc(project["name"]), esc(project["type"])
    series = project["id"]
    depth = project.get("depth", DEPTH_BY_LAYOUT.get(variant.rsplit("-", 1)[-1], 15))
    preview = f"{prefix}wall/{variant}-{state}"
    css = f"room/editions/{series}.css"
    revision = asset_version(css) if (DOCS / css).is_file() else ""
    if project.get("previewVersion"):
        revision = f'{project["previewVersion"]}-{revision}'.strip("-")
    query = f"?v={revision}" if revision else ""
    href = f"{prefix}examples/{variant}.html?{project['param']}={state}"
    loading = 'fetchpriority="high"' if index == 0 else ('loading="lazy"' if index > 4 else "")
    states = esc(json.dumps(project["states"], ensure_ascii=False, separators=(",", ":")))
    sizes = "(max-width: 740px) 50vw, (max-width: 800px) 34vw, (max-width: 925px) 41vw, 31vw"
    if index == 0:
        sizes = "(max-width: 550px) 100vw, " + sizes
    return f'''<article id="site-{series}" class="project" data-format="{project.get("format", "landing")}" data-group="{project["group"]}" data-series="{series}" data-variant="{variant}" data-param="{project["param"]}" data-state="{state}" data-states="{states}" data-depth="{depth}" data-revision="{revision}" style="--depth:{depth};--paper:{esc(project["color"])}">
<a class="live" href="{href}" data-event="open-work" aria-label="Открыть сайт {name}. {category}">
<img class="cover" src="{preview}.webp{query}" srcset="{preview}-480.webp{query} 480w, {preview}.webp{query} 960w" sizes="{sizes}" width="960" height="2304" alt="{name} — {esc(project["title"])}" {loading} decoding="async">
<div class="caption"><div><strong class="project-name">{name}</strong><span class="project-type">{category}</span></div><span class="visit" aria-hidden="true">↗</span></div></a>
<button type="button" class="flip" data-flip aria-label="Сменить состояние превью {name}" title="Сменить состояние превью"><span aria-hidden="true">⇄</span></button></article>'''


def naming_controls():
    choices = []
    for key, name, note in NAMES:
        checked = " checked" if key == "rakurs" else ""
        choices.append(
            f'<label><input type="radio" name="name" value="{key}" data-note="{esc(note)}"{checked}><span>{name}</span></label>'
        )
    return f"""<section class="name-proof" aria-label="Сравнение названий"><fieldset><legend>Название в меню</legend><div class="name-choices">{"".join(choices)}</div></fieldset><p id="name-note" role="status">{NAMES[0][2]}</p></section>"""


def gallery(items, prefix="", *, name_preview=False):
    topics = "".join(
        f'<option value="{key}">{("Все темы" if key == "all" else label)}</option>'
        for key, label in CATEGORIES.items()
    )
    return f"""<header class="gallery-head"><h1>Галерея сайтов</h1><div class="gallery-pitch"><p>Попробуйте до трёх дизайнов по своему брифу. Выберите один, и ИИ-агент соберёт ваш сайт или приложение.</p><a href="{prefix}get/" data-event="to-download">Скачать бесплатный плагин <span aria-hidden="true">↗</span></a></div></header>
{naming_controls() if name_preview else ""}
<div class="gallery-tools"><div class="gallery-filters"><div class="format-choices" role="group" aria-label="Тип сайта"><button type="button" data-format-choice="all" aria-pressed="true">Все работы</button><button type="button" data-format-choice="product" aria-pressed="false">Продукты</button><button type="button" data-format-choice="landing" aria-pressed="false">Лендинги</button></div><label class="topic-picker"><span class="sr">Тема галереи</span><select id="gallery-topic">{topics}</select></label></div><div class="view-mode" role="group" aria-label="Размер превью"><button type="button" data-device="desktop" aria-label="Превью компьютера" title="Компьютер" aria-pressed="true"><i class="screen" aria-hidden="true"></i></button><button type="button" data-device="mobile" aria-label="Превью телефона" title="Телефон" aria-pressed="false"><i class="phone" aria-hidden="true"></i></button></div></div>
<p class="sr" role="status" id="gallery-status"></p><div class="wall-frame"><div class="gallery-wall" id="gallery" data-root="{prefix}">{"".join(tile(d, i, prefix) for i, d in enumerate(items))}</div></div>
<section class="end-note"><div><h2>Сделайте свой сайт с агентом.</h2><p>Опишите задачу и попробуйте дизайн на мудборде. После вашего утверждения агент соберёт лендинг или веб-приложение.</p></div><a class="cta" href="{prefix}get/" data-event="to-download">Скачать плагин <span aria-hidden="true">↗</span></a></section>"""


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
            "Рабочие направления",
            "Обычно агент предлагает три дизайна. Можно попросить один или два. У вариантов общая задача и одинаковые данные. Меняются композиция и способ действия, например выбор места на схеме зала. У каждого направления есть рабочее демо.",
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
            "Агент проверяет работу на нескольких экранах и проходит путь до результата. В Overprint он меняет краску и открывает готовый PNG. В House Lights сверяет выбранное кресло с местом в билете.",
        ),
    ]
    lines = "".join(f"<li><h2>{h}</h2><p>{p}</p></li>" for h, p in steps)
    return f"""<header class="page-head"><h1>Как работает <br>«Ракурс»</h1><p>От первого разговора до сайта, который можно открыть и проверить самому.</p></header>
<div class="method-spread"><figure><img src="../assets/luma-room-amber.webp" alt="Лампа Luma 02 освещает открытую книгу"><figcaption>Luma 02. Один предмет для трёх направлений.</figcaption></figure><ol class="method-list">{lines}</ol></div><section class="end-note"><h2>Посмотрите на один бриф в трёх вариантах.</h2><a class="cta" href="../moodboard/" data-event="open-board">Открыть мудборд ↗</a></section>"""


def get():
    codex = "codex plugin marketplace add kyzdes/formroom\ncodex plugin add formroom@formroom"
    claude = (
        "claude plugin marketplace add kyzdes/formroom\nclaude plugin install formroom@formroom"
    )
    return f'''<header class="page-head"><h1>Плагин <br>«Ракурс»</h1><p>Спроектируйте с ИИ-агентом лендинг, магазин или рабочий сервис. Попробуйте варианты на мудборде и утвердите дизайн для сборки.</p></header>
<section class="install-grid"><div class="download-unit"><h2>Забрать плагин</h2><p>Версия {VERSION} · MIT<br>Python 3.9+ для сборки мудбордов</p><a href="../downloads/formroom.zip?v={VERSION}" download="rakurs.zip" class="cta" data-event="download-plugin">Скачать ZIP ↓</a><a href="{RELEASE}" class="under" data-event="release-download">Скачать с GitHub ↗</a></div>
<div class="terminal-unit"><h2>Установить через терминал</h2><div class="install-tabs" role="group" aria-label="Выбор агента"><button data-install="codex" aria-pressed="true">Codex</button><button data-install="claude" aria-pressed="false">Claude Code</button></div><pre id="command"><code>{esc(codex)}</code></pre><button class="copy" type="button" data-copy>Скопировать команды</button><span role="status" id="copy-result"></span><template id="cmd-codex">{esc(codex)}</template><template id="cmd-claude">{esc(claude)}</template></div></section>
<section class="first-brief"><h2>Первый запрос</h2><p>«Сделай с плагином „Ракурс“ сайт для моей мастерской керамики. Хочу продавать нашу весеннюю серию. Начни с короткого интервью».</p><div><a href="../moodboard/" data-event="open-board">Попробовать мудборд ↗</a><a href="{GIT}#установка-из-zip" data-event="github">Установка из ZIP ↗</a></div></section>'''


def package(items):
    plugin = ROOT / "plugins/formroom"
    library = [
        {
            "id": item["id"],
            "name": item["name"],
            "category": item["type"],
            "topic": CATEGORIES[item["group"]],
            "states": [
                {"name": label, "url": f'{PUBLIC}examples/{item["variant"]}.html?{item["param"]}={state}'}
                for state, label in item["states"]
            ],
            "designPrompt": item["designPrompt"],
        }
        for item in items if item.get("format") == "product"
    ]
    (plugin / "skills/formroom/references/product-library.json").write_text(
        json.dumps(library, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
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


def product_page(item):
    module = item["workspace"]
    name = esc(item["name"])
    def versioned(relative):
        return f"../{relative}?v={asset_version(relative)}"
    imports = {f"../products/{part}.js": versioned(f"products/{part}.js") for part in (module, "core")}
    config = {"id": item["id"], "name": item["name"], "module": module, "views": item["states"]}
    theme = ";".join(f"--{key}:{value}" for key, value in zip(("paper", "ink", "accent", "sub"), item["palette"]))
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{name} · {esc(item["title"])}</title><meta name="theme-color" content="{esc(item["color"])}"><link rel="icon" href="../room/mark.png"><link rel="stylesheet" href="../assets/fonts.css"><link rel="stylesheet" href="../assets/extra-fonts.css"><link rel="stylesheet" href="{versioned("products/base.css")}"><link rel="stylesheet" href="{versioned("products/"+module+".css")}"><link rel="stylesheet" href="../visitor.css"><script type="importmap">{json.dumps({"imports": imports})}</script><script type="module" src="{versioned("products/app.js")}"></script><script defer src="../room/analytics.js"></script></head>
<body class="{item["id"]}" style="{theme}"><a class="skip-product" href="#workspace">Skip to workspace</a><main id="workspace" tabindex="-1" aria-label="{name}"><noscript><h1>{name}</h1><p>Enable JavaScript to use this interactive workspace.</p></noscript></main>
<dialog id="work-dialog" aria-labelledby="dialog-title"><div class="dialog-head"><h2 id="dialog-title"></h2><button type="button" class="btn" data-do="close" aria-label="Close dialog">Close</button></div><div class="dialog-body"></div></dialog><div id="feedback" role="status" hidden></div>
<details class="design-prompt" lang="ru"><summary>Промпт дизайна</summary><p>{esc(item["designPrompt"])}</p></details>
<nav class="gallery-return" lang="ru" aria-label="Навигация по ленте"><a href="../index.html#site-{item["id"]}">← Вся лента</a><span>0 / 0</span><a class="next-work" href="">Следующая работа</a></nav><script type="application/json" id="product-config">{json.dumps(config, ensure_ascii=False).replace("<", "&lt;")}</script></body></html>'''


def sync_examples(items):
    """Keep the real landing styles and their next-work links in step with the wall."""
    for index, item in enumerate(items):
        page = DOCS / "examples" / (item["variant"] + ".html")
        previous = page.read_text() if page.exists() else ""
        source = product_page(item) if item.get("format") == "product" else update_images(item["id"], previous)
        following = items[(index + 1) % len(items)]
        label = "Первая работа" if index + 1 == len(items) else "Следующая работа"
        href = f"{following['variant']}.html?{following['param']}={following['state']}"
        nav = (
            f"<span>{index + 1} / {len(items)}</span>"
            f'<a class="next-work" href="{esc(href)}">{label} · {esc(following["name"])} →</a>'
        )
        updated, matches = re.subn(
            r'<span>\d+ / \d+</span><a class="next-work"[^>]*>[^<]*</a>', nav, source
        )
        if matches != 1:
            raise ValueError(f"Missing gallery navigation in {page.name}")
        css = f"room/editions/{item['id']}.css"
        if (DOCS / css).is_file():
            updated = re.sub(r"<link data-wall-edition[^>]+>", "", updated)
            link = (
                f'<link data-wall-edition rel="stylesheet" href="../{css}?v={asset_version(css)}">'
            )
            updated = updated.replace("</head>", link + "</head>", 1)
        if item.get("format") != "product":
            shared = "room/editions/chapters.css"
            updated = re.sub(r"<link data-editorial-style[^>]+>", "", updated)
            link = f'<link data-editorial-style rel="stylesheet" href="../{shared}?v={asset_version(shared)}">'
            updated = updated.replace("</head>", link + "</head>", 1)
            for script in ("activities", "editions", "landings", "widgets"):
                relative = f"assets/{script}.js"
                updated = re.sub(rf'src="\.\./{re.escape(relative)}(?:\?[^"]*)?"',
                                 f'src="../{relative}?v={asset_version(relative)}"', updated)
        if previous != updated:
            page.write_text(updated, encoding="utf-8")


def main():
    data = json.loads((DOCS / "catalog.json").read_text())
    sync_examples(data)
    for key, path, title, body in [
        ("gallery", "index.html", "Галерея сайтов", gallery(data)),
        ("method", "method/index.html", "Как работает", method()),
        ("get", "get/index.html", "Скачать плагин", get()),
    ]:
        target = DOCS / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(
            shell(key, title, "" if key == "gallery" else "../", body), encoding="utf-8"
        )
    preview = DOCS / "names/index.html"
    preview.parent.mkdir(exist_ok=True)
    preview.write_text(
        shell(
            "gallery",
            "Выбор названия",
            "../",
            gallery(data, "../", name_preview=True),
            name_preview=True,
        ),
        encoding="utf-8",
    )
    package(data)
    (DOCS / ".nojekyll").touch()


if __name__ == "__main__":
    main()
