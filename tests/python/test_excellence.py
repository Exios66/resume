"""The excellence KPI's scoring rules: contrast, measure, sentence length and search snippets."""
import json
import pathlib
import re
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "hillclimb" / "excellence.cjs"


def call(expression):
    """Evaluate a JavaScript expression against the module's exports and return its JSON value."""
    code = f"const x = require({json.dumps(str(SCRIPT))}); console.log(JSON.stringify({expression}));"
    out = subprocess.run(["node", "-e", code], capture_output=True, text=True, check=True, cwd=ROOT)
    return json.loads(out.stdout)


def test_module_exports_without_running_a_browser():
    assert call("x.PARTS") == ["contrast_pages", "target_pages", "small_text_pages", "measure_pages",
                               "sentence_pages", "heavy_pages", "slow_pages", "snippet_pages", "engine_pages"]


def test_contrast_matches_wcag_reference_values():
    assert round(call("x.contrast([0,0,0],[255,255,255])"), 2) == 21.0
    assert round(call("x.contrast([118,118,118],[255,255,255])"), 2) == 4.54
    # The site's muted text passes AA (4.5) but not AAA (7) on white.
    ratio = call("x.contrast([83,101,105],[255,255,255])")
    assert 4.5 < ratio < 7


def test_the_terminal_s_dim_text_is_readable_on_each_of_its_own_backgrounds():
    """The KPI reads flat backgrounds only, so it never saw the lighter top of the status bar's gradient."""
    css = (ROOT / "assets" / "emergence" / "scope.css").read_text()
    themes = [dict(re.findall(r"--([\w-]+): (#[0-9a-f]{6});", block)) for block in re.findall(r"\{([^}]*--fg-dim:[^}]*--bg-deep:[^}]*|[^}]*--bg-deep:[^}]*--fg-dim:[^}]*)\}", css)]
    assert len(themes) == 2
    for theme in themes:
        for name in ("bg-deep", "bg", "bg-soft", "bg-elev"):
            dim, back = ([int(theme[key][i:i + 2], 16) for i in (1, 3, 5)] for key in ("fg-dim", name))
            assert call(f"x.contrast({dim},{back})") >= 7, (name, theme)


def test_the_dim_text_on_the_wave_room_s_computer_is_readable_where_its_glass_is_lightest():
    """The glass has two soft lights in it. Where both are at their brightest its text has the least contrast."""
    css = (ROOT / "assets" / "emergence" / "scope.css").read_text()
    rgb = lambda text: [int(text[i:i + 2], 16) for i in (0, 2, 4)]
    panel, bar = (re.search(re.escape(name) + r" \{([^}]*)\}", css).group(1) for name in ("\n.terminal", ".terminal-bar"))
    dim, glass = rgb(re.search(r"--fg-dim: #([0-9a-f]{6})", panel).group(1)), rgb(re.search(r"transparent 70%\),#([0-9a-f]{6});", panel).group(1))
    lights = re.findall(r"at [^,]*,#([0-9a-f]{6})([0-9a-f]{2}),transparent", panel)
    assert len(lights) == 2
    for color, strength in lights:
        a = int(strength, 16) / 255
        glass = [round(low + (high - low) * a) for low, high in zip(glass, rgb(color))]
    for back in (glass, rgb(re.search(r"background: #([0-9a-f]{6})", bar).group(1))):
        assert call(f"x.contrast({dim},{back})") >= 7, back


def test_large_text_threshold():
    assert call("x.isLarge(24, 400)") is True
    assert call("x.isLarge(19, 700)") is True
    assert call("x.isLarge(19, 600)") is False
    assert call("x.isLarge(17, 700)") is False


def test_measure_bar_is_45_to_80_characters_for_long_paragraphs_only():
    assert call("x.offMeasure(400, 5)") is False      # 80 cpl
    assert call("x.offMeasure(450, 5)") is True       # 90 cpl
    assert call("x.offMeasure(400, 10)") is True      # 40 cpl
    assert call("x.offMeasure(150, 1)") is False      # short, one line
    assert call("x.offMeasure(159, 3)") is False      # under the 160-character floor


def test_long_sentences_split_on_sentence_ends_only():
    long = " ".join(["word"] * 36) + "."
    assert len(call(f"x.longSentences({json.dumps(long + ' Short one.')})")) == 1
    assert call(f"x.longSentences({json.dumps('A short one. Another short one.')})") == []
    # 1.5 and e.g. do not end a sentence.
    joined = "It grew 1.5 times, e.g. on the test set. More " + " ".join(["more"] * 29)
    assert call(f"x.longSentences({json.dumps(joined)})") == []


def test_snippet_issues_count_characters_after_entities():
    ok = '<title>Projects — Jack J. Burleson</title><meta name="description" content="' + "a" * 120 + '">'
    assert call(f"x.snippetIssues({json.dumps(ok)})") == []
    long_title = "<title>" + "t" * 61 + '</title><meta name="description" content="' + "a" * 120 + '">'
    assert call(f"x.snippetIssues({json.dumps(long_title)})") == ["title 61 chars"]
    entity = '<title>A &amp; B</title><meta name="description" content="' + "&amp;" * 160 + '">'
    assert call(f"x.snippetIssues({json.dumps(entity)})") == []
    missing = "<title>Home</title>"
    assert call(f"x.snippetIssues({json.dumps(missing)})") == ["description 0 chars"]


def test_phone_text_bar_allows_13px_monospace():
    bar = call("x.BAR")
    assert bar["text"] == 14 and bar["monoText"] == 13
