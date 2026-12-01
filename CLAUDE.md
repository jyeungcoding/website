# CLAUDE.md: context for Claude sessions

Read this first in every session. Before finishing, update the **Session log**, **Open TODOs**, and, if Justin expressed a new preference, the **Style guide** and **Refactor backlog**. This file is the single source of context: a fresh session should be able to build a new page in the house style from this file and the shared files alone.

> **This repository is public.** Everything in it, including this file and every commit message, is visible to anyone. Only write things here that could appear on the website itself. Personal context, career plans, CV details that aren't on the site, and anything else private must stay in the chat, never in the repo.

## What this is
Justin's personal site, a one-page CV and about-me at https://yeungjustin.com, served by GitHub Pages from the `main` branch. Justin wants to write no code. Claude does every edit from start to finish and explains things in plain language.

## Tone and positioning
- Present experience from an investor's perspective, e.g. underwriting, the investment case, LBO inputs, value creation, downside protection, and sponsors.
- Content comes from Justin's CV, which is not in the repo. Ask him for the latest version when updating. LinkedIn: https://www.linkedin.com/in/yeungjustin.
- Write in British English, with UK dates (e.g. "Apr 2025") and £.
- **Use the Oxford comma** in lists of three or more ("X, Y, and Z").
- **Use an en dash (–) for date ranges and separators, never an em dash (—).**

## Working principles: reuse and structure
The site will grow into several connected pages, so keep one shared system rather than page-by-page copies.
- **One source of truth for each thing.** Colours, fonts, spacing, and sizes live once as tokens in `styles.css` `:root`. Components (nav, footer, section headings, cards, `.points` lists, buttons) are defined once in `styles.css` and reused by class name on every page. Behaviour lives once in `script.js`.
- **Sub-pages may have their own design, but never their own copy of shared styling.** A sub-page can add its own layout and components (e.g. a hero or a ticket card), but it must load `styles.css` and use its tokens (colours, fonts) and base styles rather than re-declaring them. The goal: changing a colour or font in `:root` changes it on every page at once. A sub-page's own CSS goes in its own file next to it (e.g. `name/page.css`, with a `?v=` tag), not inline, and should only contain what's unique to that page. If it needs a token the shared file lacks (e.g. a third font), add the token to `:root` in `styles.css`.
- **Reuse before you add.** Before writing new CSS, check whether an existing class or token already does the job, or can with a small modifier class. Only add a new component when nothing fits, and then write it generically (e.g. `.card`, not `.skiing-card`) so other pages can use it.
- **No page-specific copies.** No inline `style=""`, no `<style>` or `<script>` blocks in pages, no duplicated token values, and no hard-coded colours outside `:root`. Avoid `!important`.
- **Keep `styles.css` organised** in this order, each under a `/* ===== Name ===== */` heading: tokens and dark mode, base, layout, shared components, page-specific sections, responsive. If it grows large, it may be split into a few files (e.g. `base.css`, `components.css`), all still plain CSS linked from every page with the same `?v=` tag.
- **Shared HTML stays identical.** The `<head>` boilerplate, nav, and footer are copied verbatim between pages (there is no build step to include them). When one changes, change it on every page in the same commit.
- **Remove what's unused.** When a page or section is removed, remove its CSS and JS too.
- **Conflicts with these principles: ask, don't silently fix.** When a session touches a page or file that doesn't follow this file's current best practice (including newer entries in the Style guide), tell Justin what's inconsistent and ask whether to refactor it now, later, or leave it. Keep the requested change separate from any refactor. Record anything left for later in the **Refactor backlog**.

## Style guide (living)
Justin's preferences, gathered over time. When he states a new preference or corrects something, add or update a line here (only things fit for a public file) and apply it from then on. Newer entries win over older ones.
- **Writing:** concise, first person, British English, UK dates ("Apr 2025"), £, Oxford comma, en dash (–) never em dash (—). Investor framing for work content. Short bullets over paragraphs; prose only for intros.
- **Visual:** Editorial: ivory and navy, brass accent, generous whitespace, hairline rules, formal serif headings (Source Serif 4) with Inter body. The current design is understated: no gradients, drop shadows, or animation beyond subtle hover and colour transitions.
- **Components:** small uppercase tracked labels (`.card-k`, `.deal-meta`) above serif titles; brass hairline under section headings; cards with thin borders that turn brass on hover.
- **Editing:** respect Justin's own wording; fix only grammar and consistency, and tell him what changed.

## Refactor backlog
Known places that don't follow the principles above. Ask Justin before tackling any of them.
- None at the moment.

## Stack and constraints
- Plain static HTML, CSS and a small `script.js`. **No framework, no build step, and no npm dependencies in the repo.**
- Design is "Editorial": ivory and navy with brass accents. Use only two fonts, both from Google Fonts: **Source Serif 4** for the name, headings, intro and numbers, and **Inter** for everything else. Keep the fonts formal.
- Layout: a sticky left profile column (300px wide, with the name, "Bain & Company, Private Equity Group", and facts for Based in, Sectors and Languages) beside a wide content column (`.layout`, max 1240px). Justin prefers this to a top header. Below 900px the columns stack.
- `styles.css` holds the design tokens under `:root`. Dark mode follows the device setting only, through a single `prefers-color-scheme: dark` block. **No theme toggle.**
- `script.js` handles the mobile menu, highlighting the current section in the nav, and the footer year. The site still works without it.
- Descriptions are bullet lists (`<ul class="points">`), not paragraphs, and are kept short. Only the About intro is prose. All deal and project cards show titles only, and the Macro Hive and Fountainhead entries have no bullets. Justin sometimes edits text directly; respect his wording and only fix grammar or consistency, telling him what changed.
- `index.html` holds all the content: About, Experience, Education and Hobbies, marked with `<!-- ===== NAME ===== -->` comments.
  - To add a role, copy an `<article class="entry">` block (newest first).
  - Deals and projects use `<div class="deal">` with a `.deal-meta` line and a `.points` list.
- **Navigation:** the header between `<!-- NAV START -->` and `<!-- NAV END -->` must be identical on every page (currently `index.html` and `404.html`). Its links are root-relative (`/#about`).
- **Adding a sub-page:**
  1. Create `name/index.html`, which gives the URL `/name/`.
  2. Copy the `<head>`, the nav and the footer from `404.html`.
  3. Wrap the page content in `<main id="main" class="page">`, and build it from existing classes in `styles.css` (see Working principles). Add any genuinely new component to `styles.css`, not the page.
  4. Add the page to the nav on every page, and to `sitemap.xml`.
  5. If it matches a hobby, the Hobbies card can link to it.
- Use root-relative paths (`/styles.css`). To test locally, run `python3 -m http.server`.
- **Unlisted page `/morzine2027/`:** a ski-trip page for a group of friends. It is deliberately left out of the nav and `sitemap.xml` and carries `noindex`. It has its own design (Source Serif 4, Inter, and DM Mono), so the shared-nav and two-font rules don't apply to it. It loads `styles.css` for the shared tokens (including `--mono`, `--accent-soft`, `--navy`, and `--gold`) and base styles; its own styles are in `morzine2027/page.css` (colours used only on that page are named once at the top as page tokens) and its script is in `morzine2027/page.js`, each with a `?v=` tag. Its `.card` reuses the shared one with rounder corners and no padding, and `page.css` neutralises the shared `h2` underline and section spacing because the page has its own heading style. Keep the photo credits in its footer for any photo that stays. RSVPs go to a Google Apps Script web app whose URL is the `API` constant in the page script. **The script's code is not kept in this repo**; it lives in Justin's Apps Script project, so ask him to paste it if it needs changing, and after a change he redeploys it as a new version of the same deployment so the URL stays the same. Personal invite links use `?g=CODE`, and the codes are never stored in the repo.
- **Never delete or edit `CNAME`.** Keep `.nojekyll`.

## Workflow for each change
1. Work on `main`. Justin has authorised pushing directly to `main` (no PRs).
2. Validate the HTML with `npx --yes html-validate@8.24.0 "*.html"`. It must pass.
3. Serve the site locally and check it in Playwright:
   - Sizes: desktop (1440px), tablet (iPad Mini), and phones (iPhone 13 and a 320px width).
   - Both light and dark mode.
   - No horizontal scroll and no console errors, and the mobile menu works.
   - Send Justin screenshots of any visual change.
4. If `styles.css` or `script.js` changed, **bump the `?v=` version tag** on their links in every page. Browsers cache these files for about 10 minutes, and without a new tag the new HTML loads with the old CSS.
5. Commit with a short, neutral message, then push to `main`. Pushing deploys the site.
6. Confirm the "pages build and deployment" run for that commit succeeded, and report the result.
7. Update the Session log and Open TODOs in this file. Keep entries limited to what's on the site.

## Working alongside other sessions
Several Claude sessions may work on the site at once (e.g. one per page), all pushing to `main`. Follow this so they don't overwrite each other.

**Before and during work**
- **Start from the latest `main`:** `git fetch origin main` and fast-forward before making any change, then re-read this file, since another session may have changed the rules.
- **Stay in your lane.** Change only the files your task needs. A page's own folder (e.g. `morzine2027/`) belongs to the session working on that page.
- **Shared files are hotspots:** `styles.css`, `script.js`, the nav and footer in every page, `sitemap.xml`, and this file. Keep edits to them small and additive (add a token or a component; don't reorder, reformat, or rename existing ones unless that is the task). Tell Justin when your task needs a shared change that affects other pages.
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

## Content rules
- Keep it concise and in the first person.
- LinkedIn is the only contact link. Never publish personal contact details, immigration status, internal performance information, or anything Justin hasn't explicitly provided.
- Describe deals only by deal type, sector and size band. Never name clients.
- Don't invent facts.

## Checks
- There is no CI and no scheduled check, by Justin's choice. Claude runs the checks in steps 2, 3 and 6 above.
- This sandbox can't reach yeungjustin.com, so ask Justin to confirm anything about the live site.

## Open TODOs
- [ ] Possible sub-pages: hobbies and events.
- [ ] Optional: a headshot, an Open Graph preview image (`og:image`), and a downloadable CV PDF.
- [ ] Once HTTPS is live for yeungjustin.com, tick "Enforce HTTPS" in Settings → Pages.

## Session log
- 2026-11-29: Built the site: Editorial design, sticky nav with mobile menu, dark mode that follows the device, and the Experience, Education and Hobbies sections. Added cache-busting version tags.
- 2026-11-29 to 2026-11-30: Added and refined the unlisted `/morzine2027/` trip page with a live RSVP form.
- 2026-11-30: The intro now says "I am interested in digital infrastructure". The five deal cards show titles only. The repo was sanitised again: the RSVP script was moved out of the repo, and the history was squashed to one commit.
- 2026-12-01: Removed the bullets under the IBM, hackathon, and HKPASS cards and under the Macro Hive and Fountainhead entries. History squashed again.
- 2026-11-30: `/morzine2027/`: the RSVP section shows a ski-level bar (Beginner, Intermediate, and Advanced; counts only, in shades of the page's gold). A ski level is required for a yes, including for a plus one. Only guests who have said yes see the bar.
- 2026-12-01: `/morzine2027/`: a Resources section at the bottom (also in the top bar) with links to the Morzine and Avoriaz piste maps.
- 2026-12-01: Housekeeping: added Working principles (reuse, one source of truth, ask before refactoring), a living Style guide, and a Refactor backlog to this file. Sub-pages may have their own design but must share tokens and base styles.
- 2026-12-01: Refactored `/morzine2027/` to load `styles.css` and moved its styles and script to `page.css` and `page.js`, with no visible change (checked with before and after screenshots in every state, size, and theme). Dark-mode `--text` and `--muted` are now lighter site-wide, the only visible change, as agreed with Justin.
- 2026-12-01: Added a protocol for several sessions working at once (Working alongside other sessions): small pushes, rebase onto `origin/main`, and rules for resolving conflicts.

> **History note:** `main` was squashed to a single commit on 2026-11-29, 2026-11-30, and 2026-12-01. If a push is rejected because your local history differs, do **not** merge the remote branch, as that would bring the old history back. Instead, re-apply only your own new changes on top of `origin/main` and push.
