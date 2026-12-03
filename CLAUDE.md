# CLAUDE.md: context for Claude sessions

Read this first in every session. Before finishing, update the **Session log** and **Open TODOs**. If Justin expressed a new preference, also update the **Style guide**, and record anything left for later in the **Refactor backlog**. This file is the single source of context: a fresh session should be able to build a new page in the house style from this file and the shared files alone.

> **This repository is public.** Everything in it, including this file and every commit message, is visible to anyone. Only write things here that could appear on the website itself. Personal context, career plans, CV details that aren't on the site, and anything else private must stay in the chat, never in the repo.

> **The whole site is unlisted (Justin's decision, 2026-12-01).** Every page, including the About me page at `/`, must carry `<meta name="robots" content="noindex, nofollow">` so search engines don't list it; people reach pages only through links Justin shares. There is no `sitemap.xml`. `robots.txt` deliberately still allows crawling, because a search engine has to read a page to see its `noindex` tag (blocking it could leave pages listed). Every new page, including redirects and the `/events/` page, follows this rule.

## What this is
Justin's personal site at https://yeungjustin.com, served by GitHub Pages from the `main` branch. Justin wants to write no code. Claude does every edit from start to finish and explains things in plain language.

- **Pages:** `/` (`index.html`, the **About me** page), `/events/` (a searchable, filterable list of events), `404.html`, and the unlisted trip page `/events/morzine2027/`. `/morzine2027/` is only a redirect to it (see below).
- **Content source:** Justin's CV, which is not in the repo. Ask him for the latest version when updating. LinkedIn: https://www.linkedin.com/in/yeungjustin.

## Private architecture document
- The site's full design, including the new **events platform** (event text and RSVPs served from a private Google Sheet through Apps Script, with guest sign-in by email), is in a private file, `site-architecture.md`, in the **Events** folder of Justin's Google Drive. The same folder holds the **Events database** Sheet and `apps-script.gs`, the master copy of the new script's code. None of these is ever copied into this repo.
- **Read it before working on events, RSVPs, sign-in, or the Apps Script,** or whenever more context is needed. Its first section shows build progress and what to do next; its reply shapes and error messages are what the pages must follow. Use the Google Drive connector if the session has one (search Drive for `site-architecture.md`); otherwise ask Justin to paste the relevant section.
- **Sensitive design details live only there:** the Sheet's layout, the script's requests and checks, and the sign-in and security set-up. Here, describe them only in general terms.
- **Who maintains the Sheet:** Claude maintains the event content (events, their text, and RSVP questions) when Justin asks; Justin maintains the guest list and invitations; the script records sign-ins and RSVPs.
- **Guest data stays out of the repo.** A session may read or edit the Sheet when a task needs it, but never copies names, emails, numbers, codes, or RSVPs into files, commits, or screenshots. Test pages with made-up sample data.
- When a change affects the design, update that file too (upload the new version to the Events folder and bin the old one, or tell Justin exactly what to change), add a line to its version history, and keep it and this file consistent. Changes to the script go into `apps-script.gs` in Drive; Justin pastes them into the Sheet's Apps Script and deploys a new version.
- **Status (2026-12-03):** the Sheet and the script's code are done, with the Morzine data copied in; the script is not deployed yet. The website still runs on the current setup described below until each page is switched over. Next repo step: the shared guest script (`events/guest.js`) and sign-in, then the Events list, the standard event page, and the Morzine switch-over, which can be separate sessions.

## Style guide (living)
Justin's preferences, gathered over time. When he states a new preference or corrects something, add or update a line here (only things fit for a public file) and apply it from then on. Newer entries win over older ones.
- **Positioning:** present work experience from an investor's perspective, e.g. underwriting, the investment case, LBO inputs, value creation, downside protection, and sponsors.
- **Writing:** concise, first person, British English, UK dates ("Apr 2025"), £, **Oxford comma** ("X, Y, and Z"), and an **en dash (–) for ranges and separators, never an em dash (—)**.
- **Descriptions:** short bullet lists (`<ul class="points">`), never paragraphs. Prose only for intros. Deal and project cards show titles only. The Macro Hive and Fountainhead entries have no bullets.
- **Visual:** "Editorial": ivory and navy, brass accent, generous whitespace, and hairline rules. Formal serif headings (Source Serif 4) with Inter for body text; no other fonts on the main pages. Understated: no gradients, drop shadows, or animation beyond subtle hover and colour transitions.
- **Naming:** the home page is "About me", not a CV. Call it that in labels, previews and docs.
- **Layout:** every page uses the same total width (`--max`, matching the site bar and footer); intro text on single-column pages is capped at a readable line length. On the home page, a sticky left profile column with a wide content column beside it. Justin prefers this to a top header.
- **Navigation (two layers):** the **site bar** at the top lists pages only (About me, Events, and LinkedIn). It is identical on every page and underlines the current page. **Section links** within a page (`.section-nav`) are separate. On the CV page they sit in the left column under the role, in the line-and-label style, highlighting the section in view. On screens 900px wide and below they become a strip pinned under the header that scrolls sideways. The site bar collapses into the ☰ menu only below 560px.
- **One navigation system across the whole site (Justin, 2026-12-01).** Every page, including sub-pages with their own design (e.g. the trip page), uses the shared site bar unchanged at the top, and `.section-nav` for links to its own sections: the vertical list in a side column, or the `.section-nav.strip` variant pinned under the site bar on pages without one. No page-specific top bars or menus. When the navigation changes, change it on every page in the same commit.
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
- On short laptop windows (under about 740px tall), the bottom of the sticky left column (Languages) is hidden until the end of the page. The section links stay visible. A fix could tighten spacing further or make the facts collapsible; ask Justin first.
- `.section-nav.strip` repeats a few declarations from the phone version of `.section-nav` (inside the 900px media query). They could share one rule, but that means restructuring the About me page's section links; prove no visible change if doing it.
- `.unit` (the location line under each role, e.g. "London") declares `font-size: 13px`, but `.entry p` overrides it, so it shows at 15px. Either delete the unused 13px or make it apply. Making it apply would be a visible change, so ask Justin first.

## Stack and files
- Plain static HTML and CSS, plus a little JavaScript. **No framework, no build step, and no npm dependencies in the repo.**
- `styles.css`: tokens, dark mode (a single `prefers-color-scheme: dark` block), and all shared styles.
- `script.js`: the ☰ menu, marking the current page in the site bar (`aria-current="page"`, matched by URL, so the nav HTML can stay identical on every page; a page inside a section, e.g. `/events/morzine2027/`, marks that section's link), highlighting the section in view in `.section-nav` (the last section when scrolled to the bottom), and the footer year. The site still works without it.
- `index.html`: the About me page (About, Experience, Education, and Hobbies), marked with `<!-- ===== NAME ===== -->` comments.
  - To add a role, copy an `<article class="entry">` block (newest first).
  - Deals and projects use `<div class="deal">` with a `.deal-meta` title; add a `.points` list underneath only if Justin wants a description.
- **Site bar:** the header between `<!-- NAV START -->` and `<!-- NAV END -->` must be identical on every page (`index.html`, `404.html`, `events/index.html`, and `events/morzine2027/index.html`). Redirect pages (e.g. `morzine2027/index.html`) don't need it. Its page links are root-relative and end in `/` (e.g. `/events/`), which is what the current-page matching expects. Don't hard-code the current page in the HTML.
- **Footer:** between `<!-- FOOTER START -->` and `<!-- FOOTER END -->`, the same on every page with the site bar: `© year Justin Yeung`, then, only if the page shows photos that need credit, a small `.footer-credits` line under it. The LinkedIn link appears in the footer on About me only. The trip page uses it too, with all its photo credits in the `.footer-credits` line.
- **Section links:** on the About me page, `<nav class="section-nav">` inside `.profile`, with links like `#experience`. On phones, `.profile` uses `display: contents` so the strip can stay pinned down the whole page. Other pages reuse `.section-nav` for their own sections; pages without a side column use `<nav class="section-nav strip" aria-label="On this page">` right after the site bar. `styles.css` sets the scroll offset for strip pages, so headings land just below the strip.
- Use root-relative paths (`/styles.css`). To test locally, run `python3 -m http.server`.
- **Never delete or edit `CNAME`.** Keep `.nojekyll`.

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

### Events page `/events/`
- A grid of event cards (`events/index.html`), each with a thumbnail, a type and date label, a title, and a one-line description (`.event-desc`). The page itself has no intro line under its heading. On wide screens the search box spans the page and the type and when chips sit side by side. Its own styles are in `events/page.css` and its script in `events/page.js`, each with its own `?v=` tag.
- **Filters:** a search box, type chips, and All / Upcoming / Past. The default view is All. `page.js` builds the type chips from the cards' `data-type`, works out past or upcoming from the dates, and sorts newest first (by `data-start`). The filters are saved in the address (e.g. `/events/?type=holiday&when=past&q=ski`), so a filtered view can be shared; the defaults are left out of it. Without JavaScript the filters stay hidden and every card shows.
- **Each card stores its own tags:** `href="/events/NAME/"` (the plain page, never a personal `?g=` link), `data-type` (e.g. `Holiday`), `data-start` and `data-end` (`YYYY-MM-DD`). Its `.card-h` title must equal the event page's `<title>`. The thumbnail is an 800×500 JPEG at `events/img/NAME.jpg`, credited in the footer's `.footer-credits` line if it isn't Justin's own photo.
- **Cards and pages must stay in sync:** every `events/NAME/index.html` needs exactly one card, and every card must point to a real page. `python3 tools/check_events.py` checks this, plus types, dates, thumbnails, and titles. Run it whenever an event page or card is added, renamed, or removed (workflow step 2).
- To add an event: build its page at `events/NAME/`, add a thumbnail, copy a card in `events/index.html`, then run the check.

### Unlisted page `/events/morzine2027/`
- A ski-trip page for a group of friends, listed on the Events page and carrying `noindex`.
- It has its own design, so the two-font rule doesn't apply (it uses Source Serif 4, Inter, and DM Mono). It uses the shared site bar, a `.section-nav.strip` (Trip details, Itinerary, Resources, and RSVP last as a gold `.section-cta`), the standard footer, and `script.js`.
- Its script remembers a guest's personal code on their device (`localStorage`), so a guest who leaves through the site bar and comes back without `?g=` still sees their own invite. A code the RSVP script doesn't recognise is forgotten.
- **Public and guest views (Justin, 2026-12-01):** without a recognised personal link, the page shows only the top card (dates, ski days, annual leave, the countdown, and the spots ring, which says "Limited spots" with no count, or "Full" once the trip is full), Resources, and the RSVP section's "use your personal link" message. RSVP is the last section on the page. Trip details, the itinerary, the cost estimate, and the RSVP details (flight note, spots bar, ski levels, and cancellation dates) carry `data-guest-only hidden`, and their strip links too; `page.js` shows them only once the RSVP script recognises the guest's code. Mark any new guest-only content the same way. **This only hides content on screen:** it is still in the page's HTML and this public repo, so anything genuinely private must not go on the page at all (it would have to come from the RSVP script instead).
- It loads `styles.css` for the shared tokens (including `--mono`, `--accent-soft`, `--navy`, and `--gold`) and base styles.
- Its own styles are in `events/morzine2027/page.css` and its script in `events/morzine2027/page.js`, each with its own `?v=` tag. Colours used only on that page are named once as page tokens at the top of `page.css`.
- Its `.card` reuses the shared one with rounder corners and no padding. `page.css` cancels the shared `h2` underline and section spacing, because the page has its own heading style.
- Keep the photo credits in its footer for any photo that stays.
- **Old address:** the page used to be at `/morzine2027/`, and personal links were sent out with that address. `morzine2027/index.html` is now a redirect page that must stay: `morzine2027/redirect.js` sends visitors to `/events/morzine2027/`, keeping `?g=CODE` and any `#section`, and a `<noscript>` refresh covers browsers with scripts off. It keeps the link-preview tags so links already shared still preview correctly. Don't delete it.
- **RSVPs:**
  - They go to a Google Apps Script web app, whose URL is the `API` constant in `page.js`.
  - **The script's code is not kept in this repo.** It lives in Justin's Apps Script project, so ask him to paste it if it needs changing.
  - After a change, Justin redeploys it as a new version of the same deployment, so the URL stays the same.
  - Personal invite links use `?g=CODE`, and the codes are never stored in the repo.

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
- [ ] Justin: deploy the new script from the Sheet and share its web app address; add WhatsApp numbers (emails fill in at first sign-in).
- [ ] Events platform, repo side: shared guest script and sign-in, Events list from the Sheet, standard event page, Morzine switch-over, and a rewritten `tools/check_events.py` (order and details in the private architecture document).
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

> **History note:** `main` was squashed to a single commit on 2026-11-29, 2026-11-30, and 2026-12-01. If a push is rejected because your local history differs, do **not** merge the remote branch, as that would bring the old history back. Instead, re-apply only your own new changes on top of `origin/main` and push.
