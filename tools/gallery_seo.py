"""Static discovery and sharing metadata for the gallery and its individual works."""

import hashlib
import html
import json
import os
import re
import tempfile
from pathlib import Path
from urllib.parse import quote, urljoin

ROUTES = {
    "gallery": "",
    "products": "catalog/products/",
    "landings": "catalog/landings/",
    "method": "method/",
    "board": "moodboard/",
    "get": "get/",
}

# These products render their working content in JavaScript. Their task summaries
# also supply the real, readable opening before the application takes over.
PRODUCTS = {
    "afterframe": ("Independent film streaming", "Watch the teaser for Last Platform or Salt Meridian, browse the screening room and save a film to your personal list."),
    "stepwell": ("Eight-step drum sequencer", "Program four drum voices across eight steps, set the tempo and hear the loop change as you play. Save the pattern as a file."),
    "thread": ("Creative studio CRM", "Follow a commission from first contact through signing. Add a client, set a fee and move the project between stages on the commission board."),
    "oddments": ("Design object shop", "Inspect the finish on a lamp or a piece of glassware, adjust your bag and take the objects through a sample checkout."),
    "lotline": ("Collectible design auction", "Inspect the condition of a flip clock or a table fan, place a practice bid and follow the price history for each lot."),
    "overprint": ("Two-ink poster editor", "Set the type on a risograph poster, pick the two inks and download your finished print as a PNG."),
    "house": ("Theatre seat booking", "Choose an evening performance or a matinee, select seats on the theatre plan and keep the resulting tickets in your wallet."),
    "shiftfolk": ("Volunteer shift calendar", "Find a place on the community rota, check which shifts overlap and see your bookings in a personal weekly schedule."),
    "trace": ("Service monitoring dashboard", "Inspect a service’s response times over a day or a week. Acknowledge an incident and export the event log."),
    "roughcut": ("Transcript-based audio editor", "Cut a spoken line from a radio interview, audition the remaining voices and export captions with the edited timings."),
    "weft": ("Wholesale fabric sample catalogue", "Compare woven and knitted fabrics by structure, weight and composition, then put your selections into a single sample request."),
    "ridgebook": ("Topographic route planner", "Trace a ridge walk or lake loop on a contour map. Choose the stops and download an itinerary with their distances and elevations."),
    "supper": ("Itemised restaurant bill splitting", "Assign individual dishes to guests or split them evenly. Check each person’s share and download the itemised receipt."),
    "proofroom": ("Photo proofing workspace", "Place a comment on a photographic proof and resolve it in context. The pins and review notes stay linked to the selected image."),
    "carriage": ("Regional train booking", "Compare outbound and return departures, select a train and open its ticket in your travel wallet."),
    "crumb": ("Bakery batch planner", "Scale a country loaf or rye recipe, tick off the weighed ingredients and export a production sheet for the batch."),
    "parola": ("Language flashcards", "Practise phrases for a café visit or a train journey. Turn a card, mark the phrases you know and see your progress through the deck."),
    "smallhours": ("Studio invoice editor", "Prepare an editorial or identity invoice, add a line item and record payment to update the outstanding balance."),
    "spoke": ("Bicycle service log", "Inspect a component on the bike diagram, log maintenance and record a ride. The service readings follow the selected bicycle."),
    "soundings": ("Field recording library", "Listen to original field recordings, move to a marked cue and save sounds to a personal listening crate."),
    "dayhire": ("Camera equipment rental", "Choose a camera or accessory, check the available hire dates and make a sample reservation for the selected kit."),
    "banquette": ("Restaurant seating planner", "Match a party on the waiting list to a table with enough seats. Update the dining room as guests arrive and leave."),
    "typecase": ("Interactive type specimen", "Set a sample phrase, change the type size and spacing and export the typography settings as CSS."),
    "dogear": ("Digital bookshelf and reader", "Open a book from the shelf, read through its spreads and save a bookmark to return to a particular page."),
    "parcelpress": ("E-commerce dispatch desk", "Open an order from the packing queue, send the parcel to dispatch and download the shipping label for that order."),
    "commonsky": ("Constellation atlas and observing log", "Explore Lyra and Cygnus, select a star on its chart and add a note to your observing log."),
    "framecut": ("Storyboard and shot editor", "Arrange shots from a night at the print shop, set their durations and export the resulting cut list."),
    "seedline": ("Kitchen garden planner", "Choose a crop and plant it in a bed on the garden plan. Manage the north and south plots independently."),
    "matinee": ("Short film festival programme", "Watch shorts from the day and late programmes and cast a vote for your favourite film in each screening."),
    "slackwater": ("Coastal tide planner", "Read a tide chart for two coastal stations, choose an hour and keep the selected session in your journal."),
    "pacecard": ("Running pace and split calculator", "Set a target for a 10 km race or a half marathon, check the pace per kilometre and export your split times."),
}

# Most landing copy comes from the original site's project-data block.
# Three individually built sites predate that block.
STANDALONE_LANDINGS = {
    "spool": ("Low Water record sleeve", "Play the Low Water session, isolate its bass and chimes and explore the notes behind the recording."),
    "margem": ("Portuguese architecture studio", "Explore Tide House and Clay Court, compare their ground sections and open the project dossiers."),
    "luma": ("Adjustable reading light", "Compare two lighting settings on the same book, inspect the lamp and choose a reading setup."),
}

LANDING_SUBJECTS = {
    "p01": "Renewable energy report", "p02": "AI research studio",
    "p03": "Desktop robot arm", "p04": "3D printing studio", "p05": "Field instrumentation studio",
    "p06": "Digital currency wallet", "p07": "Graphic identity studio", "p08": "Acetate eyewear shop",
    "p09": "Mars field journal", "p10": "Daily wellness dashboard", "p11": "Vinyl listening room",
    "p12": "Ceramic incense holders", "p14": "Short-throw projector", "p15": "Courtyard pavilion study",
    "p16": "Wildlife field atlas", "p17": "Breathwork studio", "p18": "Housekeeping robot",
    "p19": "Street lettering and print archive", "p22": "Orchids and ceramic vessels",
    "p23": "Architectural lighting studio", "p24": "Restaurant identity design",
    "p25": "Kyoto architecture portfolio", "p26": "Road and trail footwear",
    "p27": "Community allotment", "p28": "Still life photography portfolio",
    "p29": "Mountain cabin booking", "p30": "Neighbourhood bathhouse", "p31": "Guided travel journal",
    "p32": "Porcelain and celadon shop", "p33": "Independent shopping edit", "p34": "Bedroom light controller",
    "p35": "Leather bag shop", "p36": "Energy production report", "p37": "Rail travel journal",
    "p38": "VR headset", "p39": "Brooklyn ceramics classes", "p40": "Wearable companion",
    "p41": "Modular sofa configurator", "p43": "Meeting analytics", "p44": "Waterfront architecture studio",
    "p46": "Materials field testing", "p47": "Textile mill apartments", "p48": "Warehouse robotics",
    "p49": "3D print preparation", "p50": "Tennis coaching", "p51": "Interactive recipe",
    "p52": "Hiking route guide", "p53": "Crystal structure research",
    "p54": "Milan furniture collection", "p55": "Cornish studio pottery", "p57": "Digital record sleeve",
}

# Match complete script and style blocks to keep tag-like strings inside them intact.
_HEAD = re.compile(r"(<head(?:\s[^>]*)?>)(.*?)(</head\s*>)", re.I | re.S)
_HEAD_TAG = re.compile(
    r"<!--.*?-->|<script\b[^>]*>.*?</script\s*>|<style\b[^>]*>.*?</style\s*>"
    r"|<title\b[^>]*>.*?</title\s*>|<(?:link|meta)\b(?:[^>\x22\x27]|\x22[^\x22]*\x22|\x27[^\x27]*\x27)*>",
    re.I | re.S,
)
_ATTR = re.compile(r"""([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))""")
_OWN = re.compile(r"<!-- gallery-search -->.*?<!-- /gallery-search -->", re.S)
_PROJECT = re.compile(r"""<script\b[^>]*\bid=["']project-data["'][^>]*>(.*?)</script\s*>""", re.I | re.S)


def work_path(item):
    return "examples/" + quote(item["variant"], safe="-._~") + ".html"


def product_intro(item):
    """Describe a product's actual task in the language of its workspace."""
    if item.get("intro_en"):
        return item["intro_en"]
    if item["id"] in PRODUCTS:
        return PRODUCTS[item["id"]][1]
    states = [label for _, label in item.get("states", [])]
    return f"Explore {item['name']} and switch between {' and '.join(states)}." if states else f"Explore the {item['name']} interactive workspace."


def work_copy(item, source):
    if item.get("format") == "product":
        subject = item.get("subject_en") or PRODUCTS.get(item["id"], (item["title"], ""))[0]
        return subject, product_intro(item)
    if item["id"] in STANDALONE_LANDINGS:
        return STANDALONE_LANDINGS[item["id"]]
    block = _PROJECT.search(source)
    data = json.loads(block.group(1)) if block else {}
    subject = item.get("subject_en") or LANDING_SUBJECTS.get(item["id"]) or data.get("headline") or item["name"]
    description = item.get("intro_en") or data.get("description") or item.get("story") or subject
    return subject, description


def _counted(total, one, few, many):
    last = total % 10
    if 11 <= total % 100 <= 14:
        word = many
    elif last == 1:
        word = one
    elif 2 <= last <= 4:
        word = few
    else:
        word = many
    return f"{total} {word}"


def _shell_copy(key, items, brand):
    if key == "gallery":
        quantity = _counted(len(items), "пример", "примера", "примеров")
        return ("Галерея веб-дизайна и интерфейсов", f"Изучите {quantity} веб-дизайна. Откройте работающий сайт или приложение, сравните версии для компьютера и телефона и найдите идею для своего проекта.")
    if key == "products":
        quantity = _counted(len(items), "веб-приложение", "веб-приложения", "веб-приложений")
        return ("Примеры интерфейсов веб-приложений", f"Попробуйте {quantity} в действии. Соберите ритм в секвенсоре, выберите смену в календаре или смонтируйте аудио по расшифровке.")
    if key == "landings":
        quantity = _counted(len(items), "лендинг", "лендинга", "лендингов")
        return ("Галерея дизайна лендингов", f"Посмотрите {quantity} в галерее «{brand}». Сравните первые экраны и пройдите страницу целиком, от истории продукта до выбора, бронирования или заказа.")
    pages = {
        "method": ("Как создать дизайн сайта с ИИ-агентом", "Пройдите путь от короткого интервью до готового сайта. Посмотрите, как агент составляет бриф, показывает варианты на мудборде и проверяет выбранный дизайн на разных экранах."),
        "board": ("Интерактивный мудборд для сайта лампы Luma 02", "Сравните три направления дизайна для лампы Luma 02. Переключайте экран и состояние, откройте прототип, выберите направление и оставьте комментарий."),
        "get": ("Скачать плагин веб-дизайна для Codex и Claude Code", f"Установите бесплатный плагин «{brand}» из GitHub или скачайте ZIP. На странице есть команды для Codex и Claude Code и пример первого запроса."),
        "names": ("Выбор названия галереи", "Примерьте варианты названия в боковом меню галереи."),
    }
    return pages[key]


def _attrs(tag):
    return {k.lower(): html.unescape(a or b or c).lower() for k, a, b, c in _ATTR.findall(tag)}


def _drop_search_tag(match):
    tag = match.group(0)
    lowered = tag.lower()
    if lowered.startswith("<title"):
        return ""
    if lowered.startswith("<meta"):
        attrs = _attrs(tag)
        key = attrs.get("name", "") or attrs.get("property", "")
        if key in ("description", "robots") or key.startswith(("og:", "twitter:")):
            return ""
    if lowered.startswith("<link") and "canonical" in _attrs(tag).get("rel", "").split():
        return ""
    return tag


def apply_seo(source, *, key, public, brand, items=(), item=None, share_image="room/share.jpg", brand_en=None):
    """Apply static metadata without reserializing the UI, inline styles or scripts."""
    head = _HEAD.search(source)
    if head is None:
        raise ValueError(f"Missing HTML head for {key}")
    original = _OWN.sub("", head[2])
    if key == "demo":
        # A moodboard can link to several working studies of the same lamp.
        markup = '<meta name="robots" content="noindex,follow">'
        clean = _HEAD_TAG.sub(lambda m: "" if m[0].lower().startswith("<meta") and _attrs(m[0]).get("name") == "robots" else m[0], original)
    else:
        public = public.rstrip("/") + "/"
        work = key == "work"
        name = (brand_en or brand) if work else brand
        path = work_path(item) if work else ROUTES.get(key, "names/")
        url = urljoin(public, path)
        if work:
            label, description = work_copy(item, source)
            flavour = "demo" if item.get("format") == "product" else "concept"
            title = f"{item['name']} — {label} {flavour}"
            image = urljoin(public, "room/social/" + quote(item["variant"], safe="-._~") + ".jpg")
            alt = f"{item['name']} — {label}"
            width, height = 960, 504
        else:
            title, description = _shell_copy(key, items, brand)
            image = urljoin(public, share_image)
            alt = f"{brand} — галерея сайтов и веб-приложений"
            width, height = 1200, 630
        page_title = f"{title} | {name}"
        locale, language = ("en_GB", "en") if work else ("ru_RU", "ru")
        metadata = {
            "description": description,
            "robots": "noindex,follow" if key == "names" else "max-image-preview:large",
            "twitter:card": "summary_large_image",
            "twitter:title": page_title,
            "twitter:description": description,
            "twitter:image": image,
            "twitter:image:alt": alt,
        }
        graph = {
            "og:type": "website", "og:site_name": name, "og:locale": locale,
            "og:url": url, "og:title": page_title, "og:description": description,
            "og:image": image, "og:image:type": "image/jpeg",
            "og:image:width": str(width), "og:image:height": str(height), "og:image:alt": alt,
        }
        esc = html.escape
        tags = [f"<title>{esc(page_title)}</title>", f'<link rel="canonical" href="{esc(url)}">']
        for attr, pairs in [("name", metadata), ("property", graph)]:
            tags.extend(f'<meta {attr}="{k}" content="{esc(v)}">' for k, v in pairs.items())
        if key != "names":
            collection = key in ("gallery", "products", "landings")
            schema = {
                "@context": "https://schema.org", "@type": "CollectionPage" if collection else "WebPage",
                "@id": url, "url": url, "name": title, "description": description, "inLanguage": language,
                "primaryImageOfPage": {"@type": "ImageObject", "url": image, "width": width, "height": height},
            }
            if collection:
                schema["mainEntity"] = {
                    "@type": "ItemList", "numberOfItems": len(items),
                    "itemListElement": [
                        {"@type": "ListItem", "position": pos, "name": entry["name"], "url": urljoin(public, work_path(entry))}
                        for pos, entry in enumerate(items, 1)
                    ],
                }
            if work:
                parent = ROUTES["products" if item.get("format") == "product" else "landings"]
                schema["isPartOf"] = {"@type": "CollectionPage", "@id": urljoin(public, parent)}
                schema["mainEntity"] = {"@type": "CreativeWork", "name": item["name"], "genre": label, "image": image}
            payload = json.dumps(schema, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
            tags.append('<script type="application/ld+json">' + payload + "</script>")
        markup = "\n".join(tags)
        clean = _HEAD_TAG.sub(_drop_search_tag, original)
    block = "<!-- gallery-search -->\n" + markup + "\n<!-- /gallery-search -->"
    charset = re.search(r"<meta\b[^>]*\bcharset\s*=[^>]*>", clean, re.I)
    at = charset.end() if charset else 0
    return source[:head.start(2)] + clean[:at] + block + clean[at:] + source[head.end(2):]


def sitemap_xml(items, public):
    public = public.rstrip("/") + "/"
    paths = list(ROUTES.values()) + [work_path(item) for item in items]
    if len(paths) != len(set(paths)):
        raise ValueError("Duplicate canonical route in the gallery catalogue")
    urls = "\n".join(f"  <url><loc>{html.escape(urljoin(public, path))}</loc></url>" for path in paths)
    return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + "\n</urlset>\n"


def write_work_cards(items, docs):
    """Crop the actual opening from each selected live desktop capture for social previews."""
    docs = Path(docs)
    folder = docs / "room/social"
    folder.mkdir(parents=True, exist_ok=True)
    for item in items:
        variant = item["variant"]
        src = docs / "wall" / f"{variant}-{item['state']}.webp"
        dest = folder / f"{variant}.jpg"
        # JPEG COM contains the source hash and crop specification. Ordinary builds
        # of already captured works do not require Pillow or re-encode the gallery.
        stamp = b"gallery-share-960x504-top-v1/" + hashlib.sha256(src.read_bytes()).hexdigest().encode("ascii")
        if dest.is_file():
            with dest.open("rb") as existing:
                if stamp in existing.read(1536):
                    continue
        from PIL import Image, ImageOps
        with Image.open(src) as original:
            cover = ImageOps.fit(original.convert("RGB"), (960, 504), method=Image.Resampling.LANCZOS, centering=(0.5, 0.0))
        with tempfile.NamedTemporaryFile(dir=folder, suffix=".jpg", delete=False) as tmp:
            temp = Path(tmp.name)
        try:
            cover.save(temp, "JPEG", quality=84, optimize=True, progressive=True, comment=stamp)
            os.chmod(temp, 0o644)
            temp.replace(dest)
        finally:
            temp.unlink(missing_ok=True)
