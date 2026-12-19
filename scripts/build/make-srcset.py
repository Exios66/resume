"""Write WebP srcset variants of a lead screenshot.

    python3 -m pip install pillow   # once, in any environment
    python3 scripts/build/make-srcset.py projects/wave-laboratory/figures/overview-light.jpg 720 1200

Each width becomes <stem>-<width>w.webp next to the source (quality 78 unless --quality is given, Lanczos,
metadata dropped).
A width at or above the source's own is encoded without resizing. List the files in the page's
srcset with their widths, keep the original as the img src, and add the files to the page's
`resources:` front matter so Quarto copies them.
"""

import argparse
from pathlib import Path

from PIL import Image

QUALITY = 78


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("source", type=Path)
    parser.add_argument("widths", type=int, nargs="+")
    parser.add_argument("--quality", type=int, default=QUALITY, help="WebP quality, 1-100 (default 78)")
    args = parser.parse_args()
    if not 1 <= args.quality <= 100:
        # Checked before any file is opened: Pillow can empty an existing output before it rejects the value.
        parser.error("--quality must be between 1 and 100")
    image = Image.open(args.source).convert("RGB")
    for width in args.widths:
        out = image if width >= image.width else image.resize(
            (width, round(image.height * width / image.width)), Image.LANCZOS)
        dest = args.source.with_name(f"{args.source.stem}-{width}w.webp")
        out.save(dest, "WEBP", quality=args.quality, method=6)
        print(f"{dest}: {out.width}x{out.height}, {dest.stat().st_size} bytes")


if __name__ == "__main__":
    main()
