# Site assets

## Brand (`brand/`)

2027 EGLNY mark and washes for the public site:

| File | Use |
|------|-----|
| `eglny-symbol.png` | Nav mark, circle-cropped (144×144 from `EGLNY 2027 Symbol - High contrast - Square crop.png`; 4× the 36px display size for retina) |
| `eglny-logotype.svg` | Nav wordmark (tight viewBox). Dark fill `#fcf6de`; light theme solid brand red (`--accent`) through the letters |
| `eglny-logo-square.png` | Earlier square lockup |
| `eglny-logo.png` | Full lockup (optional) |
| `amber-lua-wash.jpg` | Home festival meta info box wash (Amber Lua; ~927×1200 JPEG ≈62 KB) |

Logotype art uses **Colo Pro** + **Hemgjord Lettering** baked into the PNG. Do **not** ship those as webfonts. Live UI copy uses Metropolis only.

Source masters: `Programs/Lunar New Year/2027/Marketing Assets/` (`EGLNY 2027 Symbol - High contrast - Square crop.png` for nav, `EGLNY 2027 Symbol - Square.png`, `2027 LNY Logotype.svg`, `EGLNY 2027 Logo*.png`, `Background by Amber Lua.png`, `Golden Goat 01.png`).

## Fonts (`fonts/`)

Self-hosted **Metropolis** (Chris Simpson; Unlicense) as woff2 — Regular, RegularItalic, Medium, SemiBold, Bold, BoldItalic. Declared via `@font-face` in `../site.css`. These are the design-system's modified build with full Vietnamese coverage and upstream v11 kerning (sources and licensing in design-system `src/fonts/FONTLOG.md`); copy updates from there under the same names.

## Lion dance group avatars (`lion-dance/`)

Cached Instagram profile pictures (legacy EGLNY copies). Canonical roster + avatars now live on Little Saigon Sactown at `littlesaigonsac.town/lists/lion-dance/` (`Operations/Sites/littlesaigonsac/src/img/lists/lion-dance/`). Named after the handle (`eastern_ways.jpg`, `redlotus-official.jpg`). Do not hotlink Instagram CDN URLs — they expire.

## Social share image

`og-default.jpg` (1200×630) is the Open Graph / Twitter card for eglny.com. Current art is the 2027 Golden Goat graphic. After replacing this file, run the festival SEO build so `?v=` cache-busts Facebook/Slack scrapers.

## Hero (`hero/`)

| File | Use |
|------|-----|
| `golden-goat-01.jpg` | Home hero banner (1280×670) |
| `golden-goat-01-2x.jpg` | Home hero srcset 2× (1920×1005) |
| `save-the-date-2027.jpg` | Legacy save-the-date flier (kept) |

Crane Child site exports retired — masters in Marketing Assets `Deprecated/`.

## Display derivatives

Page views load WebP derivatives. The lightbox uses a view-size file at 100% and keeps the original for zoom and share.

| Suffix | Use |
|---|---|
| `*-thumb.webp` | Small page images (food photos/logos, vendor marks, roster, posters, fliers) |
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
