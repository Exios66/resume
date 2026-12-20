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


# Card id -> figures the card states, each of which must also appear in the case study.
FIGURES = {
    "digital-mailroom": ["$0.83", "$5.02", "593"],
    "mailroom-ml": ["310", "323", "126", "0.94"],
    "neuron-atlas": ["8,192", "41", "32", "21"],
    "telematics-risk": ["100,000", "0.28", "0.56", "0.74", "354"],
    "rvl-cdip-classifier": ["529", "665", "66.1%", "83.1%", "82.6%"],
    "loss-ledger": ["332", "76%", "90%"],
    "crypto-signal-research": ["60", "56", "46"],
    "mailroom-corpus-eda": ["3,302", "13,753"],
    "psychometric-digital-twin": ["241", "5.02", "4.93", "4.49"],
    "natd": ["12.3", "1.0", "18"],
    "claims-desk-mcp": ["3,060", "97.1%", "99.0%"],
    "degen-llms": ["37", "744"],
    "mapreduce-reloaded": ["3.7×"],
}

# Wording the cards used before that was vague, inaccurate or contradicted the case study.
VAGUE = [
    "Qwen classified",                      # the model is qwen3.7-flash
    "insurer group",                        # a book is one company and one line, not a group
    "leans on premium",                     # name the method: Bornhuetter–Ferguson
    "neurons in TinyStories and",           # TinyStories is the dataset; the model is TinyStories-8M
    "Some bots",                            # 11 of the 18 sessions used deceitful personas
    "Play a hand",                          # the casino is slots and make-believe contracts
    "the confidence threshold I set",       # the cutoff was picked on the test set: an upper bound
    "that pattern disappeared",             # say what did not replicate
    "I wrote a separate implementation in Python and compared the outputs",  # Python is a reference, not a worker
]


class CardClaimTests(unittest.TestCase):
    def test_card_figures_come_from_their_case_studies(self):
        seen = set()
        for name in PAGES:
            for slug, text in cards(name).items():
                for figure in FIGURES.get(slug, []):
                    if figure not in text:
                        continue
                    seen.add(slug)
                    with self.subTest(page=name, card=slug, figure=figure):
                        self.assertIn(figure, study(slug))
        self.assertEqual(seen, set(FIGURES), "every listed card states at least one checked figure")

    def test_cards_avoid_vague_or_contradicted_wording(self):
        for name in PAGES:
            for slug, text in cards(name).items():
                for phrase in VAGUE:
                    with self.subTest(page=name, card=slug, phrase=phrase):
                        self.assertNotIn(phrase, text)

    def test_untested_projects_say_so(self):
        projects = cards("projects/index.html")
        self.assertIn("haven’t tested whether it beats a single prompt", projects["llm-personas"])
        self.assertIn("No accuracy or cost results are published yet", projects["mailroom-reloaded"])
        self.assertIn("No experiments with real language models are published yet", projects["llm-island"])
        self.assertIn("upper bound", projects["mailroom-ml"])
        self.assertIn("did not replicate", projects["telematics-risk"])


if __name__ == "__main__":
    unittest.main()
