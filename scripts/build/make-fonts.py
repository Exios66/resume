"""Cut the Newsreader, Inter and JetBrains Mono web files the site loads.

    python3 -m pip install fonttools brotli   # once, in any environment
    python3 scripts/build/make-fonts.py [--inter PATH] [--mono] [--skip-newsreader]

Source: assets/fonts/newsreader-latin-opsz-normal.woff2 (Latin, weight axis already cut to 400-600; the
social-card renderer still uses it whole). Output, both with the optical-size axis limited to 20-72, the
sizes the site sets Newsreader at (the smallest is the 1.3rem site title and card titles, 20.8 px):

  newsreader-core.woff2  ASCII plus the handful of marks the headings use (dashes, curly quotes, ×, −, é).
                         Every page loads it; the head preloads it.
  newsreader-ext.woff2   every other character of the source. A page downloads it only if a Newsreader
                         heading uses one of them (unicode-range in styles.css).

It prints the two unicode-range values for styles.css. Re-run it, and paste the ranges, when the source
file or the core list changes.

With --inter PATH (inter-latin-wght-normal.woff2 from `npm pack @fontsource-variable/inter@5.3.2`, the
release the static files came from) it also writes inter-latin-wght.woff2: the variable Inter with its
weight axis limited to 400-700 and only the OpenType features the site uses (kerning, ligatures,
contextual forms, marks, tabular figures). One 32 KB file replaces the 400, 600 and 700 statics (72 KB).
The social-card renderer keeps inter-latin-600-normal.woff2.

With --mono it cuts assets/fonts/jetbrains-mono-latin-400-normal.woff2 (@fontsource/jetbrains-mono, kept as
the source and no longer loaded by pages) into jetbrains-mono-core.woff2 (the same core characters as
Newsreader) and jetbrains-mono-ext.woff2 (the rest of its Latin). Both drop the programming ligatures
(the calt table, two thirds of the file), so code shows != -> >= exactly as typed: 21 KB becomes 5 KB on
every page with code. --skip-newsreader leaves the Newsreader files untouched (re-cutting them changes
their bytes slightly).
"""

import argparse
import io
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parents[2]
FONTS = ROOT / "assets" / "fonts"
SOURCE = FONTS / "newsreader-latin-opsz-normal.woff2"
OPSZ = (20, 72)
CORE = sorted(set(range(0x20, 0x7F)) | {
    0x00A0, 0x00A9, 0x00B7, 0x00D7, 0x00E9,          # no-break space, ©, ·, ×, é
    0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D,  # – — ‘ ’ “ ”
    0x2022, 0x2026, 0x2192, 0x2212,                  # • … → −
})


def ranges(codepoints):
    """Format sorted code points as a CSS unicode-range value."""
    out, start, prev = [], None, None
    for cp in codepoints:
        if start is None:
            start = prev = cp
        elif cp == prev + 1:
            prev = cp
        else:
            out.append((start, prev))
            start = prev = cp
    if start is not None:
        out.append((start, prev))
    return ", ".join(f"U+{a:04X}" if a == b else f"U+{a:04X}-{b:04X}" for a, b in out)


MONO = FONTS / "jetbrains-mono-latin-400-normal.woff2"
MONO_FEATURES = ["kern", "ccmp", "locl", "mark", "mkmk"]
INTER_FEATURES = ["kern", "liga", "calt", "ccmp", "locl", "mark", "mkmk", "tnum", "case", "rvrn"]


def cut(raw, codepoints, dest, features=("*",)):
    font = TTFont(io.BytesIO(raw))
    options = subset.Options()
    options.layout_features = list(features)
    options.name_IDs = ["*"]
    options.notdef_outline = True
    options.flavor = "woff2"
    sub = subset.Subsetter(options)
    sub.populate(unicodes=codepoints)
    sub.subset(font)
    font.flavor = "woff2"
    font.save(dest)
    return dest.stat().st_size


def limited(path, limits):
    font = instancer.instantiateVariableFont(TTFont(path), limits, updateFontNames=False)
    buf = io.BytesIO()
    font.flavor = None
    font.save(buf)
    return buf.getvalue()


def split(raw, stem, features=("*",)):
    """Write <stem>-core and <stem>-ext from raw font bytes and print their unicode-range values."""
    have = set(TTFont(io.BytesIO(raw)).getBestCmap())
    core = [cp for cp in CORE if cp in have]
    ext = sorted(have - set(core))
    for name, cps in ((f"{stem}-core.woff2", core), (f"{stem}-ext.woff2", ext)):
        size = cut(raw, cps, FONTS / name, features)
        print(f"{name}: {size} bytes, {len(cps)} characters")
        print(f"  unicode-range: {ranges(cps)};")


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--inter", type=Path, help="inter-latin-wght-normal.woff2 from @fontsource-variable/inter")
    parser.add_argument("--mono", action="store_true", help="also cut JetBrains Mono into core and ext files")
    parser.add_argument("--skip-newsreader", action="store_true", help="leave the Newsreader files as they are")
    args = parser.parse_args()
    if args.inter:
        raw = limited(args.inter, {"wght": (400, 700)})
        codepoints = sorted(TTFont(io.BytesIO(raw)).getBestCmap())
        size = cut(raw, codepoints, FONTS / "inter-latin-wght.woff2", INTER_FEATURES)
        print(f"inter-latin-wght.woff2: {size} bytes, {len(codepoints)} characters")
    if args.mono:
        split(MONO.read_bytes(), "jetbrains-mono", MONO_FEATURES)
    if not args.skip_newsreader:
        split(limited(SOURCE, {"opsz": OPSZ}), "newsreader")


if __name__ == "__main__":
    main()
