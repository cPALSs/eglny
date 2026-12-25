#!/usr/bin/env python3
"""Build the round sponsor logos used on the homepage photo carousel.

Writes sponsors/2027/circle/<name>.png from the original logo files. The
originals stay as they are for the /sponsorship/ cards.

To adjust a logo, change its entry in LOGOS and run:

    python3 scripts/build-circle-logos.py
    python3 scripts/build-image-derivatives.py

Settings per logo:
  fill    how far the art reaches toward the circle's edge (1.0 touches it)
  dx, dy  nudge in pixels on the 600px canvas (right and down are positive)
  stack   rearrange a wide logo: rows of boxes (x0, y0, x1, y1) cut from the
          original, each row centered, top to bottom
  crop    use this box of the original as the whole circle (no auto-fit);
          past the image edge, the background is mirrored outward

Running this overwrites the PNGs, including any hand edits to them.
Requires ImageMagick (`magick`).
"""

from __future__ import annotations

import math
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "sponsors"
OUT = ROOT / "2027" / "circle"
SIZE = 600
FILL = 0.88

LOGOS: dict[str, dict] = {
    "cosumnes-csd": {"src": "2026/cosumnes-csd.png", "dy": -28},
    "city-of-elk-grove": {"src": "2026/city-of-elk-grove.png", "dy": -28},
    # little-saigon-sactown.png is its own round mark, trimmed by hand (transparent
    # corners, which this script would flatten), so it is not built here.
    "lucky-wav": {"src": "2027/lucky-wav.jpg", "crop": (175, -10, 1025, 840)},
    "smud": {"src": "2026/smud.png", "fill": 0.9},
    "golden-1-credit-union": {"src": "2026/golden-1-credit-union.png", "fill": 0.9},
    "sky-river": {"src": "2026/sky-river.png", "fill": 0.9},
    "uc-davis-health": {"src": "2026/uc-davis-health.png"},
    "darren-suen": {"src": "2027/darren-suen.png", "fill": 0.92},
    "curriculum-vitae": {"src": "2026/curriculum-vitae.jpg", "fill": 0.94},
    "heart": {"src": "2026/heart.png", "crop": (-100, -100, 1380, 1380)},
    "kevin-p-nguyen-team": {
        "src": "2026/kevin-p-nguyen-team.png",
        "fill": 0.9,
        "stack": [
            {"boxes": [(0, 0, 241, 240)], "scale": 1.35, "gap": 36},
            {"boxes": [(261, 69, 571, 125)], "gap": 16},  # KEVIN P.
            {"boxes": [(590, 69, 1126, 125)], "gap": 24},  # NGUYEN TEAM
            {"boxes": [(258, 141, 642, 178)], "gap": 12},  # CROSSCOUNTRY
            {"boxes": [(652, 141, 937, 178)]},  # MORTGAGE
        ],
    },
    # Official vertical lockup, from the .ai file in the cPALSs Drive logo folder,
    # with the initials enlarged relative to the name.
    "lwy-llp": {
        "src": "2027/lwy-vertical.png",
        "fill": 0.94,
        "stack": [
            {"boxes": [(423, 6, 1177, 218)], "scale": 1.6, "gap": 70},  # LW&Y
            {"boxes": [(6, 318, 1594, 379)]},  # name
        ],
    },
    "mv-norcal": {"src": "2025/mv-norcal.png", "fill": 0.92},
    "pho-mi-amor": {"src": "2026/pho-mi-amor.png", "fill": 1.0},
    "tido-financial": {
        "src": "2025/tido-financial.png",
        "fill": 0.9,
        "stack": [
            {"boxes": [(0, 0, 143, 148)], "scale": 1.8, "gap": 12},  # emblem
            {"boxes": [(149, 11, 311, 55)], "gap": 4},  # TIDO
            {"boxes": [(152, 58, 486, 103)], "gap": 2},  # FINANCIAL
            {"boxes": [(153, 104, 495, 125)]},  # tagline; "Wealth Advisors" is left out
        ],
    },
    "totalcare-property-services": {"src": "2026/totalcare-property-services.png", "fill": 0.92},
}


def magick(*args: str, data: bytes | None = None) -> bytes:
    return subprocess.run(["magick", *args], input=data, check=True, capture_output=True).stdout


def load(path: Path) -> tuple[int, int, bytes, tuple[int, int, int]]:
    """RGB pixels flattened on the logo's own background (white if transparent)."""
    w, h = map(int, magick("identify", "-format", "%w %h", str(path)).split())
    corner = magick(str(path), "-crop", "1x1+1+1", "+repage", "-depth", "8", "rgba:-")
    bg = tuple(corner[:3]) if corner[3] == 255 else (255, 255, 255)
    px = magick(str(path), "-background", "rgb({},{},{})".format(*bg), "-alpha", "remove", "-depth", "8", "rgb:-")
    return w, h, px, bg


def stack_rows(w: int, px: bytes, bg: tuple[int, int, int], rows: list[dict]) -> tuple[int, int, bytes]:
    pieces = []
    for row in rows:
        for x0, y0, x1, y1 in row["boxes"]:
            cw, ch = x1 - x0, y1 - y0
            piece = b"".join(px[(y * w + x0) * 3 : (y * w + x1) * 3] for y in range(y0, y1))
            scale = row.get("scale", 1)
            if scale != 1:
                nw, nh = round(cw * scale), round(ch * scale)
                piece = magick(
                    "-size", f"{cw}x{ch}", "-depth", "8", "rgb:-", "-resize", f"{nw}x{nh}!", "-depth", "8", "rgb:-",
                    data=piece,
                )
                cw, ch = nw, nh
            pieces.append((cw, ch, piece, row.get("gap", 0)))
    width = max(p[0] for p in pieces)
    out = bytearray()
    for cw, ch, piece, gap in pieces:
        left = (width - cw) // 2
        for y in range(ch):
            out += bytes(bg) * left + piece[y * cw * 3 : (y + 1) * cw * 3] + bytes(bg) * (width - cw - left)
        out += bytes(bg) * width * gap
    return width, len(out) // (width * 3), bytes(out)


def ink_bounds(w: int, h: int, px: bytes, bg: tuple[int, int, int]):
    """Bounding box of the art and the farthest ink from that box's center."""
    ends = []
    for y in range(h):
        row = px[y * w * 3 : (y + 1) * w * 3]
        ink = [x for x in range(w) if max(abs(row[x * 3 + c] - bg[c]) for c in range(3)) > 40]
        if ink:
            ends.append((ink[0], ink[-1] + 1, y))
    x0, x1 = min(e[0] for e in ends), max(e[1] for e in ends)
    y0, y1 = ends[0][2], ends[-1][2] + 1
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    radius = max(math.hypot(x - cx, y + 0.5 - cy) for a, b, y in ends for x in (a, b))
    return (x0, y0, x1, y1), radius


def build(name: str, cfg: dict) -> None:
    w, h, px, bg = load(ROOT / cfg["src"])
    color = "#{:02x}{:02x}{:02x}".format(*bg)
    if "stack" in cfg:
        w, h, px = stack_rows(w, px, bg, cfg["stack"])
    if "crop" in cfg:
        x0, y0, x1, y1 = cfg["crop"]
        w, h, px = x1 - x0, y1 - y0, magick(
            "-size", f"{w}x{h}", "-depth", "8", "rgb:-",
            "-set", "option:distort:viewport", f"{x1 - x0}x{y1 - y0}{x0:+d}{y0:+d}",
            "-virtual-pixel", "mirror", "-distort", "SRT", "0", "+repage", "-depth", "8", "rgb:-",
            data=px,
        )
        x0, y0, x1, y1 = 0, 0, w, h
        scale = SIZE / (x1 - x0)
    else:
        (x0, y0, x1, y1), radius = ink_bounds(w, h, px, bg)
        scale = cfg.get("fill", FILL) * (SIZE / 2) / radius
    dx, dy = cfg.get("dx", 0), cfg.get("dy", 0)
    magick(
        "-size", f"{w}x{h}", "-depth", "8", "rgb:-",
        "-crop", f"{x1 - x0}x{y1 - y0}+{x0}+{y0}", "+repage",
        "-resize", f"{round((x1 - x0) * scale)}x{round((y1 - y0) * scale)}!",
        "-background", color, "-gravity", "center",
        "-extent", f"{SIZE}x{SIZE}{-dx:+d}{-dy:+d}",
        "-strip", str(OUT / f"{name}.png"),
        data=px,
    )
    print(f"{name}: background {color}")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name, cfg in LOGOS.items():
        build(name, cfg)
