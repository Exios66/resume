"""Unit tests with fake browsers; no Quarto, Playwright, or asset writes required.

Run from the repository root: python3 -B -m unittest discover -s tests -p 'test_*.py'
"""

import contextlib
import io
import os
from pathlib import Path
import runpy
import sys
import tempfile
import types
import unittest
from unittest.mock import MagicMock, Mock, call, patch


ROOT = Path(__file__).resolve().parents[2]
# run_path loads the hyphenated filename without executing its main entry point.
POST = runpy.run_path(str(ROOT / "scripts/build/post-render.py"))
GLOBALS = POST["publish_pdf"].__globals__


class BrowserTestCase(unittest.TestCase):
    def setUp(self):
        self.factory = MagicMock()
        self.browser = self.factory.return_value.__enter__.return_value.chromium.launch.return_value
        self.page = self.browser.new_page.return_value
        api = types.ModuleType("playwright.sync_api")
        api.sync_playwright = self.factory
        self.enterContextCompat(patch.dict(sys.modules, {
            "playwright": types.ModuleType("playwright"),
            "playwright.sync_api": api,
        }))
        self.stdout = self.enterContextCompat(contextlib.redirect_stdout(io.StringIO()))
        self.stderr = self.enterContextCompat(contextlib.redirect_stderr(io.StringIO()))

    def enterContextCompat(self, manager):
        # unittest.TestCase.enterContext is only available in Python 3.11+.
        value = manager.__enter__()
        self.addCleanup(manager.__exit__, None, None, None)
        return value


class PostRenderTests(unittest.TestCase):
    def test_quarto_whitespace_preserves_authored_content(self):
        clean = POST["clean_quarto_whitespace"]
        style = "<style>\n/* Default styles provided by pandoc. */\np {} \t\n</style>"
        script = '<script id="quarto-html-after-body">\n  tooltip.show();   \n</script>'
        authored = "<style>p {}  \n</style><pre>sample  \n</pre><script>let s = `a  \nb`;</script>"
        expected = style.replace(" \t\n", "\n") + authored + script.replace("   \n", "\n")
        self.assertEqual(clean(style + authored + script), expected)
        self.assertEqual(clean(expected), expected)
        self.assertEqual(clean(authored), authored)
        # A textarea that spells out the generated script is a sample, not the script.
        sample = '<textarea><script id="quarto-html-after-body">\n  keep();  \n</script></textarea>'
        self.assertEqual(clean(sample + script), sample + script.replace("   \n", "\n"))

    def test_search_index_drops_only_real_templates(self):
        strip = POST["without_templates"]
        # A script string that spells a template tag neither opens nor closes one.
        page = '<script>const t = "<template>";</script><h2>Seen</h2><template><h2>Hidden</h2></template><p>After</p>'
        self.assertEqual(strip(page), '<script>const t = "<template>";</script><h2>Seen</h2><p>After</p>')
        # A nested template is dropped whole, not cut at its inner closing tag.
        nested = '<p>A</p><template><template><b>x</b></template><i>inert</i></template><p>B</p>'
        self.assertEqual(strip(nested), "<p>A</p><p>B</p>")
        self.assertEqual(strip("<p>No templates</p>"), "<p>No templates</p>")

    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.docs = self.root / "docs"
        self.source = self.root / "assets" / POST["PDF_NAME"]
        self.output = self.docs / "assets" / POST["PDF_NAME"]
        self.source.parent.mkdir()
        self.source.write_bytes(b"owner's PDF")
        patcher = patch.dict(GLOBALS, {"ROOT": self.root, "DOCS": self.docs})
        patcher.start()
        self.addCleanup(patcher.stop)

    def run_quietly(self, function):
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            result = function()
        return result, out.getvalue(), err.getvalue()

    def test_end_of_document_footnotes_seat_inside_main(self):
        text = ('<body><main id="main"><p>Body cites'
                '<a href="#fn1" class="footnote-ref" role="doc-noteref"><sup>1</sup></a></p></main>'
                '<footer class="site-footer"></footer>'
                '<section id="footnotes" class="footnotes" role="doc-endnotes"><ol><li id="fn1">Levine (2014).</li></ol></section>')
        fixed = POST["seat_footnotes"](text)
        self.assertIn('<section id="footnotes"', fixed)
        self.assertLess(fixed.find('<section id="footnotes"'), fixed.find('</main>'))
        self.assertGreater(fixed.find('<section id="footnotes"'), fixed.find('class="footnote-ref"'))
        # A page whose footnotes are already inside a landmark is untouched.
        plain = '<body><main id="main"></main><footer class="site-footer"></footer></body>'
        self.assertEqual(POST["seat_footnotes"](plain), plain)

    def test_raster_figures_link_to_their_full_size_file_once(self):
        link = POST["link_raster_figures"]
        shot = '<p><img src="figures/app.jpg" class="fig img-fluid" style="width:100.0%" alt="The app."></p>'
        linked = link(shot)
        self.assertEqual(linked, '<p><a class="fig-zoom" href="figures/app.jpg" title="Open full size">'
                         '<img src="figures/app.jpg" class="fig img-fluid" style="width:100.0%" alt="The app."></a></p>')
        self.assertEqual(link(linked), linked)
        vector = '<p><img src="figures/plot.svg" class="fig img-fluid" alt="A plot."></p>'
        self.assertEqual(link(vector), vector)
        self.assertIn('href="a/b.png"', link('<img src="a/b.png" class="fig img-fluid" alt="">'))
        # Attribute order and the class list vary with Quarto and the site filters.
        lead = '<img src="f/lead.jpg" class="fig" loading="eager" decoding="async" alt="x" width="1200" height="750">'
        self.assertEqual(link(lead), '<a class="fig-zoom" href="f/lead.jpg" title="Open full size">' + lead + '</a>')
        self.assertIn('href="f/c.jpg"', link('<img class="fig" alt="" src="f/c.jpg">'))
        self.assertEqual(link('<img src="f/x.jpg" class="figure-img" alt="">'), '<img src="f/x.jpg" class="figure-img" alt="">')

    def test_empty_highlight_placeholder_is_removed_once(self):
        drop = POST["drop_empty_highlight_rule"]
        page = "div.sourceCode { margin: 1em 0; }\npre.numberSource { margin-left: 3em; }\ndiv.sourceCode\n  {   }\n@media screen {\n"
        fixed = drop(page)
        self.assertEqual(fixed, "div.sourceCode { margin: 1em 0; }\npre.numberSource { margin-left: 3em; }\n@media screen {\n")
        self.assertEqual(drop(fixed), fixed)
        self.assertEqual(drop("<p>No highlight.</p>"), "<p>No highlight.</p>")

    def test_unused_tooltip_library_is_dropped(self):
        drop = POST["drop_unused_tooltips"]
        head = ('<script src="../site_libs/quarto-html/popper.min.js"></script>\n'
                '<script src="../site_libs/quarto-html/tippy.umd.min.js"></script>\n'
                '<link href="../site_libs/quarto-html/tippy.css" rel="stylesheet">\n'
                '<link href="../site_libs/quarto-html/light-border.css" rel="stylesheet">\n'
                '<link href="../styles.css" rel="stylesheet">\n')
        helper = ("    function tippyHover(el, contentFn, onTriggerFn, onUntriggerFn) {\n"
                  "      const config = {\n        allowHTML: true,\n      };\n"
                  "      if (contentFn) {\n        config.content = contentFn;\n      }\n"
                  "      window.tippy(el, config); \n    }\n")
        open_tag = '<script id="quarto-html-after-body" type="application/javascript">\n  ready(function () {\n'
        script = open_tag + helper + "  });\n</script>"
        # Quarto's own helper, uncalled, leaves with the library.
        fixed = drop(head + script)
        self.assertEqual(fixed, '<link href="../styles.css" rel="stylesheet">\n' + open_tag + "  });\n</script>")
        self.assertEqual(drop(fixed), fixed)
        # A page that calls the helper, or Tippy directly, keeps the library.
        for call in ("tippyHover(note, show);", "tippy(button, {content: 'x'});",
                     "tippy (button, {content: 'x'});",      # space before the bracket
                     "window.tippy(el, config);"):           # same text as the helper's own call
            page = head + script + "<script>" + call + "</script>"
            self.assertEqual(drop(page), page, call)
        # A page script with the helper's signature is page code, not Quarto's: its Tippy call
        # keeps the library, and nothing between it and Quarto's script is removed.
        lookalike = ("<script>\n" + helper + "</script>\n<p>Between the scripts.</p>\n")
        page = head + lookalike + script
        self.assertEqual(drop(page), page)
        # Without Quarto's after-body script, only page code is left, and it is never edited.
        self.assertEqual(drop(head + lookalike), head + lookalike)
        # With no after-body script and no call anywhere, nothing can use the library, so its
        # tags still go; only the tags are removed, never page content.
        self.assertEqual(drop(head + "<p>Prose only.</p>"),
                         '<link href="../styles.css" rel="stylesheet">\n<p>Prose only.</p>')

    def test_tabset_library_only_where_a_tabset_exists(self):
        drop = POST["drop_unused_tabs"]
        tag = '<script src="../site_libs/quarto-html/tabby.min.js"></script>\n'
        setup = '<script>const tabsets = document.querySelectorAll(".panel-tabset-tabby")</script>'
        page = tag + setup
        self.assertEqual(drop(page), setup)
        with_tabs = tag + '<div class="panel-tabset"><ul></ul></div>' + setup
        self.assertEqual(drop(with_tabs), with_tabs)

        # Quarto's real after-body script: its Tabby loop goes with the library, the rest stays.
        loop = ('    const tabsets =  window.document.querySelectorAll(".panel-tabset-tabby")\n'
                '    tabsets.forEach(function(tabset) {\n'
                "      const tabby = new Tabby('#' + tabset.id);\n"
                '    });\n')
        rest = '    const clipboard = new window.ClipboardJS(".code-copy-button");\n  });\n'
        after = ('<script id="quarto-html-after-body" type="application/javascript">\n'
                 '  window.document.addEventListener("DOMContentLoaded", function (event) {\n')
        page = tag + after + loop + rest + '</script>'
        self.assertEqual(drop(page), after + rest + '</script>')
        with_tabs = '<div class="panel-tabset"></div>' + page
        self.assertEqual(drop(with_tabs), with_tabs)
        # The same loop in some other script is left alone.
        elsewhere = '<script>\n' + loop + '</script>' + after + rest + '</script>'
        self.assertEqual(drop(elsewhere), elsewhere)

    def test_copy_library_only_where_code_can_be_copied(self):
        drop = POST["drop_unused_copy"]
        tag = '<script src="../site_libs/clipboard/clipboard.min.js"></script>\n'
        after = ('<script id="quarto-html-after-body" type="application/javascript">\n'
                 '  window.document.addEventListener("DOMContentLoaded", function (event) {\n'
                 '    const isCodeAnnotation = (el) => {\n      return false;\n    }\n'
                 "    const clipboard = new window.ClipboardJS('.code-copy-button:not([data-in-quarto-modal])', {});\n"
                 "    clipboard.on('success', onCopySuccess);\n"
                 "    if (window.document.getElementById('quarto-embedded-source-code-modal')) {\n"
                 "      const clipboardModal = new window.ClipboardJS('.code-copy-button[data-in-quarto-modal]', {});\n"
                 "      clipboardModal.on('success', onCopySuccess);\n    }\n")
        end = '  });\n  </script>\n'
        self.assertEqual(drop(tag + "<p>Prose.</p>\n" + after + end), "<p>Prose.</p>\n")
        # Anything else in that script stays, without the copy code.
        other = "    window.keep = 1;\n"
        kept = drop(tag + after + other + end)
        self.assertIn(other, kept)
        self.assertNotIn("ClipboardJS", kept)
        # A page with a button keeps all of it. The library no longer holds up the first paint, and still runs in time.
        button = '<button title="Copy to Clipboard" class="code-copy-button"><i class="bi"></i></button>'
        page = drop(tag + button + after + end)
        self.assertEqual(page, tag.replace("<script ", "<script defer ") + button + after + end)
        self.assertEqual(drop(page), page)
        # A script written some other way may need the library at once: nothing changes, with or without a button.
        odd = tag + '<script id="quarto-html-after-body">new window.ClipboardJS(".x")</script>'
        for page in (odd, button + odd):
            self.assertEqual(drop(page), page)
        # The same tag shown as text, in a box or a comment, is the author's. Only the real one goes, or waits.
        for shown in (f"<textarea>{tag}</textarea>", f"<!-- {tag} -->"):
            self.assertEqual(drop(shown + tag + after + end), shown)
            self.assertEqual(drop(shown + tag + button + after + end), shown + tag.replace("<script ", "<script defer ") + button + after + end)

    def test_annotation_handler_only_where_code_is_annotated(self):
        drop = POST["drop_unused_annotations"]
        before = ('<script id="quarto-html-after-body" type="application/javascript">\n'
                  '  window.document.addEventListener("DOMContentLoaded", function (event) {\n'
                  '    function tippyHover(el) {\n      window.tippy(el, config); \n    }\n')
        handler = ('        let selectedAnnoteEl;\n'
                   '        const selectCodeLines = (annoteEl) => {\n'
                   '          const targetCell = annoteEl.getAttribute("data-target-cell");\n        };\n'
                   '        const annoteDls = window.document.querySelectorAll(\'dt[data-target-cell]\');\n'
                   '        for (const annoteDlNode of annoteDls) {\n'
                   '          annoteDlNode.addEventListener(\'click\', (event) => {\n'
                   '            if (event) {\n              selectCodeLines(event.target);\n            }\n'
                   '          });\n        }\n')
        after = '  });\n  </script>'
        page = before + handler + after
        fixed = drop(page)
        self.assertEqual(fixed, before + after)
        self.assertEqual(drop(fixed), fixed)
        # A page with an annotated cell keeps the handler.
        annotated = '<dl class="code-annotation-container-grid"><dt data-target-cell="annotated-cell-1">1</dt></dl>' + page
        self.assertEqual(drop(annotated), annotated)
        # If Quarto changes the script so the end marker is missing, nothing is removed.
        moved = before + handler + '    extra();\n' + after
        self.assertEqual(drop(moved), moved)
        # A page script declaring the same variable cannot start a match that runs into
        # Quarto's script and removes the HTML between them.
        lookalike = '<script>\n        let selectedAnnoteEl;\n</script>\n<p>Between the scripts.</p>\n'
        self.assertEqual(drop(lookalike + page), lookalike + before + after)

    def test_link_restore_only_where_quarto_nav_can_set_it(self):
        drop = POST["drop_inert_link_restore"]
        restore = (
            '      var localhostRegex = new RegExp(/^(?:http|https):\\/\\/localhost\\:?[0-9]*\\//);\n'
            '      var isInternal = (href) => {\n          return localhostRegex.test(href);\n      }\n'
            '      for (var i=0; i<links.length; i++) {\n        const link = links[i];\n'
            '        if (!isInternal(link.href)) {\n'
            '          // undo the damage that might have been done by quarto-nav.js in the case of\n'
            '          if (link.dataset.originalHref !== undefined) {\n'
            '            link.href = link.dataset.originalHref;\n          }\n        }\n      }\n')
        before = '<script id="quarto-html-after-body">\n  document.addEventListener("x", function () {\n'
        after = '    function tippyHover(el) {}\n  });\n</script>'
        page = before + restore + after
        fixed = drop(page)
        self.assertEqual(fixed, before + after)
        self.assertEqual(drop(fixed), fixed)
        # With quarto-nav.js loaded, or a data-original-href in the markup, the loop has work to do.
        nav = '<script src="../site_libs/quarto-nav/quarto-nav.js"></script>\n' + page
        self.assertEqual(drop(nav), nav)
        marked = '<a href="x" data-original-href="https://example.org">x</a>' + page
        self.assertEqual(drop(marked), marked)
        for attr in ("DATA-ORIGINAL-HREF='https://example.org'", "data-original-href=https://example.org"):
            other = '<a href="x" ' + attr + '>x</a>' + page
            self.assertEqual(drop(other), other, attr)
        # A page script declaring localhostRegex cannot start a match that runs into Quarto's
        # script and removes the HTML between them.
        lookalike = '<script>\n      var localhostRegex = /localhost/;\n</script>\n<p>Between the scripts.</p>\n'
        self.assertEqual(drop(lookalike + page), lookalike + before + after)

    def test_highlighting_stylesheet_only_where_code_is_highlighted(self):
        drop = POST["drop_unused_highlighting"]
        tag = ('<link href="../site_libs/quarto-html/quarto-syntax-highlighting-bf27225e3a48a9273f3daa8f8e829971.css" '
               'rel="stylesheet" id="quarto-text-highlighting-styles">\n')
        self.assertEqual(drop(tag + "<p>Prose only.</p>"), "<p>Prose only.</p>")
        code = tag + '<div class="sourceCode" id="cb1"><pre class="sourceCode bash"><code>npm ci</code></pre></div>'
        self.assertEqual(drop(code), code)

    def test_sprite_keeps_only_the_icons_a_page_uses(self):
        prune = POST["prune_sprite"]
        page = ('<a><svg class="icon"><use href="#i-mail"></use></svg></a>'
                '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">'
                '<symbol id="i-mail" viewBox="0 0 24 24"><path d="M1"/></symbol>'
                '<symbol id="i-moon" viewBox="0 0 24 24"><path d="M2"/></symbol></svg>')
        pruned = prune(page)
        self.assertIn('<symbol id="i-mail"', pruned)
        self.assertNotIn('i-moon', pruned)
        self.assertEqual(prune(pruned), pruned)
        self.assertEqual(prune("<p>No sprite.</p>"), "<p>No sprite.</p>")

    def test_committed_pdf_is_published_byte_for_byte(self):
        self.output.parent.mkdir(parents=True)
        self.output.write_bytes(b"stale copy")
        result, out, _ = self.run_quietly(POST["publish_pdf"])
        self.assertIs(result, True)
        self.assertEqual(self.output.read_bytes(), b"owner's PDF")
        self.assertEqual(self.source.read_bytes(), b"owner's PDF")
        self.assertIn("published Jack_Burleson_Resume.pdf", out)

    def test_render_never_prints_the_page_to_pdf(self):
        self.assertNotIn("build_pdf", POST)
        self.assertNotIn("sync_playwright", (ROOT / "scripts/build/post-render.py").read_text(encoding="utf-8"))

    def test_missing_source_warns_and_leaves_docs_untouched(self):
        self.source.unlink()
        self.output.parent.mkdir(parents=True)
        self.output.write_bytes(b"existing published PDF")
        result, _, err = self.run_quietly(POST["publish_pdf"])
        self.assertIs(result, False)
        self.assertEqual(self.output.read_bytes(), b"existing published PDF")
        self.assertIn("résumé PDF not published", err)

    def test_output_directory_and_copy_errors_propagate(self):
        for target, error in ((Path, "mkdir"), (None, "copyfile")):
            with self.subTest(error=error):
                patcher = patch.object(Path, "mkdir", side_effect=PermissionError("read only")) \
                    if target else patch("shutil.copyfile", side_effect=PermissionError("read only"))
                with patcher, self.assertRaisesRegex(PermissionError, "read only"):
                    self.run_quietly(POST["publish_pdf"])
                self.assertEqual(self.source.read_bytes(), b"owner's PDF")

    def test_main_creates_pages_marker_and_publishes_the_pdf(self):
        publish = Mock(return_value=False)
        with patch.dict(GLOBALS, {"publish_pdf": publish}):
            self.run_quietly(POST["main"])
            self.assertTrue((self.docs / ".nojekyll").is_file())
            publish.assert_called_once_with()

    def test_main_removes_search_index_and_is_repeatable(self):
        self.docs.mkdir()
        (self.docs / "search.json").write_text("{}")
        unrelated = self.docs / "index.html"
        unrelated.write_text("keep me")

        def publish():
            self.assertTrue((self.docs / ".nojekyll").is_file())
            self.assertFalse((self.docs / "search.json").exists())

        with patch.dict(GLOBALS, {"publish_pdf": Mock(side_effect=publish)}):
            self.run_quietly(POST["main"])
            self.run_quietly(POST["main"])
        self.assertEqual(unrelated.read_text(), "keep me")


class SocialImageTests(BrowserTestCase):
    def load_make_og(self):
        # Load without executing __main__ so tests can call main([...]) with a clean argv.
        return runpy.run_path(str(ROOT / "scripts/build/make-og.py"), run_name="make_og")

    def test_screenshot_dimensions_fonts_destination_and_browser_selection(self):
        """Verify social-image capture uses the expected browser, fonts, and output."""
        make_og = self.load_make_og()
        with tempfile.TemporaryDirectory() as tmp:
            site_og = Path(tmp) / "og-image.png"
            for matches, expected in (([], {}), (["/b/z/chrome", "/b/a/chrome"],
                                                 {"executable_path": "/b/z/chrome"})):
                with self.subTest(matches=matches), \
                        patch.dict(os.environ, {"PLAYWRIGHT_BROWSERS_PATH": "/b"}, clear=True), \
                        patch.object(make_og["glob"], "glob", return_value=matches) as glob, \
                        patch.dict(make_og["write_site_card"].__globals__, {"SITE_OG": site_og}):
                    self.factory.reset_mock()
                    self.page.method_calls.clear()
                    # Atomic capture writes a temporary .partial.png then renames it.
                    self.page.screenshot.side_effect = (
                        lambda path, **_kwargs: Path(path).write_bytes(b"x" * 2000)
                    )
                    make_og["main"]([])
                    glob.assert_called_once_with("/b/chromium-*/chrome-linux*/chrome")
                    self.factory.return_value.__enter__.return_value.chromium.launch.assert_called_once_with(**expected)
                    self.browser.new_page.assert_called_once_with(viewport={"width": 1200, "height": 630})
                    self.assertEqual(
                        [c for c in self.page.method_calls if c[0] in {"goto", "evaluate"}],
                        [
                            call.goto((ROOT / "scripts/build/og-image.html").as_uri(), wait_until="networkidle"),
                            call.evaluate("document.fonts.ready"),
                        ],
                    )
                    self.assertTrue(any(c[0] == "screenshot" for c in self.page.method_calls))
                    self.assertTrue(site_og.is_file())
                    self.browser.close.assert_called_once_with()
        self.assertIn("wrote assets/og-image.png", self.stdout.getvalue())

    def test_screenshot_failure_is_not_reported_as_success(self):
        make_og = self.load_make_og()
        with tempfile.TemporaryDirectory() as tmp:
            site_og = Path(tmp) / "og-image.png"
            self.page.screenshot.side_effect = RuntimeError("capture failed")
            with patch.object(make_og["glob"], "glob", return_value=[]), \
                    patch.dict(make_og["write_site_card"].__globals__, {"SITE_OG": site_og}):
                with self.assertRaisesRegex(RuntimeError, "capture failed"):
                    make_og["main"]([])
            self.assertFalse(site_og.exists())
        self.assertNotIn("wrote assets/og-image.png", self.stdout.getvalue())
        self.factory.return_value.__exit__.assert_called_once()

    def test_project_card_uses_title_kicker_and_motif(self):
        make_og = self.load_make_og()
        html = make_og["project_card_html"]("wave-laboratory")
        self.assertIn("Wave Laboratory", html)
        self.assertIn("Simulation &amp; graphics", html)  # the page kicker names the topic
        self.assertIn("card-cover", html)
        self.assertIn("#fe01b1", html)
        self.assertIn((ROOT / "partials/covers/wave-laboratory.svg").read_text(encoding="utf-8").strip()[:40], html)


class TitleTests(unittest.TestCase):
    dedupe = staticmethod(POST["dedupe_title"])

    def test_drops_suffix_when_page_title_names_site(self):
        page = "<head><title>Wave Laboratory — Jack J. Burleson – Jack J. Burleson</title></head>"
        self.assertEqual(self.dedupe(page, "Jack J. Burleson"),
                         "<head><title>Wave Laboratory — Jack J. Burleson</title></head>")

    def test_keeps_suffix_when_page_title_omits_site(self):
        page = "<title>Résumé – Jack J. Burleson</title>"
        self.assertEqual(self.dedupe(page, "Jack J. Burleson"), page)

    def test_is_idempotent(self):
        once = self.dedupe("<title>A — Jack J. Burleson – Jack J. Burleson</title>", "Jack J. Burleson")
        self.assertEqual(self.dedupe(once, "Jack J. Burleson"), once)

    def test_reads_site_title_from_config(self):
        self.assertEqual(POST["site_title"](), "Jack J. Burleson")

    def test_escapes_site_title(self):
        page = "<title>R&amp;D — A &amp; B – A &amp; B</title>"
        self.assertEqual(self.dedupe(page, "A & B"), "<title>R&amp;D — A &amp; B</title>")

    def test_rewrites_rendered_pages(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "_quarto.yml").write_text("website:\n  title: 'Site'\n", encoding="utf-8")
            docs = root / "docs"
            (docs / "sub").mkdir(parents=True)
            page = docs / "sub" / "a.html"
            page.write_text("<title>A — Site – Site</title>", encoding="utf-8")
            with patch.dict(GLOBALS, {"ROOT": root, "DOCS": docs}):
                POST["dedupe_titles"]()
            self.assertEqual(page.read_text(encoding="utf-8"), "<title>A — Site</title>")

    def test_missing_config_skips(self):
        with tempfile.TemporaryDirectory() as tmp, patch.dict(GLOBALS, {"ROOT": Path(tmp)}):
            self.assertIsNone(POST["site_title"]())


class CacheBustTests(unittest.TestCase):
    bust = staticmethod(POST["cache_bust"])

    def test_versions_links_at_any_depth(self):
        page = '<link rel="stylesheet" href="styles.css"><link rel="stylesheet" href="../../styles.css">'
        self.assertEqual(self.bust(page, {"styles.css": "abc123"}),
                         '<link rel="stylesheet" href="styles.css?v=abc123">'
                         '<link rel="stylesheet" href="../../styles.css?v=abc123">')

    def test_versions_absolute_links_under_the_site_path(self):
        page = '<link rel="stylesheet" href="/resume/styles.css"><script src="/resume/assets/js/site.js" defer></script>'
        self.assertEqual(self.bust(page, {"styles.css": "abc", "assets/js/site.js": "f00"}),
                         '<link rel="stylesheet" href="/resume/styles.css?v=abc">'
                         '<script src="/resume/assets/js/site.js?v=f00" defer></script>')

    def test_replaces_an_old_version_and_is_idempotent(self):
        page = '<script src="../assets/js/site.js?v=0aa" defer></script>'
        once = self.bust(page, {"assets/js/site.js": "f00"})
        self.assertEqual(once, '<script src="../assets/js/site.js?v=f00" defer></script>')
        self.assertEqual(self.bust(once, {"assets/js/site.js": "f00"}), once)

    def test_leaves_other_links_alone(self):
        page = '<link href="../site_libs/quarto-html/tippy.css" rel="stylesheet"><a href="mystyles.css">x</a>'
        self.assertEqual(self.bust(page, {"styles.css": "abc"}), page)

    def test_rewrites_rendered_pages_with_content_hash(self):
        with tempfile.TemporaryDirectory() as tmp:
            docs = Path(tmp)
            (docs / "styles.css").write_text("body{}", encoding="utf-8")
            (docs / "sub").mkdir()
            page = docs / "sub" / "a.html"
            page.write_text('<link rel="stylesheet" href="../styles.css">', encoding="utf-8")
            with patch.dict(GLOBALS, {"DOCS": docs}):
                POST["cache_bust_pages"]()
            version = POST["hashlib"].sha256(b"body{}").hexdigest()[:10]
            self.assertEqual(page.read_text(encoding="utf-8"),
                             f'<link rel="stylesheet" href="../styles.css?v={version}">')


class MuseumModuleStampTests(unittest.TestCase):
    """The museum's modules and data files are stamped with content hashes inside each other."""

    def build(self, files):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        docs = Path(tmp.name)
        folder = docs / "assets/emergence"
        folder.mkdir(parents=True)
        for name, text in files.items():
            (folder / name).write_text(text, encoding="utf-8")
        return docs, folder

    def stamp(self, docs):
        with patch.dict(GLOBALS, {"DOCS": docs}):
            return POST["stamp_museum_modules"]()

    def test_stamps_imports_and_data_files_with_hashes_that_cover_their_imports(self):
        docs, folder = self.build({
            "rooms.js": "export const spaces = [];\n",
            "walk.js": 'import { spaces } from "./rooms.js";\nfetch(new URL("rotunda.bin", import.meta.url));\n',
            "rotunda.js": 'import { spaces } from "./rooms.js";\nconst { createWalk } = await import("./walk.js");\n',
            "scope.js": 'import("./rotunda.js");\nconst sky = "assets/emergence/sky-" + aspect + ".webp";\n',
            "rotunda.bin": "mesh",
        })
        hashes = self.stamp(docs)
        walk = (folder / "walk.js").read_text(encoding="utf-8")
        self.assertIn(f'"./rooms.js?v={hashes["rooms.js"]}"', walk)
        self.assertIn(f'"rotunda.bin?v={hashes["rotunda.bin"]}"', walk)
        rotunda = (folder / "rotunda.js").read_text(encoding="utf-8")
        self.assertIn(f'"./walk.js?v={hashes["walk.js"]}"', rotunda)
        # Both importers name rooms.js by the same address, so the page loads one copy of it.
        self.assertIn(f'"./rooms.js?v={hashes["rooms.js"]}"', rotunda)
        scope = (folder / "scope.js").read_text(encoding="utf-8")
        self.assertIn(f'"./rotunda.js?v={hashes["rotunda.js"]}"', scope)
        self.assertIn('"assets/emergence/sky-" + aspect + ".webp"', scope)   # built at run time: left alone

    def test_a_change_deep_in_the_tree_changes_every_address_above_it(self):
        files = {"rooms.js": "export const a = 1;\n", "walk.js": 'import { a } from "./rooms.js";\n',
                 "scope.js": 'import("./walk.js");\n'}
        before = self.stamp(self.build(files)[0])
        after = self.stamp(self.build({**files, "rooms.js": "export const a = 2;\n"})[0])
        for name in files:
            self.assertNotEqual(before[name], after[name], name)

    def test_is_idempotent_and_replaces_an_old_stamp(self):
        docs, folder = self.build({"rooms.js": "export const a = 1;\n",
                                   "walk.js": 'import { a } from "./rooms.js?v=0123456789";\n'})
        first = self.stamp(docs)
        text = (folder / "walk.js").read_text(encoding="utf-8")
        self.assertEqual(self.stamp(docs), first)
        self.assertEqual((folder / "walk.js").read_text(encoding="utf-8"), text)
        self.assertNotIn("0123456789", text)

    def test_names_of_missing_files_are_left_alone(self):
        docs, folder = self.build({"walk.js": 'const label = "notes.js"; import("./gone.js");\n'})
        self.stamp(docs)
        self.assertEqual((folder / "walk.js").read_text(encoding="utf-8"),
                         'const label = "notes.js"; import("./gone.js");\n')

    def test_an_import_cycle_is_refused(self):
        docs, _ = self.build({"a.js": 'import "./b.js";\n', "b.js": 'import "./a.js";\n'})
        with self.assertRaises(ValueError):
            self.stamp(docs)


class MinifyTests(unittest.TestCase):
    def test_published_copies_are_minified_before_hashing(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            docs = root / "docs"
            for folder in (root, docs):
                (folder / "assets/js").mkdir(parents=True)
                (folder / "styles.css").write_text("/* c */\nbody{}\n", encoding="utf-8")
                (folder / "assets/js/site.js").write_text("// c\nrun();\n", encoding="utf-8")
            (docs / "assets/js/site.js").write_text("stale();\n", encoding="utf-8")  # left by an earlier render
            for folder in (root, docs):
                (folder / "assets/js/emergence.js").write_text("// c\nfunction f() { return 1 }\nf();\n", encoding="utf-8")
            with patch.dict(GLOBALS, {"DOCS": docs, "ROOT": root}):
                POST["shrink_published_assets"]()
            self.assertEqual((docs / "assets/js/emergence.js").read_text(encoding="utf-8"), "function f(){return 1}f();\n")
            self.assertEqual((docs / "styles.css").read_text(encoding="utf-8"), "body{}\n")
            self.assertEqual((docs / "assets/js/site.js").read_text(encoding="utf-8"), "run();\n")
        source = (ROOT / "scripts/build/post-render.py").read_text(encoding="utf-8")
        self.assertLess(source.index("    shrink_published_assets()"), source.index("    cache_bust_pages()"))

    def test_the_shared_files_are_minified_without_changing_what_they_say(self):
        minify = POST["minify"]
        css = '/* c */\n.a { color: #ffffff; margin: 0px 0px; }\n.a { width: calc(1px + 2px); }\n.b::after { content: " { x } "; }\n'
        self.assertEqual(minify(css, "styles.css"),
                         '.a{color:#ffffff;margin:0px 0px}.a{width:calc(1px + 2px)}.b::after{content:" { x } "}\n')
        js = '(function () {\n  // a note\n  var longName = "≈ é"; // trailing\n  window.kept = function (word) { return longName + word; };\n})();\n'
        out = minify(js, "assets/js/site.js")
        self.assertIn("window.kept", out)
        self.assertIn('"≈ é"', out)
        self.assertNotIn("longName", out)
        self.assertNotIn("a note", out)

    def test_a_script_that_cannot_be_read_stops_the_render(self):
        with self.assertRaises(RuntimeError):
            POST["minify"]("function (", "assets/js/site.js")

    def test_one_file_that_cannot_be_minified_leaves_both_published_copies_alone(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            docs = root / "docs"
            for folder in (root, docs):
                (folder / "assets/js").mkdir(parents=True)
            (root / "styles.css").write_text("/* c */\nbody { color: red; }\n", encoding="utf-8")
            (root / "assets/js/site.js").write_text("function (", encoding="utf-8")
            old = {docs / "styles.css": "old{}\n", docs / "assets/js/site.js": "old();\n"}
            for path, text in old.items():
                path.write_text(text, encoding="utf-8")
            with patch.dict(GLOBALS, {"DOCS": docs, "ROOT": root}), self.assertRaises(RuntimeError):
                POST["shrink_published_assets"]()
            self.assertEqual({path: path.read_text(encoding="utf-8") for path in old}, old)

    def test_the_minifier_matches_the_computers_processor(self):
        """Quarto for macOS ships one for each kind of Mac, and only one of them runs."""
        with tempfile.TemporaryDirectory() as tmp:
            for arch in ("aarch64", "x86_64"):
                tool = Path(tmp, "tools", arch, "esbuild")
                tool.parent.mkdir(parents=True)
                tool.touch(mode=0o755)
            with patch.dict("os.environ", {"QUARTO_BIN_PATH": tmp}):
                for machine, arch in (("x86_64", "x86_64"), ("AMD64", "x86_64"), ("arm64", "aarch64"), ("aarch64", "aarch64")):
                    with self.subTest(machine=machine), patch("platform.machine", return_value=machine):
                        self.assertEqual(POST["find_esbuild"]().parent.name, arch)
                # A layout that names its folders another way still works.
                Path(tmp, "tools", "x86_64").rename(Path(tmp, "tools", "any"))
                Path(tmp, "tools", "aarch64", "esbuild").unlink()
                self.assertEqual(POST["find_esbuild"]().parent.name, "any")

    def test_a_missing_minifier_stops_the_render(self):
        with patch.dict("os.environ", {"QUARTO_BIN_PATH": "/nowhere", "QUARTO": "/nowhere/quarto", "PATH": ""}):
            with self.assertRaises(RuntimeError):
                POST["minify"]("run();", "assets/js/site.js")


class TranslationReadyTests(unittest.TestCase):
    prepare = staticmethod(POST["prepare_translation"])
    names = staticmethod(POST["protect_names"])

    def test_code_and_drawn_text_are_kept_as_written(self):
        page = ('<html><head><title>x</title></head><body><main><p>Run <code>uv sync</code></p>'
                '<pre class="sourceCode"><code>make</code></pre><kbd>/</kbd>'
                '<figure class="chart chart-bars"><div class="chart-body"><svg viewbox="0 0 1 1"><text>Sort</text></svg></div>'
                '<template class="chart-narrow"><svg viewbox="0 0 1 1"></svg></template></figure>'
                '<figure class="diagram diagram-x" role="img"><svg aria-hidden="true"></svg><figcaption id="c">How</figcaption></figure>'
                '<svg class="icon"><use href="#i"></use></svg></main></body></html>')
        out = self.prepare(page)
        self.assertIn('<code translate="no">uv sync</code>', out)
        self.assertIn('<pre translate="no" class="sourceCode">', out)
        self.assertIn('<kbd translate="no">', out)
        self.assertEqual(out.count('<svg translate="no"'), 3)
        # Icons are not drawn text; only chart and diagram drawings are marked.
        self.assertIn('<svg class="icon">', out)
        self.assertEqual(self.prepare(out), out)

    def test_names_in_prose_are_wrapped_but_attributes_and_code_are_not(self):
        text = ('<body><h1>Wave Laboratory</h1><p>The Mandalay Bay and Mailroom-ML.</p>'
                '<img alt="Wave Laboratory screenshot"><code>Mailroom-ML</code>'
                '<script>var x = "AeroGlobe";</script><a href="/aeroglobe">AeroGlobe</a>'
                '<p>Mailroom-ML-v2 and RVL-CDIP-Classifier stay whole.</p></body>')
        out = self.names(text)
        self.assertIn('<h1><span translate="no">Wave Laboratory</span></h1>', out)
        self.assertIn('<span translate="no">The Mandalay Bay</span> and <span translate="no">Mailroom-ML</span>.', out)
        self.assertIn('alt="Wave Laboratory screenshot"', out)
        self.assertIn('<code>Mailroom-ML</code>', out)
        self.assertIn('var x = "AeroGlobe";', out)
        self.assertIn('<a href="/aeroglobe"><span translate="no">AeroGlobe</span></a>', out)
        # A longer hyphenated token is not a name; the longest name wins.
        self.assertIn('Mailroom-ML-v2 and <span translate="no">RVL-CDIP-Classifier</span>', out)
        self.assertEqual(self.names(out), out)

    def test_names_inside_a_kept_element_are_not_wrapped_again(self):
        text = '<body><div translate="no"><div>Neuron Atlas</div></div><p>Neuron Atlas</p></body>'
        self.assertEqual(self.names(text),
                         '<body><div translate="no"><div>Neuron Atlas</div></div><p><span translate="no">Neuron Atlas</span></p></body>')

    def test_generated_labels_become_text_once(self):
        page = ('<body><div class="code-copy-outer-scaffold"><button title="Copy to Clipboard" class="code-copy-button"><i class="bi"></i></button></div>'
                '<a class="fig-zoom" href="a.jpg" title="Open full size"><img src="a.jpg" class="fig"></a>'
                '<figure class="diagram"><svg></svg><figcaption>How it fits.</figcaption></figure>'
                '<figure class="diagram diagram-compact"><svg></svg><figcaption>It fits a phone.</figcaption></figure>'
                '<figure class="chart chart-dots"><p class="chart-tools"></p></figure></body>')
        out = self.prepare(page)
        self.assertIn("<figcaption>It fits a phone.</figcaption>", out)
        self.assertIn('<span class="cc-copy">Copy</span><span class="cc-done">Copied</span></button>', out)
        self.assertIn('<img src="a.jpg" class="fig"><span class="zoom-hint">Tap to open full size</span></a>', out)
        self.assertIn('<figcaption><span class="scroll-hint" aria-hidden="true">Scroll sideways to see the whole diagram. </span>How it fits.</figcaption>', out)
        self.assertIn('<p class="chart-tools"></p><p class="scroll-hint">Scroll sideways to see the whole chart.</p></figure>', out)
        self.assertEqual(self.prepare(out), out)

    def test_head_is_left_alone(self):
        page = '<html><head><title>Wave Laboratory</title><style>pre{}</style></head><body></body></html>'
        self.assertEqual(self.prepare(page), page)


class OpenGraphUrlTests(unittest.TestCase):
    """LinkedIn and other link previews read og:url and og:type; Quarto emits neither."""

    PAGE = ('<head>\n<link rel="canonical" href="https://exios66.github.io/resume/projects/natd.html">\n'
            '<meta property="og:title" content="NATD">\n</head>')

    def test_adds_url_from_canonical_and_type(self):
        out = POST["add_og_url"](self.PAGE)
        self.assertIn('<meta property="og:url" content="https://exios66.github.io/resume/projects/natd.html">', out)
        self.assertIn('<meta property="og:type" content="website">', out)
        self.assertLess(out.index('rel="canonical"'), out.index('og:url'))

    def test_is_idempotent(self):
        once = POST["add_og_url"](self.PAGE)
        self.assertEqual(POST["add_og_url"](once), once)

    def test_page_without_canonical_is_unchanged(self):
        page = '<head><meta property="og:title" content="x"></head>'
        self.assertEqual(POST["add_og_url"](page), page)


if __name__ == "__main__":
    unittest.main()
