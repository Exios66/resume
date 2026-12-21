"""Project cards state what their case studies measured, in the case studies' own terms.

Each card's figures are checked against its case study (the source of truth), and the vague or
inaccurate wording the cards used before is rejected. Run from the repository root after a render:
python3 -m pytest -q tests/python/test_card_claims.py
"""

import html as htmllib
import re
import unittest

import test_links as checks

PAGES = ("index.html", "projects/index.html", "research.html")
# A card's section id comes from its title; these titles differ from their case study's file name.
SLUGS = {"telematics-risk-model": "telematics-risk", "morningstar": "llm-personas",
         "the-mandalay-bay": "degen-llms", "the-neural-architecture-of-truth-and-deception": "natd"}


def cards(name):
    """Map each card's section id to its visible text on one built page."""
    page = (checks.DOCS / name).read_text(encoding="utf-8")
    found = {}
    for match in re.finditer(r'<section id="([^"]+)" class="[^"]*\bcard\b[^"]*"[^>]*>(.*?)</section>', page, re.S):
        text = re.sub(r"<[^>]+>", " ", match.group(2))
        found[SLUGS.get(match.group(1), match.group(1))] = " ".join(htmllib.unescape(text).split())
    return found


def study(slug):
    page = (checks.DOCS / f"projects/{slug}.html").read_text(encoding="utf-8")
    page = re.sub(r"<(script|style)\b.*?</\1>", " ", page, flags=re.S)
    return " ".join(htmllib.unescape(re.sub(r"<[^>]+>", " ", page)).split())


# Card id -> (phrase on the Projects card, phrase in its case study) pairs. Each figure is checked
# with the words around it on both sides, so a bare number cannot match an unrelated date or count.
FIGURES = {
    "digital-mailroom": [("for $0.83", "$0.83 billed to sort 1,000 documents"),
                         ("for $5.02", "against $5.02 for Haiku 5.5"),
                         ("sent 593 documents to review", "where Haiku sent 593")],
    "mailroom-ml": [("310 of 323", "(310 / 323)"),
                    ("126 were confident enough to skip the LLM check, before the other routing checks",
                     "(126 of 323), before the other routing checks: an upper bound"),
                    ("0.94 confidence cutoff", "picks 0.94 as the confidence cutoff")],
    "neuron-atlas": [("8,192 MLP neurons", "8,192 neurons tested"),
                     ("Only 41 beat every random control", "Only 41 of 8,192 neurons beat every random control"),
                     ("32 expected by chance", "the 32 that chance alone would give"),
                     ("21 of those still beat 95% of fresh controls", "21 of those 41 still beat 95% of fresh random controls")],
    "telematics-risk": [("100,000 policies", "100,000 policies was generated"),
                        ("scored on 15,000 held-out drivers", "0.28 to 0.74 on 15,000 held-out drivers"),
                        ("Gini from 0.28 to 0.56", "Gini 0.28 to 0.56"),
                        ("LightGBM on all the telematics fields reached 0.74", "LightGBM, all telematics fields 0.173 0.742"),
                        ("(0.695 on the GLM’s own features)", "LightGBM, the GLM’s 11 telematics features 0.191 0.695"),
                        ("354 Irish drivers", "354 Irish drivers")],
    "rvl-cdip-classifier": [("from 529 to 665 correct on the same 800", "the untuned prompt got 529 right (66.1%), the final one 665 (83.1%)"),
                            ("99.4% on the pages it was tuned on (157 of 158 scored)", "99.4% (157 of 158) with v11.8"),
                            ("82.6% on a 1,120-page", "82.6% (925 of 1,120"),
                            ("its overlap with the tuning pages was not checked", "its overlap with the tuning pages was not checked")],
    "loss-ledger": [("332 US insurer books, each one insurer group in one line of business", "One insurer group in one line of business"),
                    ("caught 76% of outcomes", "76% of actual outcomes fell inside the nominal 95% intervals"),
                    ("Bornhuetter–Ferguson’s caught 90%", "Bornhuetter–Ferguson’s 95% intervals caught 90%"),
                    ("prices French motor insurance on 678,013 real policies", "It uses 678,013 real policies"),
                    ("SQL patterns on a synthetic ledger", "SQL patterns on a synthetic ledger")],
    "crypto-signal-research": [("pre-registered 60 trading variants", "0 of 60 pre-registered trading variants profitable after costs"),
                               ("56 were profitable before costs", "56 were profitable before them"),
                               ("lost 46 basis points a day", "−46 bp a day, net, for the frozen best variant")],
    "mailroom-corpus-eda": [("3,302 documents in five classes", "3,302 documents in 5 classes"),
                            ("13,753 contract-clause annotations", "13,753 of 13,753 contract clause annotations")],
    "psychometric-digital-twin": [("241 survey respondents", "241 survey respondents analysed"),
                                  ("missed by 5.02 points", "5.02 (DeepSeek, second prompt version)"),
                                  ("guessing the mean (4.93)", "always predicting the cohort mean gives 4.93"),
                                  ("Cross-validated Ridge regression missed by 4.49", "Ridge reaches 4.49"),
                                  ("The LLM scores are single runs", "the LLM runs are single passes"),
                                  ("the mean guess is scored on the same people", "the constant-guess figure is computed on the same people")],
    "natd": [("11 of the 18", "Deceitful personas, 11 sessions"),
             ("flagged in 1 session", "1 of 18 sessions in which the participant flagged"),
             ("rose 12.3 points", "Exam scores rose 12.3 points"),
             ("fell 1.0 after deceitful", "fell 1.0 point after deceitful ones")],
    "claims-desk-mcp": [("3,060 held-out episodes", "3,060 held-out test episodes"),
                        ("(97.1% against 99.0%)", "97.1% task success for GPT-6 Luna against 99.0%"),
                        ("8.5× lower cost per task ($0.00012 against $0.00102)", "8.5× cheaper per task than Haiku for Luna ($0.00012 against $0.00102)")],
    "degen-llms": [("37 slot machines on 8 floors", "37 slot machines on 8 floors"),
                   ("744 make-believe futures and options", "744 make-believe futures and options contracts")],
    "wave-laboratory": [("11 hulls, from a lifeboat to an aircraft carrier", "11 parametric hulls, from a lifeboat to an aircraft carrier"),
                        ("40 automated tests check the physics against known results", "40 that check the physics against known results")],
    "langtons-ant": [("gallery of 20 published rule sets", "20 ready-made rule sets (machines) in the gallery")],
    "mapreduce-reloaded": [("3.7× faster than one", "3.7× faster with four workers than with one"),
                           ("four workers sharing one 4-CPU virtual machine ran 3.7× faster than one", "counting words in 1 GiB of text"),
                           ("(sort 3.1×, grep 2.0×)", "word count 3.7×, sort 3.1× and grep 2.0× faster than one")],
}

# Wording the cards used before that was vague, inaccurate or contradicted the case study.
VAGUE = [
    "at an eighth of the cost",             # the measured ratio is 8.5×
    "a judge and a scribe. They",           # only the five personas vote; the judge breaks ties
    "Qwen classified",                      # the model is qwen3.7-flash
    "each one company and one line",        # a book is one insurer group in one line of business
    "126 could skip the LLM check",         # 126 met the confidence test before the other routing checks
    "Langton’s ant, 20 published turmite",  # the gallery of 20 includes the classic ant
    "99.4% on the 160 pages",               # 157 of 158 scored pages; two calls returned nothing
    "leans on premium",                     # name the method: Bornhuetter–Ferguson
    "neurons in TinyStories and",           # TinyStories is the dataset; the model is TinyStories-8M
    "Some bots",                            # 11 of the 18 sessions used deceitful personas
    "Play a hand",                          # the casino is slots and make-believe contracts
    "the confidence threshold I set",       # the cutoff was picked on the test set: an upper bound
    "that pattern disappeared",             # say what did not replicate
    "I wrote a separate implementation in Python and compared the outputs",  # Python is a reference, not a worker
]


# The cards Home and Research feature, each checked against FIGURES above.
FEATURED = {"index.html": {"digital-mailroom", "mailroom-ml", "neuron-atlas", "telematics-risk"},
            "research.html": {"digital-mailroom", "mapreduce-reloaded", "psychometric-digital-twin"}}


class CardClaimTests(unittest.TestCase):
    def test_projects_cards_state_their_case_studies_figures(self):
        projects = cards("projects/index.html")
        for slug, pairs in FIGURES.items():
            for card_phrase, study_phrase in pairs:
                with self.subTest(card=slug, figure=card_phrase):
                    self.assertIn(card_phrase, projects[slug])
                    self.assertIn(study_phrase, study(slug))

    def test_home_and_research_cards_state_figures_from_their_case_studies(self):
        # Home and Research cards are shorter than their Projects cards. Checked page by page,
        # every listed card on each page must state at least one of its checked figures, and the
        # cards each page is meant to carry must be there, so a dropped card cannot pass unseen.
        for name, expected in FEATURED.items():
            with self.subTest(page=name, check="cards present"):
                self.assertLessEqual(expected, set(cards(name)), f"{name} is missing a featured card")
        for name in ("index.html", "research.html"):
            for slug, text in cards(name).items():
                if slug not in FIGURES:
                    continue
                with self.subTest(page=name, card=slug):
                    stated = [card for card, _ in FIGURES[slug] if card in text]
                    self.assertTrue(stated, f"{slug} on {name} states none of its checked figures")

    def test_cards_avoid_vague_or_contradicted_wording(self):
        for name in PAGES:
            for slug, text in cards(name).items():
                for phrase in VAGUE:
                    with self.subTest(page=name, card=slug, phrase=phrase):
                        self.assertNotIn(phrase, text)

    def test_comparisons_keep_their_caveats_on_every_page(self):
        # A figure that is only comparable with its caveat carries the caveat wherever it appears.
        for name in PAGES:
            found = cards(name)
            if "psychometric-digital-twin" in found and "4.93" in found["psychometric-digital-twin"]:
                with self.subTest(page=name, card="psychometric-digital-twin"):
                    self.assertIn("not a like-for-like ranking", found["psychometric-digital-twin"])
            if "telematics-risk" in found and "0.74" in found["telematics-risk"]:
                with self.subTest(page=name, card="telematics-risk"):
                    self.assertIn("LightGBM on all the telematics fields reached 0.74", found["telematics-risk"])
            if "digital-mailroom" in found and "$5.02" in found["digital-mailroom"]:
                with self.subTest(page=name, card="digital-mailroom"):
                    self.assertIn("593", found["digital-mailroom"])
                    self.assertRegex(found["digital-mailroom"], r"(2|both of its) errors")
            if "mapreduce-reloaded" in found and "output bytes" in found["mapreduce-reloaded"]:
                with self.subTest(page=name, card="mapreduce-reloaded"):
                    self.assertIn("output bytes on uncompressed jobs", found["mapreduce-reloaded"])
            if "telematics-risk" in found and "Gini" in found["telematics-risk"]:
                with self.subTest(page=name, card="telematics-risk", check="held-out"):
                    self.assertIn("15,000 held-out drivers", found["telematics-risk"])
            if "digital-mailroom" in found and "593" in found["digital-mailroom"]:
                with self.subTest(page=name, card="digital-mailroom", check="cutoffs"):
                    # Haiku's review count comes from cutoffs fitted to another model.
                    self.assertRegex(found["digital-mailroom"], r"cutoffs (were )?(set|fit|fitted) (for|to) qwen3\.7-flash")
            if "mapreduce-reloaded" in found and "3.7×" in found["mapreduce-reloaded"]:
                with self.subTest(page=name, card="mapreduce-reloaded", check="one machine"):
                    # Four processes on one 4-CPU machine, not four machines.
                    self.assertRegex(found["mapreduce-reloaded"], r"one (4-CPU )?virtual machine")
            if "loss-ledger" in found and "Bornhuetter" in found["loss-ledger"]:
                with self.subTest(page=name, card="loss-ledger"):
                    # 76% is Mack's interval; Bornhuetter–Ferguson was scored against the chain-ladder bootstrap (79%).
                    self.assertIn("bootstrap intervals 79%", found["loss-ledger"])
                    self.assertIn("the chain-ladder bootstrap still scored better on 68% of books", found["loss-ledger"])
            if "rvl-cdip-classifier" in found and "1,120" in found["rvl-cdip-classifier"]:
                with self.subTest(page=name, card="rvl-cdip-classifier"):
                    self.assertIn("not a sealed test", found["rvl-cdip-classifier"])

    def test_untested_projects_say_so(self):
        projects = cards("projects/index.html")
        self.assertIn("haven’t tested whether it beats a single prompt", projects["llm-personas"])
        self.assertIn("a judge who breaks ties and a scribe who records", projects["llm-personas"])
        self.assertIn("No accuracy or cost results are published yet", projects["mailroom-reloaded"])
        self.assertIn("No experiments with real language models are published yet", projects["llm-island"])
        self.assertIn("upper bound", projects["mailroom-ml"])
        self.assertIn("did not replicate", projects["telematics-risk"])


if __name__ == "__main__":
    unittest.main()
