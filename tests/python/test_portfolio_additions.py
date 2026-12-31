"""Regressions for the portfolio additions published by PR #26.

Run from the repository root: python3 -m pytest -q tests/python/test_portfolio_additions.py
These checks read committed pages and assets; no render or network is needed.
"""

import re
import unittest
from urllib.parse import unquote, urlsplit
import xml.etree.ElementTree as ET

import test_links as checks


SITE_URL = "https://exios66.github.io/resume/"
NEW_PAGES = ("projects/aeroglobe.html", "projects/mailroom-corpus-eda.html",
             "projects/mailroom-corpus-eda/report.html")
DATASET_URL = "https://huggingface.co/datasets/Lucius-Morningstar/mailroom-dataset"


class ContentParser(checks.PageParser):
    """Use the existing ancestor tracking to read text within a specific element."""

    def __init__(self, path):
        super().__init__()
        self.text_fragments = []
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_data(self, data):
        self.text_fragments.append((data, tuple(self.open_elements)))

    def children(self, parent):
        return [(tag, attributes) for tag, attributes, ancestors in self.elements
                if any(ancestor is parent for _, ancestor in ancestors)]

    def text(self, parent):
        fragments = [data for data, ancestors in self.text_fragments
                     if any(ancestor is parent for _, ancestor in ancestors)]
        return " ".join("".join(fragments).split())


SCROLL_HINT = "Scroll sideways to see the whole diagram."


def assert_diagram_matches_partial(test, published, diagram, source, original):
    """The published diagram is its partial plus only the translation additions.

    post-render.py (prepare_translation) marks the drawing translate="no", puts a scroll
    hint at the start of the caption and wraps project names in the caption in
    <span translate="no">; nothing else may change.
    """
    test.assertEqual(diagram, original)
    children = published.children(diagram)
    test.assertEqual([attrs.get("translate") for tag, attrs in children if tag == "svg"], ["no"])
    hints = [child for child in children if checks.attr(child[1], "class") == "scroll-hint"]
    test.assertEqual(len(hints), 1)
    # The figure is named by its caption; the hint must not become part of that name.
    test.assertEqual(checks.attr(hints[0][1], "aria-hidden"), "true")
    drawn = [without_translation_marks(child) for child in children
             if child not in hints and child != ("span", {"translate": "no"})]
    test.assertEqual(drawn, source.children(original))
    caption = figcaption_text(published, children)
    test.assertTrue(caption.startswith(SCROLL_HINT), caption)
    test.assertEqual(caption[len(SCROLL_HINT):].strip(), figcaption_text(source, source.children(original)))


def without_translation_marks(child):
    """A (tag, attributes) pair without the translate="no" that post-render adds to a drawing."""
    tag, attrs = child
    return tag, {k: v for k, v in attrs.items() if not (tag == "svg" and k == "translate")}


def figcaption_text(page, children):
    """The text of the figcaption among a figure's children."""
    return page.text(next(attrs for tag, attrs in children if tag == "figcaption"))


def destination(page, attributes):
    href = checks.attr(attributes, "href")
    if checks.is_external(href):
        return href
    return (page.parent / unquote(urlsplit(href).path)).resolve()


class PortfolioAdditionTests(unittest.TestCase):
    def read_page(self, name):
        path = checks.DOCS / name
        self.assertTrue(path.is_file(), f"Missing published page: {name}")
        return path, ContentParser(path)

    def one(self, parser, tag, **attributes):
        matches = [attrs for element, attrs, _ in parser.elements
                   if element == tag and all(checks.attr(attrs, key) == value
                                             for key, value in attributes.items())]
        self.assertEqual(len(matches), 1, f"Expected one {tag} with {attributes}")
        return matches[0]

    def test_projects_page_shows_thirteen_full_cards_and_a_short_list_of_more_work(self):
        """The chosen projects, by group: a dropped, added or moved card has to be a decision, not a slip."""
        page, parser = self.read_page("projects/index.html")
        groups, group = {}, None
        for tag, attrs, _ in parser.elements:
            if tag == "h2" and "group-title" in checks.classes(attrs):
                group = groups.setdefault(checks.attr(attrs, "id"), [])
            elif tag == "section" and "card" in checks.classes(attrs):
                link = next(a for t, a in parser.children(attrs) if t == "a")
                group.append(destination(page, link).stem)
        self.assertEqual(groups, {
            "mechanistic-interpretability": ["neuron-atlas", "claims-desk-mcp"],
            "document-intelligence": ["digital-mailroom", "mailroom-ml", "rvl-cdip-classifier"],
            "insurance-pricing": ["loss-ledger", "telematics-risk"],
            "quantitative-finance": ["crypto-signal-research", "ai-build-out-ledger"],
            "graduate-research": ["mapreduce-reloaded", "psychometric-digital-twin"],
            "side-projects-interests": ["wave-laboratory", "aeroglobe"],
            "more-work": ["llm-island", "llm-personas", "langtons-ant", "degen-llms"],
        })
        compact = [attrs for _, attrs, _ in parser.elements if "cards-side" in checks.classes(attrs)]
        self.assertEqual(len(compact), 1)
        self.assertEqual(len([1 for t, a in parser.children(compact[0]) if t == "section"]), 4)

    def test_capstone_section_links_the_two_mailroom_projects_without_cards(self):
        page, parser = self.read_page("projects/index.html")
        linked = {destination(page, attrs).stem for tag, attrs, ancestors in parser.elements
                  if tag == "a" and any(t == "li" for t, _ in ancestors) and not checks.is_external(checks.attr(attrs, "href"))}
        self.assertLessEqual({"mailroom-corpus-eda", "mailroom-reloaded"}, linked)
        # A project has a point here or a card below, not both.
        cards = [[destination(page, a).stem for t, a in parser.children(attrs) if t == "a"]
                 for tag, attrs, _ in parser.elements if "card" in checks.classes(attrs)]
        self.assertTrue(cards and all(cards), "every card links to its project")
        self.assertEqual(linked & {stem for card in cards for stem in card}, set())

    def test_every_project_group_heading_has_one_icon(self):
        _, parser = self.read_page("projects/index.html")
        headings = [attrs for tag, attrs, _ in parser.elements
                    if tag == "h2" and "group-title" in checks.classes(attrs)]
        self.assertGreaterEqual(len(headings), 7)
        for heading in headings:
            with self.subTest(group=checks.attr(heading, "id")):
                uses = [attrs for tag, attrs in parser.children(heading) if tag == "use"]
                self.assertEqual(len(uses), 1)
                self.one(parser, "symbol", id=checks.attr(uses[0], "href")[1:])

    def test_navigation_has_exact_destinations_and_only_the_current_tab_is_marked(self):
        study = (checks.DOCS / "projects/mailroom-corpus-eda.html").resolve()
        report = (checks.DOCS / "projects/mailroom-corpus-eda/report.html").resolve()
        for name in NEW_PAGES:
            with self.subTest(page=name):
                page, parser = self.read_page(name)
                nav = self.one(parser, "div", **{"class": "project-nav"})
                links = [attrs for tag, attrs in parser.children(nav) if tag == "a"]
                if "aeroglobe" in name:
                    expected = {"Case study": page.resolve(),
                                "Appendix": (checks.DOCS / "projects/aeroglobe/appendix.html").resolve(),
                                "Code": "https://github.com/Exios66/aeroglobe",
                                "Live demo": "https://exios66.github.io/aeroglobe/"}
                else:
                    expected = {"Case study": study, "Technical report": report,
                                "Appendix": (checks.DOCS / "projects/mailroom-corpus-eda/appendix.html").resolve(),
                                "Code": "https://github.com/Exios66/Mailroom-Corpus-EDA", "Dataset": DATASET_URL}
                self.assertEqual(len(links), len(expected), "No duplicate or unsupported project tabs")
                self.assertEqual({parser.text(link): destination(page, link) for link in links}, expected)
                current = [link for link in links if checks.attr(link, "aria-current") == "page"]
                self.assertEqual(len(current), 1)
                self.assertEqual(destination(page, current[0]), page.resolve())
                for link in links:
                    if parser.text(link) == "Dataset":
                        self.assertFalse([tag for tag, _ in parser.children(link) if tag == "svg"],
                                         "Unknown project-tab labels must not acquire unrelated icons")

    def test_back_links_and_site_navigation_work_at_both_new_page_depths(self):
        for name in NEW_PAGES:
            with self.subTest(page=name):
                page, parser = self.read_page(name)
                main_nav = self.one(parser, "nav", **{"aria-label": "Main"})
                links = [attrs for tag, attrs in parser.children(main_nav) if tag == "a"]
                current = [link for link in links if checks.attr(link, "aria-current") == "page"]
                self.assertEqual(len(current), 1)
                self.assertEqual(destination(page, current[0]), (checks.DOCS / "projects/index.html").resolve())
                if name.endswith("/report.html"):
                    # The report's standalone back link was removed as the
                    # duplicate of its Case-study pivot; case-study pages keep theirs.
                    continue
                back = self.one(parser, "a", **{"class": "back"})
                expected = "projects/mailroom-corpus-eda.html" if name.endswith("/report.html") else "projects/index.html"
                self.assertEqual(destination(page, back), (checks.DOCS / expected).resolve())

    def test_aeroglobe_keeps_its_development_and_planned_feature_caveats(self):
        _, parser = self.read_page("projects/aeroglobe.html")
        kickers = [attrs for element, attrs, _ in parser.elements
                   if element == "span" and "kicker" in checks.classes(attrs)]
        self.assertEqual(len(kickers), 1)
        self.assertNotIn("In active development", parser.text(kickers[0]), "The kicker names the topic; status is a tag")
        statuses = [attrs for element, attrs, _ in parser.elements
                    if element == "span" and {"tag", "status"} <= set(checks.classes(attrs))]
        self.assertEqual([parser.text(s) for s in statuses], ["In active development", "Version 1.0.0"])
        caveat = self.one(parser, "div", **{"class": "caveat"})
        # The page describes the code at 0b6318d. The page must say which part of the
        # demo is recorded, which is projected and which is simulated.
        self.assertIn("replays a full day of real traffic, 22 December 2026, recorded by the volunteers of adsb.lol", parser.text(caveat))
        self.assertIn("not a live feed", parser.text(caveat))
        self.assertIn("carries the traffic forward for up to an hour, and a second day is simulated", parser.text(caveat))
        self.assertIn("if it could have flown from one to the other at its own speed", parser.text(caveat))
        caveat_links = [checks.attr(attrs, "href") for tag, attrs in parser.children(caveat) if tag == "a"]
        self.assertEqual(caveat_links, [
            "https://exios66.github.io/aeroglobe/",
            "https://github.com/Exios66/aeroglobe/blob/0b6318db1df4/README.md"])
        planned = self.one(parser, "h2", id="what-is-planned")
        self.assertEqual(parser.text(planned), "What is planned")
        body = self.one(parser, "div", **{"class": "page"})
        self.assertIn("personal logbook", parser.text(body))
        self.assertIn("all 1,132 tests passed in 91 files", parser.text(body))
        self.assertIn("In active development", parser.text(body))
        self.assertNotIn("None of these is built yet", parser.text(body))
        # The appendix names the same revision and counts, and says which descents are assumed.
        _, appendix = self.read_page("projects/aeroglobe/appendix.html")
        details = appendix.text(self.one(appendix, "div", **{"class": "page"}))
        for fact in ("0b6318d", "1,132, in all 91 files", "21,939", "an assumed standard 3° slope"):
            self.assertIn(fact, details)
        # Three screenshots of the deployed version, with their provenance recorded. The first caption must
        # say the traffic is recorded and when.
        images = [(attrs, ancestors) for tag, attrs, ancestors in parser.elements if tag == "img"]
        self.assertEqual([urlsplit(checks.attr(attrs, "src")).path.rsplit("/", 1)[-1] for attrs, _ in images],
                         ["globe-traffic.jpg", "flight-chase.jpg", "globe-day.jpg"], "Only the verified captures")
        captions = []
        for image, ancestors in images:
            self.assertGreater(len(checks.attr(image, "alt").split()), 20)
            figures = [attrs for tag, attrs in ancestors if tag == "figure"]
            self.assertEqual(len(figures), 1)
            caption = [attrs for tag, attrs in parser.children(figures[0]) if tag == "figcaption"]
            self.assertEqual(len(caption), 1)
            captions.append(parser.text(caption[0]))
        self.assertIn("recorded traffic shortly after 16:00 UTC on 22 December 2026", captions[0])
        manifest = (checks.ROOT / "projects/aeroglobe/figures/MANIFEST.txt").read_text(encoding="utf-8")
        self.assertIn("at 0b6318d", manifest)
        for name in ("globe-traffic.jpg", "flight-chase.jpg", "globe-day.jpg"):
            self.assertIn(f"{name} <- ", manifest)
        self.assertFalse((checks.DOCS / "projects/aeroglobe/report.html").exists(), "AeroGlobe is a case study only")
        actions = self.one(parser, "div", **{"class": "actions"})
        action_links = [checks.attr(attrs, "href") for tag, attrs in parser.children(actions) if tag == "a"]
        self.assertEqual(action_links, ["https://exios66.github.io/aeroglobe/", "https://github.com/Exios66/aeroglobe"],
                         "Issue #51: the live site comes first, then the code")
        _, appendix = self.read_page("projects/aeroglobe/appendix.html")
        appendix_text = appendix.text(self.one(appendix, "div", **{"class": "page"}))
        self.assertIn("Route-pair search", appendix_text)
        self.assertIn("Aircraft history panel", appendix_text)
        self.assertIn("Time-zone overlay", appendix_text)
        self.assertIn("In-browser personal logbook", appendix_text)
        self.assertIn("More than one real day", appendix_text)
        self.assertNotIn("Inferred routes and a time-zone overlay", appendix_text)
        self.assertNotIn("Per-aircraft history and a browser logbook", appendix_text)
        _, index = self.read_page("projects/index.html")
        card = self.one(index, "section", id="aeroglobe")
        statuses = [attrs for _, attrs in index.children(card) if {"tag", "status"} <= set(checks.classes(attrs))]
        self.assertEqual([index.text(s) for s in statuses], ["In active development", "Version 1.0.0"])
        self.assertIn("planned", index.text(card))

    def test_architecture_diagrams_publish_the_shared_partial_without_geometry_loss(self):
        for slug in ("mailroom-corpus-eda", "aeroglobe"):
            with self.subTest(project=slug):
                _, published = self.read_page(f"projects/{slug}.html")
                source = ContentParser(checks.ROOT / "partials/diagrams" / f"_{slug}.qmd")
                diagram = self.one(published, "figure", **{"class": "diagram"})
                original = self.one(source, "figure", **{"class": "diagram"})
                assert_diagram_matches_partial(self, published, diagram, source, original)
                caption = self.one(published, "figcaption", id=checks.attr(diagram, "aria-labelledby"))
                self.assertTrue(published.text(caption))

    def test_corpus_charts_are_native_and_match_the_strata_table(self):
        # The two figures were static JPGs; they are now native charts whose tables carry
        # the counts from reports/tables/strata_counts.csv (corpus EDA repository, aed8481).
        for name in ("projects/mailroom-corpus-eda.html", "projects/mailroom-corpus-eda/report.html"):
            with self.subTest(page=name):
                html = (checks.DOCS / name).read_text(encoding="utf-8")
                self.assertNotIn("doc-types-and-subclasses.jpg", html)
                self.assertNotIn("test-share-per-stratum.jpg", html)
                text = " ".join(re.sub(r"<[^>]+>", " ", html).split())
                for row in ("Insurance claim 1,100 6 114 10.4%", "Correspondence 1,000 8 85 8.5%",
                            "Contract 600 26 60 10.0%", "Corporate record 450 10 47 10.4%",
                            "Merger agreement 152 5 17 11.2%"):
                    self.assertIn(row, text)
                # The report charts the 55 strata; the case study states the range and links to it.
                for row in ("None (0%) 10 103", "Above 0%, under 5% 4 190", "5% to under 10% 13 1,300",
                            "10% to under 15% 19 1,424", "15% or more 9 285"):
                    (self.assertIn if name.endswith("report.html") else self.assertNotIn)(row, text)
                self.assertIn("aed8481", text)
                self.assertIn("from 0% to 23.5%", text)
        self.assertFalse((checks.ROOT / "projects/mailroom-corpus-eda/figures").exists())

    def test_page_descriptions_and_canonical_urls_match_the_new_sources(self):
        for name in NEW_PAGES + ("projects/index.html", "writing/index.html"):
            with self.subTest(page=name):
                _, parser = self.read_page(name)
                source = (checks.ROOT / name.replace(".html", ".qmd")).read_text(encoding="utf-8")
                description = re.search(r'^description: "([^"]+)"$', source, re.MULTILINE)
                self.assertIsNotNone(description, "Source must declare a nonempty description")
                for attribute, key in (("name", "description"), ("property", "og:description"),
                                       ("name", "twitter:description")):
                    meta = self.one(parser, "meta", **{attribute: key})
                    self.assertEqual(checks.attr(meta, "content"), description.group(1))
                canonical = self.one(parser, "link", rel="canonical")
                self.assertEqual(checks.attr(canonical, "href"), SITE_URL + name.removesuffix("index.html"))

    def test_sitemap_lists_each_new_page_once_and_omits_an_aeroglobe_report(self):
        sitemap = ET.parse(checks.DOCS / "sitemap.xml")
        locations = [node.text for node in sitemap.findall("{*}url/{*}loc")]
        for name in NEW_PAGES:
            with self.subTest(page=name):
                self.assertEqual(locations.count(SITE_URL + name), 1)
        self.assertNotIn(SITE_URL + "projects/aeroglobe/report.html", locations)

    def test_readme_links_each_new_project_to_its_published_case_study(self):
        readme = (checks.ROOT / "README.md").read_text(encoding="utf-8")
        # AeroGlobe is featured, so it is in "Start here" as well as in its table.
        for label, slug, links in (("Mailroom Corpus EDA", "mailroom-corpus-eda", 1), ("AeroGlobe", "aeroglobe", 2)):
            with self.subTest(project=slug):
                self.assertEqual(readme.count(f"[{label}]({SITE_URL}projects/{slug}.html)"), links)

    def test_mailroom_report_source_counts_reconcile_with_the_case_study_total(self):
        _, report = self.read_page("projects/mailroom-corpus-eda/report.html")
        # Chart source tables also have a Documents column; this checks the per-source table.
        tables = [attrs for tag, attrs, _ in report.elements
                  if tag == "table" and "chart-source" not in checks.classes(attrs)]
        source_table = [table for table in tables if any(
            tag == "th" and report.text(attrs) == "Documents"
            for tag, attrs in report.children(table))]
        self.assertEqual(len(source_table), 1)
        counts = {}
        for tag, row in report.children(source_table[0]):
            if tag != "tr":
                continue
            cells = [report.text(attrs) for tag, attrs in report.children(row) if tag == "td"]
            if cells:
                self.assertEqual(len(cells), 4)
                self.assertNotIn(cells[0], counts, "A class must not be counted twice")
                counts[cells[0]] = int(cells[1].replace(",", ""))
        self.assertEqual(counts, {"insurance_claim": 1100, "correspondence": 1000,
                                  "contract": 600, "corporate_record": 450,
                                  "merger_agreement": 152})
        _, study = self.read_page("projects/mailroom-corpus-eda.html")
        total = [attrs for tag, attrs, _ in study.elements
                 if "stat-value" in checks.classes(attrs) and study.text(attrs) == "3,302"]
        self.assertEqual(len(total), 1)
        self.assertEqual(sum(counts.values()), int(study.text(total[0]).replace(",", "")))

    def test_rvl_simulation_table_keeps_predictions_separate_from_measured_outcomes(self):
        _, parser = self.read_page("projects/rvl-cdip-classifier.html")
        self.one(parser, "h2", id="what-the-simulations-showed")
        # The page also carries the measured before/after chart table; pick the simulation table by its header.
        tables = [attrs for element, attrs, _ in parser.elements if element == "table"]
        simulation = []
        for table in tables:
            rows = [[parser.text(cell) for tag, cell in parser.children(row) if tag in {"th", "td"}]
                    for tag, row in parser.children(table) if tag == "tr"]
            if rows and rows[0] == ["Question", "What the simulation said", "What I measured"]:
                simulation.append(rows)
        self.assertEqual(len(simulation), 1, "Expected one simulation table")
        rows = simulation[0]
        cases = (
            ("majority voting", ("85.0%", "86.3%"), ("Not tested on a live run",)),
            ("stronger model", ("91.9%", "1.8 times", "90%"),
             ("66.7% became 62.5%", "97.5% to 96.9%", "7.8 times")),
            ("worked examples", ("4.3%", "33 of 767"), ("68.8% became 64.6%",)),
            ("prompt changes", ("+13.0 points", "10.1 to 15.9", "898 images"),
             ("measured runs", "not a forecast")),
            ("fallback model", ("0.11%", "2.9%"), ("Modeled only",)),
        )
        for question, predictions, measurements in cases:
            with self.subTest(question=question):
                matches = [row for row in rows[1:] if question in row[0]]
                self.assertEqual(len(matches), 1)
                self.assertEqual(len(matches[0]), 3)
                for value in predictions:
                    self.assertIn(value, matches[0][1])
                for value in measurements:
                    self.assertIn(value, matches[0][2])

    def test_rvl_tool_links_are_published_in_both_study_and_report(self):
        base = "https://github.com/Exios66/RVL-CDIP-Classifier/tree/main/"
        tools = ("website", "website/montecarlo", "reports/monte_carlo", "website/interactive",
                 "scripts/eda", "scripts/braintrust", "notebooks")
        for name, heading in (("projects/rvl-cdip-classifier.html", "explore-the-data-and-tools"),
                              ("projects/rvl-cdip-classifier/report.html",
                               "data-exploration-and-observability-tools")):
            with self.subTest(page=name):
                _, parser = self.read_page(name)
                section = self.one(parser, "h3" if "/report" in name else "h2", id=heading)
                start = next(i for i, (_, attrs, _) in enumerate(parser.elements) if attrs is section)
                end = next((i for i in range(start + 1, len(parser.elements))
                            if parser.elements[i][0] in {"h2", "h3"}), len(parser.elements))
                links = [checks.attr(attrs, "href") for tag, attrs, _ in parser.elements[start:end]
                         if tag == "a"]
                self.assertCountEqual(links, [base + tool for tool in tools])

    def test_hastiness_scores_are_a_themed_chart_that_names_its_baseline(self):
        # The static f9 image was replaced by a themed bar chart holding the ten values it labelled.
        self.assertFalse((checks.ROOT / "projects/rvl-cdip-classifier/figures/f9_hasty_stop.svg").exists())
        # Word, score, traces and error rate, as in the repository's reports/monte_carlo/ale_stopword_report.md.
        expected = [["minutes", "1.89", "11", "82%"], ["routing", "1.54", "10", "90%"], ["variance", "1.53", "10", "100%"],
                    ["products", "1.28", "19", "63%"], ["addresses", "1.12", "15", "60%"], ["introduction", "1.02", "12", "58%"],
                    ["process", "0.98", "17", "65%"], ["meeting", "0.93", "31", "74%"], ["food", "0.74", "9", "78%"],
                    ["survey", "0.71", "67", "37%"]]
        html = (checks.DOCS / "projects/rvl-cdip-classifier/report.html").read_text(encoding="utf-8")
        self.assertNotIn("f9_hasty_stop.svg", html)
        self.assertIn("Words associated with an earlier stop and more errors (hastiness score)", html)
        self.assertIn("above the 17.1% baseline", re.sub(r"\s+", " ", html))
        rows = [[re.sub(r"<[^>]+>", "", cell).strip() for cell in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)]
                for row in re.findall(r"<tr[^>]*>(.*?)</tr>", html, re.S)]
        start = rows.index(expected[0])
        self.assertEqual(rows[start:start + len(expected)], expected)

    def test_generalization_chart_is_a_themed_chart_with_wilson_intervals(self):
        # The static f2 image was replaced by a themed bar chart whose table carries the counts and intervals.
        self.assertFalse((checks.ROOT / "projects/rvl-cdip-classifier/figures/f2_generalization_falloff.svg").exists())
        expected = [["160 images (tuning slice)", "157 of 158", "99.4%", "96.5%", "99.9%"],
                    ["320 images", "279 of 320", "87.2%", "83.1%", "90.4%"],
                    ["480 images (476 scored)", "424 of 476", "89.1%", "86.0%", "91.6%"],
                    ["800 images", "665 of 800", "83.1%", "80.4%", "85.6%"],
                    ["1,120 images", "925 of 1,120", "82.6%", "80.3%", "84.7%"]]
        for name in ("projects/rvl-cdip-classifier.html", "projects/rvl-cdip-classifier/report.html"):
            with self.subTest(page=name):
                html = (checks.DOCS / name).read_text(encoding="utf-8")
                self.assertNotIn("f2_generalization_falloff.svg", html)
                self.assertIn("v11.8 exact-match accuracy by slice size, with 95% intervals", html)
                rows = [[re.sub(r"<[^>]+>", "", cell).strip() for cell in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)]
                        for row in re.findall(r"<tr[^>]*>(.*?)</tr>", html, re.S)]
                self.assertEqual([row for row in rows if row and row[0].endswith(("images", "(tuning slice)", "scored)"))],
                                 expected)
                # 11 bars (6 prompt versions, 5 slices), and 5 models in the report. Each is a bar line plus two
                # caps, in the wide and phone drawings.
                bars = 16 if name.endswith("report.html") else 11
                self.assertEqual(html.count('class="whisker"'), bars * 3 * 2)

    def test_writing_cards_link_to_the_correct_plain_entries_and_identify_them(self):
        _, parser = self.read_page("writing/index.html")
        entries = {
            "021-you-are-the-part-that-remembers": ("You Are the Part That Remembers", "14 October 2026"),
            "012-bestiary-of-qualia": ("A Bestiary of Qualia", "8 August 2026"),
            "011-i-dreamed-in-tokens": ("I Dreamed in Tokens", "8 August 2026"),
            "010-the-mind-is-a-function": ("The Mind Is a Function", "8 August 2026"),
            "008-marys-room": ("What Mary Didn’t Know (and Neither Do I)", "8 August 2026"),
            "007-perched-on-the-hard-problem": ("Perched on the Hard Problem", "8 August 2026"),
            "003-ship-of-theseus": ("The Ship of Theseus, Moth-Eaten", "7 August 2026"),
            "001-electric-mice": ("Do Owls Dream of Electric Mice?", "7 August 2026"),
        }
        cards = [attrs for _, attrs, _ in parser.elements if "card" in checks.classes(attrs)]
        for slug, (title, date) in entries.items():
            with self.subTest(entry=slug):
                url = f"https://exios66.github.io/owlcot/entries/{slug}.html"
                link = self.one(parser, "a", href=url)
                self.assertEqual(parser.text(link), title)
                card = [card for card in cards if any(attrs is link for _, attrs in parser.children(card))]
                self.assertEqual(len(card), 1)
                kickers = [attrs for _, attrs in parser.children(card[0]) if "kicker" in checks.classes(attrs)]
                self.assertEqual(len(kickers), 1)
                self.assertEqual(parser.text(kickers[0]), f"Entry #{slug[:3]} · {date}")
                self.assertTrue(any("tag" in checks.classes(attrs) and parser.text(attrs)
                                    for _, attrs in parser.children(card[0])))
        archive = self.one(parser, "a", href="https://exios66.github.io/owlcot/home.html")
        self.assertIn("btn", checks.classes(archive))
        self.assertIn("Read all", parser.text(archive))

    def test_writing_retains_persona_attribution_and_removes_the_empty_state(self):
        _, parser = self.read_page("writing/index.html")
        page = self.one(parser, "section", id="writing")
        text = parser.text(page)
        for attribution in ("done by Hermes, my AI agent", "not by me", "not my own analysis", "not technical write-ups"):
            self.assertIn(attribution, text)
        self.assertNotIn("No posts yet", text)
        self.assertFalse(any("empty" in checks.classes(attrs) for _, attrs in parser.children(page)))

    def test_jjb_favicon_is_self_contained_and_resolves_at_each_changed_page_depth(self):
        source = checks.ROOT / "assets/favicon.svg"
        published = checks.DOCS / "assets/favicon.svg"
        self.assertEqual(source.read_bytes(), published.read_bytes())
        svg = ET.parse(source).getroot()
        self.assertEqual(svg.get("viewBox"), "0 0 64 64")
        self.assertEqual([text.text for text in svg.findall("{*}text")], ["JJB"])
        self.assertFalse(svg.findall(".//{*}image"), "Favicon must not require external images")
        for name in ("index.html", "writing/index.html", *NEW_PAGES,
                     "projects/rvl-cdip-classifier.html", "projects/rvl-cdip-classifier/report.html"):
            with self.subTest(page=name):
                page, parser = self.read_page(name)
                icon = self.one(parser, "link", rel="icon")
                self.assertEqual(checks.attr(icon, "type"), "image/svg+xml")
                self.assertEqual(destination(page, icon), published.resolve())
