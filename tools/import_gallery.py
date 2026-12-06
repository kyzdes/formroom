#!/usr/bin/env python3
"""Import the selected original pages and source renderings into a distributable site."""

import argparse
import json
import re
import shutil
from collections import Counter
from html import unescape
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
SKILL = ROOT / "plugins/formroom/skills/formroom"


class Story(HTMLParser):
    def __init__(self):
        super().__init__()
        self.capturing = None
        self.captures = {}

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get("id") in ("story-heading", "offer-heading"):
            self.capturing = (tag, attrs["id"])
            self.captures[attrs["id"]] = ""

    def handle_data(self, data):
        if self.capturing:
            self.captures[self.capturing[1]] += data

    def handle_endtag(self, tag):
        if self.capturing and self.capturing[0] == tag:
            self.capturing = None


GROUPS = {
    "objects": "luma p03 p04 p08 p12 p14 p18 p22 p26 p32 p35 p38 p40 p41 p54 p55",
    "spaces": "margem p15 p23 p25 p29 p44 p47",
    "apps": "spool p06 p10 p19 p33 p34 p43 p49 p51",
    "culture": "p07 p11 p24 p28 p37 p57",
    "outdoors": "p16 p17 p27 p30 p31 p39 p50 p52",
    "research": "p01 p02 p05 p09 p36 p46 p48 p53",
}


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    for key in ("library", "build", "selection"):
        ap.add_argument("--" + key, type=Path, required=True)
    args = ap.parse_args()
    lib = args.library
    build = args.build
    series = json.loads((lib / "prompts/prompts.json").read_text())["series"]
    by_id = {s["id"]: s for s in series}
    picks = json.loads(args.selection.read_text())["picks"]
    topics = {
        sid: unescape(label)
        for sid, label in re.findall(
            r'<article\b[^>]+data-series="([^"]+)"[^>]*>.*?<span class="type">([^<]+)</span>',
            (build / "index.html").read_text(),
            re.S,
        )
    }
    group = {sid: g for g, ids in GROUPS.items() for sid in ids.split()}
    for name in ("assets", "previews", "examples"):
        shutil.copytree(build / name, DOCS / name, dirs_exist_ok=True)
    shutil.copyfile(build / "visitor.css", DOCS / "visitor.css")
    chosen = {p["series"]: p for p in picks}
    catalog = []
    finishes = {}
    for item in picks:
        sid, vid, state = item["series"], item["variant"], item["state"]
        s = by_id[sid]
        v = next(v for v in s["variants"] if v["id"] == vid)
        file = DOCS / "examples" / (vid + ".html")
        source = file.read_text()
        parser = Story()
        parser.feed(source)
        finishes[sid] = parser.captures
        for c, _ in s["states"]:
            for device in ("desktop", "mobile"):
                f = vid + "-" + c + "-" + device + ".webp"
                shutil.copy2(lib / "previews" / f, DOCS / "previews" / f)

        def public_payload(match):
            data = json.loads(match[2])
            for k in ("brief", "source_id", "source_positions", "source_links", "filter"):
                data.pop(k, None)
            return (
                match[1]
                + json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace(
                    "<", r"\u003c"
                )
                + match[3]
            )

        source = re.sub(
            r'(<script\b[^>]*id="project-data"[^>]*>)(.*?)(</script>)',
            public_payload,
            source,
            flags=re.S,
        )
        source = source.replace(
            "</head>", '<script defer src="../room/analytics.js"></script></head>', 1
        )
        file.write_text(source, encoding="utf-8")
        catalog.append(
            {
                "id": sid,
                "variant": vid,
                "state": state,
                "states": s["states"],
                "param": s["param"],
                "name": s["name"],
                "type": topics.get(sid, s["category"]),
                "group": group[sid],
                "title": v["title"],
                "color": s.get("palette", ["", "#e5e3dc"])[1],
                "story": parser.captures.get("story-heading", ""),
                "offer": parser.captures.get("offer-heading", ""),
            }
        )
    assert len(catalog) == len(set(v["id"] for v in catalog))
    catalog_path = DOCS / "catalog.json"
    if catalog_path.exists():
        # Returning selections keep the editor's wall order and crop. New work follows.
        previous = json.loads(catalog_path.read_text())
        pending = {item["id"]: item for item in catalog}
        catalog = []
        for old in previous:
            if old.get("format") == "product":
                catalog.append(old)
                continue
            item = pending.pop(old["id"], None)
            if item is not None:
                if "depth" in old:
                    item["depth"] = old["depth"]
                if "previewVersion" in old:
                    item["previewVersion"] = old["previewVersion"]
                catalog.append(item)
        catalog.extend(pending.values())
    write_json(catalog_path, catalog)
    subjects = []
    for s in series:
        dirs = []
        for v in s["variants"]:
            dirs.append(
                {
                    "name": v["title"],
                    "composition": v.get("layout", v["id"].split("-")[-1]),
                    "visualDecision": v.get("caption", ""),
                    "directionPrompt": v.get("direction_en") or v["prompt_en"].split("\n\n")[-1],
                }
            )
        record = {
            "name": s["name"],
            "category": s["category"],
            "product": s.get("description") or s["brief_en"].split(". ")[0] + ".",
            "interaction": s.get(
                "action",
                {
                    "luma": "Try the light",
                    "spool": "Mix and download",
                    "margem": "View project",
                }.get(s["id"], ""),
            ),
            "states": s["states"],
            "directions": dirs,
        }
        if s.get("choices"):
            record["exampleData"] = [
                {"state": c["en"], "facts": c["facts"]} for c in s["choices"][:2]
            ]
        if s["id"] in chosen:
            record["selectedDirection"] = next(
                v["title"] for v in s["variants"] if v["id"] == chosen[s["id"]]["variant"]
            )
            record.update(finishes[s["id"]])
        subjects.append(record)
    write_json(
        SKILL / "references/pattern-library.json",
        {
            "briefs": len(subjects),
            "directions": sum(len(s["directions"]) for s in subjects),
            "published": len(chosen),
            "series": subjects,
        },
    )
    print("Imported", len(catalog), "sites;", Counter(v["group"] for v in catalog))


if __name__ == "__main__":
    main()
