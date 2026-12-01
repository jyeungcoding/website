#!/usr/bin/env python3
"""Check that the cards on /events/ match the event pages that exist.

Run from the repo root: python3 tools/check_events.py
Every folder events/NAME/ with an index.html needs exactly one card, and every card
must point to a real event page with a valid type, dates, thumbnail and matching title.
"""
import datetime, html.parser, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
EVENTS = ROOT / "events"


class Cards(html.parser.HTMLParser):
    def __init__(self):
        super().__init__()
        self.cards, self.cur, self.in_title = [], None, False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = (a.get("class") or "").split()
        if tag == "a" and "event-card" in classes:
            self.cur = dict(a, title="", img=None)
            self.cards.append(self.cur)
        elif self.cur is not None and tag == "img" and "event-thumb" in classes:
            self.cur["img"] = a.get("src")
        elif self.cur is not None and "card-h" in classes:
            self.in_title = tag

    def handle_endtag(self, tag):
        if tag == self.in_title:
            self.in_title = False
        if tag == "a":
            self.cur = None

    def handle_data(self, data):
        if self.in_title and self.cur is not None:
            self.cur["title"] += data


def page_title(path):
    m = re.search(r"<title>(.*?)</title>", path.read_text(encoding="utf-8"), re.S)
    return m.group(1).strip() if m else ""


def valid_date(s):
    try:
        datetime.date.fromisoformat(s or "")
        return True
    except ValueError:
        return False


def main():
    errors = []
    parser = Cards()
    parser.feed((EVENTS / "index.html").read_text(encoding="utf-8"))
    pages = sorted(p.parent.name for p in EVENTS.glob("*/index.html"))

    linked = {}
    for c in parser.cards:
        href, name = c.get("href", ""), c["title"].strip() or "(untitled)"
        m = re.fullmatch(r"/events/([a-z0-9-]+)/", href)
        if not m:
            errors.append(f"Card '{name}': link must be a plain /events/NAME/ address (no ?g= code), got '{href}'")
            continue
        slug = m.group(1)
        linked[slug] = linked.get(slug, 0) + 1
        page = EVENTS / slug / "index.html"
        if not page.exists():
            errors.append(f"Card '{name}': links to {href}, but that page does not exist")
        elif page_title(page) != c["title"].strip():
            errors.append(f"Card '{name}': title differs from the page's <title> '{page_title(page)}'")
        if not c.get("data-type"):
            errors.append(f"Card '{name}': missing data-type")
        start, end = c.get("data-start"), c.get("data-end", c.get("data-start"))
        if not (valid_date(start) and valid_date(end)) or end < start:
            errors.append(f"Card '{name}': data-start/data-end must be YYYY-MM-DD, end not before start")
        img = c.get("img")
        if not img or not (ROOT / img.lstrip("/")).exists():
            errors.append(f"Card '{name}': thumbnail '{img}' not found")

    for slug in pages:
        if slug not in linked:
            errors.append(f"Page /events/{slug}/ has no card on /events/")
    for slug, n in linked.items():
        if n > 1:
            errors.append(f"/events/{slug}/ has {n} cards; expected one")

    if errors:
        print("Events check failed:")
        for e in errors:
            print("  - " + e)
        sys.exit(1)
    print(f"Events check passed: {len(parser.cards)} card(s), {len(pages)} event page(s).")


if __name__ == "__main__":
    main()
