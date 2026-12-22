# eglny.com — site source

**Public site:** https://eglny.com · GitHub Pages repo [`cPALSs/eglny`](https://github.com/cPALSs/eglny)

**This folder (`Sites/eglny`) is the canonical source of truth.** Edit here; push from this git repo when ready.

**Style:** [STYLE.md](STYLE.md) — brands (Fund The Festival, Custom Zones), capitalization, buttons vs links, CTA hierarchy.

Unified LNY hub — logotype home, **About** (story + media + blog), **Production** (team + partners), **Visit** (guest guides), **Resources** (season + lion dance groups + archive).

## Pages

| Path | File |
|------|------|
| `/` | `index.html` — home via logotype (no Home nav item) |
| `/about/` | Tết + coalition story (About umbrella) |
| `/team/` | **Team** — roster by supercommittee, open-seat blurbs, interest modals with role copy, apply + FAQ (under **Production**) |
| `/team/roles/` | Redirect → `/team/` (open roles folded into Team) |
| `/production/volunteer/` | **Volunteering** — skills projects, day-of help, and pointer to Team for planning seats (under **Production**) |
| `/production/activity-signups/` | **Activity sign-ups** — participant registrations (Star of Spring Mini-Pageant + flier; Stage programming contact + speak request) (under **Production**) |
| `/production/` | Production hub — Team, Volunteering, Activity sign-ups, Sponsorship, Vendor booths |
| `/attendees/` | **Visit** hub — guest guides for the festival weekend |
| `/activities/` | **Activities** — programming and things to do (Star of Spring Mini-Pageant + flier) (under **Visit**) |
| `/fund-the-festival/` | Interactive sponsor registry (LNY only) — delisted from nav; linked from Sponsorship |
| `/sponsorship/` | Sponsorship — partner pathways (FTF + packet) + 2026 sponsor recognition |
| `/custom-zones/` | Custom Zones — named corners (GLF-style); delisted from nav; linked from Vendor booths |
| `/vendor-booths/` | **Vendor booths** — asks booth type and stage, then shows only that vendor’s fees, dates, and checklist (`vendor-booths/app.js`, data in `data/vendors-booths.json`). Answers live in the URL (e.g. `?stage=apply&type=cooking&permit=no`); `?view=all` shows everything |
| `/rfp/` | Redirect → `/team/` (RFP index retired from public hub) |
| `/rfp/childrens-theater/` | Children’s Theater detail — deep-linked from Team open seat (Village / Maker Spot pages unlisted) |
| `/food/` | **Food menu** — meals / drinks / snacks listing (under **Visit**); `/food-menu/` redirects here |
| `/vendors-list/` | **Vendors** — Round 1 craft merchants and nonprofit tables (under **Visit**); `/vendors-directory/` redirects here |
| `/kids-village/` | **Kids Village** — coming-soon placeholder + feed-the-lion play (under **Visit**) |
| `/attractions/food/` | Legacy attraction page (prefer `/food/`) |
| `/resources/` | Resources hub |
| `/resources/season/` | **Lunar New Year Season** calendar — under **Resources** |
| `/resources/lion-dance/` | Redirect → [littlesaigonsac.town/lists/lion-dance/](https://littlesaigonsac.town/lists/lion-dance/) (LSS Lists roster) |
| `/sponsors/` | Redirect → `/sponsorship/#past-sponsors` |
| `/resources/media/` | Press and festival YouTube embeds — under **About** |
| `/resources/blog/` | **Blog** — SEO-safe planning notes (generated from shared markdown) — under **About** |
| `/build/` | Redirect → `/fund-the-festival/` |
| `/2026/sponsors.html` | Legacy 2026 sponsors page |

Legacy redirects (via `clean-urls.js`): `/team.html` → `/team/`, `/about.html` → `/about/`, `/sponsors.html` → `/sponsorship/`, `/get-involved.html` → `/team/`. `/team/join/` and `/team/roles/` redirect to `/team/`. `/team/skills/` and `/production/small-projects/` redirect to `/production/volunteer/`. `/rfp/` redirects to `/team/`. `/vendors-directory/` → `/vendors-list/`. `/resources/lion-dance/` and `/resources/lion-dance-groups/` redirect to `https://littlesaigonsac.town/lists/lion-dance/`.

## Content

- **`data/site.json`** — recruitment + about copy (see season Marketing [`Open Leadership Roles`](../../../Programs/Lunar%20New%20Year/2027/Marketing/Open%20Leadership%20Roles%20-%20Recruitment%20Copy.md))
- **`data/lny-2027.json`** — Fund The Festival data (from `build_lny_budget.py`)
- **`data/lny-2026-sponsors.json`** — historical 2026 cash-deposit baselines (do not rewrite for planning)
- **`data/lny-2027-sponsors.json`** — Fund The Festival sponsors: confirmed ones by name, everything else as one unnamed total; wired from `festivals.json`
- **`data/season-events.json`** — LNY Season list (from LNY market landscape Sheet)
- **`data/lny-2026-sponsors-display.json`** — public sponsor logos/tiers *(reconcile tiers before launch)*
- **`resources/blog/`** — static blog pages (generated; do not edit HTML by hand)

### Blog

Source markdown lives in [`Operations/Festival Network/shared/content/blog/`](../../../../cPALSs/Operations/Festival%20Network/shared/content/blog/). Rebuild after editing:

```bash
node "Operations/Festival Network/scripts/build-festival-site-blog.mjs" --site eglny
# or both sites:
npm run blog:build --prefix "Festival Network"
```

The refresh script runs this automatically.

Refresh season events from the landscape Sheet:

```bash
node "Operations/Festival Network/scripts/export-eglny-season-events.mjs"
```

## Local preview

```bash
cd Sites/eglny
python3 -m http.server 8765
```

- http://localhost:8765/team/
- http://localhost:8765/team/
- http://localhost:8765/production/volunteer/
- http://localhost:8765/production/activity-signups/
- http://localhost:8765/production/
- http://localhost:8765/attendees/
- http://localhost:8765/activities/
- http://localhost:8765/fund-the-festival/
- http://localhost:8765/sponsorship/
- http://localhost:8765/custom-zones/
- http://localhost:8765/vendors/
- http://localhost:8765/rfp/
- http://localhost:8765/food/
- http://localhost:8765/vendors-list/
- http://localhost:8765/kids-village/
- http://localhost:8765/resources/
- http://localhost:8765/resources/season/
- http://localhost:8765/resources/lion-dance/ (redirects to LSS)
- http://localhost:8765/resources/media/
- http://localhost:8765/resources/blog/

## Refresh generated data

From monorepo root (writes into this folder; does not push):

```bash
./scripts/publish_eglny_site.sh
```

Then commit and push **from this repo** when ready:

```bash
cd Sites/eglny
git add -A && git commit -m "Update site" && git push
```

See [`Sites/README.md`](../../../../cPALSs/Operations/Sites/README.md).

## SEO

Built automatically on refresh (`build-festival-site-seo.mjs` + `build-festival-site-sitemap.mjs`):

- `robots.txt` and `sitemap.xml` at site root
- Canonical, Open Graph, and Twitter meta on all primary pages
- Prerendered static HTML in `<main>` for crawlers (from `data/site.json`)
- Event + Organization JSON-LD on homepage

Optional share image: add `assets/og-default.jpg` (1200×630) — see [`assets/README.md`](assets/README.md).

**Google Search Console** (after property verified + OAuth re-run with webmasters scope):

```bash
node "Operations/Festival Network/scripts/search-console-eglny.mjs" submit-sitemap
node "Operations/Festival Network/scripts/search-console-eglny.mjs" inspect-urls
```

Manual (UI only): URL Inspection → Request indexing for key pages; link GSC to GA4.

## Launch checklist

See [EGLNY Website - Launch Checklist.md](../../../Programs/Lunar%20New%20Year/2027/Marketing/Campaign/EGLNY%20Website%20-%20Launch%20Checklist.md) — Cloudflare DNS cutover, GitHub Pages custom domain, sponsor asset migration.

## Related

- Great Lantern Festival: https://greatlantern.com · [`Sites/greatlantern`](../greatlantern/)
- Festival Season Network: https://festival.cpalss.com
