"""Regressions for the MapReduce Reloaded case study.

Run from the repository root: python3 -m pytest -q tests/python/test_mapreduce_reloaded.py
These checks read committed pages and assets; no render or network is needed beyond a built docs/.
"""

from pathlib import Path
import re
import unittest
import xml.etree.ElementTree as ET

import test_links as checks
from test_portfolio_additions import ContentParser, assert_diagram_matches_partial, destination


SITE_URL = "https://exios66.github.io/resume/"
PAGE = "projects/mapreduce-reloaded.html"
CODE_URL = "https://github.com/Exios66/MapReduce-Reloaded"
GROUP_ID = "graduate-research"


class MapReduceReloadedTests(unittest.TestCase):
    def read_page(self, name=PAGE):
        path = checks.DOCS / name
        self.assertTrue(path.is_file(), f"Missing published page: {name}")
        return path, ContentParser(path)

    def one(self, parser, tag, **attributes):
        matches = [attrs for element, attrs, _ in parser.elements
                   if element == tag and all(checks.attr(attrs, key) == value
                                             for key, value in attributes.items())]
        self.assertEqual(len(matches), 1, f"Expected one {tag} with {attributes}")
        return matches[0]

    def group_cards(self, parser):
        heading = self.one(parser, "h2", id=GROUP_ID)
        start = next(i for i, (_, attrs, _) in enumerate(parser.elements) if attrs is heading)
        end = next((i for i in range(start + 1, len(parser.elements))
                    if parser.elements[i][0] == "h2"), len(parser.elements))
        return heading, [attrs for _, attrs, _ in parser.elements[start:end] if "card" in checks.classes(attrs)]

    def test_card_sits_with_graduate_research_and_links_to_the_case_study(self):
        page, parser = self.read_page("projects/index.html")
        heading, cards = self.group_cards(parser)
        self.assertEqual(parser.text(heading), "Graduate research")
        self.assertEqual([checks.attr(card, "id") for card in cards], ["mapreduce-reloaded", "psychometric-digital-twin"])
        headings = [attrs for tag, attrs in parser.children(cards[0]) if tag == "h3"]
        self.assertEqual(len(headings), 1)
        links = [attrs for tag, attrs in parser.children(headings[0]) if tag == "a"]
        self.assertEqual(len(links), 1)
        self.assertEqual(destination(page, links[0]), (checks.DOCS / PAGE).resolve())
        text = parser.text(cards[0])
        # The core shipped (README at 6d93f33: phases 0-4 and 7 done); only stretch work remains.
        self.assertIn("Core complete", text)
        self.assertNotIn("WIP", text)
        self.assertNotIn("In active development", text)
        self.assertIn("remaining workers still returned the right word count", text)
        # The implementation details live in the case study, outside the short card.
        study = (checks.DOCS / PAGE).read_text(encoding="utf-8")
        self.assertIn("LATE speculation, an eight-experiment evaluation and the final report", study)
        # v0.6.0 shipped the Python worker (docs/interop.md there).
        self.assertIn("Workers written in Go and Python can now share a cluster", text)
        self.assertNotIn("workers are planned", text)

    def test_group_reuses_an_existing_icon_and_the_sprite_is_unchanged(self):
        _, index = self.read_page("projects/index.html")
        heading, _ = self.group_cards(index)
        uses = [attrs for tag, attrs in index.children(heading) if tag == "use"]
        self.assertEqual([checks.attr(attrs, "href") for attrs in uses], ["#i-book-open"])
        # The icon set lives in site.lua; each built page's sprite keeps only the icons
        # that page uses (post-render.py), so the set is counted at its source.
        source = (Path(__file__).resolve().parents[2] / "scripts/filters/site.lua").read_text(encoding="utf-8")
        block = source[source.index("local ICONS = {"):]
        icon_set = re.findall(r'^  \{ "([\w-]+)"', block[:block.index("\n}\n")], re.M)
        # 21 since the résumé contact line gained a globe icon for the portfolio address.
        # 22 since the Insurance pricing group gained a gauge icon.
        self.assertEqual(len(icon_set), 22, "The icon set must keep exactly the existing 22 icons")
        symbols = {checks.attr(attrs, "id") for tag, attrs, _ in index.elements if tag == "symbol"}
        used = {checks.attr(attrs, "href") for tag, attrs, _ in index.elements if tag == "use"}
        self.assertEqual({"#" + symbol for symbol in symbols}, used, "every used icon resolves and no unused icon ships")
        self.assertIn("i-layers", symbols)
        for tag, attrs, _ in self.read_page()[1].elements:
            if tag == "svg" and "icon" in checks.classes(attrs):
                self.assertEqual(checks.attr(attrs, "width"), "1em")
                self.assertEqual(checks.attr(attrs, "height"), "1em")

    def test_navigation_back_link_and_actions_have_exact_destinations(self):
        page, parser = self.read_page()
        nav = self.one(parser, "div", **{"class": "project-nav"})
        links = [attrs for tag, attrs in parser.children(nav) if tag == "a"]
        self.assertEqual({parser.text(link): destination(page, link) for link in links},
                         {"Case study": page.resolve(), "Code": CODE_URL,
                          "Technical report": CODE_URL + "/blob/d1063827b96823851c6a1e9e41a3d5ca235950b7/docs/report.md"})
        current = [link for link in links if checks.attr(link, "aria-current") == "page"]
        self.assertEqual(len(current), 1)
        back = self.one(parser, "a", **{"class": "back"})
        self.assertEqual(destination(page, back), (checks.DOCS / "projects/index.html").resolve())
        actions = self.one(parser, "div", **{"class": "actions"})
        self.assertEqual([checks.attr(attrs, "href") for tag, attrs in parser.children(actions) if tag == "a"],
                         [CODE_URL], "There is no live demo; link only the code")
        self.assertFalse((checks.DOCS / "projects/mapreduce-reloaded/report.html").exists())

    def test_page_states_core_complete_status_and_plan(self):
        _, parser = self.read_page()
        kickers = [attrs for element, attrs, _ in parser.elements
                   if element == "span" and "kicker" in checks.classes(attrs)]
        self.assertEqual(len(kickers), 1)
        self.assertNotIn("Core complete", parser.text(kickers[0]), "The kicker names the topic; status is a tag")
        statuses = [attrs for element, attrs, _ in parser.elements
                    if element == "span" and {"tag", "status"} <= set(checks.classes(attrs))]
        self.assertEqual([parser.text(s) for s in statuses], ["Core complete", "Version 0.6.0"])
        caveat = self.one(parser, "div", **{"class": "caveat"})
        self.assertIn("The core is complete", parser.text(caveat))
        self.assertIn("Version 0.6.0 added Python workers", parser.text(caveat))
        self.assertIn("The evaluation below ran before that release", parser.text(caveat))
        page_text = parser.text(self.one(parser, "div", **{"class": "page"}))
        self.assertNotIn("WIP", page_text)
        self.assertNotIn("Work in progress", page_text)
        # Every evaluation number is the five-run rerun at 8f0ddb9 (E0 at 3a907de),
        # not the superseded three-run snapshot of 11 November.
        notes = (checks.DOCS / PAGE).read_text(encoding="utf-8")
        # A commit hash is code, so browser translators leave it as written.
        self.assertIn('<code translate="no">8f0ddb9</code>', notes)
        self.assertIn('<code translate="no">3a907de</code>', notes)
        self.assertNotIn("3.8×", page_text)
        stale = [checks.attr(attrs, "href") for tag, attrs, _ in parser.elements
                 if tag == "a" and "def9c62846e8c560b9be6c72b76f1cf325582059" in (checks.attr(attrs, "href") or "")]
        self.assertEqual(stale, [], "Sources link the rerun on main, not the 11 November revision")
        self.one(parser, "h2", id="what-is-planned")
        self.assertFalse(any(tag == "img" for tag, _, _ in parser.elements), "No unverified screenshot")

    def test_stats_match_what_was_run(self):
        _, parser = self.read_page()
        values = [parser.text(attrs) for _, attrs, _ in parser.elements
                  if "stat-value" in checks.classes(attrs)]
        self.assertEqual(values, ["24", "4", "3.7×"])

    def test_diagram_publishes_the_partial_without_geometry_loss(self):
        _, published = self.read_page()
        source = ContentParser(checks.ROOT / "partials/diagrams/_mapreduce-reloaded.qmd")
        diagram = self.one(published, "figure", **{"class": "diagram"})
        original = self.one(source, "figure", **{"class": "diagram"})
        assert_diagram_matches_partial(self, published, diagram, source, original)
        caption = self.one(published, "figcaption", id=checks.attr(diagram, "aria-labelledby"))
        self.assertTrue(published.text(caption))
        # HTML allows no role on a figure that has a caption; the caption names it.
        self.assertEqual(checks.attr(diagram, "role"), "")

    def test_description_canonical_and_sitemap_match_the_source(self):
        _, parser = self.read_page()
        source = (checks.ROOT / "projects/mapreduce-reloaded.qmd").read_text(encoding="utf-8")
        description = re.search(r'^description: "([^"]+)"$', source, re.MULTILINE)
        self.assertIsNotNone(description)
        meta = self.one(parser, "meta", name="description")
        self.assertEqual(checks.attr(meta, "content"), description.group(1).replace("'", "’"))
        canonical = self.one(parser, "link", rel="canonical")
        self.assertEqual(checks.attr(canonical, "href"), SITE_URL + PAGE)
        locations = [node.text for node in ET.parse(checks.DOCS / "sitemap.xml").findall("{*}url/{*}loc")]
        self.assertEqual(locations.count(SITE_URL + PAGE), 1)

    def test_aeroglobe_card_describes_the_live_build_without_overclaiming(self):
        _, parser = self.read_page("projects/index.html")
        card = self.one(parser, "section", id="aeroglobe")
        text = parser.text(card)
        self.assertIn("54,860 recorded aircraft", text)
        self.assertIn("labeled as projected", text)
        self.assertIn("It is not a live feed", text)
        # The card names what is planned precisely: more than the one real day.
        self.assertIn("More days are planned", text)
        self.assertIn("In active development", text)
        self.assertNotIn("current traffic", text)

    def test_readme_links_the_published_case_study_once(self):
        readme = (checks.ROOT / "README.md").read_text(encoding="utf-8")
        self.assertEqual(readme.count(f"[MapReduce Reloaded]({SITE_URL}{PAGE})"), 1)


if __name__ == "__main__":
    unittest.main()
