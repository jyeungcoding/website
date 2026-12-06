#!/usr/bin/env python3
"""Check the events pages are wired up consistently.

Run from the repo root: python3 tools/check_events.py

Event cards and text now come from the events database (a private Google Sheet), so this check
covers what lives in the repo:
  - every events page is unlisted (noindex), hides its address from other sites (no-referrer),
    and loads the shared guest script and styles with the same ?v= tag;
  - every custom event page events/ID/ has a thumbnail events/img/ID.jpg, and the default thumbnail exists;
  - the backend address appears only in events/guest.js, and is empty or an Apps Script web app address;
  - no page carries a personal invite link (?g=) or leftover guest-only markup.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
EVENTS = ROOT / "events"
TEMPLATES = {"e", "verify"}  # shared pages under /events/ that aren't events themselves


def main():
    errors = []
    pages = sorted(EVENTS.glob("**/index.html"))
    tags = {}
    for page in pages:
        rel = page.relative_to(ROOT)
        html = page.read_text(encoding="utf-8")
        if '<meta name="robots" content="noindex, nofollow">' not in html:
            errors.append(f"{rel}: missing the noindex tag")
        if '<meta name="referrer" content="no-referrer">' not in html:
            errors.append(f"{rel}: missing <meta name=\"referrer\" content=\"no-referrer\">")
        for f in ("guest.js", "guest.css"):
            m = re.search(r'/events/' + re.escape(f) + r'\?v=([\w-]+)', html)
            if not m:
                errors.append(f"{rel}: doesn't load /events/{f}")
            else:
                tags.setdefault(f, {})[str(rel)] = m.group(1)
        if re.search(r'href="[^"]*[?&]g=', html):
            errors.append(f"{rel}: links to a personal invite address (?g=)")
        if "data-guest-only" in html:
            errors.append(f"{rel}: has old data-guest-only markup; guest-only text must come from the Sheet")

    for f, by_page in tags.items():
        if len(set(by_page.values())) > 1:
            errors.append(f"/events/{f} is loaded with different ?v= tags: " + ", ".join(f"{p} {v}" for p, v in by_page.items()))

    for folder in sorted(p for p in EVENTS.iterdir() if p.is_dir() and (p / "index.html").exists()):
        if folder.name in TEMPLATES:
            continue
        if not (EVENTS / "img" / f"{folder.name}.jpg").exists():
            errors.append(f"Event page /events/{folder.name}/ has no thumbnail events/img/{folder.name}.jpg")
    if not (EVENTS / "img" / "default.jpg").exists():
        errors.append("events/img/default.jpg (the fallback thumbnail) is missing")

    guest = (EVENTS / "guest.js").read_text(encoding="utf-8")
    m = re.search(r"var API = '([^']*)';", guest)
    if not m:
        errors.append("events/guest.js: can't find the API constant")
    elif m.group(1) and not re.fullmatch(r"https://script\.google\.com/macros/s/[\w-]+/exec", m.group(1)):
        errors.append("events/guest.js: API must be empty or an Apps Script web app address")
    # /hkdec26/ is a separate page with its own Sheet and script, so it may name its own address.
    allowed = {EVENTS / "guest.js", ROOT / "hkdec26" / "page.js"}
    for f in ROOT.rglob("*"):
        if f.suffix in (".js", ".html") and f not in allowed and "script.google.com" in f.read_text(encoding="utf-8", errors="ignore"):
            errors.append(f"{f.relative_to(ROOT)}: the backend address belongs only in events/guest.js")

    if errors:
        print("Events check failed:")
        for e in errors:
            print("  - " + e)
        sys.exit(1)
    print(f"Events check passed: {len(pages)} events page(s); backend address {'set' if m and m.group(1) else 'not set yet'}.")


if __name__ == "__main__":
    main()
