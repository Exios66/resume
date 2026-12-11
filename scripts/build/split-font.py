#!/usr/bin/env python3
"""Split one self-hosted font into a core file and an extra file.

A browser downloads a face only when the page sets a character inside that
face's unicode-range. The core file holds ASCII, the punctuation the site uses
and every other character the site sets in that family today, so each page
needs one file per family. The extra file holds the rest of the latin subset
and loads only on a page that sets one of its characters. Both keep every
OpenType feature and variation axis of the input, so a character renders the
same from either file.

  python3 scripts/build/split-font.py <whole-latin-font.woff2> <family>

<family> is inter, newsreader or jetbrains-mono. The command writes
assets/fonts/<family>-latin-core.woff2 and assets/fonts/<family>-latin-extra.woff2
and prints the two unicode-range values for the matching @font-face rules in
styles.css. The input is the whole latin file, already cut with
fonttools varLib.instancer as .github/BUILDING.md describes.
"""
from __future__ import annotations

import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent.parent
FONTS = ROOT / "assets" / "fonts"

ASCII = set(range(0x20, 0x7F))
# Spaces, joiners and control code points: a stray one in text must not fetch the extra file.
INVISIBLE = {0x00, 0x0D, 0xA0, 0x2002, 0x2009, 0x200B, 0xFEFF}
PUNCTUATION = {0xB7, 0xD7, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2212}
# Characters outside ASCII and PUNCTUATION that the site sets in each family (measured
# on every built page at 375 and 1280 px, light and dark). Add one here before using it.
SITE = {
    "inter": {0xA2, 0xA7, 0xA9, 0xB0, 0xB2, 0xB3, 0xD6, 0xE1, 0xE7, 0xE9, 0xF7, 0xFC, 0x131},
    "newsreader": {0xE9},
    "jetbrains-mono": set(),
}


def ranges(codepoints: set[int]) -> str:
    """Format code points as a CSS unicode-range value, merging consecutive runs."""
    points = sorted(codepoints)
    parts: list[str] = []
    start = 0
    while start < len(points):
        end = start
        while end + 1 < len(points) and points[end + 1] == points[end] + 1:
            end += 1
        first, last = points[start], points[end]
        parts.append(f"U+{first:04X}" if first == last else f"U+{first:04X}-{last:04X}")
        start = end + 1
    return ", ".join(parts)


def cut(source: Path, codepoints: set[int], target: Path) -> None:
    options = subset.Options()
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.notdef_outline = True
    options.hinting = True
    font = TTFont(source)
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=codepoints)
    subsetter.subset(font)
    font.flavor = "woff2"
    font.save(target)


def main(argv: list[str]) -> int:
    if len(argv) != 3 or argv[2] not in SITE:
        print(__doc__.strip(), file=sys.stderr)
        return 2
    source, family = Path(argv[1]), argv[2]
    covered = set(TTFont(source).getBestCmap())
    core = (ASCII | INVISIBLE | PUNCTUATION | SITE[family]) & covered
    extra = covered - core
    for part, points in (("core", core), ("extra", extra)):
        target = FONTS / f"{family}-latin-{part}.woff2"
        cut(source, points, target)
        print(f"{target.relative_to(ROOT)}: {len(points)} characters, {target.stat().st_size:,} bytes")
        print(f"  unicode-range: {ranges(points)};")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
