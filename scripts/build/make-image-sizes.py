#!/usr/bin/env python3
"""Write smaller WebP copies of a raster figure for its srcset.

A case study's lead screenshot is often far wider than the 720 px text column it
sits in, and a phone would otherwise download the full file. For each width in
WIDTHS below the image's own width this writes <stem>.<width>w.webp next to it.
post-render.py then gives the rendered <img> a srcset of those copies plus the
original, while src and the "Open full size" link keep the original file.

  .venv/bin/python scripts/build/make-image-sizes.py projects/neuron-atlas/figures/steering-studio.jpg

Re-run it when the original changes; _quarto.yml publishes the copies.
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image

# The column is 720 CSS px at most: 1x and 2x desktop, and phones from 1x to 3x.
WIDTHS = (720, 1080, 1440)
QUALITY = 82


def main(paths: list[str]) -> int:
    if not paths:
        print(__doc__.strip(), file=sys.stderr)
        return 2
    for name in paths:
        source = Path(name)
        image = Image.open(source)
        image.load()
        width, height = image.size
        for target in WIDTHS:
            if target >= width:
                continue
            copy = image.convert("RGB").resize((target, round(height * target / width)), Image.LANCZOS)
            out = source.with_name(f"{source.stem}.{target}w.webp")
            copy.save(out, "WEBP", quality=QUALITY, method=6)
            print(f"{out}: {copy.size[0]}x{copy.size[1]}, {out.stat().st_size:,} bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
