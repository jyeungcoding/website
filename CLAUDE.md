# CLAUDE.md: context for Claude sessions

Read this first in every session. Before finishing, update the **Session log** and **Open TODOs**. If Justin expressed a new preference, also update the **Style guide**, and record anything left for later in the **Refactor backlog**. This file is the single source of context: a fresh session should be able to build a new page in the house style from this file and the shared files alone.

> **This repository is public.** Everything in it, including this file and every commit message, is visible to anyone. Only write things here that could appear on the website itself. Personal context, career plans, CV details that aren't on the site, and anything else private must stay in the chat, never in the repo.

> **The whole site is unlisted (Justin's decision, 2026-12-01).** Every page, including the About me page at `/`, must carry `<meta name="robots" content="noindex, nofollow">` so search engines don't list it; people reach pages only through links Justin shares. There is no `sitemap.xml`. `robots.txt` deliberately still allows crawling, because a search engine has to read a page to see its `noindex` tag (blocking it could leave pages listed). Every new page, including redirects and the `/events/` page, follows this rule.

## What this is
Justin's personal site at https://yeungjustin.com, served by GitHub Pages from the `main` branch. Justin wants to write no code. Claude does every edit from start to finish and explains things in plain language.

- **Pages:** `/` (`index.html`, the **About me** page), `/events/` (a searchable, filterable list of events), `404.html`, the unlisted trip page `/events/morzine2027/`, the unlisted New Year’s Eve page `/events/nye2026/`, the standard event page `/events/e/?id=ID`, and `/events/verify/` (where the link in a sign-in email lands). `/morzine2027/` is only a redirect to the trip page (see below). `/hkdec26/` is a standalone, temporary availability page for a group of friends (see below), not linked from anywhere.
- **Content source:** Justin's CV, which is not in the repo. Ask him for the latest version when updating. LinkedIn: https://www.linkedin.com/in/yeungjustin.

## Private architecture document
- The site's full design, including the new **events platform** (event text and RSVPs served from a private Google Sheet through Apps Script, with guest sign-in by email), is in a private file, `site-architecture.md`, in the **Events** folder of Justin's Google Drive. The same folder holds the **Events database** Sheet and `apps-script.gs`, the master copy of the new script's code. None of these is ever copied into this repo.
- **Read it before working on events, RSVPs, sign-in, or the Apps Script,** or whenever more context is needed. Its first section shows build progress and what to do next; its reply shapes and error messages are what the pages must follow. Use the Google Drive connector if the session has one (search Drive for `site-architecture.md`); otherwise ask Justin to paste the relevant section.
- **Sensitive design details live only there:** the Sheet's layout, the script's requests and checks, and the sign-in and security set-up. Here, describe them only in general terms.
- **Who maintains the Sheet:** Claude maintains the event content (events, their text, and RSVP questions) when Justin asks; Justin maintains the guest list and invitations; the script records sign-ins and RSVPs.
- **Guest data stays out of the repo.** A session may read or edit the Sheet when a task needs it, but never copies names, emails, numbers, codes, or RSVPs into files, commits, or screenshots. Test pages with made-up sample data.
- When a change affects the design, update that file too (upload the new version to the Events folder and bin the old one, or tell Justin exactly what to change), add a line to its version history, and keep it and this file consistent. Changes to the script go into `apps-script.gs` in Drive; Justin pastes them into the Sheet's Apps Script and deploys a new version.
- **Status (2026-12-03):** live. A dedicated Google account owns the Events folder, the Sheet, and the script, and sends the sign-in emails (its address is private: never put it in the repo). The script is deployed, and its web app address is the `API` constant in `events/guest.js` (the address is public by design; the script's checks protect the data). The Events list, the standard page, sign-in, and the Morzine page all run on it. Build progress and next steps are in the architecture document's first section.

## Style guide (living)
Justin's preferences, gathered over time. When he states a new preference or corrects something, add or update a line here (only things fit for a public file) and apply it from then on. Newer entries win over older ones.
- **Positioning:** present work experience from an investor's perspective, e.g. underwriting, the investment case, LBO inputs, value creation, downside protection, and sponsors.
- **Writing:** concise, first person, British English, UK dates ("Apr 2025"), £, **Oxford comma** ("X, Y, and Z"), and an **en dash (–) for ranges and separators, never an em dash (—)**.
- **Descriptions:** short bullet lists (`<ul class="points">`), never paragraphs. Prose only for intros. Deal and project cards show titles only.
- **Visual:** "Editorial": ivory and navy, brass accent, generous whitespace, and hairline rules. Formal serif headings (Source Serif 4) with Inter for body text; no other fonts on the main pages. Understated: no gradients, drop shadows, or animation beyond subtle hover and colour transitions.
- **Naming:** the home page is "About me", not a CV. Call it that in labels, previews and docs.
- **Layout:** every page uses the same total width (`--max`, matching the site bar and footer); intro text on single-column pages is capped at a readable line length. On the home page, a sticky left profile column with a wide content column beside it. Justin prefers this to a top header.
- **Navigation (two layers):** the **site bar** at the top lists pages only (About me, Events, and LinkedIn). It is identical on every page and underlines the current page. **Section links** within a page (`.section-nav`) are separate. On the CV page they sit in the left column under the role, in the line-and-label style, highlighting the section in view. On screens 900px wide and below they become a strip pinned under the header that scrolls sideways. The site bar collapses into the ☰ menu only below 560px.
- **One navigation system across the whole site (Justin, 2026-12-01).** Every page (except the standalone `/hkdec26/`, which by Justin's choice has no site bar and no links to or from the site), including sub-pages with their own design (e.g. the trip page), uses the shared site bar unchanged at the top, and `.section-nav` for links to its own sections: the vertical list in a side column, or the `.section-nav.strip` variant pinned under the site bar on pages without one. No page-specific top bars or menus. When the navigation changes, change it on every page in the same commit.
- **Components:** a page's main call to action in its section strip is a gold pill (`<a class="section-cta">`, e.g. RSVP on the trip page); small uppercase tracked labels (`.card-k`, `.deal-meta`) above serif titles; a brass hairline under section headings; cards with thin borders that turn brass on hover.
- **Footer:** minimal and the same on every page: the copyright line, with any photo credits in small print beneath it. LinkedIn only on About me.
- **Theme:** dark mode follows the visitor's device setting. No theme toggle.
- **Editing:** respect Justin's own wording; fix only grammar and consistency, and tell him what changed.

## Working principles: reuse and structure
The site will grow into several connected pages, so keep one shared system rather than page-by-page copies.
- **One source of truth for each thing.** Colours, fonts, spacing, and sizes live once as tokens in `styles.css` `:root`. Shared components (nav, footer, section headings, cards, deal cards, `.points` lists, buttons) are defined once in `styles.css` and reused by class name on every page. Shared behaviour lives once in `script.js`.
- **Where new CSS goes.** If a component could be reused on another page, write it generically (e.g. `.card`, not `.skiing-card`) in `styles.css`. If it is genuinely unique to one page, put it in that page's own file next to it (`name/page.css`, and `name/page.js` for script), never inline. A page's own file must not redefine tokens or copy shared styles; if it needs a new token (e.g. a third font), add the token to `:root` in `styles.css`.
- **Reuse before you add.** Before writing new CSS, check whether an existing class or token already does the job, or can with a small modifier class.
- **No page-specific copies.** No inline `style=""`, no `<style>` or `<script>` blocks in pages, no duplicated token values, and no hard-coded colours outside `:root` (a page file may name its own colours once as page tokens at its top). Avoid `!important`; the only exception is the reduced-motion rule in `styles.css`.
- **Keep `styles.css` organised** in this order, each under a `/* ===== Name ===== */` heading: tokens and dark mode, base, layout, shared components, page-specific sections, responsive, print. If it grows large, it may be split into a few files (e.g. `base.css`, `components.css`), all still plain CSS linked from every page with the same `?v=` tag.
- **Shared HTML stays identical.** The `<head>` boilerplate, nav, and footer are copied verbatim between pages (there is no build step to include them). When one changes, change it on every page in the same commit.
- **Remove what's unused.** When a page or section is removed, remove its CSS and JS too.
- **Conflicts with these principles: ask, don't silently fix.** When a session touches a page or file that doesn't follow this file's current best practice, tell Justin what's inconsistent and ask whether to refactor it now, later, or leave it. Keep the requested change separate from any refactor, and prove a refactor changes nothing visible with before and after screenshots. Record anything left for later in the **Refactor backlog**.

## Refactor backlog
Known places that don't follow the principles above. Ask Justin before tackling any of them.
- `.section-nav.strip` repeats a few declarations from the phone version of `.section-nav` (inside the 900px media query). They could share one rule, but that means restructuring the About me page's section links; prove no visible change if doing it.
- `.unit` (the location line under each role, e.g. "London") declares `font-size: 13px`, but `.entry p` overrides it, so it shows at 15px. Either delete the unused 13px or make it apply. Making it apply would be a visible change, so ask Justin first.

## Stack and files
- Plain static HTML and CSS, plus a little JavaScript. **No framework, no build step, and no npm dependencies in the repo.**
- `styles.css`: tokens, dark mode (a single `prefers-color-scheme: dark` block), and all shared styles.
- `script.js`: the ☰ menu, marking the current page in the site bar (`aria-current="page"`, matched by URL, so the nav HTML can stay identical on every page; a page inside a section, e.g. `/events/morzine2027/`, marks that section's link), highlighting the section in view in `.section-nav` (the last section when scrolled to the bottom), and the footer year. The site still works without it.
- `events/guest.js` and `events/guest.css`: the shared guest system for every events page (see Events pages below).
- `events/trip.css`: the shared design of trip-style event pages (Morzine 2027 and New Year’s Eve 2026): the header with its pass card and spots ring, numbered section headings, the photo timeline, cost and resource cards, and the navy RSVP panel with its restyled sign-in and RSVP parts. Loaded after `guest.css` and before the page's own `page.css`. A new trip-style page loads it too and adds only its header image and anything unique in its own `page.css`.
- `index.html`: the About me page (About, Experience, Education, and Hobbies), marked with `<!-- ===== NAME ===== -->` comments.
  - To add a role, copy an `<article class="entry">` block (newest first).
  - Deals and projects use `<div class="deal">` with a `.deal-meta` title; add a `.points` list underneath only if Justin wants a description.
- **Site bar:** the header between `<!-- NAV START -->` and `<!-- NAV END -->` must be identical on every page (`index.html`, `404.html`, `events/index.html`, `events/morzine2027/index.html`, `events/nye2026/index.html`, `events/e/index.html`, and `events/verify/index.html`). Redirect pages (e.g. `morzine2027/index.html`) and the standalone `hkdec26/index.html` don't have it. Its page links are root-relative and end in `/` (e.g. `/events/`), which is what the current-page matching expects. Don't hard-code the current page in the HTML.
- **Footer:** between `<!-- FOOTER START -->` and `<!-- FOOTER END -->`, the same on every page with the site bar: `© year Justin Yeung`, then, only if the page shows photos that need credit, a small `.footer-credits` line under it. The LinkedIn link appears in the footer on About me only. The trip page uses it too, with all its photo credits in the `.footer-credits` line.
- **Section links:** on the About me page, `<nav class="section-nav">` inside `.profile`, with links like `#experience`. On phones, `.profile` uses `display: contents` so the strip can stay pinned down the whole page. Other pages reuse `.section-nav` for their own sections; pages without a side column use `<nav class="section-nav strip" aria-label="On this page">` right after the site bar. `styles.css` sets the scroll offset for strip pages, so headings land just below the strip.
- Use root-relative paths (`/styles.css`). To test locally, run `python3 -m http.server`.
- **Never delete or edit `CNAME`.** Keep `.nojekyll`.

### Standalone page `/hkdec26/` (HK Christmas and New Year availability)
- A temporary page where a group of friends tick the lunches and dinners they're free for in Hong Kong over Christmas and New Year (Hong Kong time; currently 14 Dec 2026 – 10 Jan 2027). Justin's choice: **no site bar, nothing links to it, and it links to nothing**. It still carries `noindex, nofollow`, `no-referrer`, the standard footer, link-preview tags with its own banner (`hkdec26/og.jpg`), and loads `styles.css` and `script.js` for tokens and the footer year.
- **Separate from the events platform:** its own private Google Sheet and Apps Script, in their own Drive folder (details in the architecture document's HK Dec 26 section). No guest list or sign-in: everyone uses **one shared private link** with a key (`?k=`), which the page saves in the browser and removes from the address bar. The key is never written in the repo. Anyone with the link can add themselves and edit any row.
- `hkdec26/page.js` holds its own `API` constant, the script's web app address (public by design; the key protects the data). If the script can't be reached, the page shows "Temporarily unavailable". `tools/check_events.py` allows the script address there as well as in `events/guest.js`.
- **Design:** option A from the drafts, a grid of people × meals (L and D under each date) that scrolls sideways on every screen with names pinned on the left. Ticks are navy rounded squares (gold in dark mode); the row being edited has light brass shading with one brass border round the whole row; a Free row counts each meal, shaded gold, and tapping a count lists who's free. ★ marks public holidays; today is highlighted. Hovering over L or D shows "Lunch" or "Dinner". The link preview reads "Lunch and dinner availability", with no dates.
- Its own styles and script are `hkdec26/page.css` and `hkdec26/page.js`, each with its own `?v=` tag. Test it by stubbing the script in Playwright with made-up names (swap the `API` line as the file loads).
- **Dates are set in the Sheet, not the code:** the HK Sheet's Settings tab holds the start date, end date, and public holidays (★). The script (version 3) sends them with every reply, adds any missing meal columns to the Sheet in date order (keeping columns outside the range, so narrowing and widening again loses no ticks), and finds columns by their headers. The page draws whatever range it's sent, and its date label follows. To change the dates, edit Settings; nothing in the repo changes. The link-preview banner and description deliberately carry no dates (Justin's choice), so they never need updating; only the HTML fallback label above the heading, shown until the first reply arrives, says "14 Dec – 10 Jan".
- **Older script versions:** the page still works if an older script is deployed (version 1: fixed 21 Dec – 10 Jan; version 2: fixed 14 Dec – 10 Jan), and version 3 still serves older cached pages.
- When the trip is over, delete `hkdec26/` and its exception in `tools/check_events.py` (ask Justin first).

### Adding a sub-page
1. Create `name/index.html`, which gives the URL `/name/`.
2. Copy the `<head>`, the nav, and the footer from `404.html`.
3. Wrap the content in `<main id="main" class="page">` and build it from existing classes in `styles.css`. Put new reusable components in `styles.css`, and anything unique to the page in `name/page.css` (see Working principles).
4. Give it `<meta name="robots" content="noindex, nofollow">` (every page is unlisted; see below). Add it to the nav on every page only if Justin wants it linked. There is no sitemap.
5. If it matches a hobby, the Hobbies card can link to it.
6. Give it link-preview tags (see Link previews below).

### Link previews (WhatsApp and others)
- Every shareable page carries the same block of tags, marked `<!-- Link previews ... -->` in the `<head>`: `og:type`, `og:site_name`, `og:title`, `og:description`, `og:url` (the page's full address), `og:image` with its width, height, type and alt text, and `twitter:card` set to `summary_large_image`.
- The site-wide banner is `img/og.jpg`: 1200×630 JPEG, about 40 KB. It is navy with gold, showing "About me", "Justin Yeung" in Source Serif 4, a gold rule, "Bain & Company, Private Equity Group · London", "yeungjustin.com", and a "JY" mark. To change it, rebuild it at 1200×630 in the same style, keep it under about 300 KB, and keep important content away from the edges.
- `og:image` must be a full `https://yeungjustin.com/...` address, with a `?v=` number that is bumped whenever the banner changes, so WhatsApp fetches the new image. A page with its own banner (like the trip page) uses its own image.
- WhatsApp caches a link's preview, so changes may not show on links that have already been shared.

### Events pages: shared guest system
- **Sheet = text and links; repo = design and photos.** Event cards and all event text come from the private events database (a Google Sheet) through the script. Anything guest-only is never written in the repo's HTML: it only reaches the page for a signed-in, invited guest. Hiding something on screen is not protection.
- **`events/guest.js`** (shared by every events page, through `window.Guest`): the `API` address and every call to the script; the browser key in `localStorage` (`yj-key`, one site-wide key); reading a personal invite link's `?g=CODE` and removing it from the address bar; the sign-in panel (email, 6-digit code, and a check every 3 seconds so the emailed link works from any device); **invite-link-only mode** (a switch in the Sheet's Settings, currently on since Dec 2026: email sign-in is off, opening a personal invite link signs that device in, and the sign-in panel instead asks visitors to open their link; the email code stays so it can be switched back on); "Not you? Sign out"; text from the Sheet (inserted as text only; `[words](https://…)` becomes a link with `rel="noopener noreferrer"`, `**words**` becomes bold); the RSVP form (yes, yes with a named plus one, or no, plus the event's own questions), and a combined form for linked events (`rsvpAll`: one Yes / Yes, plus one / No per event, one plus-one name, notes, and button, saving a separate RSVP per event); **RSVPs that survive the page closing** (each is sent with `keepalive` and kept in `localStorage` as `yj-pending` until the script answers; the next visit to any events page checks the Sheet and sends it again unless the Sheet already has it or a newer reply; while sending, the button says "Sending…" with "Please keep this page open", then "Saved ✓", and closing the page asks the guest to wait); who's going (each guest's name in a shaded bubble, then their plus one's name alone in an outlined bubble, with no "(Sam’s guest)" label, per Justin, 2026-12-07); and a saved copy of each page's last reply, shown at once while fresh data loads.
- **`events/guest.css`:** styles for those shared parts, built on the tokens in `styles.css`. A page with its own design restyles them inside its own sections in its `page.css` (the trip page does this for its navy RSVP panel), using the `g-` class names.
- **Temporarily unavailable:** if `API` is empty or the script can't be reached or fails, pages show "Temporarily unavailable" instead of sign-in and RSVPs; the Events list shows its saved copy if it has one. Custom pages may keep their *public* text in the HTML as a fallback (the trip page does), which the Sheet's copy replaces when it loads.
- **What visitors see:** not signed in, the public text and a sign-in panel (in invite-link-only mode, a note to open their personal invite link); signed in but not invited, the public text with no RSVP section; invited, everything for invited guests and the RSVP form; going, also who's going and answer totals. Unknown email: "Sorry, we don't recognise that email."
- **Every RSVP on every events page must survive the page closing (Justin, 2026-12-07).** Guests often tap Send and close the page straight away. Any page, current or new, that saves an RSVP (or anything else a guest submits to the script) must do it through `guest.js` (`Guest.rsvp`, `Guest.rsvpAll`, or its internal `sendRsvp`), never with its own `fetch` or `Guest.call('rsvp')`. That gives it all three parts of the mechanism: (1) the request is sent with `keepalive`, so the browser finishes sending it after the page closes; (2) a backup copy stays in `localStorage` (`yj-pending`) until the script answers, and the next visit to any events page checks the Sheet and resends it unless the Sheet already has it or a newer reply; (3) while sending, the button says "Sending…" with "Please keep this page open", then "Saved ✓", and closing the page asks the guest to wait. A new kind of guest submission gets the same treatment, added to `guest.js` so every page shares it. Test it with the script stubbed: a submit followed by closing the page, and a leftover `yj-pending` entry being resent (or skipped) on the next visit.
- **Every events page** carries `<meta name="referrer" content="no-referrer">` and loads `guest.css` and `guest.js` with the same `?v=` tag. `python3 tools/check_events.py` checks this, plus thumbnails, that the script address appears only in `guest.js`, and that no page links a personal `?g=` address.
- **Testing:** the sandbox can reach the script, but never sign in or RSVP as a real guest. For screenshots, stub the script's replies in Playwright (`page.route`) with made-up names, in the shapes listed in the architecture document. The test backend used for this build replaced the `API` line in `guest.js` on the fly; Justin tests the real sign-in with a test person.

### Events list `/events/`
- Cards are built by `events/page.js` from the script's `events` reply: listed events for everyone, plus unlisted ones a signed-in guest is invited to, earliest first. Each shows a thumbnail, a type and date label, a title, a one-line description, and, for a signed-in guest, a "You're invited" or "You're going" badge. Grey placeholder cards show until the list arrives. Its own styles are in `events/page.css`.
- Above the filters: "Invited to something? Sign in" (opens the sign-in panel; in invite-link-only mode, "Invited to something? Open your personal invite link to see it here."), or "Signed in as NAME · Not you? Sign out".
- **Filters:** search, then All / Upcoming / Past (default Upcoming) to the left of the type chips (built from the events' types). There's no Invited filter (removed at Justin's request); the badges stay. Filters are saved in the address (e.g. `/events/?when=past&type=holiday&q=ski`), with defaults left out (`when=all` is saved because All isn't the default).
- **Thumbnails:** 800×500 JPEG at `events/img/ID.jpg` (when one changes, bump `THUMBS_V` in `events/page.js` so browsers fetch the new image); events without one use `events/img/default.jpg` (navy with a brass rule). Credit any photo that isn't Justin's in the footer's `.footer-credits` line.
- **To add an event:** Claude adds its rows to the Sheet (Events, Details, and Questions; see the architecture document). That's all for a standard page. Optionally add a thumbnail, or build a custom page at `events/ID/` and set the event's `page` in the Sheet.

### Standard event page `/events/e/?id=ID`
- One template for every event without its own page (`events/e/index.html`, `page.css`, `page.js`). It shows the title, a kicker (type, dates, and place), the greeting and intro, the thumbnail, a facts list, and then any of Itinerary, Costs, Logistics, Resources, Notes, and RSVP that have rows in the Sheet; the rest, and their strip links, stay hidden.
- Its link preview is the generic site banner ("You're invited"), since previews can't read text from the Sheet.

### Sign-in link page `/events/verify/`
- The link in the sign-in email opens `/events/verify/?t=TOKEN`. The page approves the request, and the page that asked for the email signs itself in within a few seconds. If that request started in the same browser, this page finishes the sign-in and links back.

### Unlisted page `/events/morzine2027/`
- A ski-trip page for a group of friends, listed on the Events page and carrying `noindex`. It's a custom page: its own design, with its text from the Sheet.
- It has its own design, so the two-font rule doesn't apply (it uses Source Serif 4, Inter, and DM Mono). It uses the shared site bar, a `.section-nav.strip` (Trip details, Itinerary, Resources, and RSVP last as a gold `.section-cta`), the standard footer, `script.js`, and `guest.js`.
- **Where the text comes from:** `page.js` builds the header and facts, the flight, stay, and cost cards, the itinerary days, the resources, the RSVP notes, and the deadlines from the Sheet's Details rows, in the page's existing design. The public header, facts, and resources are also written in the HTML as a fallback. The photos stay in the repo; the itinerary photos are matched to the days in order (`PHOTOS` in `page.js`).
- **Greeting and top button:** the greeting bubble ("Hi Sam, you’re invited to the Alps.") shows only to signed-in, invited guests (Justin, 2026-12-07); other visitors see no greeting. The standard event page does the same. The gold button in the top card always says "RSVP now →" (or "You’re in ✓" / "Join the waitlist →") and leads to the RSVP section, where the sign-in panel appears when needed. On short laptop screens, the hero keeps at least about 40px above the greeting bubble.
- **What visitors see:** not signed in, the top card (dates, ski days, annual leave, the countdown, and a spots ring saying "Limited spots", or "Full"), Resources, and a sign-in panel in the RSVP section. Signed in and invited: also Trip details, the Itinerary, the cost estimate, the spots count, and the RSVP form (ski level is question 1 in the Sheet). Going: also the ski-level bar and who's going. Signed in but not invited: no RSVP section.
- **Guests from the old page:** a guest whose personal code was saved on their device by the old version of the page (`morzine2027-invite` in `localStorage`) is taken through the invite sign-in with it; it's removed once they're signed in.
- Its shared design is in `events/trip.css`; its own styles (the header photo, the flight and stay cards, and the ski-level bar) are in `events/morzine2027/page.css`, and its script in `events/morzine2027/page.js`, each with its own `?v=` tag.
- Its `.card` reuses the shared one with rounder corners and no padding. `page.css` cancels the shared `h2` underline and section spacing, because the page has its own heading style. Keep the photo credits in its footer for any photo that stays.
- **Old address:** the page used to be at `/morzine2027/`, and personal links were sent out with that address. `morzine2027/index.html` is a redirect page that must stay: `morzine2027/redirect.js` sends visitors to `/events/morzine2027/`, keeping `?g=CODE` and any `#section`, and a `<noscript>` refresh covers browsers with scripts off. It keeps the link-preview tags so links already shared still preview correctly. Don't delete it.

### Unlisted page `/events/nye2026/` (New Year’s Eve 2026, Hong Kong)
- Fireworks from a yacht in Causeway Bay Typhoon Shelter, then a table at a club in Lan Kwai Fong. A custom page in the trip-page design: it loads `events/trip.css` and then its own `events/nye2026/page.css` and `page.js` (each with its own `?v=` tag). Same site bar, `.section-nav.strip` (The night, Getting there, Good to know, Resources, and RSVP as a gold `.section-cta`), and standard footer with photo and video credits.
- **Two events in the Sheet, one page:** `nye2026` (the boat) and `nye2026-club` (the club), each with its own guests, plus-one ticks, spots, and RSVP, and both with `page` set to `/events/nye2026/`. The page asks the script for both and merges their rows. The club's RSVPs can open later: while its status is closed, invited guests see "Club RSVPs open soon" (text from its `Opens` row). To open them, set the club event's status to open. The Events list shows the two as one card (an event whose page is another event's custom page merges into that event's card).
- **Header:** a looping, muted fireworks video, Justin's own footage from the typhoon shelter, zoomed in and slowed slightly, with a cross-fade so the loop has no jump: `img/hero.mp4` (16:9, fireworks in the upper half so they clear the pass card), a squarer `hero-sm.mp4` (4:3) on screens 900px and narrower that fills only the band above the card and fades out at its foot, and a still `hero.jpg` for devices set to reduce motion. The fireworks photo in the timeline is from the same footage. The Events-list thumbnail (`events/img/nye2026.jpg`) and the link-preview banner are from the same footage. The pass card has a **double ring**: the boat outside (gold), the club inside (navy; light in dark mode), each showing spots left, "Open" (no capacity), "Soon" (RSVPs not open), or "Full"; visitors who aren't invited see "Limited spots".
- **The night:** itinerary groups in the Sheet are 24-hour times (e.g. `21:55`), shown as "9:55pm" and sorted through midnight. Photos matched by the group's first-row label in `page.js` (`MEDIA`): Meet (the steps down to the ferries), Boat (the yachts), Fireworks (midnight, from Justin's footage), Transfer (the neon Lan Kwai Fong sign, from Commons), and Club (Upper's entrance, from its Instagram, credited in the footer). A group with only a heading row shows no bullets.
- **Getting there:** a card per `maps` row (invited guests only): an embedded Google map and Google Maps and Apple Maps buttons. The row's value is either `lat,lng` or an address. The locations stay out of the HTML. Each place's `maps` rows share a group (e.g. `pier`); rows in that group with no value are directions (nearest MTR exit and so on), listed under its map. Below the maps, "Pier location": two videos of the walk, at night and by day (`walk-night.mp4`, `walk-day.mp4`), which play only when tapped.
- **Good to know:** the dress code (public, from the `dress` row; the temperature note is its value) and, for invited guests, a costs card (the club's estimate; any other cost rows are listed under it). On desktop the two cards are the same height.
- **RSVP:** a spots bar for each part (a block per spot up to 16, otherwise one bar), who's going on the boat and at the club, and **one form** (`Guest.rsvpAll`) with a Yes / Yes, plus one / No line for each part the guest is invited to (plus ones chosen per part, one name box), one notes box, and one Send RSVP button that saves the boat and club RSVPs separately. Once answered it shows a summary ("See you on the boat and at the club, Sam!") with a line per part and "Change your reply". While the club is closed its line reads the `Opens` text. If one part fails to save, the page says which.

## Workflow for each change
1. Work on `main`. Justin has authorised pushing directly to `main` (no PRs).
2. Validate every page with `npx --yes html-validate@8.24.0 "*.html" "*/index.html" "*/*/index.html"`, and run `python3 tools/check_events.py`. Both must pass.
3. Serve the site locally and check every affected page (including `404.html` and `/events/morzine2027/` when shared files change) in Playwright:
   - Sizes: desktop (1440px), tablet (iPad Mini), and phones (iPhone 13 and a 320px width).
   - Both light and dark mode.
   - No horizontal scroll and no console errors, and the mobile menu works.
   - Send Justin screenshots of any visual change.
4. **Bump `?v=` version tags** for any CSS or JS file that changed:
   - `styles.css` or `script.js`: on every page that loads it.
   - A page's own `page.css` or `page.js`: on that page.
   - Browsers cache these files for about 10 minutes, so without a new tag the new HTML loads with the old CSS.
5. Commit with a short, neutral message, then push to `main`. Pushing deploys the site.
6. Confirm the "pages build and deployment" run for that commit succeeded (`gh api "repos/jyeungcoding/website/actions/runs?per_page=1"`), and report the result.
7. Update the Session log and Open TODOs in this file. Keep entries limited to what's on the site.

## Working alongside other sessions
Several Claude sessions may work on the site at once (e.g. one per page), all pushing to `main`. Follow this so they don't overwrite each other.

**Before and during work**
- **Start from the latest `main`:** `git fetch origin main` and fast-forward before making any change, then re-read this file, since another session may have changed the rules.
- **Stay in your lane.** Change only the files your task needs. A page's own folder (e.g. `events/morzine2027/`) belongs to the session working on that page.
- **Shared files are hotspots:** `styles.css`, `script.js`, the nav and footer in every page, and this file. Keep edits to them small and additive (add a token or a component; don't reorder, reformat, or rename existing ones unless that is the task). Tell Justin when your task needs a shared change that affects other pages.
- **Commit and push in small steps,** soon after each change passes its checks, so others pick it up quickly. Don't leave work unpushed at the end of a session.

**Pushing and conflicts**
1. Before pushing, `git fetch origin main`. If `main` has moved, rebase your own commits onto it (`git rebase origin/main`). Never merge `origin/main` into your work, never force-push `main`, and never rewrite commits that are already on `main`.
2. If the rebase hits a conflict, resolve it so **both** sessions' changes survive:
   - **Different parts of a file:** keep both.
   - **`?v=` version tags:** use a new tag later than both (e.g. today's date with the next suffix), applied to every page.
   - **Session log and Open TODOs:** keep every entry from both sides, in date order. Tick a TODO only if one side completed it.
   - **Rules, Style guide, or Refactor backlog:** keep both, unless they contradict. Then the newer instruction from Justin wins; if that's unclear, ask him.
   - **The same lines changed in different ways** (same content, style, or token): don't guess. Keep the other session's version, re-apply yours on top only if it clearly still fits, and otherwise ask Justin which he wants.
   - **A file you rely on was deleted or moved:** follow the new structure and adapt your change to it.
3. After resolving, **re-run the checks** (validation and the Playwright screenshots for every affected page), since the combined result hasn't been tested, then push. If the push is rejected again, repeat from step 1.
4. Tell Justin what conflicted and how it was resolved.

**Squashing history** (as on the dates in the History note) rewrites `main` and breaks every other session's work in progress. Only do it when Justin asks and confirms no other session has unpushed work.

## Content and privacy rules
- LinkedIn is the only contact link. Never publish personal contact details, immigration status, internal performance information, or anything Justin hasn't explicitly provided.
- Describe deals only by deal type, sector, and size band. Never name clients.
- Don't invent facts.

## Checks
- There is no CI and no scheduled check, by Justin's choice. Claude runs the checks in steps 2, 3, and 6 above.
- This sandbox can't reach yeungjustin.com, so ask Justin to confirm anything about the live site.

## Open TODOs
- [x] Build out `/events/`.
- [x] Events platform: the Sheet and the script's code (kept in Drive, not this repo).
- [x] Justin: deploy the new script from the dedicated account and share its web app address.
- [x] Justin: turn on the daily clean-up.
- [ ] Justin: add WhatsApp numbers in People (emails fill in at first sign-in).
- [x] Justin: copy across any RSVPs made on the old trip page after 3 Dec 2026, 14:45 (done: up to date).
- [ ] Justin: retire the old RSVP Sheet and its script in his personal account.
- [x] Events platform, repo side: shared guest script and sign-in, Events list from the Sheet, standard event page, Morzine switch-over, and a rewritten `tools/check_events.py`.
- [x] Justin: set up the `/hkdec26/` script and send Claude the web app address (set in `hkdec26/page.js`).
- [x] Justin: set the `/hkdec26/` deployment to Execute as Me, Who has access Anyone (checked: it now answers visitors).
- [ ] Justin: paste version 3 of `hkdec26-apps-script.gs` into the HK Sheet's Apps Script and deploy it as a new version of the same deployment (until then `/hkdec26/` shows 21 Dec – 10 Jan).
- [ ] Justin: share the `/hkdec26/` private link (from the script's `setup` log) in the group chat.
- [ ] After the HK trip (Jan 2027): ask Justin whether to remove `/hkdec26/`, its Sheet, and its script.
- [ ] Justin: paste the updated `apps-script.gs` (11 Dec 2026: several plus ones, no-waitlist events) into the Events Sheet's Apps Script and deploy a new version.
- [ ] Justin: invite NYE guests in the Sheet (to the boat, the club, or both; tick plus ones per event). The club's RSVPs are open (10 spots) since 6 Dec 2026.
- [ ] Justin: once the club's final cost and capacity are known, ask Claude to update the cost, the club bullet, and the RSVP intro (they say "final cost and capacity to follow") and the club's capacity in the Sheet.
- [ ] Possible sub-pages: hobbies.
- [ ] Optional: a headshot and a downloadable CV PDF.
- [ ] Once HTTPS is live for yeungjustin.com, tick "Enforce HTTPS" in Settings → Pages.

## Session log
- 2026-11-29: Built the site: Editorial design, sticky nav with mobile menu, dark mode that follows the device, and the Experience, Education, and Hobbies sections. Added cache-busting version tags.
- 2026-11-29 to 2026-11-30: Added and refined the unlisted `/morzine2027/` trip page with a live RSVP form.
- 2026-11-30: The intro now says "I am interested in digital infrastructure". The five deal cards show titles only. Repo sanitised: the RSVP script moved out of the repo, and history squashed.
- 2026-11-30: `/morzine2027/`: a ski-level bar in the RSVP section (Beginner, Intermediate, and Advanced; counts only). A ski level is required for a yes, including for a plus one. Only guests who have said yes see the bar.
- 2026-12-01: Removed the bullets under the IBM, hackathon, and HKPASS cards and under the Macro Hive and Fountainhead entries. History squashed again.
- 2026-12-01: `/morzine2027/`: a Resources section (also in the top bar) with links to the Morzine and Avoriaz piste maps.
- 2026-12-01: Added the Working principles, Style guide, and Refactor backlog. Refactored `/morzine2027/` to load `styles.css`, with its own `page.css` and `page.js`. Dark-mode `--text` and `--muted` are lighter site-wide, as agreed with Justin.
- 2026-12-01: Added a protocol for several sessions working at once (Working alongside other sessions): small pushes, rebase onto `origin/main`, and rules for resolving conflicts.
- 2026-12-01: Tidy-up with no visible change (all pages pixel-identical before and after): `styles.css` reordered into the prescribed sections, `!important` removed from `.deal-meta`, and this file de-duplicated, with its validation and version-tag steps now covering sub-pages. The README now lists the Morzine page.
- 2026-12-01: Moved the trip page to `/events/morzine2027/` (ready for a future `/events/` page). `/morzine2027/` is now a redirect that keeps each guest's personal code, so links already sent still work.
- 2026-12-01: The whole site is now unlisted: `noindex, nofollow` on every page including the CV, the sitemap removed, and `robots.txt` kept open so search engines can see the tags.
- 2026-12-01: Two-layer navigation: the site bar now lists pages (About me, Events, and LinkedIn) and marks the current one; CV section links moved to the left column, as a pinned strip on phones. Added the `/events/` placeholder. The ☰ menu now appears only below 560px.
- 2026-12-01: Link previews: a site banner (`img/og.jpg`) and full preview tags on the CV and Events pages. Refactor: the trip page's old-address redirect now uses the current stylesheet tag, and the README lists the trip page's new location.
- 2026-12-01: The home page is now called "About me" rather than a CV: banner reads "About me", docs updated.
- 2026-12-01: Built `/events/`: event cards with thumbnails, search, type chips, and All / Upcoming / Past (default All). Morzine 2027 is the first card, as a Holiday. Added `tools/check_events.py` to keep cards and event pages in sync.
- 2026-12-01: `/events/`: filters are now saved in the address so filtered views can be shared, and cards sort newest first.
- 2026-12-01: One standard footer on About me, Events, and 404 (copyright, then any photo credits beneath; LinkedIn on About me only). Event cards no longer have descriptions.
- 2026-12-01: One page width across the site: Events and 404 now use the same width as About me; event cards show three across on desktop, two on tablets, and one on phones.
- 2026-12-01: Unified navigation: the trip page now uses the shared site bar (Events marked as current) and a `.section-nav.strip` for its sections, replacing its own top bar. `script.js` marks a section's link on pages inside it and highlights the last section at the bottom of the page. Recorded the rule that navigation is unified across all pages.
- 2026-12-01: `/events/`: descriptions back on the cards; the intro line under the heading removed; the search box spans the page, and the two filter rows sit side by side on wide screens.
- 2026-12-01: Trip page: the standard footer (photo credits under the copyright), RSVP as a gold pill in the section strip (`.section-cta`), and a shorter public view: without a recognised personal link, trip details, the itinerary, the cost estimate, and the RSVP details are hidden on screen.
- 2026-12-01: Trip page: without a recognised personal link, the spots ring shows "Limited spots" instead of a count.
- 2026-12-01: Trip page: RSVP moved to the last section (after Resources), on the page and in the strip.
- 2026-12-03: Planned an events platform (no site changes yet). Its design is in a private architecture document outside the repo; this file now points to it.
- 2026-12-03: Built the events platform's private side (no site changes): the Events database Sheet, with the Morzine trip's text and guests copied in, and the new script's code, both in Drive. The architecture document now records build progress, the script's replies, and next steps.
- 2026-12-03: Events platform (private side, no site changes): one sign-in per guest at a time, automatic guest IDs and invite codes, invitations and RSVPs in one list with a column per question, and emails collected at first sign-in.
- 2026-12-03: The events platform is live. Moved the backend to a dedicated Google account. Added `events/guest.js` and `events/guest.css` (sign-in by email, the RSVP form, who's going, and a "temporarily unavailable" message), `/events/verify/`, and the standard event page `/events/e/`. The Events list now loads its cards from the Sheet, with a "You're invited" badge and an Invited filter. The Morzine page now takes its text from the Sheet and uses the shared sign-in and RSVP form; it looks the same as before apart from the sign-in panel, "Signed in as… Sign out", and who's going. `tools/check_events.py` was rewritten for the new setup.
- 2026-12-03: About me: removed Sectors from the left column (now Based in and Languages only). This also resolves the short-laptop backlog item; the column now fits a 1280×720 window.
- 2026-12-03: Sign-in fixes: every sign-in heading now says why (e.g. "Sign in to see trip details and RSVP"), and entering the emailed code no longer flashes "That code has expired" before signing in (the background check now pauses while a code is being checked).
- 2026-12-03: Trip page: opening a personal invite link greets the guest by name before they sign in; the top button says "RSVP now →" instead of "Sign in →"; and on short laptop screens there's now at least about 40px above the greeting bubble (unchanged on screens 720px tall or more). The standard event page greets invite-link visitors by name too.
- 2026-12-04: Trip page: the RSVP section no longer mentions a date or booking flights; after a yes it says "I’ll be in touch with more details." (text changed in the Sheet and in `page.js`). Script (in Drive): no more "active" switch for guests: removing someone means deleting their row.
- 2026-12-04: Invite links only: email sign-in is switched off (a setting in the Sheet), and opening a personal invite link signs that device in, on as many devices as needed. Without the link, events pages ask visitors to open it. The email sign-in code stays, so it can be switched back on.
- 2026-12-05: Events pages: opening an invite link on a device that had visited before no longer flashes "open your invite link" or loses the sign-in (a page refresh started before sign-in is now ignored).
- 2026-12-06: Added `/hkdec26/`, a standalone availability grid for Christmas and New Year in Hong Kong (lunch and dinner, 21 Dec – 10 Jan), with no site bar or links, its own private Sheet and script, and one shared private link. Waiting for Justin to deploy the script.
- 2026-12-06: `/hkdec26/`: connected to its script, hovering over L or D shows "Lunch" or "Dinner", and the link preview now says "Lunch and dinner availability".
- 2026-12-06: `/hkdec26/`: tested end to end on the live Sheet (test rows removed); shorter intro ("Tick the lunches and dinners you’re free for (Hong Kong time)."); the grid keeps its column widths when no one has been added; the name menu has its own arrow with more room on the right.
- 2026-12-06: `/hkdec26/` now starts on Mon 14 Dec (banner and preview text updated). The 14–20 Dec squares stay greyed out until version 2 of its script is deployed; existing ticks keep their dates.
- 2026-12-06: `/hkdec26/`: the date range and public holidays now come from a Settings tab in its Sheet (script version 3), so they can change without code; the page draws whatever range it's sent and its date label follows.
- 2026-12-06: `/hkdec26/`: dates removed from the link-preview banner and description.
- 2026-12-06: Added `/events/nye2026/`, the New Year’s Eve page: a fireworks video header, a double spots ring (boat and club), the night's timeline with photos and the pier video, maps with Google Maps and Apple Maps links, the dress code, and separate boat and club RSVPs (club RSVPs can open later). Its text is in the Sheet as two linked events. `guest.js` now supports several RSVP forms on one page, and the Events list merges linked events into one card.
- 2026-12-06: NYE: the boat has 16 spots, and the event is now listed on the Events page. Refactor with no visible change (both pages pixel-identical before and after at every size, in light and dark): the shared trip-page design moved from the Morzine page's stylesheet into `events/trip.css`, used by both pages.
- 2026-12-06: NYE: the header video is now Justin's own fireworks footage from the typhoon shelter, framed so the fireworks show above the pass card (a squarer clip on phones and tablets); the boat photo and link-preview banner use it too. The Events page now credits the NYE thumbnail.
- 2026-12-06: NYE text (in the Sheet): "Hi NAME, you’re invited to celebrate NYE.", a Party kicker, a new intro and Events-list description, no fireworks time in the facts, no full stops in the night's bullets, and labelled meeting point and walking route (the tunnel under Gloucester Road by the World Trade Centre). The Events-list thumbnail is now from Justin's footage too.
- 2026-12-06: `/events/`: cards run earliest to latest, Upcoming is the default, the Invited filter is gone, and Upcoming / Past now sits to the left of the event types.
- 2026-12-06: `/events/`: NYE description is now "Celebrate the new year in Hong Kong." (in the Sheet), and thumbnails carry a version tag so changed images show straight away.
- 2026-12-06: NYE: kicker "Party · Hong Kong"; smaller text in the spots ring; a midnight Fireworks box in the night's timeline; a still of the pier in the first box; and the night and day walk videos moved to Getting there.
- 2026-12-06: NYE: the night's text reworked (Boarding, Party, Countdown, Transit, and Club till sunrise; links to Upper's Instagram), new photos for the pier steps, Lan Kwai Fong, and Upper, directions (nearest MTR exits) under each map, "Pier location" with the night video fixed (it had shown the day clip), a shorter dress code, the club's estimate as the only cost, and equal-height cards in Good to know.
- 2026-12-06: NYE (in the Sheet): club RSVPs open with 10 spots; "final cost and capacity to follow" on the club's cost, bullet, and RSVP intro; the pier directions add the footbridge from Victoria Park; Upper's nearest exit is Central D1.
- 2026-12-06: NYE: the link-preview banner and description now read "Drinks on the water in Causeway Bay, then Lan Kwai Fong till sunrise" (kicker "Party · Hong Kong").
- 2026-12-07: NYE: Upper's website removed from Resources (in the Sheet and the page's fallback).
- 2026-12-07: About me: the line under the name now reads "Bain & Company"; removed the Macro Hive and Fountainhead Partners internships from Experience.
- 2026-12-07: Events pages: the "Hi NAME, you’re invited…" greeting now shows only to signed-in, invited guests, on the trip page, the NYE page, and the standard event page.
- 2026-12-07: NYE: one RSVP form for the boat and the club (a line each, plus ones per part, one button). All events pages: RSVPs now finish sending if the page is closed straight after, an unsent one is sent again on the next visit, and the button shows "Sending…", "Please keep this page open", then "Saved ✓".
- 2026-12-07: CLAUDE.md: recorded that every events page must save RSVPs through `guest.js`, so they survive the page closing.
- 2026-12-07: Events pages: in who's going, plus ones show by name only (outlined bubble), without "(Sam’s guest)".
- 2026-12-11: Events pages: each guest can be allowed any number of plus ones (set per guest in the Sheet). The form asks how many (buttons up to 6, a list above that) and a name for each, limited to the spots left; the NYE form asks the names once and the part with fewer plus ones takes the first names. RSVP questions are asked of the guest and their first plus one only (an event allowing more isn't built for per-person questions). Events can switch off their waitlist in the Sheet (NYE has none): when full, the form shows "Sorry, we’re full!" and no more yeses are taken. Needs the updated script deployed.

> **History note:** `main` was squashed to a single commit on 2026-11-29, 2026-11-30, and 2026-12-01. If a push is rejected because your local history differs, do **not** merge the remote branch, as that would bring the old history back. Instead, re-apply only your own new changes on top of `origin/main` and push.
