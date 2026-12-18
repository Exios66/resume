"""The MORNINGSTAR vote ledger must match the court record it draws."""

import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PARTIAL = ROOT / "partials/diagrams/_llm-personas-ledger.qmd"
PAGE = ROOT / "docs/projects/llm-personas.html"


class LedgerTests(unittest.TestCase):
    def setUp(self):
        self.svg = PARTIAL.read_text(encoding="utf-8")

    def count(self, cls):
        return len(re.findall(rf'<(?:circle|path) class="{cls}"', self.svg))

    def test_marks_match_the_export_totals(self):
        # The export at b731f9b: 63 votes, 56 yes (one of them the Judge's), 6 no, 1 abstention.
        self.assertEqual(self.count("d-yes") + self.count("d-judge"), 56)
        self.assertEqual(self.count("d-judge"), 1)
        self.assertEqual(self.count("d-no"), 6)
        self.assertEqual(self.count("d-abs"), 1)
        self.assertIn("Of 63 votes, 56 are yes, 6 are no and 1 is an abstention.", self.svg)

    def test_one_row_per_ruling_and_the_rejection_is_marked(self):
        self.assertEqual(len(re.findall(r'<text x="8" y=', self.svg)), 13)
        self.assertEqual(self.svg.count(" rejected<"), 1)

    def test_the_case_study_publishes_the_ledger(self):
        html = PAGE.read_text(encoding="utf-8")
        self.assertIn('aria-labelledby="morningstar-ledger-cap"', html)
        self.assertLess(html.index('id="morningstar-ledger-cap"'), html.index("Votes cast on the winning side"))


if __name__ == "__main__":
    unittest.main()
