# CLAUDE.md: context for Claude sessions

Read this first in every session, and update the **Session log** and **Open TODOs** before finishing.

> **This repository is public.** Everything in it, including this file and every commit message, is visible to anyone. Only write things here that could appear on the website itself. Personal context, career plans, CV details that aren't on the site, and anything else private must stay in the chat, never in the repo.

## What this is
Justin's personal site, a one-page CV and about-me at https://yeungjustin.com, served by GitHub Pages from the `main` branch. Justin wants to write no code. Claude does every edit from start to finish and explains things in plain language.

## Tone and positioning
- Present experience from an investor's perspective, e.g. underwriting, the investment case, LBO inputs, value creation, downside protection, and sponsors.
- Content comes from Justin's CV, which is not in the repo. Ask him for the latest version when updating. LinkedIn: https://www.linkedin.com/in/yeungjustin.
- Write in British English, with UK dates (e.g. "Apr 2025") and £.
- **Use the Oxford comma** in lists of three or more ("X, Y, and Z").
- **Use an en dash (–) for date ranges and separators, never an em dash (—).**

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
  3. Wrap the page content in `<main id="main" class="page">`.
  4. Add the page to the nav on every page, and to `sitemap.xml`.
  5. If it matches a hobby, the Hobbies card can link to it.
- Use root-relative paths (`/styles.css`). To test locally, run `python3 -m http.server`.
- **Unlisted page `/morzine2027/`:** a ski-trip page for a group of friends. It is deliberately left out of the nav and `sitemap.xml` and carries `noindex`. It has its own self-contained design (inline CSS and JS, Source Serif 4, Inter, and DM Mono), so the shared-nav and two-font rules don't apply to it. Keep the photo credits in its footer for any photo that stays. RSVPs go to a Google Apps Script web app whose URL is the `API` constant in the page script. **The script's code is not kept in this repo**; it lives in Justin's Apps Script project, so ask him to paste it if it needs changing, and after a change he redeploys it as a new version of the same deployment so the URL stays the same. Personal invite links use `?g=CODE`, and the codes are never stored in the repo.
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

> **History note:** `main` was squashed to a single commit on 2026-11-29, 2026-11-30, and 2026-12-01. If a push is rejected because your local history differs, do **not** merge the remote branch, as that would bring the old history back. Instead, re-apply only your own new changes on top of `origin/main` and push.
