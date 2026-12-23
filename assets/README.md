# Site assets

## Brand (`brand/`)

2027 EGLNY mark and washes for the public site:

| File | Use |
|------|-----|
| `eglny-symbol.png` | Nav mark, circle-cropped (144×144 from `EGLNY 2027 Symbol - High contrast - Square crop.png`; 4× the 36px display size for retina) |
| `eglny-logotype.svg` | Nav wordmark (tight viewBox). Dark fill `#fcf6de`; light theme solid brand red (`--accent`) through the letters |
| `eglny-logo-square.png` | Earlier square lockup |
| `eglny-tet-long-wordmark-cream.svg` | Home hero lettering, behind the lions. Cream (`#fcf6de`), tight-viewBox copy of `Graphics/EGLNY Tet - Long Wordmark.svg` |
| `eglny-logo.png` | Full lockup (optional) |
| `amber-lua-wash.jpg` | Fill for the home date/place/admission type (Amber Lua; ~927×1200 JPEG ≈62 KB) |

Logotype art uses **Colo Pro** + **Hemgjord Lettering** baked into the PNG. Do **not** ship those as webfonts. Live UI copy uses Metropolis only.

Source masters: `Programs/Lunar New Year/2027/Marketing Assets/` (`EGLNY 2027 Symbol - High contrast - Square crop.png` for nav, `EGLNY 2027 Symbol - Square.png`, `2027 LNY Logotype.svg`, `EGLNY 2027 Logo*.png`, `Background by Amber Lua.png`, `Golden Goat 01.png`).

## Fonts (`fonts/`)

Self-hosted **Metropolis** (Chris Simpson; Unlicense) as woff2 — Regular, RegularItalic, Medium, SemiBold, Bold, BoldItalic. Declared via `@font-face` in `../site.css`. These are the design-system's modified build with full Vietnamese coverage and upstream v11 kerning (sources and licensing in design-system `src/fonts/FONTLOG.md`); copy updates from there under the same names.

## Lion dance group avatars (`lion-dance/`)

Cached Instagram profile pictures (legacy EGLNY copies). Canonical roster + avatars now live on Little Saigon Sactown at `littlesaigonsac.town/lists/lion-dance/` (`Operations/Sites/littlesaigonsac/src/img/lists/lion-dance/`). Named after the handle (`eastern_ways.jpg`, `redlotus-official.jpg`). Do not hotlink Instagram CDN URLs — they expire.

## Social share image

`og-default.jpg` (1200×630) is the Open Graph / Twitter card for eglny.com. Current art is a 1200×630 screenshot of the desktop home hero (without the nav). After replacing this file, run the festival SEO build so `?v=` cache-busts Facebook/Slack scrapers.

## Hero (`hero/`)

| File | Use |
|------|-----|
| `golden-goat-wide-bg.jpg` / `-bg-2x.jpg` | Home hero background, 720px and up (16:10). Lettering sits on this layer. |
| `golden-goat-wide.jpg` / `-wide-2x.jpg` | Flat composite of the same wide crop (kept). |
| `golden-goat-square-bg.jpg` / `-bg-2x.jpg` | Home hero background on portrait phones (1:1). |
| `golden-goat-fg.webp` / `-fg-2x.webp` | Whole lions and goat, transparent, drawn above the lettering at every size. |
| `golden-goat-tall.jpg` / `-tall-2x.jpg` | Flat composite of the same tall crop (kept). |
| `golden-goat-01.jpg` / `-01-2x.jpg` | Old hero with the logo and date baked in (no longer used) |
| `save-the-date-2027.jpg` | Legacy save-the-date flier (kept) |

The hero art has no text. The facts lines under the art carry the date and place. Both crops come from the 3000×3000 master `Golden Goat 01.svg` (Marketing Assets/Graphics): render it in Chrome (ImageMagick drops the goat's glow), cut 3000×1875 at y=655 for wide and the whole background layer (lions and goat hidden, 4px trimmed from each edge) for square. The lettering and whole lion-and-goat foreground stay one group, centered on the lettering. Portrait phones size it by the lettering (92% of the screen) inside a square hero, and the lions may run off the sides. Elsewhere the whole group scales until it meets the sides or the available height.

Crane Child site exports retired — masters in Marketing Assets `Deprecated/`.

## Homepage tile art (`home/`)

Each homepage tile in `data/site.json` → `homeTiles` points at a mobile and a desktop image. Swap a file under the same name and rerun the derivative build to replace a graphic. No code change needed. Alt text lives in `site.json` (`image.alt`), so update it when the picture changes.

| File | Size | Tile |
|------|------|------|
| `teng-fei-mobile.jpg` / `teng-fei-desktop.jpg` | 1440×1800 | Culture (pinned scene) |
| `star-of-spring-mobile.jpg` / `star-of-spring-desktop.jpg` | 1440×1800 / 1920×1080 | Culture Star of Spring slide |
| `right-facing-lion.webp` / `right-facing-lion-green.webp` | 1087×1048 | Culture competition slide; mirrored pair on `amber-lua-wash.jpg`. Cut from `Lions.svg` so the ears stay whole. The green copy keeps the original eye and recolors the red body. |
| `amber-lua-wash.jpg` | 1398×1080 | Amber Lua fill behind the competition lions, karaoke slide, and Kids Village lion, rotated 90° |
| `lineup-mobile.jpg` / `lineup-desktop.jpg` | 1080×1350 / 1920×1080 | Unused on the homepage for now; earlier Culture pinned scene |
| `food-mobile.jpg` / `food-desktop.jpg` | 1080×1350 / 1920×1080 | Food (shrink scene) |
| `shop-mobile.jpg` / `shop-desktop.jpg` | 1080×1350 / 1920×1080 | Shop |
| `kids-village-mobile.webp` / `kids-village-desktop.webp` | 1080×1350 / 1920×1080 | Activities Kids Village slide; gold feed-the-lion game lion with treats on a transparent ground, over the Amber Lua wash. The red envelope has a cream outline so it reads on the wash. |
| `carnival-rides-mobile.jpg` / `carnival-rides-desktop.jpg` | 1080×1350 / 1920×1080 | Activities carnival rides slide; Wrecking Ball photo |
| `standing-lion.svg` | 482×830 | Activities karaoke slide; standing lion on `amber-lua-wash.jpg`, cropped to the figure |
| `microphone-stand.svg` | 220×665 | Activities karaoke slide; microphone stand beside the lion, cream matched to the lion highlights |
| `activities-mobile.jpg` / `activities-desktop.jpg` | 1080×1350 / 1920×1080 | Unused on the homepage for now; earlier Activities tile art |
| *(optional)* `involved-*.jpg` | 1440×960 | Build half tiles (`tiles[].image`) |

- **Mobile (4:5)** shows below 720px wide; **desktop (16:9)** above.
- **Safe zone:** keep faces and key text inside the middle 80%. Images zoom in up to about 18% and drift a few percent as you scroll, and the pinned Lineup image fills the whole screen (cropped to the phone's shape), so edges get cut.
- **Pinned Culture image:** the performer names in `data/lineup-2027.json` highlights are drawn over the center on a dark shade. Avoid busy text in the middle of the art.
- Don't bake headlines into the art. Tile text is live HTML from `site.json`.

Current files are placeholders composed from 2026 festival, food menu, vendor directory, and flier photos.

### Festival photos (`home/festival-photos/`)

Past-festival photos for the homepage sponsor carousel ("Thank you to our partners and sponsors!"). Each card pairs one photo with one 2027 sponsor from `data/lny-2027-sponsors-display.json`, whose logo sits in a circle on the photo's bottom edge, at the left. Extra photos wait in reserve; the list cycles only if sponsors outnumber photos.

- List photos in `data/home-festival-photos.json` (`src`, `alt`, `focus`, optional `sponsor`). Order there is the order on the page.
- Cards are square, cropped from the file; the lightbox shows the whole photo. `focus` is a CSS `object-position` (such as `"85% 50%"`) that chooses what stays in the crop.
- The line beside the logo is the sponsor's tier. Photos are by our in-house photographers, so no credits are shown.
- Add `"sponsor": "<exact sponsor name>"` to a photo to keep it on that sponsor's card. The other photos fill the remaining cards in list order.
- Order matters: with 17 sponsors, the first 17 show. The rest are spares and appear, in order, as sponsors are added.
- Current set: 24 photos from 2024–2026, taken from the cPALSs shared drive (`Archives/Projects/<year> Lunar New Year`), longest side 2048px, taken by our in-house photographers, plus one from the MV NorCal Facebook page for that sponsor's card.

Run `python3 scripts/build-image-derivatives.py` after adding or replacing a photo.

### Round sponsor logos (`sponsors/2027/circle/`)

The homepage carousel uses `circleLogo` from `data/lny-2027-sponsors-display.json` when set, and `logo` otherwise. `/sponsorship/` always uses `logo`. Adjust size, position, or layout in `scripts/build-circle-logos.py`, run it, then run `python3 scripts/build-image-derivatives.py`. A hand-edited PNG also needs the derivatives script, and the circle script would overwrite it, so remove its entry from the script first.

## Display derivatives

Page views load WebP derivatives. The lightbox uses a view-size file at 100% and keeps the original for zoom and share.

| Suffix | Use |
|---|---|
| `*-thumb.webp` | Small page images (food photos/logos, vendor marks, roster, posters, fliers); 640px homepage tile art for phones |
| `*-display.webp` | Sponsor and host logos sized for cards |
| `*-view.webp` | Lightbox at 100%, longest side 1600px. Also a `srcset` candidate for large page images |

Rebuild after adding or replacing a source image:

```bash
python3 scripts/build-image-derivatives.py
```

`assets/img.js` maps `photo.jpg` → `photo-thumb.webp` / `photo-view.webp` (or `-display.webp`) and falls back to the original if a derivative is missing. The builder also writes pixel widths into `assets/img.js` for `srcset`.

## Menu viewer (`menu-viewer/`)

Guest food-menu UI copied from Festival Network food-curation-engine:

`Operations/Festival Network/shared/tools/food-curation-engine/menu-viewer.{js,css}` (+ `menu-filters.js`, `menu-legend.js`, `menu-cuisine.js`).

Used by `/food/` (legacy `/food-menu/` redirects). Re-copy when the engine viewer changes. Data: `../data/food-menu.json` (publish from `lny-2026-applicants.json` via `publish_public_menu(..., items_source="capability")`).

Browse tabs: **Type** · **Theme** · **Cuisine** (snacks double-list under cuisine + Snacks; Drinks last) · **Vendor** · **Diet**. Optional item `note` renders as a muted second line.
