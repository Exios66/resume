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

    def row_totals(self):
        yes = no = abstain = 0
        for tally in re.findall(r'font-weight="600"(?: class="d-accent")?>(\d+-\d+-\d+)', self.svg):
            y, n, a = (int(part) for part in tally.split("-"))
            yes += y
            no += n
            abstain += a
        return yes, no, abstain

    def test_marks_match_the_export_totals(self):
        # The export at 5849fc9: 63 ballots, 56 yes (one of them the Judge's), 6 no, 1 abstention.
        self.assertEqual(self.count("d-yes") + self.count("d-judge"), 56)
        self.assertEqual(self.count("d-judge"), 1)
        self.assertEqual(self.count("d-no"), 6)
        self.assertEqual(self.count("d-abs"), 1)
        self.assertIn("The record holds 63 ballots: 56 yes, 6 no and 1 abstention.", self.svg)

    def test_judge_marks_are_diamonds_and_row_tallies_count_the_double_vote(self):
        # Forced colours paint yes and Judge marks the same CanvasText, so the Judge needs its own shape.
        self.assertEqual(len(re.findall(r'<path class="(?:d-key )?d-judge"', self.svg)), 2)
        self.assertNotIn('<circle class="d-judge"', self.svg)
        self.assertNotIn('<circle class="d-key d-judge"', self.svg)
        # Printed row tallies count the Judge twice, so they sum to 57 yes rather than 56 ballots.
        self.assertEqual(self.row_totals(), (57, 6, 1))
        self.assertIn("the printed rows add to 57 yes, 6 no and 1 abstention.", self.svg)

    def test_one_row_per_ruling_and_the_rejection_is_marked(self):
        self.assertEqual(len(re.findall(r'<text x="8" y=', self.svg)), 13)
        self.assertEqual(self.svg.count(" rejected<"), 1)

    def test_the_case_study_publishes_the_ledger(self):
        html = PAGE.read_text(encoding="utf-8")
        self.assertIn('aria-labelledby="morningstar-ledger-cap"', html)
        self.assertLess(html.index('id="morningstar-ledger-cap"'), html.index("Votes cast on the winning side"))


if __name__ == "__main__":
    unittest.main()


def test_timeline_provenance_matches_the_commits_it_cites():
    """The history cites commits, so it must not say commit history was unused, and the export
    arrived with the 11 December merge, not in a step after it."""
    report = (ROOT / "projects" / "llm-personas" / "report.qmd").read_text(encoding="utf-8")
    assert "did not use commit history" not in report
    assert "export followed" not in report
    december = next(line for line in report.splitlines() if line.startswith("- **2026-12-11"))
    assert "(228d0d7, below). That merge also brought in the court-record export" in december
    assert "merged as 5849fc9, then moved" in december


ON_MAIN = {"c5e0164", "228d0d7", "07e0851", "5849fc9"}


def cited_commits(text):
    """Every word of 7 to 40 hex characters, cut to the 7 that the pages use. Nothing that looks like an id is
    skipped, so a date such as 20260216 or a word such as defaced would fail the page test: reword it there."""
    return {i[:7] for i in re.findall(r"(?<![0-9a-zA-Z])[0-9a-f]{7,40}(?![0-9a-zA-Z])", text)}


def test_cited_commits_finds_every_spelling():
    full = "b731f9b" + "0c" * 16 + "a"
    assert len(full) == 40
    for spelling in ("b731f9b", "b731f9b0", full, "1234567", "deadbee"):
        for text in (f"[export](https://github.com/x/y/blob/{spelling}/a.json)", f"read at {spelling}."):
            assert cited_commits(text) == {spelling[:7]}
    assert cited_commits("case 2026-DEL-005-001 on 2026-02-16") == set()


def test_pages_cite_only_commits_on_main():
    """Issue #265: b731f9b and 7ac992f sit on unmerged LLM_Personas branches, so no page may cite them."""
    pages = [ROOT / "projects" / "llm-personas.qmd", *sorted((ROOT / "projects" / "llm-personas").glob("*.qmd"))]
    assert len(pages) == 3
    for page in pages:
        cited = cited_commits(page.read_text(encoding="utf-8"))
        assert cited and cited <= ON_MAIN, (page.name, cited)


def test_archived_records_are_described_as_outside_the_record_not_as_unvoted():
    """Three of the nine archived transcripts hold a vote, so the page may only say that none is a ruling on record."""
    page = (ROOT / "projects" / "llm-personas.qmd").read_text(encoding="utf-8")
    assert "None of them is a ruling" not in page
    assert "None of the nine is among the 13 rulings on record" in page
