"""The capstone's industry partner is credited where the work is described, and nowhere else.

The Digital Mailroom case study says once what the partner's part was, and the résumé says it in the
summary and in the project's entry. Every other page calls the project a capstone, without the name.
"""

import re
import unittest

import test_links as checks

try:
    import pypdf
except ImportError:  # pragma: no cover - optional dependency
    pypdf = None

PARTNER = re.compile(r"american\s*family|am\W?fam\b", re.I)
CREDITS = {"projects/digital-mailroom.html": 1, "resume.html": 2}


class PartnerCreditTests(unittest.TestCase):
    def test_only_the_case_study_and_the_resume_name_the_partner(self):
        found = {}
        for page in checks.DOCS.rglob("*.html"):
            count = len(PARTNER.findall(page.read_text(encoding="utf-8")))
            if count:
                found[page.relative_to(checks.DOCS).as_posix()] = count
        self.assertEqual(found, CREDITS)

    def test_the_case_study_says_what_the_partner_was(self):
        study = (checks.DOCS / "projects/digital-mailroom.html").read_text(encoding="utf-8")
        self.assertIn("capstone at UW–Madison, with American Family Insurance as the industry partner", study)

    def test_the_social_card_line_leaves_the_partner_out(self):
        # make-og.py sets the case study's kicker on the picture that link previews show.
        source = (checks.ROOT / "projects/digital-mailroom.qmd").read_text(encoding="utf-8")
        kicker = re.search(r"\[([^\]]+)\]\{\.kicker\}", source).group(1)
        self.assertNotRegex(kicker, PARTNER)

    @unittest.skipIf(pypdf is None, "pypdf not installed")
    def test_the_resume_pdf_matches_the_page(self):
        reader = pypdf.PdfReader(str(checks.DOCS / "assets" / "Jack_Burleson_Resume.pdf"))
        text = re.sub(r"\s+", "", "".join(page.extract_text() for page in reader.pages))
        self.assertEqual(len(PARTNER.findall(text)), CREDITS["resume.html"])


if __name__ == "__main__":
    unittest.main()
