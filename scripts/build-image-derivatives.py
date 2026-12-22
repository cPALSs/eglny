#!/usr/bin/env python3
"""Build display-sized WebP derivatives for eglny.com.

Page views load *-thumb.webp or *-display.webp. Large page images can also
srcset to *-view.webp. The lightbox opens the thumb, upgrades to *-view.webp
at 100%, and loads the original only when the user zooms.

Incremental: a derivative is rebuilt only when it is missing or older than
its source. Pass --force to rebuild everything (e.g. after changing the size
or quality rules below).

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
    ("assets/vendors-directory/2027/photos/", 192),
    ("assets/vendors-directory/", 160),
    ("assets/roster/", 192),
    ("assets/lion-dance/", 96),
    ("assets/programming/", 480),
    ("assets/season/", 480),
    ("assets/home/", 640),
    ("posters/", 800),
)

DISPLAY_RULES = (
    ("sponsors/", 480),
    ("assets/hosts/", 240),
)

# Lightbox 100% view. Originals stay on disk for zoom and share.
VIEW_RULES = (
    ("assets/food-menu/", 1600),
    ("assets/vendors-directory/2027/photos/", 1600),
    ("assets/programming/", 1600),
    ("assets/season/", 1600),
    ("assets/home/", 1600),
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


def read_meta() -> dict[str, dict[str, int]]:
    text = IMG_JS.read_text()
    start = text.find(META_START)
    end = text.find(META_END)
    if start == -1 or end == -1 or end < start:
        return {}
    block = text[start + len(META_START) : end].strip()
    block = block.removeprefix("const IMG_META = ").rstrip().removesuffix(";")
    try:
        return json.loads(block)
    except json.JSONDecodeError:
        return {}


def is_fresh(src: Path, dest: Path) -> bool:
    return dest.exists() and dest.stat().st_mtime >= src.stat().st_mtime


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
    force = "--force" in sys.argv[1:]
    built = 0
    fresh = 0
    skipped = 0
    bytes_in = 0
    bytes_out = 0
    old_meta = {} if force else read_meta()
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
        prev = old_meta.get(rel(path), {})
        jobs = []
        if thumb:
            jobs.append((thumb[0], thumb[1], 74))
        if view_cap is not None:
            jobs.append(("view", view_cap, 80))
        for kind, max_side, quality in jobs:
            dest = out_path(path, kind)
            if not force and is_fresh(path, dest) and kind in prev:
                entry[kind] = prev[kind]
                fresh += 1
                continue
            build_one(path, dest, max_side, quality)
            built += 1
            bytes_in += path.stat().st_size
            bytes_out += dest.stat().st_size
            entry[kind] = image_width(dest)
            print(f"{rel(path)} -> {rel(dest)} ({dest.stat().st_size // 1024} KB)")
        if entry:
            meta[rel(path)] = entry
    write_meta(meta)
    print(
        f"\nBuilt {built} derivatives, {fresh} up to date, skipped {skipped} other images. "
        f"{bytes_in / 1024:.0f} KB source -> {bytes_out / 1024:.0f} KB built."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
