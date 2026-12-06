"""Apply the commissioned story photographs to the corresponding sections on import and rebuild."""

import re


def update_images(series, source):
    if series not in {"p28", "p51", "luma"}:
        return source

    def chapter(match):
        markup = match.group()
        if series == "p51":
            return markup.replace("../assets/originals/p51-1.webp", "../assets/editorial/carving-plate.webp").replace(
                "Lemon roast chicken · Serves four", "Carving the roast at the table"
            )
        if series == "luma":
            return markup.replace("../assets/luma-studio.webp", "../assets/editorial/book-detail.webp").replace(
                "../assets/luma-amber.webp", "../assets/editorial/book-detail.webp"
            )
        changes = [
            ("glass-caustic", "Facet Glass · Refraction", "Amber glass · Caustic study"),
            ("silver-reflection", "Mono Works · Reflection", "Polished metal · Red reflection"),
            ("lace-loop", "Shoelace against orange", "Braided cotton · Loop study"),
            ("green-prism", "Studio colour study", "Green prism · Colour study"),
        ]
        for number, (file, old, new) in enumerate(changes, 1):
            markup = markup.replace(f"../assets/originals/p28-{number}.webp", f"../assets/editorial/{file}.webp").replace(old, new)
        return markup

    source = re.sub(r'<section\b[^>]*\bid="chapter"[^>]*>.*?</section>', chapter, source, count=1, flags=re.DOTALL)
    if series == "p28":
        diagram = ('<figure class="lp-plate light-setup"><div class="light-diagram" aria-label="Lighting setup with blue plinth, glass and reflector" role="img">'
                   '<i aria-hidden="true"></i><span>Blue plinth</span><span>Glass</span><span>Reflector</span></div>'
                   '<figcaption>Facet Glass / Lighting plan from the studio notebook</figcaption></figure>')
        source = re.sub(r'<figure class="lp-plate"><div class="lp-image"><img[^>]*alt="Facet Glass, Amber glass on a blue plinth"[^>]*></div><figcaption>[^<]*</figcaption></figure>', lambda _: diagram, source, count=1)
    return source
