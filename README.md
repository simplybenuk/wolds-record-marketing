# Wolds Record Marketing Site

A lightweight, one-page marketing website for **Wolds Record** that is designed for trust, clarity, and beta signups.

## Run locally

Use a simple local server from the repository root:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

If you see a blank or white page, make sure you are opening the local server URL above (not a file preview tool that doesn't render static assets correctly).

## Build legal pages from markdown

Legal page source files live in `legal/privacy.md` and `legal/terms.md`.

Generate branded static HTML pages at `/privacy/index.html` and `/terms/index.html` with:

```bash
npm run build:legal
```

## Browser tests

Playwright runs smoke tests against the static site in headless Chromium, at desktop and mobile (Pixel 7) sizes. It starts its own server on port 4317.

First-time setup:

```bash
npm install
npx playwright install chromium
```

Commands:

- `npm test` runs the tests. On a failure, `npx playwright show-report` opens the report, with a screenshot and trace for each failing test.
- `npm run screenshots` saves full-page screenshots of every page at both sizes to `screenshots/`.

The tests check that each page loads without script errors or broken local files, has no horizontal scroll, and links only to internal pages that exist. They also check that the homepage FAQ items open and that the cookie banner appears on a first visit. Requests that leave localhost are blocked, so test runs send no analytics hits and submit nothing to the founding form endpoint. To test a new page, add its path to `PAGES` in `tests/pages.spec.mjs` and `tests/screenshots.mjs`.

## Deploy to GitHub Pages

1. Push this repository to GitHub.
2. In **Settings → Pages**, set:
   - **Source**: Deploy from a branch
   - **Branch**: `main` (or your default branch)
   - **Folder**: `/ (root)`
3. Save and wait for GitHub Pages to publish.

## Where to edit content and URLs

- Main page copy/structure: `index.html`
- Styling: `styles.css`
- Current fallback image: `assets/product-placeholder.svg`

Search for `TODO: Replace` in `index.html` for:

- domain / canonical URL
- app URL
- knowledge base URL
- privacy URL
- terms URL
- contact email
- pricing details
- screenshot / image paths

## Founding Practitioner capacity

The offer page uses a manual switch because the static site does not track application count. In `founding/index.html`, change `data-founding-full="false"` on the `<body>` element to `data-founding-full="true"` when all 20 places are filled. The full state closes the application form, hides founding-only details, and routes the primary calls to action to the free basic signup. It carries through `utm_source`, `utm_medium`, `utm_campaign`, and `utm_content`.

## Using your provided images

Add your exported image files into `assets/` and update image `src` values in `index.html`.

Suggested filenames (optional):

- `assets/wolds-dashboard.png`
- `assets/wolds-records-illustration.png`
- `assets/wolds-hero-illustration.png`

## IAAT member-benefit page

`/iaat/` is a direct-link page for IAAT members (issue #21). Keep it out of search:

- It carries `<meta name="robots" content="noindex, follow">`. Keep that tag.
- Do not link it from the main navigation or add it to any XML sitemap.
- Do not disallow `/iaat/` in `robots.txt`: crawlers must fetch the page to see `noindex`.

The annual prices on the page (Starter £100, Pro £199) come from Stripe through the app's `/api/billing/prices` endpoint. If the Stripe prices change, update the page. The first-year amounts are 50% of the annual price.
