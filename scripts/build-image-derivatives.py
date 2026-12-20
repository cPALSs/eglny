#!/usr/bin/env python3
"""Build display-sized WebP derivatives for eglny.com.

Page views load *-thumb.webp or *-display.webp. Large page images can also
srcset to *-view.webp. The lightbox opens the thumb, upgrades to *-view.webp
at 100%, and loads the original only when the user zooms.

Requires ImageMagick (`magick`).
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IMG_JS = ROOT / "assets" / "img.js"
META_START = "  /* BEGIN IMG META */"
META_END = "  /* END IMG META */"

SKIP_NAME_PARTS = ("-thumb.", "-display.", "-view.")
SKIP_DIRS = {".git", "vendor", "node_modules"}

# Longest-side caps. Thumbs keep aspect ratio so the lightbox scale-up
# matches the full image; CSS object-fit crops them on the page.
THUMB_RULES = (
    ("assets/food-menu/", 192),
    ("assets/vendors-directory/", 160),
    ("assets/roster/", 192),
    ("assets/lion-dance/", 96),
    ("assets/programming/", 480),
    ("assets/season/", 480),
    ("posters/", 800),
)

DISPLAY_RULES = (
    ("sponsors/", 480),
    ("assets/hosts/", 240),
)

# Lightbox 100% view. Originals stay on disk for zoom and share.
VIEW_RULES = (
    ("assets/food-menu/", 1600),
    ("assets/programming/", 1600),
    ("assets/season/", 1600),
    ("posters/", 1600),
)

SOURCE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}


def is_source(path: Path) -> bool:
    if path.suffix.lower() not in SOURCE_EXTS:
        return False
    name = path.name.lower()
    return not any(part in name for part in SKIP_NAME_PARTS)


def rel(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def matches_rule(path: Path, rules: tuple[tuple[str, int], ...]) -> int | None:
    posix = rel(path)
    for prefix, size in rules:
        if posix.startswith(prefix):
            # Season already ships dedicated *-thumb.jpg files for the calendar.
            if prefix == "assets/season/" and path.stem.endswith("-thumb"):
                return None
            return size
    return None


def thumb_kind(path: Path) -> tuple[str, int] | None:
    size = matches_rule(path, THUMB_RULES)
    if size is not None:
        return ("thumb", size)
    size = matches_rule(path, DISPLAY_RULES)
    if size is not None:
        return ("display", size)
    return None


def out_path(src: Path, kind: str) -> Path:
    return src.with_name(f"{src.stem}-{kind}.webp")


def build_one(src: Path, dest: Path, max_side: int, quality: int) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "magick",
        str(src),
        "-auto-orient",
        "-strip",
        "-resize",
        f"{max_side}x{max_side}>",
        "-quality",
        str(quality),
        "-define",
        "webp:method=6",
        str(dest),
    ]
    subprocess.run(cmd, check=True)


def image_width(path: Path) -> int:
    out = subprocess.check_output(
        ["identify", "-format", "%w", str(path)],
        text=True,
    ).strip()
    return int(out.split()[0])


def write_meta(meta: dict[str, dict[str, int]]) -> None:
    text = IMG_JS.read_text()
    start = text.find(META_START)
    end = text.find(META_END)
    if start == -1 or end == -1 or end < start:
        raise SystemExit(f"{IMG_JS} is missing IMG META markers")
    payload = json.dumps(meta, indent=2, sort_keys=True)
    block = f"{META_START}\n  const IMG_META = {payload};\n  {META_END}"
    IMG_JS.write_text(text[:start] + block + text[end + len(META_END) :])


def main() -> int:
    built = 0
    skipped = 0
    bytes_in = 0
    bytes_out = 0
    meta: dict[str, dict[str, int]] = {}
    for path in sorted(ROOT.rglob("*")):
        if not path.is_file() or any(part in SKIP_DIRS for part in path.parts):
            continue
        if not is_source(path):
            continue
        thumb = thumb_kind(path)
        view_cap = matches_rule(path, VIEW_RULES)
        if not thumb and view_cap is None:
            skipped += 1
            continue
        entry: dict[str, int] = {}
        if thumb:
            kind, max_side = thumb
            dest = out_path(path, kind)
            build_one(path, dest, max_side, 74)
            built += 1
            bytes_in += path.stat().st_size
            bytes_out += dest.stat().st_size
            entry[kind] = image_width(dest)
            print(f"{rel(path)} -> {rel(dest)} ({dest.stat().st_size // 1024} KB)")
        if view_cap is not None:
            dest = out_path(path, "view")
            build_one(path, dest, view_cap, 80)
            built += 1
            bytes_in += path.stat().st_size
            bytes_out += dest.stat().st_size
            entry["view"] = image_width(dest)
            print(f"{rel(path)} -> {rel(dest)} ({dest.stat().st_size // 1024} KB)")
        if entry:
            meta[rel(path)] = entry
    write_meta(meta)
    print(
        f"\nBuilt {built} derivatives, skipped {skipped} other images. "
        f"{bytes_in / 1024:.0f} KB source -> {bytes_out / 1024:.0f} KB derivatives."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
