"""Regressions for the résumé content and page split. The PDF is generated from this page.

Run from the repository root: python3 -m pytest -q tests/python/test_resume_content.py
Reads committed source and HTML; no render, browser, or network is needed.
"""

import re
import unittest

import test_links as checks
from test_portfolio_additions import ContentParser


# MapReduce-Reloaded stays unlinked; every other project links its public repository.
PROJECT_REPOS = (
    ("Digital-Mailroom", "https://github.com/LLM-Mailroom-Services/Digital-Mailroom"),
    ("Mailroom-ML", "https://github.com/LLM-Mailroom-Services/mailroom-ml"),
    ("RVL-CDIP-Classifier", "https://github.com/Exios66/RVL-CDIP-Classifier"),
    ("Claims Desk MCP", "https://github.com/Exios66/claims-desk-mcp"),
    ("Telematics Risk Model", "https://github.com/Exios66/telematics-risk"),
    ("Loss Ledger", "https://github.com/Exios66/insurance-sql"),
    ("Psychometric Digital Twin", "https://github.com/Exios66/psych755-jjb"),
    ("Neuron Atlas", "https://github.com/Exios66/LLM_Viz"),
    ("MapReduce-Reloaded", "https://github.com/Exios66/MapReduce-Reloaded"),
)
SECTIONS = ("Professional Summary", "Education", "Professional Experience",
            "Projects", "Technical Skills")


def normalize(text):
    # Pandoc uses smart apostrophes and adds a word joiner before external icons.
    return " ".join(text.replace("’", "'").replace("\u2060", "").split())


class ResumeContentTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.parser = ContentParser(checks.DOCS / "resume.html")
        cls.source = (checks.ROOT / "resume.qmd").read_text(encoding="utf-8")

    def one(self, elements, tag=None, class_name=None):
        matches = [attrs for element, attrs in elements
                   if (tag is None or element == tag)
                   and (class_name is None or class_name in checks.classes(attrs))]
        self.assertEqual(len(matches), 1, f"Expected one {tag or '*'} with class {class_name}")
        return matches[0]

    def section(self, title):
        elements = self.parser.elements
        headings = [(i, attrs) for i, (tag, attrs, _) in enumerate(elements)
                    if tag == "h2" and self.parser.text(attrs) == title]
        self.assertEqual(len(headings), 1, f"Expected one {title} section")
        start, _ = headings[0]
        end = next((i for i in range(start + 1, len(elements))
                    if elements[i][0] == "h2"), len(elements))
        return [(tag, attrs) for tag, attrs, _ in elements[start + 1:end]]

    def entries(self, title):
        return [attrs for tag, attrs in self.section(title)
                if tag == "div" and "entry" in checks.classes(attrs)]

    def project_name(self, entry):
        head = self.one(self.parser.children(entry), class_name="entry-head")
        return normalize(self.parser.text(self.one(self.parser.children(head), tag="strong")))

    def project_text(self, name):
        matches = [entry for entry in self.entries("Projects") if self.project_name(entry) == name]
        self.assertEqual(len(matches), 1, f"Expected one entry for {name}")
        return normalize(self.parser.text(matches[0]))

    def test_source_and_published_sections_follow_the_two_page_order(self):
        source_headings = re.findall(r"^## (.+?)(?: \{[^}]*\})?$", self.source, re.M)
        self.assertEqual(source_headings, list(SECTIONS))
        headings = [self.parser.text(attrs) for tag, attrs, _ in self.parser.elements if tag == "h2"]
        self.assertEqual(headings, list(SECTIONS))

    def test_only_projects_requests_a_new_printed_page(self):
        markers = [(tag, attrs) for tag, attrs, _ in self.parser.elements
                   if "print-new-page" in checks.classes(attrs)]
        self.assertEqual(len(markers), 1)
        tag, attrs = markers[0]
        self.assertEqual((tag, self.parser.text(attrs)), ("h2", "Projects"))
        self.assertEqual(re.findall(r"^## .*print-new-page.*$", self.source, re.M),
                         ["## Projects {.print-new-page}"])

    def test_summary_keeps_the_partner_and_collaboration_context(self):
        paragraphs = [self.parser.text(attrs) for tag, attrs in self.section("Professional Summary")
                      if tag == "p"]
        self.assertEqual(len(paragraphs), 1)
        for claim in ("UW–Madison (Dec 2026)", "American Family Insurance",
                      "biweekly working sessions", "Enterprise Data Science lead"):
            with self.subTest(claim=claim):
                self.assertIn(claim, paragraphs[0])

    def test_education_entries_retain_degrees_awards_and_v16_coursework(self):
        entries = self.entries("Education")
        self.assertEqual(len(entries), 2)
        for entry, school, degree, gpa in (
            (entries[0], "University of Wisconsin–Madison", "M.S., Psychology: Data Science in Human Behavior", "GPA: 3.56"),
            (entries[1], "University of Wisconsin–Parkside", "B.S., Psychology", "GPA: 3.79"),
        ):
            with self.subTest(school=school):
                text = normalize(self.parser.text(entry))
                for claim in (school, degree, gpa):
                    self.assertIn(claim, text)
        for claim in ("August 2025 – December 2026", "roughly 95% of coursework is data science", "heavy data science concentration",
                      "Spark, gRPC services, HDFS, Parquet, SQL, Docker", "Industry capstone"):
            self.assertIn(claim, normalize(self.parser.text(entries[0])))
        for claim in ("Provost's List (7x)", "Dean's List (8x)", "300 lab hours",
                      "psychopharmacology, psychometrics", "neuroethics, and pre-law"):
            self.assertIn(claim, normalize(self.parser.text(entries[1])))

    def test_experience_order_and_dates_match_v16(self):
        entries = self.entries("Professional Experience")
        expected = (
            ("UW–Madison Recreation & Wellbeing — Building Services", "Jun 2026 – Present"),
            ("Avis Budget Group — Driver & Logistics", "Jun 2026 – Present"),
            ("UW–Parkside — Undergrad Researcher, Cognitive Neuroscience Lab", "Jun 2024 – Aug 2025"),
            ("Meijer Distribution — Logistics Coordinator", "Jul 2020 – Aug 2025"),
        )
        self.assertEqual(len(entries), len(expected))
        for entry, (role, date) in zip(entries, expected):
            with self.subTest(role=role):
                head = self.one(self.parser.children(entry), class_name="entry-head")
                children = self.parser.children(head)
                self.assertEqual(self.parser.text(self.one(children, tag="strong")), role)
                self.assertEqual(self.parser.text(self.one(children, class_name="date")), date)
        self.assertIn("Dr. Melissa Gregg", self.parser.text(entries[2]))
        meijer = self.parser.text(entries[-1])
        self.assertIn("64 daily deliveries", meijer)
        self.assertIn("below 1% through root-cause investigation", meijer)
        self.assertNotIn("trailers", meijer)

    def test_dates_sit_outside_the_title_box_so_they_stay_on_the_first_line(self):
        heads = [attrs for tag, attrs, _ in self.parser.elements
                 if "entry-head" in checks.classes(attrs)
                 and any("date" in checks.classes(a) for _, a in self.parser.children(attrs))]
        self.assertEqual(len(heads), 6)
        for head in heads:
            children = self.parser.children(head)
            main = self.one(children, class_name="head-main")
            inside = self.parser.children(main)
            with self.subTest(head=self.parser.text(main)):
                self.one(inside, tag="strong")
                self.one(inside, class_name="sub")
                self.assertFalse([a for _, a in inside if "date" in checks.classes(a)])

    def test_alignment_gym_distinguishes_the_pilot_from_published_results(self):
        page = (checks.DOCS / "research.html").read_text(encoding="utf-8")
        section = page.split('id="alignment-gym"', 1)[1].split("<h2", 1)[0]
        self.assertIn("Preliminary pilot testing complete", section)
        self.assertIn("haven't published results", normalize(section))
        self.assertNotIn("no pilot batch", section.lower())

    def test_research_covers_both_universities_before_independent_work(self):
        """The Parkside research once sat below everything else, with nothing at the top pointing to it."""
        page = (checks.DOCS / "research.html").read_text(encoding="utf-8")
        research = ContentParser(checks.DOCS / "research.html")
        headings = [(research.text(attrs), checks.attr(attrs, "id")) for tag, attrs, _ in research.elements if tag == "h2"]
        self.assertEqual([text for text, _ in headings[:3]], [
            "Graduate research at UW–Madison", "Undergraduate research at UW–Parkside", "Independent AI-safety research"])
        # The homepage and Projects link to this address.
        self.assertIn('id="cognitive-neuroscience-lab-uwparkside"', page)
        jump = page.split('class="project-jump"', 1)[1].split("</nav>", 1)[0]
        targets = re.findall(r'href="#([^"]+)"', jump)
        self.assertEqual(targets, ["graduate-research-at-uwmadison", "cognitive-neuroscience-lab-uwparkside",
                                   "independent-ai-safety-research"])
        for target in targets:
            self.assertEqual(page.count(f'id="{target}"'), 1, target)
        self.assertLess(page.index('class="project-jump"'), page.index("<h2"))

    def test_every_page_gives_the_same_gpas(self):
        for name, figures in (("about", ["3.56", "3.79"]), ("research", ["3.56", "3.79"]), ("resume", ["3.56", "3.79"])):
            with self.subTest(page=name):
                page = (checks.DOCS / f"{name}.html").read_text(encoding="utf-8")
                self.assertEqual(re.findall(r"GPA:? ([0-9.]+[0-9])", re.sub(r"<[^>]+>", "", page)), figures)

    def test_research_presentations_name_both_venues_on_both_pages(self):
        research = ContentParser(checks.DOCS / "research.html")
        resume_items = [self.parser.text(attrs) for tag, attrs in self.section("Professional Experience")
                        if tag == "li"]
        research_items = [research.text(attrs) for tag, attrs, _ in research.elements if tag == "li"]
        for page, items in (("resume.html", resume_items), ("research.html", research_items)):
            with self.subTest(page=page):
                presentations = [text for text in items if "Presented" in text]
                self.assertEqual(len(presentations), 1)
                for claim in ("2025 Midwestern Psychological Association",
                              "Chicago", "Research in the Rotunda"):
                    self.assertIn(claim, presentations[0])

    def test_skills_follow_projects_in_their_v16_categories(self):
        elements = self.section("Technical Skills")
        labels = [self.parser.text(attrs) for tag, attrs in elements if tag == "dt"]
        values = [self.parser.text(attrs) for tag, attrs in elements if tag == "dd"]
        expected = {
            "Languages & Data": ("PyArrow", "Hive", "JavaScript/TypeScript", "Git"),
            "Machine Learning": ("ensemble methods", "resampling methods", "Lasso/Ridge", "neural networks"),
            "AI Engineering": ("LangChain", "bias & robustness evals", "vLLM", "Ollama", "OpenRouter"),
            "Engineering & Cloud Services": ("gRPC", "Apache Spark, PySpark", "HDFS", "shell scripting (bash)",
                                             "CHTC", "GCP"),
        }
        self.assertEqual(labels, list(expected))
        self.assertEqual(len(values), len(labels))
        for label, value in zip(labels, values):
            for skill in expected[label]:
                with self.subTest(category=label, skill=skill):
                    self.assertIn(skill, value)

    def test_nine_projects_in_order_link_to_public_repositories_only(self):
        entries = self.entries("Projects")
        self.assertEqual(len(entries), len(PROJECT_REPOS))
        actual = []
        for entry in entries:
            head = self.one(self.parser.children(entry), class_name="entry-head")
            links = [attrs for tag, attrs in self.parser.children(head) if tag == "a"]
            self.assertLessEqual(len(links), 1)
            actual.append((self.project_name(entry), checks.attr(links[0], "href") if links else None))
        self.assertEqual(actual, list(PROJECT_REPOS))
        for name, url in PROJECT_REPOS:
            with self.subTest(project=name):
                self.assertIn(f"**[{name}]({url})**" if url else f"**{name}**", self.source)
        self.assertNotIn("alignment-gym", self.source.lower().replace("**alignment-gym**", ""))

    def test_project_claims_match_v16_and_the_source_repositories(self):
        claims = {
            "Digital-Mailroom": ("5 Python packages", "Enterprise Data Science division",
                                 "unified LangGraph pipeline", "reproducible Docker environment"),
            "Mailroom-ML": ("ModernBERT document classifier", "data lineage tracking",
                            "probability calibration", "ONNX export for FastAPI serving on Modal"),
            "RVL-CDIP-Classifier": ("16 RVL-CDIP categories", "300-DPI", "OpenRouter vision models",
                                    "29 prompt versions", "cost projections"),
            "Telematics Risk Model": ("100,000 synthetic policies", "Gini from 0.28 to 0.74", "61% of the gain",
                                      "fileable Poisson GLM", "fairness-tested"),
            "Claims Desk MCP": ("eight role-checked, audited tools", "non-inferior to Claude Haiku 5.5",
                                "97.1% vs 99.0% task success", "8.5× lower cost"),
            "Loss Ledger": ("332 real US insurer books", "nominal 95% intervals caught 76% of outcomes"),
            "Psychometric Digital Twin": ("241 complete respondents from 252 matched survey records", "factor analysis",
                                          "Ollama/OpenRouter/vLLM", "bias by demographic group"),
            "Neuron Atlas": ("8,192", "random-direction controls", "TypeScript GPT-Neo",
                             "KV cache", "Playwright"),
            "MapReduce-Reloaded": ("Dean & Ghemawat, OSDI 2004", "gRPC coordinator/worker protocol",
                                   "Docker Compose", "same protobuf contract and file format"),
        }
        for name, expected in claims.items():
            text = self.project_text(name)
            for claim in expected:
                with self.subTest(project=name, claim=claim):
                    self.assertIn(claim, text)

    def test_stale_metrics_and_dates_do_not_return_to_the_public_resume(self):
        page = self.one([(tag, attrs) for tag, attrs, _ in self.parser.elements], class_name="page")
        text = normalize(self.parser.text(page))
        for stale in (r"\b(?:10|ten|7|seven) Python packages\b", r"\b99\.4%",
                      r"\bJan 2026 – Present\b", r"\bJul 2020 – Dec 2025\b"):
            with self.subTest(stale=stale):
                self.assertNotRegex(text, stale)
        self.assertFalse([attrs for tag, attrs, _ in self.parser.elements
                          if tag == "a" and checks.attr(attrs, "href").startswith("tel:")])
        self.assertNotRegex(text, r"(?<!\d)(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}(?!\d)")

if __name__ == "__main__":
    unittest.main()
