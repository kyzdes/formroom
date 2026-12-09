"""Public gallery mastheads and navigation shared by the three catalogue views."""

from html import escape


COLLECTIONS = {
    "all": (
        "Все работы", "index.html", "Атлас", "веб-дизайна",
        "От драм-машины до магазина оптики. Сайты и приложения, собранные с ИИ.",
    ),
    "product": (
        "Приложения", "catalog/products/", "Дизайн", "веб-приложений",
        "Сведите ритм, разделите счёт по гостям или смонтируйте речь в браузере.",
    ),
    "landing": (
        "Лендинги", "catalog/landings/", "Дизайн", "лендингов",
        "Оптика, керамика, архитектура. Посмотрите, как устроены примерочная, каталог и запись на встречу.",
    ),
}


def gallery_controls(prefix, topics, *, active="all", name_preview=False):
    """Return the masthead and toolbar. The name proof can sit between them."""
    _, _, title, emphasis, intro = COLLECTIONS[active]
    root = escape(prefix, quote=True)
    format_links = []
    for key, (label, path, *_) in COLLECTIONS.items():
        if name_preview:
            pressed = "true" if key == active else "false"
            link = f'<button type="button" data-format-choice="{key}" aria-pressed="{pressed}">{label}</button>'
        else:
            current = ' aria-current="page"' if key == active else ""
            link = f'<a data-format-choice="{key}" href="{root}{path}"{current}>{label}</a>'
        format_links.append(link)

    header = f'''<header class="gallery-head">
<h1>{title} <em>{emphasis}</em></h1>
<div class="gallery-pitch"><p>{intro}</p>
<a href="{root}get/" data-event="to-download">Бесплатный плагин <span aria-hidden="true">↗</span></a></div>
</header>'''

    group = "div" if name_preview else "nav"
    role = ' role="group"' if name_preview else ""
    toolbar = f'''<div class="gallery-tools">
<{group} class="format-choices"{role} aria-label="Тип работ">{"".join(format_links)}</{group}>
<div class="gallery-options">
<label class="topic-picker"><span class="sr">Тема галереи</span><select id="gallery-topic">{topics}</select></label>
<div class="view-mode" role="group" aria-label="Размер превью">
<button type="button" data-device="desktop" aria-pressed="true" aria-label="Превью компьютера" title="Компьютер"><i class="screen" aria-hidden="true"></i></button>
<button type="button" data-device="mobile" aria-pressed="false" aria-label="Превью телефона" title="Телефон"><i class="phone" aria-hidden="true"></i></button>
</div></div></div>'''
    return header, toolbar
