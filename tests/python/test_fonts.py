"""Self-hosted fonts: every unicode-range names exactly the characters its file holds.

A face split into core and extra files (scripts/build/split-font.py) relies on its
unicode-range values: a character listed for a file that lacks it falls back to
another font, and a character the file holds but the range leaves out is never used.
"""
from __future__ import annotations

from pathlib import Path
import re
import unittest

from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
FONTS = ROOT / "assets" / "fonts"
# One rule per line; make-og.py doubles its braces and puts Python expressions in the url.
FACE = re.compile(r"@font-face \{\{? (.*) \}\}?$", re.M)


def codepoints(value: str) -> set[int]:
    points: set[int] = set()
    for part in value.split(","):
        first, _, last = part.strip().removeprefix("U+").partition("-")
        points.update(range(int(first, 16), int(last or first, 16) + 1))
    return points


def faces(text: str) -> list[dict[str, str]]:
    found = []
    for match in FACE.finditer(text):
        body = match.group(1)
        family = re.search(r'font-family: "([^"]+)"', body).group(1)
        weight = re.search(r"font-weight: ([^;]+);", body).group(1)
        url = re.search(r'url\("([^"]+)"\)', body).group(1)
        ranges = re.search(r"unicode-range: ([^;]+);", body)
        found.append({"family": family, "weight": weight, "file": url.rsplit("/", 1)[-1].split("'")[0],
                      "range": ranges.group(1) if ranges else ""})
    return found


class FontFaceTests(unittest.TestCase):
    css = faces((ROOT / "styles.css").read_text(encoding="utf-8"))

    def test_every_font_file_is_used_and_every_rule_has_a_file(self):
        on_disk = {p.name for p in FONTS.glob("*.woff2")}
        named = {face["file"] for face in self.css}
        self.assertEqual(on_disk, named)

    def test_each_unicode_range_matches_its_file(self):
        for face in self.css:
            with self.subTest(file=face["file"]):
                self.assertTrue(face["range"], "a split face needs a unicode-range")
                held = set(TTFont(FONTS / face["file"]).getBestCmap())
                self.assertEqual(codepoints(face["range"]), held)

    def test_files_of_one_face_do_not_overlap(self):
        by_face: dict[tuple[str, str], list[set[int]]] = {}
        for face in self.css:
            by_face.setdefault((face["family"], face["weight"]), []).append(codepoints(face["range"]))
        for key, parts in by_face.items():
            with self.subTest(face=key):
                self.assertEqual(sum(len(p) for p in parts), len(set().union(*parts)))

    def test_social_card_templates_declare_the_site_ranges(self):
        site = {face["file"]: face["range"] for face in self.css}
        for path in ("scripts/build/og-image.html", "scripts/build/make-og.py"):
            declared = faces((ROOT / path).read_text(encoding="utf-8"))
            with self.subTest(path=path):
                self.assertTrue(declared)
                for face in declared:
                    self.assertEqual(face["range"], site[face["file"]], face["file"])


if __name__ == "__main__":
    unittest.main()
