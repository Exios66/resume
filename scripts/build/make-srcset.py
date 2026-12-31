"""Write WebP or AVIF srcset variants of a lead screenshot or photograph.

    python3 -m pip install pillow   # once, in any environment
    python3 scripts/build/make-srcset.py projects/wave-laboratory/figures/overview-light.jpg 720 1200

    python3 scripts/build/make-srcset.py assets/media/graduation-portrait.jpg 500 750 1080 --format avif --quality 80

Each width becomes <stem>-<width>w.webp next to the source (quality 78 unless --quality is given, Lanczos,
metadata dropped except the colour profile). Photographs use AVIF at quality 80 with full colour resolution:
measured against the resized original, its mean colour difference is about 1 (CIEDE2000), near the limit of sight,
and it is smaller than WebP at the same fidelity. Offer AVIF in a <picture> with the original as the img src.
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
    parser.add_argument("--quality", type=int, default=QUALITY, help="quality, 1-100 (default 78)")
    parser.add_argument("--format", choices=("webp", "avif"), default="webp", help="output format (default webp)")
    args = parser.parse_args()
    if not 1 <= args.quality <= 100:
        # Checked before any file is opened: Pillow can empty an existing output before it rejects the value.
        parser.error("--quality must be between 1 and 100")
    source = Image.open(args.source)
    # Phone photographs are often Display P3; without its profile a browser would show them duller.
    profile = {"icc_profile": source.info["icc_profile"]} if "icc_profile" in source.info else {}
    options = {"subsampling": "4:4:4", "speed": 4} if args.format == "avif" else {"method": 6}
    image = source.convert("RGB")
    for width in args.widths:
        out = image if width >= image.width else image.resize(
            (width, round(image.height * width / image.width)), Image.LANCZOS)
        dest = args.source.with_name(f"{args.source.stem}-{width}w.{args.format}")
        out.save(dest, args.format.upper(), quality=args.quality, **options, **profile)
        print(f"{dest}: {out.width}x{out.height}, {dest.stat().st_size} bytes")


if __name__ == "__main__":
    main()
