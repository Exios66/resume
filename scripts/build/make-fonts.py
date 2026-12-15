"""Cut the Newsreader web files the site loads from the full Newsreader file.

    python3 -m pip install fonttools brotli   # once, in any environment
    python3 scripts/build/make-fonts.py

Source: assets/fonts/newsreader-latin-opsz-normal.woff2 (Latin, weight axis already cut to 400-600; the
social-card renderer still uses it whole). Output, both with the optical-size axis limited to 20-72, the
sizes the site sets Newsreader at (the smallest is the 1.3rem site title and card titles, 20.8 px):

  newsreader-core.woff2  ASCII plus the handful of marks the headings use (dashes, curly quotes, ×, −, é).
                         Every page loads it; the head preloads it.
  newsreader-ext.woff2   every other character of the source. A page downloads it only if a Newsreader
                         heading uses one of them (unicode-range in styles.css).

It prints the two unicode-range values for styles.css. Re-run it, and paste the ranges, when the source
file or the core list changes.
"""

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


def cut(raw, codepoints, dest):
    font = TTFont(io.BytesIO(raw))
    options = subset.Options()
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.notdef_outline = True
    options.flavor = "woff2"
    sub = subset.Subsetter(options)
    sub.populate(unicodes=codepoints)
    sub.subset(font)
    font.flavor = "woff2"
    font.save(dest)
    return dest.stat().st_size


def main():
    font = instancer.instantiateVariableFont(TTFont(SOURCE), {"opsz": OPSZ}, updateFontNames=False)
    buf = io.BytesIO()
    font.flavor = None
    font.save(buf)
    raw = buf.getvalue()
    have = set(TTFont(io.BytesIO(raw)).getBestCmap())
    core = [cp for cp in CORE if cp in have]
    ext = sorted(have - set(core))
    for name, cps in (("newsreader-core.woff2", core), ("newsreader-ext.woff2", ext)):
        size = cut(raw, cps, FONTS / name)
        print(f"{name}: {size} bytes, {len(cps)} characters")
        print(f"  unicode-range: {ranges(cps)};")


if __name__ == "__main__":
    main()
