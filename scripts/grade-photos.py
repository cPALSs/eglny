#!/usr/bin/env python3
"""Give the site's festival photos one warm, consistent color grade.

Each photo is measured and nudged toward shared exposure, color balance and
saturation targets, then gets the same warm look. Nudges are partial and
capped, so a night shot stays a night shot.

    python3 scripts/grade-photos.py              # preview only (/tmp/eglny-grade)
    python3 scripts/grade-photos.py --apply      # grade the site photos
    python3 scripts/grade-photos.py --restore    # put the originals back

Add --look amber, lacquer or film for a visible color filter on top of the
correction, or --look palette to emphasize the hues in the Amber Lua wash and
mute the others. --look warm-palette also warms greys (skies, pavement). --strength 0.5 is gentler, 1.3 stronger. Name files to limit the run.

--apply saves each original under ORIGINALS (outside this repo) and always grades from
that copy, so running it twice does not stack the grade. Replacing a photo
with a new file is detected, and the new file becomes the original.
After --apply or --restore, run scripts/build-image-derivatives.py.

The wide Teng Fei photo also gets its sky halos smoothed before grading.

Left alone: flyers, logos, illustrations, textures, vendor directory photos
(their product colors should stay true) and video.

Requires ImageMagick (`magick`).
"""

from __future__ import annotations

import argparse
import colorsys
import functools
import hashlib
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# Ungraded copies live outside the published site.
ORIGINALS = ROOT.parents[2] / "Programs/Lunar New Year/2027/Marketing/Website Photo Originals"
MANIFEST = ROOT / "scripts" / "graded-photos.json"
PREVIEW = Path("/tmp/eglny-grade")
SRGB = Path("/System/Library/ColorSync/Profiles/sRGB Profile.icc")

FOLDERS = ("assets/home", "assets/home/kids", "assets/home/festival-photos")
SKIP_PREFIXES = ("activities-", "amber-lua-wash", "kids-village-", "lion-", "aspire-to-he")
DERIVED = ("-thumb", "-view", "-display")
# Photos whose JPEG halos show in the sky once the grade mutes the blue.
SKY_CLEANUP = ("teng-fei-desktop",)

# Shared targets (0-1) and how far each photo moves toward them.
TARGET_LUMA = 0.47
TARGET_SAT = 0.40
EXPOSURE_PULL = 0.45
BALANCE_PULL = 0.25
SAT_PULL = 0.45

# Color filters: saturation %, color of black, color of white, wash color, wash %.
LOOKS = {
    "amber": (122, "#1f0e00", "#ffedc2", "#e8861c", 16),
    "lacquer": (40, "#2e000a", "#ffe3a6", "#c02418", 22),
    "film": (70, "#2a1c2c", "#efe3cc", "#b98a62", 9),
}

# Hue separation from the Amber Lua wash (amber-lua-wash.jpg).
# (hue in, hue out, saturation multiplier); hues between points are blended.
HUE_MAP = (
    (0, 5, 1.30),      # red
    (25, 22, 1.10),    # orange and skin: gentle, so faces stay natural
    (48, 40, 1.22),    # yellow leans amber
    (80, 100, 0.65),   # olive
    (130, 145, 0.90),  # green leans mint
    (170, 160, 0.85),  # mint
    (220, 220, 0.42),  # blue: muted, not recolored (flags, shirts)
    (270, 300, 0.60),  # violet
    (320, 325, 1.30),  # pink
    (360, 365, 1.30),  # red again
)


def map_hue(hue: float) -> tuple[float, float]:
    for (a, out_a, sat_a), (b, out_b, sat_b) in zip(HUE_MAP, HUE_MAP[1:]):
        if a <= hue <= b:
            t = (hue - a) / (b - a)
            return out_a + (out_b - out_a) * t, sat_a + (sat_b - sat_a) * t
    return hue, 1.0


@functools.lru_cache
def palette_clut(strength: float, grey_wash: bool) -> Path:
    """Write a 64-step color lookup table as an ImageMagick Hald image."""
    path = Path(f"/tmp/eglny-palette-{strength:.2f}-{int(grey_wash)}.ppm")
    data = bytearray()
    for bi in range(64):
        for gi in range(64):
            for ri in range(64):
                h, s, v = colorsys.rgb_to_hsv(ri / 63, gi / 63, bi / 63)
                hue, mult = map_hue(h * 360)
                h2 = ((h * 360 + (hue - h * 360) * strength) / 360) % 1
                s2 = clamp(s * (1 + (mult - 1) * strength), 0, 1)
                rgb = list(colorsys.hsv_to_rgb(h2, s2, v))
                # Split tone: wine-red shadows, peach-pink highlights.
                shadow, light = (1 - v) ** 2, v ** 2
                for i, (low, high) in enumerate(((0.07, 0.0), (0.0, -0.025), (0.02, -0.035))):
                    rgb[i] += (low * shadow + high * light) * strength
                if grey_wash:
                    # Only near-neutral colors move; saturated ones barely do.
                    grey = (1 - s) ** 3 * (1 - 0.6 * v ** 4) * strength
                    for i, warm in enumerate((0.040, 0.006, -0.045)):
                        rgb[i] += warm * grey
                data += bytes(round(clamp(c, 0, 1) * 255) for c in rgb)
    path.write_bytes(b"P6\n512 512\n255\n" + bytes(data))
    return path


def clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def photos(only: list[str]) -> list[Path]:
    found = []
    for folder in FOLDERS:
        for path in sorted((ROOT / folder).glob("*.jpg")):
            if path.name.startswith(SKIP_PREFIXES) or path.stem.endswith(DERIVED):
                continue
            if only and path.name not in only and path.stem not in only:
                continue
            found.append(path)
    return found


def measure(path: Path) -> tuple[float, float, float, float]:
    """Return mean red, green, blue and HSL saturation."""
    def read(*ops: str) -> list[float]:
        out = subprocess.check_output(
            ["magick", str(path), "-resize", "200x200!", "-colorspace", "sRGB", *ops],
            text=True,
        )
        return [float(v) for v in out.split()]

    r, g, b = read("-format", "%[fx:mean.r] %[fx:mean.g] %[fx:mean.b]", "info:")
    (sat,) = read("-colorspace", "HSL", "-channel", "G", "-separate",
                  "-format", "%[fx:mean]", "info:")
    return r, g, b, sat


def clean_sky(src: Path, dest: Path) -> None:
    """Smooth JPEG halos in blue sky next to large solid shapes.

    The blur averages sky pixels only, so foreground color never bleeds in.
    Detail darker than the sky (branches, wires) is left as it was.
    """
    with tempfile.TemporaryDirectory() as tmp:
        sky, num, den, smooth, keep, near, mask = (
            f"{tmp}/{name}.png"
            for name in ("sky", "num", "den", "smooth", "keep", "near", "mask")
        )

        def run(*args: object) -> None:
            subprocess.run(["magick", *map(str, args)], check=True)

        run(src, "-auto-orient", "-fx", "(b-r>0.12 && b>0.3) ? 1 : 0",
            "-colorspace", "gray", "-depth", "16", sky)
        run(src, "-auto-orient", sky, "-compose", "multiply", "-composite",
            "-blur", "0x5", "-depth", "16", f"PNG48:{num}")
        run(sky, "-blur", "0x5", f"PNG48:{den}")
        run(num, den, "-fx", "u/max(v,0.001)", f"PNG48:{smooth}")
        run(smooth, "(", src, "-auto-orient", ")", "-compose", "minus_src", "-composite",
            "-colorspace", "gray", "-threshold", "6%", "-morphology", "dilate", "disk:1",
            "-negate", "-depth", "16", keep)
        # Opening drops thin shapes before widening the band around solid ones.
        run(sky, "-negate", "-morphology", "open", "disk:5",
            "-morphology", "dilate", "disk:18", "-blur", "0x4", "-depth", "16", near)
        run(sky, "-blur", "0x0.6", keep, "-compose", "multiply", "-composite",
            near, "-composite", f"PNG48:{mask}")
        run(src, "-auto-orient", smooth, mask, "-compose", "over", "-composite",
            "-depth", "8", dest)


def grade(src: Path, dest: Path, strength: float, look: str) -> None:
    r, g, b, sat = measure(src)
    luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
    grey = (r + g + b) / 3

    exposure = clamp(1 + (TARGET_LUMA - luma) * EXPOSURE_PULL * strength * 1.6, 0.90, 1.14)

    def balance(channel: float, warmth: float) -> float:
        cast = 1 + (grey / max(channel, 0.01) - 1) * BALANCE_PULL * strength
        return clamp(cast, 0.93, 1.07) * (1 + warmth * strength)

    saturation = clamp(100 + (TARGET_SAT - sat) * 100 * SAT_PULL * strength, 92, 116)

    cleaned = None
    if dest.name.startswith(SKY_CLEANUP):
        cleaned = tempfile.NamedTemporaryFile(suffix=".png")
        clean_sky(src, Path(cleaned.name))

    cmd = ["magick", cleaned.name if cleaned else str(src), "-auto-orient"]
    if SRGB.exists():
        cmd += ["-profile", str(SRGB)]
    cmd += [
        "-colorspace", "sRGB",
        # Set a consistent black and white point without shifting color.
        "-channel", "RGB", "-contrast-stretch", "0.2%x0.1%", "+channel",
        "-gamma", f"{exposure:.3f}",
        "-channel", "R", "-gamma", f"{balance(r, 0.030):.3f}",
        "-channel", "G", "-gamma", f"{balance(g, 0.006):.3f}",
        "-channel", "B", "-gamma", f"{balance(b, -0.035):.3f}",
        "+channel",
        "-modulate", f"100,{saturation:.1f}",
        "-sigmoidal-contrast", f"{max(2.0 * strength, 0.01):.2f}x50%",
    ]
    if look in ("palette", "warm-palette"):
        cmd += ["-clamp", "-depth", "8", str(palette_clut(clamp(strength, 0, 1.3), look == "warm-palette")), "-hald-clut"]
    if look in LOOKS:
        sat_pct, black, white, tint, amount = LOOKS[look]
        mix = clamp(strength, 0, 1.3)
        cmd += [
            "-modulate", f"100,{100 - (100 - sat_pct) * mix:.0f}",
            "-fill", tint, "-colorize", f"{amount * mix:.0f}%",
            # Lift the blacks toward one color and pull the whites to another.
            "+level-colors", f"{black},{white}",
        ]
    cmd += ["-strip", "-quality", "90", str(dest)]
    subprocess.run(cmd, check=True)


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_manifest() -> dict[str, str]:
    return json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}


def original_for(path: Path, manifest: dict[str, str]) -> Path:
    """The ungraded source: the saved copy only if the site file is our output."""
    key = path.relative_to(ROOT).as_posix()
    saved = ORIGINALS / key
    if manifest.get(key) != digest(path):
        return path
    if not saved.exists():
        raise SystemExit(f"{key} is already graded and its original is missing: {saved}")
    return saved


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("files", nargs="*", help="limit to these photo names")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--apply", action="store_true")
    mode.add_argument("--restore", action="store_true")
    parser.add_argument("--strength", type=float, default=1.0)
    parser.add_argument("--look", choices=("natural", "palette", "warm-palette", *LOOKS), default="natural")
    args = parser.parse_args()

    manifest = read_manifest()
    selected = photos(args.files)
    if not selected:
        raise SystemExit("No matching photos.")

    if not (args.apply or args.restore):
        PREVIEW.mkdir(parents=True, exist_ok=True)
    changed = 0
    for path in selected:
        key = path.relative_to(ROOT).as_posix()
        source = original_for(path, manifest)
        if args.restore:
            if source != path:
                shutil.copy(source, path)
                del manifest[key]
                changed += 1
            continue
        if args.apply:
            saved = ORIGINALS / key
            if source == path:
                saved.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy(path, saved)
            grade(saved, path, args.strength, args.look)
            manifest[key] = digest(path)
        else:
            out = PREVIEW / f"{path.stem}.jpg"
            grade(source, out, args.strength, args.look)
            subprocess.run(
                ["magick", str(source), "-auto-orient", "-resize", "600x600",
                 "(", str(out), "-resize", "600x600", ")",
                 "-background", "white", "-splice", "8x0", "+append",
                 str(PREVIEW / f"{path.stem}-compare.jpg")],
                check=True,
            )
        changed += 1

    if args.apply or args.restore:
        ORIGINALS.mkdir(parents=True, exist_ok=True)
        MANIFEST.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n")
        print(f"{'Graded' if args.apply else 'Restored'} {changed} photos. "
              "Now run scripts/build-image-derivatives.py")
    else:
        print(f"Previewed {changed} photos in {PREVIEW} (original left, graded right).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
