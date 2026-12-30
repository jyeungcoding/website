# yeungjustin.com

This is my personal site: an About me page, plus events. Claude edits it for me from start to finish. This page explains how it works so I can find my way around if I need to.

## How it works

- **No build step, no framework.** The site is plain HTML, CSS and a little JavaScript. Whatever is in the `main` branch is what's live.
- **Hosting:** GitHub Pages serves the `main` branch for free.
- **Domain:** `yeungjustin.com`. The `CNAME` file tells GitHub Pages to use this domain. **Don't delete or rename it**, or the domain stops working. DNS is set up at my domain registrar, which points the domain at GitHub.
- **Deploying:** Claude pushes straight to `main`, and the change goes live within a minute or two. There's no pull request step.

## Files

| File | What it is |
|---|---|
| `index.html` | The home page: about, experience, education, hobbies |
| `styles.css` | The shared look for every page. Colours and fonts are at the top under `:root`, with dark mode just below. Dark mode follows the visitor's device setting |
| `script.js` | Mobile menu, marking the current page, and highlighting the current section in the nav |
| `404.html` | The "page not found" page |
| `events/` | The Events page (`yeungjustin.com/events/`): event cards loaded from my private events Sheet, with search and filters, its own `page.css` and `page.js`, and card thumbnails in `img/` |
| `events/guest.js`, `events/guest.css` | Shared by every events page: talks to the events Sheet (through a Google Apps Script), guest sign-in with personal invite links (email sign-in can be switched back on), the RSVP form, and who's going. If the script is down, pages say "temporarily unavailable" |
| `events/e/` | The standard event page (`yeungjustin.com/events/e/?id=ID`), filled in from the Sheet. Any event without its own page uses it |
| `events/verify/` | Where the link in a sign-in email lands |
| `events/trip.css` | The shared design of trip-style event pages (Morzine 2027 and New Year’s Eve 2026) |
| `events/morzine2027/` | The unlisted ski-trip page (`yeungjustin.com/events/morzine2027/`): its own design, with its text from the Sheet. `index.html`, its own `page.css` and `page.js`, and its photos in `img/` |
| `events/nye2026/` | The unlisted New Year’s Eve 2026 page (`yeungjustin.com/events/nye2026/`), in the trip-page design, with its text from the Sheet and its photos and videos in `img/` |
| `tools/check_events.py` | A check that the events pages are wired up consistently (shared files, thumbnails, privacy tags) |
| `morzine2027/` | Forwards the trip page's old address (and guests' personal links) to the new one. Keep it |
| `hkdec26/` | A temporary, standalone page (`yeungjustin.com/hkdec26/`) where friends tick which lunches and dinners they're free for in Hong Kong over Christmas and New Year. Not linked from the site; it has its own private Sheet and script, and opens only with the shared private link |
| `img/og.jpg` | The banner shown when a link to the site is shared (WhatsApp, LinkedIn, etc.) |
| `.htmlvalidate.json` | Settings for the HTML check Claude runs before each push |
| `favicon.svg` | The browser-tab icon |
| `CNAME` | The custom domain. Leave it alone |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |
| `robots.txt` | Lets crawlers read pages so they see each page's `noindex` tag (the whole site is unlisted) |
| `CLAUDE.md` | Context and rules for Claude sessions |

## How I make changes

1. Open a Claude Code session on this repo and describe the change, e.g. *"Add my new job at X starting March 2027"*.
2. Claude edits the files, checks them (valid HTML, desktop and phone layout), and pushes to `main`.
3. The site updates. Claude shows me a screenshot of visual changes.

## Checks

There are no automatic checks. Before every push, Claude checks that the HTML is valid and the layout works on desktop and phone. GitHub's own **pages build and deployment** run shows whether each publish succeeded. You can see it at https://github.com/jyeungcoding/website/actions.

## Adding pages

New pages (e.g. hobbies or events) go in their own folder, like `skiing/index.html`, which becomes `yeungjustin.com/skiing/`. Just ask Claude to "add a page about X". It knows to copy the navigation bar and footer onto the new page, and to add it to the menu only if I want it linked.

## Key things to remember

- **Renew the domain** every year at the registrar. Turn on auto-renew. An expired domain is the most likely way this site goes down.
- **Enforce HTTPS:** keep it ticked under repo **Settings → Pages**.
- **Privacy:** this repo and the site are both public. LinkedIn is the only contact link, and nothing private belongs in any file or commit message.
- **Confidentiality:** deals are described only by type, sector and size. No client names.
- **Undo:** every change is a commit, so any version can be restored. Ask Claude to "revert the last change".
