"""Every case study reads on its own for someone who has never seen the project.

The standard (December 2026): a page opens by saying in plain words what the project is,
gives its headline numbers under "At a glance" with labels that say what each number
measures, and explains a specialist term where it is first relied on. These checks read the
page sources, because the order of the opening is clearest there.
"""

import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
PROJECTS = ROOT / "projects"
CASE_STUDIES = sorted(p for p in PROJECTS.glob("*.qmd") if p.name != "index.qmd")

# Openers that describe the repository, the course or the browser, not the project.
STALE_OPENERS = ("The repository is called", "Final project for", "The lab needs",
                 "A pilot study from the", "One LangGraph pipeline for", "A compressed, deployment-ready")

# Plain-language explanations a reader needs on each page. Each phrase is part of one.
EXPLAINED = {
    "telematics-risk.qmd": ("## Terms used on this page", "**Gini.**", "**Off-balance.**", "**Credibility.**",
                            "**GLM (generalized linear model).**", "0.5 is a coin flip"),
    "mailroom-ml.qmd": ("it should be right about nine times in ten", "the average gap between stated confidence",
                        "**Release names.**", "F1 is a 0-to-1 score", "A head is a small output layer"),
    "digital-mailroom.qmd": ("large language model (LLM)", "Deterministic scoring means", "A decision model answers",
                             "0.5 is a coin flip"),
    "mailroom-reloaded.qmd": ("called only at fixed points", "In a hash chain each entry"),
    "mailroom-corpus-eda.qmd": ("a stratum is one subclass within a class", "correct answers (labels)"),
    "psychometric-digital-twin.qmd": ("0.5 is a coin flip", "mean absolute error (MAE)", "SHAP, a method that"),
    "natd.qmd": ("confidence interval (CI), the range of plausible values", "set by hidden instructions (a system prompt)"),
    "neuron-atlas.qmd": ("small units called neurons", "(steering)", "switch a neuron off (ablation)"),
    "wave-laboratory.qmd": ("a fast way to add thousands of waves at once", "a background thread"),
    "mapreduce-reloaded.qmd": ("survive the ones that fail", "LATE is a later, published rule", "(a write-ahead log)",
                               "is called a straggler", "Section numbers such as"),
    "langtons-ant.qmd": ("Langton's ant is a two-rule program",),
    "aeroglobe.qmd": ("timed reports of one aircraft's position",),
    "llm-personas.qmd": ("makes a language model argue before it decides", "personas (characters the model plays)"),
    "degen-llms.qmd": ("The house edge is the share of each bet the game keeps", "three.js, a 3D library for the web"),
    "crypto-signal-research.qmd": ("Pre-registered means", "A basis point (bp) is 0.01%"),
    "ai-build-out-ledger.qmd": ("**Equal weight** means", "A **random walk** is a path", "a short code that changes if any byte does",
                                "**I picked the companies with hindsight.**"),
    "llm-island.qmd": ("run by a large language model (LLM)", "two-hour steps (ticks)", "(the mock model)"),
    "claims-desk-mcp.qmd": ("meaning not more than 8 points worse", "Model Context Protocol (MCP)"),
    "loss-ledger.qmd": ("## Terms used on this page", "**Reserve.**", "**Chain-ladder.**", "**Coverage.**",
                        "**Probability integral transform (PIT).**", "**Bootstrap interval.**", "**Interval score.**",
                        "**Pre-registration.**", "planned in writing before its final scoring"),
    "rvl-cdip-classifier.qmd": ("A **slice** is a fixed set of pages", "**exact-match accuracy**"),
}


def words(text):
    return len(re.findall(r"[A-Za-z0-9][\w'’.%-]*", text))


def opening(source):
    """Return the prose lines between the page title and the "At a glance" heading."""
    start = source.index("{.page-title}")
    end = source.index("\n## At a glance", start)
    lines, depth = [], 0
    for line in source[start:end].splitlines()[1:]:
        if line.startswith(":::"):
            depth += 1 if line.strip() != ":::" else -1
            continue
        if depth > 0 or not line.strip() or line[0] in "[!:{<#":
            continue
        lines.append(line.strip())
    return lines


class CaseStudyNarrativeTests(unittest.TestCase):
    def test_every_case_study_is_covered(self):
        self.assertEqual(sorted(EXPLAINED), [p.name for p in CASE_STUDIES])
        self.assertGreaterEqual(len(CASE_STUDIES), 17)

    def test_each_page_opens_by_saying_what_the_project_is(self):
        for page in CASE_STUDIES:
            with self.subTest(page=page.name):
                source = page.read_text(encoding="utf-8")
                self.assertIn("\n## At a glance", source, "headline numbers need their heading")
                lead = opening(source)
                self.assertTrue(lead, "no plain opening paragraph before At a glance")
                self.assertGreaterEqual(words(lead[0]), 15, f"opening is too thin: {lead[0]!r}")
                self.assertFalse(lead[0].startswith(STALE_OPENERS), f"opening describes the wrong thing: {lead[0][:60]!r}")

    def test_headline_numbers_say_what_they_measure(self):
        stat = re.compile(r"^\[([^\]]+)\]\{\.stat-value\} \[(.+)\]\{\.stat-label\}$", re.M)
        for page in CASE_STUDIES:
            with self.subTest(page=page.name):
                found = stat.findall(page.read_text(encoding="utf-8"))
                self.assertGreaterEqual(len(found), 2, "a case study needs at least two headline numbers")
                for value, label in found:
                    self.assertGreaterEqual(words(label), 6, f"{value}: label is too short to explain it: {label!r}")

    def test_specialist_terms_are_explained_where_they_are_used(self):
        for name, phrases in EXPLAINED.items():
            source = (PROJECTS / name).read_text(encoding="utf-8")
            for phrase in phrases:
                with self.subTest(page=name, phrase=phrase):
                    self.assertIn(phrase, source)

    def test_house_edge_is_defined_before_it_is_used(self):
        source = (PROJECTS / "degen-llms.qmd").read_text(encoding="utf-8")
        definition = source.index("The house edge is the share of each bet the game keeps")
        first_use = re.search(r"house edge", source, re.I).start()
        self.assertEqual(first_use, source.index("house edge", definition), "the term appears before its definition")


if __name__ == "__main__":
    unittest.main()
