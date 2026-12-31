"""The photographs in assets/media: what a page declares about each file is what the file is.

A width that does not match its file makes a browser pick the wrong copy, and a copy no page offers is dead weight.
Photographs also carry private details such as where they were taken, which must not be published.
"""
import re
import struct
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MEDIA = ROOT / "assets" / "media"
PAGES = ("index.qmd", "about.qmd", "research.qmd")
PHOTO = re.compile(r'<a class="fig-zoom photo" href="([^"]+)"[^>]*><picture><source type="image/avif" srcset="([^"]+)" sizes="[^"]+">'
                   r'<img src="([^"]+)" width="(\d+)" height="(\d+)"[^>]* alt="([^"]+)"></picture></a>')


def avif_size(path: Path) -> tuple[int, int]:
    """Width and height from the file's image spatial extents box."""
    data = path.read_bytes()
    at = data.index(b"ispe") + 8
    return struct.unpack(">II", data[at:at + 8])


def jpeg_size(path: Path) -> tuple[int, int]:
    """Width and height from the file's start-of-frame segment."""
    data, at = path.read_bytes(), 2
    while data[at + 1] not in (0xC0, 0xC1, 0xC2):
        at += 2 + struct.unpack(">H", data[at + 2:at + 4])[0]
    height, width = struct.unpack(">HH", data[at + 5:at + 9])
    return width, height


class PhotographTests(unittest.TestCase):
    def setUp(self):
        text = {page: (ROOT / page).read_text(encoding="utf-8") for page in PAGES}
        self.photos = [(page, *found) for page in PAGES for found in PHOTO.findall(text[page])]
        # Every photo link is in the shape this file checks, so none is skipped in silence.
        self.assertEqual(len(self.photos), sum(source.count("fig-zoom photo") for source in text.values()))
        self.assertGreaterEqual(len(self.photos), 10)

    def test_each_copy_is_as_wide_as_the_page_says_and_keeps_the_shape(self):
        for page, href, srcset, src, width, height, _ in self.photos:
            with self.subTest(page=page, photo=src):
                self.assertEqual(href, src)
                self.assertEqual(jpeg_size(ROOT / src), (int(width), int(height)))
                widths = []
                for candidate in srcset.split(", "):
                    name, declared = candidate.split(" ")
                    real = avif_size(ROOT / name)
                    self.assertEqual(f"{real[0]}w", declared, name)
                    self.assertLessEqual(abs(real[1] - real[0] * int(height) / int(width)), 1, name)
                    widths.append(real[0])
                self.assertEqual(widths, sorted(set(widths)))
                # The largest copy has every pixel of the original, for the photo viewer.
                self.assertEqual(widths[-1], int(width))

    def test_no_copy_is_left_that_no_page_offers(self):
        offered = {Path(candidate.split(" ")[0]).name for photo in self.photos for candidate in photo[2].split(", ")}
        self.assertEqual({path.name for path in MEDIA.glob("*.avif")}, offered)

    def test_published_photographs_carry_no_camera_or_location_details(self):
        files = {ROOT / photo[1] for photo in self.photos} | set(MEDIA.glob("*.avif"))
        for path in sorted(files):
            data = path.read_bytes()
            for mark in (b"Exif\0\0", b"http://ns.adobe.com/xap/", b"Photoshop 3.0", b"application/rdf+xml"):
                with self.subTest(file=path.name, mark=mark):
                    self.assertNotIn(mark, data)


if __name__ == "__main__":
    unittest.main()
