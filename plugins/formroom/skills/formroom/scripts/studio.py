#!/usr/bin/env python3
"""Ракурс project, board and client-decision workflow. Python 3.9+, standard library."""

import argparse
import base64
import contextlib
import hashlib
import html
import json
import os
from pathlib import Path
import re
import tempfile
import uuid

ASSETS = Path(__file__).resolve().parents[1] / "assets"
AXES = ("opening", "type", "imagery", "navigation", "interaction", "rhythm")
TARGETS = ("general", "layout", "type", "imagery", "interaction")
BRIEF = ("summary", "audience", "action", "style", "facts", "references", "assumptions")
QUESTIONS = {
    "ru": [
        "Кто откроет сайт и что ему нужно — познакомиться с продуктом или начать в нём работу?",
        "С чем человек приходит, какое действие совершает и какой результат увидит?",
        "Какого визуального характера вы хотите? Что точно стоит исключить?",
        "Пришлите 1–3 ссылки или картинки и скажите, что цепляет. Без референсов опишите любимую вещь, место или ощущение.",
        "Какие факты, тексты, фотографии, элементы бренда или ограничения уже есть?",
        "Что важнее всего показать на телефоне и по чему вы узнаете, что дизайн удался?",
    ],
    "en": [
        "Who is this for, and are we introducing a product or designing the service people use?",
        "What does someone start with, what do they do, and what result should they see?",
        "What visual character appeals to you, and what should we avoid?",
        "Share one to three links or images and what you like in each. Without references, describe an object, place or feeling.",
        "Which facts, copy, assets, brand elements or constraints are already fixed?",
        "What must work especially well on a phone, and how will you judge the result?",
    ],
}
MIME = {
    ".webp": "image/webp",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".avif": "image/avif",
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def read(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def encode(value):
    return json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True)


def save(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(
        mode="w", dir=path.parent, delete=False, encoding="utf-8"
    ) as f:
        name = f.name
        try:
            f.write(content)
        except BaseException:
            Path(name).unlink(missing_ok=True)
            raise
    try:
        os.replace(name, path)
    finally:
        Path(name).unlink(missing_ok=True)


@contextlib.contextmanager
def lock(directory):
    directory.mkdir(parents=True, exist_ok=True)
    with (directory / ".formroom.lock").open("a+b") as fp:
        if os.name == "nt":
            import msvcrt

            fp.seek(0, 2)
            if not fp.tell():
                fp.write(b"0")
                fp.flush()
            fp.seek(0)
            msvcrt.locking(fp.fileno(), msvcrt.LK_LOCK, 1)
        else:
            import fcntl

            fcntl.flock(fp, fcntl.LOCK_EX)
        try:
            yield
        finally:
            if os.name == "nt":
                fp.seek(0)
                msvcrt.locking(fp.fileno(), msvcrt.LK_UNLCK, 1)
            else:
                fcntl.flock(fp, fcntl.LOCK_UN)


def nonempty(value):
    return isinstance(value, str) and bool(value.strip())


def asset(filename, parent):
    require(nonempty(filename), "A local preview path is required")
    path = (parent / filename).resolve()
    require(
        path.suffix.lower() in MIME and path.is_file(),
        "Missing or unsupported preview: " + filename,
    )
    raw = path.read_bytes()
    require(0 < len(raw) <= 12 * 1024 * 1024, "Preview must fit in 12 MB: " + filename)
    return "data:" + MIME[path.suffix.lower()] + ";base64," + base64.b64encode(raw).decode("ascii")


def board_data(path, expected_count=3):
    source = read(path)
    require(isinstance(source, dict), "Directions must be a JSON object")
    directions = source.get("directions")
    require(
        isinstance(directions, list) and len(directions) == expected_count,
        f"This project expects {expected_count} design direction(s)",
    )
    captured = set()
    ids = set()
    labels = None
    for d in directions:
        require(isinstance(d, dict), "Invalid direction")
        for field in ("id", "name", "thesis", "display", "body", "buildPrompt", "artPrompt"):
            require(nonempty(d.get(field)), "Missing " + field)
        require(
            re.fullmatch("[a-z0-9-]{1,48}", d["id"]) and d["id"] not in ids,
            "Use unique lowercase direction ids",
        )
        ids.add(d["id"])
        require(
            isinstance(d.get("axes"), dict) and all(nonempty(d["axes"].get(k)) for k in AXES),
            "Describe all six axes",
        )
        colors = d.get("palette")
        require(
            isinstance(colors, list)
            and 3 <= len(colors) <= 6
            and all(
                isinstance(c, dict)
                and nonempty(c.get("name"))
                and re.fullmatch("#[0-9a-fA-F]{6}", str(c.get("hex", "")))
                for c in colors
            ),
            "Supply three to six named hex colours",
        )
        views = d.get("views")
        require(isinstance(views, list) and len(views) >= 2, "Show at least two comparable states")
        require(
            all(isinstance(v, dict) and nonempty(v.get("label")) for v in views), "Name each state"
        )
        these = [v["label"] for v in views]
        require(
            len(set(these)) == len(these) and (labels is None or labels == these),
            "Use the same named states across directions",
        )
        labels = these
        for v in views:
            for device in ("desktop", "mobile"):
                preview = asset(v.get(device), path.parent)
                require(
                    preview not in captured,
                    f"{d['id']} needs its own {device} capture for {v['label']}",
                )
                captured.add(preview)
                v[device] = preview
        require(
            nonempty(d.get("demoHtml")) or nonempty(d.get("demoUrl")),
            "Attach a working demoHtml or HTTPS demoUrl for " + d["id"],
        )
        if d.get("demoHtml"):
            demo = (path.parent / d.pop("demoHtml")).read_text(encoding="utf-8")
            require(len(demo) < 8 * 1024 * 1024, "Use a small self-contained HTML demo")
            d["demoDoc"] = demo
        if d.get("demoUrl"):
            from urllib.parse import urlsplit

            target = urlsplit(d["demoUrl"])
            require(
                target.scheme == "https"
                and target.hostname
                and not target.username
                and not target.password,
                "Demo URL must be an HTTPS page",
            )
    for i, d in enumerate(directions):
        for other in directions[:i]:
            norm = lambda s: " ".join(s.casefold().split())
            changes = {k for k in AXES if norm(d["axes"][k]) != norm(other["axes"][k])}
            require(
                len(changes) >= 4 and {"opening", "interaction"} <= changes,
                "Separate opening, interaction and two additional axes",
            )
    return directions


def make_board(project, directions, folder):
    version = project["version"] + 1
    data = {k: project[k] for k in ("project", "lang", "request", "brief")}
    data.update(version=version, directions=directions)
    fingerprint = hashlib.sha256(encode(data).encode()).hexdigest()
    data["fingerprint"] = fingerprint
    page = (ASSETS / "board.html").read_text(encoding="utf-8")
    page = (
        page.replace("@@LANG@@", data["lang"])
        .replace("@@TITLE@@", html.escape(project["brief"]["summary"]))
        .replace("@@CSS@@", (ASSETS / "board.css").read_text(encoding="utf-8"))
        .replace("@@MARK@@", (ASSETS / "mark.svg").read_text(encoding="utf-8"))
        .replace("@@SCRIPT@@", (ASSETS / "board.js").read_text(encoding="utf-8"))
    )
    embedded = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
    page = page.replace("@@DATA@@", embedded)
    dest = folder / ("v" + str(version))
    outlines = [{k: v for k, v in d.items() if k not in ("views", "demoDoc")} for d in directions]
    for out, full in zip(outlines, directions):
        out["states"] = [v["label"] for v in full["views"]]
    save(dest / "directions.json", encode(outlines))
    save(dest / "moodboard.html", page)
    project.update(version=version, fingerprint=fingerprint, status="review", decision=None)
    return dest / "moodboard.html"


def validate_brief(brief):
    require(isinstance(brief, dict), "Brief must be an object")
    for k in BRIEF[:4]:
        require(nonempty(brief.get(k)), "Brief missing " + k)
    for k in BRIEF[4:]:
        require(
            isinstance(brief.get(k), list) and all(nonempty(v) for v in brief[k]),
            "Use a list of strings for " + k,
        )
    require(
        brief["facts"] or brief["assumptions"],
        "Supply facts or explicitly labelled working assumptions",
    )
    result = {k: brief[k] for k in BRIEF}
    if "surface" in brief:
        require(brief["surface"] in ("landing", "product"), "Use landing or product for surface")
        result["surface"] = brief["surface"]
    if result.get("surface") == "product" or "flow" in brief:
        flow = brief.get("flow")
        require(isinstance(flow, dict) and all(nonempty(flow.get(k)) for k in ("entry", "result")),
                "Describe the workflow entry and observable result")
        if "return" in flow:
            require(nonempty(flow["return"]), "Describe what happens on return")
        result["flow"] = {k: flow[k] for k in ("entry", "result", "return") if k in flow}
    return result


def handle(args):
    folder = args.folder.resolve()
    state_file = folder / "project.json"
    action = args.command
    with lock(folder):
        if action == "start":
            require(not state_file.exists(), "Project already exists. Use status to resume.")
            require(nonempty(args.request), "Provide the actual client request")
            state = {
                "project": str(uuid.uuid4()),
                "lang": args.lang,
                "request": args.request,
                "questions": QUESTIONS[args.lang],
                "directionCount": args.directions,
                "version": 0,
                "status": "interview",
                "decisions": [],
            }
            save(state_file, encode(state))
            return "\n".join(str(i + 1) + ". " + q for i, q in enumerate(state["questions"]))
        require(state_file.exists(), "Start the project first")
        state = read(state_file)
        if action == "status":
            return encode(state)
        if action == "brief":
            brief = validate_brief(read(args.file))
            require(
                state["status"] != "approved" or args.reopen,
                "Reopen only after the client asks to revisit the approved brief",
            )
            if state.get("brief") == brief:
                return "Brief already recorded."
            state.update(brief=brief, status="brief", decision=None, fingerprint=None)
            result = f"Brief recorded. Design directions to prepare: {state.get('directionCount', 3)}."
        elif action == "board":
            require("brief" in state, "Record the interview brief first")
            require(
                state["status"] != "approved" or args.reopen,
                "Reopen the approved design before revising",
            )
            count = args.directions or state.get("directionCount", 3)
            directions = board_data(args.file.resolve(), count)
            result = str(make_board(state, directions, folder))
            state["directionCount"] = count
        elif action in ("feedback", "reply"):
            require(
                state.get("fingerprint") and state["status"] in ("review", "changes", "approved"),
                "Review a current board first",
            )
            dirs = read(folder / ("v" + str(state["version"])) / "directions.json")
            ids = {d["id"] for d in dirs}
            if action == "reply":
                require(nonempty(args.quote), "Quote the actual client decision")
                msg = {
                    "project": state["project"],
                    "fingerprint": state["fingerprint"],
                    "version": args.version,
                    "status": args.decision,
                    "direction": args.direction,
                    "notes": [],
                    "clientQuote": args.quote,
                }
            else:
                msg = read(args.file)
            require(
                isinstance(msg, dict)
                and msg.get("project") == state["project"]
                and msg.get("fingerprint") == state["fingerprint"]
                and msg.get("version") == state["version"],
                "This response belongs to a different project or board version",
            )
            decision = msg.get("status")
            preferred = msg.get("direction")
            notes = msg.get("notes", [])
            require(
                decision in ("changes", "approved") and (preferred is None or preferred in ids),
                "Invalid decision or direction",
            )
            require(
                isinstance(notes, list)
                and all(
                    isinstance(n, dict)
                    and n.get("direction") in ids
                    and n.get("target") in TARGETS
                    and nonempty(n.get("text"))
                    for n in notes
                ),
                "Invalid direction comments",
            )
            require(decision != "approved" or preferred in ids, "Approval must name one direction")
            require(
                decision != "changes" or notes or nonempty(msg.get("clientQuote")),
                "Record what should change",
            )
            if state.get("decision") == msg:
                return "Decision already recorded."
            require(
                state["status"] != "approved",
                "The version is already approved. Reopen with a new board for changes.",
            )
            require(
                state["status"] != "changes" or decision != "approved",
                "Show the revised board before accepting its approval",
            )
            state["decisions"].append(msg)
            state.update(status=decision, decision=msg)
            result = decision + " / v" + str(state["version"])
        else:
            require(
                state.get("status") == "approved",
                "Final build needs explicit approval of the current board",
            )
            msg = state["decision"]
            version = state["version"]
            require(
                msg["version"] == version and msg["fingerprint"] == state["fingerprint"],
                "Approval is stale",
            )
            directions = read(folder / ("v" + str(version)) / "directions.json")
            d = next(x for x in directions if x["id"] == msg["direction"])
            rows = [
                "# " + d["name"],
                "",
                "Approved v" + str(version),
                "",
                state["request"],
                "",
                state["brief"]["summary"],
                "",
                "## Brief",
                "",
                encode(state["brief"]),
                "",
                "## Art direction",
                "",
                d["thesis"],
                "",
                *[k + " — " + d["axes"][k] for k in AXES],
                "",
                "Type — " + d["display"] + " / " + d["body"],
                "Palette — " + ", ".join(c["name"] + " " + c["hex"] for c in d["palette"]),
                "States — " + " / ".join(d["states"]),
                "",
                "## Build prompt",
                "",
                d["buildPrompt"],
                "",
                "## Visual prompt",
                "",
                d["artPrompt"],
                "",
                "## Review history",
                "",
                encode(state["decisions"]),
                "",
            ]
            handoff = "\n".join(rows) + "\n"
            version_folder = folder / f"v{version}"
            save(version_folder / "handoff.md", handoff + "[Visual reference](moodboard.html)\n")
            save(
                folder / "handoff.md", handoff + f"[Visual reference](v{version}/moodboard.html)\n"
            )
            return str(folder / "handoff.md")
        save(state_file, encode(state))
        if action in ("brief", "board") and state.get("status") != "approved":
            (folder / "handoff.md").unlink(missing_ok=True)
        return result


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cmds = cli.add_subparsers(dest="command", required=True)
    for op in ("start", "status", "brief", "board", "feedback", "reply", "handoff"):
        p = cmds.add_parser(op)
        p.add_argument("folder", type=Path)
        if op == "start":
            p.add_argument("--request", required=True)
            p.add_argument("--lang", choices=QUESTIONS, default="en")
        if op in ("start", "board"):
            p.add_argument("--directions", type=int, choices=(1, 2, 3),
                           default=3 if op == "start" else None,
                           help="Number of concepts requested for this brief or revision")
        if op in ("brief", "board", "feedback"):
            p.add_argument("file", type=Path)
        if op in ("brief", "board"):
            p.add_argument("--reopen", action="store_true")
        if op == "reply":
            p.add_argument("--version", type=int, required=True)
            p.add_argument("--decision", choices=["changes", "approved"], required=True)
            p.add_argument("--direction")
            p.add_argument("--quote", required=True)
    try:
        print(handle(cli.parse_args()))
    except (ValueError, TypeError, KeyError, OSError) as exc:
        cli.exit(2, str(exc) + "\n")


if __name__ == "__main__":
    main()
