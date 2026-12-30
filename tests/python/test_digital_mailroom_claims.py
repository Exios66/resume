"""The Digital Mailroom capstone is five Python packages (the repo pruned two in DMR-079). Keep every page that counts them in agreement.

Run from the repository root after a render: python3 -m pytest -q tests/python/test_digital_mailroom_claims.py
"""

import re
import unittest

import test_links as checks


def visible_text(path):
    html = path.read_text(encoding="utf-8")
    html = re.sub(r"<(script|style)\b.*?</\1>", " ", html, flags=re.S)
    return " ".join(re.sub(r"<[^>]+>", " ", html).split())


class DigitalMailroomPackageCountTests(unittest.TestCase):
    def test_mailroom_overviews_name_the_dataset_and_explain_review(self):
        for name in ("index.html", "projects/index.html", "research.html"):
            with self.subTest(name=name):
                html = (checks.DOCS / name).read_text(encoding="utf-8")
                section = html.split('id="digital-mailroom"', 1)[1].split("</section>", 1)[0]
                card = " ".join(re.sub(r"<[^>]+>", " ", section).split())
                self.assertIn("Mailroom Dataset", card)
                self.assertIn("review", card)
        research = visible_text(checks.DOCS / "research.html")
        self.assertIn("1,000 labeled documents from the Mailroom Dataset", research)
        self.assertIn("3,302 public and synthetic documents", research)

    def test_no_page_claims_an_old_python_package_count(self):
        stale = re.compile(r"\b(?:ten|10|seven|7)\s+(?:python\s+)?packages\b", re.I)
        for page in checks.DOCS.rglob("*.html"):
            if "site_libs" in page.parts:
                continue
            with self.subTest(page=str(page.relative_to(checks.DOCS))):
                self.assertIsNone(stale.search(visible_text(page)))

    def test_case_study_resume_and_diagram_say_five(self):
        study = visible_text(checks.DOCS / "projects/digital-mailroom.html")
        # The diagram now draws the pipeline's data flow, so the package count lives in the prose.
        # The five named packages come from the Digital-Mailroom README's core-package table (d3520da).
        for text in ("Python packages: routing pipeline, scoring engine", "split the work into five packages",
                     "Five Python packages: the LangGraph routing pipeline"):
            self.assertIn(text, study)
        self.assertRegex(study, r"\b5 Python packages: routing pipeline|\b5\s+Python packages\b")
        self.assertIn("LangGraph pipeline, one of the project’s 5 Python packages", visible_text(checks.DOCS / "resume.html"))

    def test_readme_and_both_project_cards_say_five_packages(self):
        readme = (checks.ROOT / "README.md").read_text(encoding="utf-8")
        lines = [line for line in readme.splitlines()
                 if "[Digital Mailroom](" in line]
        self.assertTrue(lines, "README must link the Digital Mailroom case study")
        for line in lines:
            self.assertRegex(line, r"[Ff]ive Python packages")
        for name in ("index.html", "projects/index.html"):
            with self.subTest(page=name):
                text = visible_text(checks.DOCS / name)
                # The LangGraph pipeline is one of the five packages, not a sixth piece.
                self.assertIn("is five Python packages, including a LangGraph pipeline" if name == "index.html"
                              else "five Python packages to sort claims", text)
                self.assertNotIn("and one LangGraph pipeline", text)
        for line in lines:
            self.assertNotIn("and one LangGraph pipeline", line)


if __name__ == "__main__":
    unittest.main()
