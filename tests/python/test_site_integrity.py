"""Cross-page integrity checks for the rendered site.

Covers the report contents list, the previous/next project pager, the search
index, and two failure modes that are invisible until a reader hits them:
duplicate element ids and pages missing from the sitemap.
"""

import html
import json
import re
import unittest
import xml.etree.ElementTree as ET

import test_links as checks

SITE = "https://exios66.github.io/resume/"
ORDER = ["neuron-atlas", "claims-desk-mcp", "digital-mailroom", "mailroom-ml", "rvl-cdip-classifier",
         "mailroom-corpus-eda", "mailroom-reloaded", "loss-ledger", "telematics-risk", "crypto-signal-research",
         "ai-build-out-ledger", "mapreduce-reloaded", "psychometric-digital-twin", "natd", "wave-laboratory",
         "aeroglobe", "llm-island", "llm-personas", "langtons-ant", "degen-llms"]
ID = re.compile(r'\sid="([^"]+)"')


def pages():
    return [p for p in checks.site_files(include_libs=False)]


def project_pages():
    return sorted(p for p in (checks.DOCS / "projects").rglob("*.html"))


class ReportContentsTests(unittest.TestCase):
    def navs(self, page):
        elements = checks.parse(page)
        return [(attributes, ancestors) for tag, attributes, ancestors in elements
                if tag == "nav" and "page-toc" in checks.classes(attributes)]

    def test_reports_and_appendices_have_a_contents_list_that_resolves(self):
        checked = 0
        for page in project_pages():
            is_report = page.name in ("report.html", "appendix.html")
            elements = checks.parse(page)
            navs = [(attributes, ancestors) for tag, attributes, ancestors in elements
                    if tag == "nav" and "page-toc" in checks.classes(attributes)]
            if not is_report:
                self.assertEqual(navs, [], f"{checks.rel(page)} should not carry a contents list")
                continue
            checked += 1
            self.assertEqual(len(navs), 1, f"{checks.rel(page)} needs one contents list")
            nav, _ = navs[0]
            links = [a for tag, a, ancestors in elements
                     if tag == "a" and any(parent is nav for _, parent in ancestors)]
            headings = {checks.attr(a, "id"): tag for tag, a, _ in elements if tag in ("h2", "h3")}
            ids = set(ID.findall(page.read_text(encoding="utf-8")))
            targets = {checks.attr(link, "href")[1:] for link in links}
            self.assertGreaterEqual(len(links), 3, f"{checks.rel(page)} lists too few sections")
            self.assertEqual(targets, {i for i, tag in headings.items() if tag == "h2" and i},
                             f"{checks.rel(page)} contents list omits sections")
            for link in links:
                href = checks.attr(link, "href")
                self.assertTrue(href.startswith("#"), f"{checks.rel(page)}: {href}")
                self.assertIn(href[1:], ids, f"{checks.rel(page)}: broken {href}")
        self.assertGreaterEqual(checked, 9)


class ProjectPagerTests(unittest.TestCase):
    def pager(self, page):
        elements = checks.parse(page)
        return next((attributes for tag, attributes, _ in elements
                     if tag == "nav" and "project-pager" in checks.classes(attributes)), None)

    def targets(self, page):
        elements = checks.parse(page)
        found = []
        for tag, attributes, ancestors in elements:
            if tag != "a":
                continue
            if not any("project-pager" in checks.classes(parent) for _, parent in ancestors):
                continue
            href = checks.attr(attributes, "href")
            found.append((checks.attr(attributes, "rel"), (page.parent / href).resolve()))
        return found

    def test_every_project_page_has_the_expected_previous_and_next(self):
        all_projects = (checks.DOCS / "projects").resolve()
        seen = set()
        for page in project_pages():
            slug = page.relative_to(checks.DOCS / "projects").parts[0].removesuffix(".html")
            if slug not in ORDER:
                continue
            seen.add(slug)
            self.assertIsNotNone(self.pager(page), f"{checks.rel(page)} has no pager")
            index = ORDER.index(slug)
            expected = {}
            if index > 0:
                expected["prev"] = all_projects / f"{ORDER[index - 1]}.html"
            if index < len(ORDER) - 1:
                expected["next"] = all_projects / f"{ORDER[index + 1]}.html"
            self.assertEqual(dict(self.targets(page)), expected, checks.rel(page))
        self.assertEqual(seen, set(ORDER))


class SearchTests(unittest.TestCase):
    def test_search_page_has_a_form_status_and_results_container(self):
        page = checks.DOCS / "search.html"
        self.assertTrue(page.is_file())
        elements = checks.parse(page)
        self.assertTrue([a for tag, a, _ in elements
                         if tag == "form" and "site-search" in checks.classes(a)])
        self.assertTrue([a for tag, a, _ in elements if checks.attr(a, "id") == "search-status"])
        self.assertTrue([a for tag, a, _ in elements if checks.attr(a, "id") == "search-results"])
        self.assertTrue([a for tag, a, _ in elements if tag == "noscript"])

    def test_the_museum_is_found_by_its_name_and_not_by_its_buttons(self):
        """Its rooms are behind a login the index cannot see, so the page's description names them."""
        entry = next(e for e in json.loads((checks.DOCS / "search-index.json").read_text(encoding="utf-8")) if e["u"] == "emergence.html")
        for name in ("Museum of Emergence", "aquarium", "garden", "Owlcot"):
            self.assertIn(name, entry["d"])
        self.assertTrue(entry["b"].startswith("Owlcot a tribute to Hermes"), entry["b"][:80])
        # The one study drawn without scripts keeps its caption, so a search for it still finds the page.
        self.assertIn("Lorenz, The Eternal Return", entry["b"])
        for control in ("█", "Step closer", "Enter room", "Pause motion", "session locked", "theme:", "Enable JavaScript",
                        "guest@owlcot", "Start a session", "List the commands"):
            self.assertNotIn(control, entry["b"])

    def test_search_index_covers_every_public_page_once(self):
        entries = json.loads((checks.DOCS / "search-index.json").read_text(encoding="utf-8"))
        listed = [entry["u"] for entry in entries]
        # The search page and the 404 page are not destinations, so they stay out of the index.
        public = [p.relative_to(checks.DOCS).as_posix() for p in pages() if p.name not in {"search.html", "404.html"}]
        self.assertEqual(sorted(listed), sorted(public))
        self.assertEqual(len(listed), len(set(listed)))
        for entry in entries:
            self.assertTrue(entry["t"])
            # Every result is on this site; repeating its name in each title is noise.
            self.assertFalse(entry["t"].endswith("— Jack J. Burleson"), entry["u"])
            # Markup must be stripped; literal text such as "/summon <domain>-expert" is fine,
            # because the search page inserts results with textContent.
            self.assertNotRegex(entry["b"] + entry["h"],
                                r"</?(?:a|p|div|span|nav|svg|use|script|style|li|ul|ol|h[1-6]|table|t[rdh]|code|em|strong|figure|img)\b[^<>]*>")
            self.assertIn(entry["u"], {p.relative_to(checks.DOCS).as_posix() for p in pages()})


class SearchBodyTests(unittest.TestCase):
    """The text extractor behind docs/search-index.json, on small HTML fixtures."""

    @classmethod
    def setUpClass(cls):
        import importlib.util
        spec = importlib.util.spec_from_file_location("post_render", checks.DOCS.parent / "scripts" / "build" / "post-render.py")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        cls.search_body = staticmethod(module.search_body)

    def test_block_boundaries_keep_words_apart(self):
        self.assertEqual(self.search_body("<pre>alpha</pre><pre>beta</pre>"), "alpha beta")
        self.assertEqual(self.search_body("first<br/>second<br>third"), "first second third")

    def test_markup_is_stripped_but_escaped_tag_text_stays(self):
        self.assertEqual(self.search_body("<p>Run <code>&lt;script&gt;</code> here.</p>"), "Run <script> here.")
        self.assertEqual(self.search_body('<nav class="page-toc">Contents</nav><p>Body</p>'), "Body")

    def test_print_only_copy_of_the_role_line_is_indexed_once(self):
        html = '<p><span class="role segs">Machine Learning</span><span class="role role-print">Machine Learning</span></p>'
        self.assertEqual(self.search_body(html), "Machine Learning")

    def test_valueless_class_attribute_does_not_crash(self):
        self.assertEqual(self.search_body("<div class>Text</div>"), "Text")

    def test_controls_dialogs_and_hidden_drawings_are_not_content(self):
        hidden = '<pre aria-hidden="true">███ █<br>▀▀</pre><button>Step closer</button><dialog><p>Enter room</p></dialog>'
        self.assertEqual(self.search_body(f'<p>Three studies</p>{hidden}<img alt="" aria-hidden="true"><p>of chaos</p>'), "Three studies of chaos")

    def test_label_separators_become_semicolons_in_flat_text(self):
        self.assertEqual(self.search_body("<p>ModernBERT · training, calibration</p>"), "ModernBERT; training, calibration")
        self.assertEqual(self.search_body("<p>A•B· C</p>"), "A; B; C")
        # Punctuation present on printed page labels stays intact there; only the
        # flat search text reads the separators as semicolons.
        self.assertEqual(self.search_body("<p>A number x · 1.5</p>"), "A number x; 1.5")


class RenderingIntegrityTests(unittest.TestCase):
    def test_no_page_has_duplicate_ids(self):
        for page in pages():
            ids = ID.findall(page.read_text(encoding="utf-8"))
            duplicates = {value for value in ids if ids.count(value) > 1}
            self.assertFalse(duplicates, f"{checks.rel(page)}: duplicate ids {sorted(duplicates)}")

    def test_every_page_is_in_the_sitemap_once(self):
        locations = [node.text for node in ET.parse(checks.DOCS / "sitemap.xml").findall("{*}url/{*}loc")]
        for page in pages():
            rel = page.relative_to(checks.DOCS).as_posix()
            # Quarto leaves the 404 page out of the sitemap; search engines should not index it.
            self.assertEqual(locations.count(SITE + rel), 0 if rel == "404.html" else 1, rel)

    def test_no_rendered_page_leaks_source_paths_or_todo(self):
        for page in pages():
            text = page.read_text(encoding="utf-8")
            for marker in ("/Users/", "C:\\", "TODO", "<!-- src"):
                self.assertNotIn(marker, text, f"{checks.rel(page)}: {marker}")


class TranslationReadinessTests(unittest.TestCase):
    """The site is one English source that browser translators translate in place."""

    def test_every_page_declares_english(self):
        for page in pages():
            self.assertRegex(page.read_text(encoding="utf-8"), r'<html[^>]*\slang="en"', checks.rel(page))

    def test_code_and_drawn_text_are_marked_untranslatable(self):
        for page in pages():
            body = page.read_text(encoding="utf-8").split("<body", 1)[1]
            for tag in re.findall(r"<(?:code|pre|kbd|samp)(?=[\s>])[^>]*>", body):
                self.assertIn('translate="no"', tag, f"{checks.rel(page)}: {tag}")
            for figure in re.findall(r'<figure class="(?:chart|diagram)[\s"].*?</figure>', body, re.S):
                for svg in re.findall(r"<svg\b[^>]*>", figure):
                    self.assertIn('translate="no"', svg, f"{checks.rel(page)}: {svg[:80]}")

    def test_project_titles_are_kept_as_written(self):
        for page in sorted((checks.DOCS / "projects").glob("*.html")):
            # A thesis title and Langton's Ant have names in other languages, so they translate.
            if page.stem in {"index", "natd", "langtons-ant"}:
                continue
            title = re.search(r'<h1 class="page-title"[^>]*>(.*?)</h1>', page.read_text(encoding="utf-8"), re.S)
            self.assertIsNotNone(title, checks.rel(page))
            self.assertRegex(title.group(1), r'^<span translate="no">[^<]+</span>$', checks.rel(page))

    def test_stylesheet_writes_no_words(self):
        # Translators never see CSS-generated text, so every label must be real text.
        css = (checks.DOCS / "styles.css").read_text(encoding="utf-8")
        values = re.findall(r"(?<![\w-])content:\s*([^;}]+)", css)
        self.assertTrue(values)
        for value in values:
            # Stacked-table labels read an attribute that site.js keeps equal to the
            # (translated) column header; nothing else may carry words.
            if value.strip() not in {"none", "normal", 'attr(data-label) / ""'}:
                self.assertNotRegex(value, r"[A-Za-z]{2,}", value)


class SourceClaimTests(unittest.TestCase):
    """Claims corrected after review of PR #184 stay within what the source repositories show."""

    def text(self, rel):
        return html.unescape(re.sub(r"<[^>]+>", " ", (checks.DOCS / rel).read_text(encoding="utf-8")))

    def test_rvl_check_slices_are_not_called_unseen_or_untouched_by_tuning(self):
        # The Hugging Face copy is listed as containing the tuning pages, and overlap was never checked.
        for rel in ("projects/rvl-cdip-classifier.html", "projects/index.html", "search-index.json"):
            body = (checks.DOCS / rel).read_text(encoding="utf-8")
            for claim in ("unseen check pages", "pages that played no part", "This slice played no part"):
                self.assertNotIn(claim, body, rel)
        self.assertIn("overlap with the tuning pages was not checked", self.text("projects/rvl-cdip-classifier.html"))

    def test_rvl_case_study_and_report_state_the_same_scoring_rule(self):
        report = self.text("projects/rvl-cdip-classifier/report.html")
        self.assertNotIn("counted as a miss, so API failures lower the score", report)
        self.assertIn("Accuracy divides by the rows that returned an answer", report)
        self.assertIn("A page is scored only if the model returned a usable answer",
                      self.text("projects/rvl-cdip-classifier.html"))

    def test_claims_desk_confirms_status_changes_not_every_write(self):
        # add_claim_note writes without a confirmation step at claims-desk-mcp 2808c51.
        body = (checks.DOCS / "projects/claims-desk-mcp.html").read_text(encoding="utf-8")
        for claim in ("confirmed writes", "every write confirmed"):
            self.assertNotIn(claim, body)

    def test_crypto_page_explains_the_missing_prereg_tag(self):
        self.assertIn("git tag prereg-v1 a70eb34", self.text("projects/crypto-signal-research.html"))

    def test_mandalay_bay_cli_shares_a_save_format_not_a_wallet(self):
        for rel in ("projects/degen-llms.html", "projects/index.html"):
            self.assertNotIn("one chip wallet shared by a Python", self.text(rel), rel)


class AnalyticsTests(unittest.TestCase):
    NOTE = ('<p class="privacy-note" hidden="">This site uses Microsoft Clarity, which records clicks, scrolling and sessions '
            'to show how pages are used and may set cookies '
            '(<a href="https://privacy.microsoft.com/privacystatement">Microsoft Privacy Statement</a>). '
            'It is off if your browser sends Global Privacy Control or Do Not Track.</p>')
    META = re.compile(r'<meta name="clarity-project" content="([^"]*)"')

    def test_every_page_has_one_analytics_id_and_the_privacy_note(self):
        ids = set()
        for page in pages():
            text = page.read_text(encoding="utf-8")
            found = self.META.findall(text)
            self.assertEqual(len(found), 1, page)
            self.assertRegex(found[0], r"^(?:[a-z0-9]{6,20})?$", page)
            ids.add(found[0])
            footer = text[text.index('<footer class="site-footer">'):text.index("</footer>")]
            self.assertIn(self.NOTE, footer, page)
        self.assertEqual(len(ids), 1, "every page carries the same Clarity project ID")


if __name__ == "__main__":
    unittest.main()
