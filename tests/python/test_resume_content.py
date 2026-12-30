"""Regressions for the résumé content and page split. The PDF is generated from this page.

Run from the repository root: python3 -m pytest -q tests/python/test_resume_content.py
Reads committed source and HTML; no render, browser, or network is needed.
"""

import re
import unittest

import test_links as checks
from test_portfolio_additions import ContentParser


# Alignment-Gym is private, so it stays unlinked; every other project links its public repository.
PROJECT_REPOS = (
    ("Mailroom-ML", "https://github.com/LLM-Mailroom-Services/mailroom-ml"),
    ("Telematics Risk Model", "https://github.com/Exios66/telematics-risk"),
    ("Claims Desk MCP", "https://github.com/Exios66/claims-desk-mcp"),
    ("Loss Ledger", "https://github.com/Exios66/insurance-sql"),
    ("MapReduce-Reloaded", "https://github.com/Exios66/MapReduce-Reloaded"),
    ("Alignment-Gym", None),
    ("LLM Island", "https://github.com/Exios66/llm-island"),
    ("Psychometric Digital Twin", "https://github.com/Exios66/psych755-jjb"),
    ("RVL-CDIP-Classifier", "https://github.com/Exios66/RVL-CDIP-Classifier"),
)
SECTIONS = ("Summary", "Technical Skills", "Applied AI Experience", "Projects", "Education",
            "Research Experience", "Professional Experience", "Leadership and Community")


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

    def test_source_and_published_sections_follow_the_v21_order(self):
        source_headings = re.findall(r"^## (.+?)(?: \{[^}]*\})?$", self.source, re.M)
        self.assertEqual(source_headings, list(SECTIONS))
        headings = [self.parser.text(attrs) for tag, attrs, _ in self.parser.elements if tag == "h2"]
        self.assertEqual(headings, list(SECTIONS))

    def test_summary_names_the_degree_the_capstone_and_the_partner(self):
        paragraphs = [self.parser.text(attrs) for tag, attrs in self.section("Summary") if tag == "p"]
        self.assertEqual(len(paragraphs), 1)
        for claim in ("UW–Madison, Dec. 2026", "Primary engineer on a two-person capstone",
                      "American Family Insurance"):
            with self.subTest(claim=claim):
                self.assertIn(claim, paragraphs[0])

    def assert_entry_heads(self, title, expected):
        entries = self.entries(title)
        self.assertEqual(len(entries), len(expected))
        for entry, (name, sub, date) in zip(entries, expected):
            with self.subTest(entry=name):
                head = self.one(self.parser.children(entry), class_name="entry-head")
                children = self.parser.children(head)
                self.assertEqual(normalize(self.parser.text(self.one(children, tag="strong"))), name)
                self.assertEqual(normalize(self.parser.text(self.one(children, class_name="sub"))), sub)
                self.assertEqual(self.parser.text(self.one(children, class_name="date")), date)
        return [normalize(self.parser.text(entry)) for entry in entries]

    def test_education_matches_v21(self):
        madison, parkside = self.assert_entry_heads("Education", (
            ("University of Wisconsin–Madison", "M.S., Psychology: Data Science in Human Behavior",
             "August 2025 – December 2026"),
            ("University of Wisconsin–Parkside", "B.S., Psychology; Focus: Neuroscience",
             "September 2020 – May 2025"),
        ))
        for claim in ("GPA: 3.56", "Excellence in Data Science award (Fall 2026)", "honors big data"):
            self.assertIn(claim, madison)
        for claim in ("GPA: 3.79", "Magna Cum Laude", "Distinguished Achievement Award (2025)",
                      "Dean's List (7x)", "Provost's List (5x)"):
            self.assertIn(claim, parkside)

    def test_experience_titles_and_dates_match_v21(self):
        capstone, = self.assert_entry_heads("Applied AI Experience", (
            ("The Digital Mailroom", "Capstone with American Family Insurance; primary engineer",
             "April 2026 – December 2026"),))
        # The pipeline is one of the five packages. It is not made of five.
        self.assertIn("in a 14-node LangGraph pipeline, one of the project's 5 Python packages", capstone)
        lab, = self.assert_entry_heads("Research Experience", (
            ("UW–Parkside Cognitive Neuroscience Lab", "Undergraduate Researcher", "June 2024 – June 2025"),))
        self.assertIn("Dr. Melissa Gregg", lab)
        meijer, = self.assert_entry_heads("Professional Experience", (
            ("Meijer Distribution", "Individual Contributor, Pleasant Prairie, WI", "July 2020 – January 2026"),))
        self.assertIn("Rose from Warehouse Associate to Retail Loader to Individual Contributor", meijer)
        self.assertIn("errors below 1% on outbound loads", meijer)

    def test_no_page_keeps_the_superseded_dates_titles_or_counts(self):
        """Meijer ended in January 2026 and the lab in June 2025; v21 also corrects the honor-list counts."""
        stale = re.compile(r"Logistics Coordinator|Jul(?:y)? 2020 – Aug(?:ust)? 2025|Meijer Distribution \(2020–2025\)"
                           r"|Jun(?:e)? 2024 – Aug(?:ust)? 2025|February (?:–|to) December 2026"
                           r"|Provost's List (?:\(7x\)|seven times)|Dean's List (?:\(8x\)|eight times)", re.I)
        pages = [*checks.DOCS.rglob("*.html"), checks.ROOT / "README.md"]
        found = [page.name for page in pages if stale.search(normalize(page.read_text(encoding="utf-8")))]
        self.assertEqual(found, [])

    def test_about_gives_the_same_job_and_honors(self):
        about = ContentParser(checks.DOCS / "about.html")
        text = normalize(" ".join(about.text(attrs) for tag, attrs, _ in about.elements if tag == "p"))
        for claim in ("Meijer from July 2020 to January 2026", "warehouse associate to retail loader to individual contributor",
                      "Dean's List seven times and the Provost's List five times", "Magna Cum Laude"):
            with self.subTest(claim=claim):
                self.assertIn(claim, text)

    def test_dates_sit_outside_the_title_box_so_they_stay_on_the_first_line(self):
        heads = [attrs for tag, attrs, _ in self.parser.elements
                 if "entry-head" in checks.classes(attrs)
                 and any("date" in checks.classes(a) for _, a in self.parser.children(attrs))]
        self.assertEqual(len(heads), 5)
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

    def test_research_names_both_venues_and_the_resume_names_the_conference(self):
        research = ContentParser(checks.DOCS / "research.html")
        research_items = [research.text(attrs) for tag, attrs, _ in research.elements if tag == "li"]
        presentations = [text for text in research_items if "Presented" in text]
        self.assertEqual(len(presentations), 1)
        for claim in ("2025 Midwestern Psychological Association", "Chicago", "Research in the Rotunda"):
            self.assertIn(claim, presentations[0])
        lab = " ".join(self.parser.text(attrs) for tag, attrs in self.section("Research Experience") if tag == "li")
        self.assertIn("presented at the 2025 Midwestern Psychological Association conference", lab)

    def test_skills_use_the_v21_groups_on_the_resume_and_about(self):
        expected = {
            "AI Engineering": ("LangGraph", "MCP servers", "human-in-the-loop review", "LLM-as-judge", "Langfuse"),
            "Machine Learning": ("PyTorch", "LightGBM", "confidence calibration", "SHAP", "ONNX"),
            "Statistics & Data Science": ("regression (GLM, ridge, elastic net)", "causal inference", "factor analysis"),
            "Languages & Data Systems": ("Python", "SQL", "Go", "Kafka", "BigQuery", "dbt", "Cassandra"),
            "Engineering & Cloud": ("Docker", "gRPC", "OAuth", "CI/CD (CircleCI, GitHub Actions)", "Google Cloud"),
        }
        about = ContentParser(checks.DOCS / "about.html")
        # Only the skills: the museum's card at the foot of About is a definition list too.
        skills = self.one([(tag, attrs) for tag, attrs, _ in about.elements], class_name="skills")
        about_elements = about.children(skills)
        for page, parser, elements in (("resume", self.parser, self.section("Technical Skills")),
                                       ("about", about, about_elements)):
            labels = [parser.text(attrs) for tag, attrs in elements if tag == "dt"]
            # Drop About's "Used in" lines, so a skill named only there does not count as listed.
            used = [parser.text(attrs) for tag, attrs in elements if tag == "span" and "used-in" in checks.classes(attrs)]
            values = [parser.text(attrs) for tag, attrs in elements if tag == "dd"]
            if page == "about":
                self.assertEqual(len(used), len(values))
                values = [value.replace(note, "") for value, note in zip(values, used)]
            self.assertEqual(labels, list(expected), page)
            self.assertEqual(len(values), len(labels))
            for label, value in zip(labels, values):
                for skill in expected[label]:
                    with self.subTest(page=page, category=label, skill=skill):
                        self.assertRegex(value, rf"(?<![\w-]){re.escape(skill)}(?![\w-])")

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
        # Alignment-Gym is named once and never linked: its repository is private.
        self.assertEqual(self.source.lower().count("alignment-gym"), 1)

    def test_project_claims_match_v21_and_the_source_repositories(self):
        claims = {
            "Mailroom-ML": ("42.8% of filenames", "96% document-type accuracy on 323 test documents",
                            "Expected calibration error was 0.019 over 541 text windows",
                            # Confidence only: the case study says the other routing checks could accept fewer.
                            "On confidence alone, before its other checks, 126 of 323 test documents",
                            "exported to ONNX"),
            "Telematics Risk Model": ("15,000 held-out synthetic drivers", "rose from 0.34 to 0.74",
                                      "Poisson GLM's from 0.28 to 0.56"),
            "Claims Desk MCP": ("8 role-based tools", "non-inferior to Claude Haiku 5.5",
                                "97.1% vs. 99.0% success", "8.5× lower cost per task", "5 of 6 runs"),
            "Loss Ledger": ("332 real insurer portfolios", "only 76% of the time", "from 316 to 6 seconds"),
            "MapReduce-Reloaded": ("3.7× faster on 4 workers than on 1, all sharing one virtual machine and disk",
                                   "On the same machine, backup tasks", "from 17.9 to 11.4 seconds"),
            "Alignment-Gym": ("private, in development", "28 test conditions", "89 planted clues and 89 decoys"),
            "LLM Island": ("in development", "10,356 random stress tests", "377 failed on one bug"),
            "Psychometric Digital Twin": ("241 survey respondents",
                                          # Three scopes, so the three errors do not read as one matched comparison.
                                          "The best LLM, pooled over every level of prompt detail, missed by 5.0 points",
                                          "guessing those respondents' own mean (4.9)",
                                          "Ridge regression, scored at one level (through travel habits), missed by 4.5"),
            "RVL-CDIP-Classifier": ("16 document types", "from 66% with a basic prompt to 83%",
                                    "Overlap with the pages used for tuning was not checked"),
        }
        self.assertEqual(list(claims), [name for name, _ in PROJECT_REPOS])
        for name, expected in claims.items():
            text = self.project_text(name)
            for claim in expected:
                with self.subTest(project=name, claim=claim):
                    self.assertIn(claim, text)

    def test_capstone_figures_match_the_case_study(self):
        """The case study's table is the published source for the 1,000-document comparison."""
        capstone = normalize(self.parser.text(self.entries("Applied AI Experience")[0]))
        study = (checks.ROOT / "projects/digital-mailroom.qmd").read_text(encoding="utf-8")
        for row in ("| jev-1.14 (decision model) | 0.52 | 98.7% | 26 | 2 | 6.4 |",
                    "| Haiku 5.5 (LLM sorter) | 5.02 | 98.3% |", "| qwen3.7-flash (LLM sorter) | 0.83 | 99.8% |"):
            self.assertIn(row, study)
        self.assertIn("sent 26 to a person and let only 2 errors through", capstone)
        self.assertIn("(99.8% vs. 98.3%) at one-sixth the cost", capstone)
        # The comparison was not on wholly unseen documents, and the case study says so too.
        self.assertIn("483 of the 1,000 documents had been read during earlier prompt work", study)
        self.assertIn("on 1,000 documents, 483 of them read during earlier prompt work", capstone)

    def test_sentences_have_35_words_or_fewer(self):
        """The bar and the split are those of scripts/hillclimb/excellence.cjs: a semicolon does not end a sentence."""
        page = self.one([(tag, attrs) for tag, attrs, _ in self.parser.elements], class_name="page")
        items = [self.parser.text(attrs) for tag, attrs in self.parser.children(page) if tag in ("li", "p")]
        self.assertGreater(len(items), 30)
        sentences = [s for item in items for s in re.split(r'(?<=[.!?])\s+(?=["“(A-Z0-9])', normalize(item))]
        self.assertEqual([s for s in sentences if len(s.split()) > 35], [])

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
