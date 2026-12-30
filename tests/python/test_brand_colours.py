"""The owner's original teal and fuchsia stay visible next to the AAA text teal (run 204)."""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
# test_qa_fixes.py holds the published copy to this source.
CSS = re.sub(r"/\*.*?\*/", "", (ROOT / "styles.css").read_text(encoding="utf-8"), flags=re.S)


def rules(selector):
    """Bodies of every rule whose selector list is exactly `selector` (whitespace-insensitive)."""
    pattern = re.compile(r"(?:^|})\s*" + re.escape(selector).replace(r"\ ", r"\s*") + r"\s*\{([^{}]*)\}", re.M)
    return pattern.findall(CSS)


def test_original_teal_is_the_brand_token_in_light_dark_and_print():
    assert re.search(r"--brand:\s*#0e6f7a\b", CSS), "light --brand is the original teal"
    assert len(re.findall(r"--brand:\s*#5cc6d0\b", CSS)) == 2, "both dark blocks set the original dark teal"
    assert re.search(r"--accent:\s*#0e6f7a;\s*--brand:\s*#0e6f7a\b", CSS), "print keeps the original teal"


def test_fuchsia_marks_bullets_timeline_nodes_and_hover_underlines():
    assert any("var(--pop)" in body for body in rules(".page li::marker, .entry li::marker"))
    assert any(re.search(r"background:\s*var\(--pop\)", body) for body in rules(".timeline li::before"))
    assert "a:hover," in CSS and re.search(r"a:not\([^)]*\):hover\s*\{\s*text-decoration-color:\s*var\(--pop\)", CSS)


def test_stat_figures_use_the_original_teal_and_their_small_sign_the_text_teal():
    assert any("color: var(--brand)" in body for body in rules(".stat-value"))
    assert any("color: var(--accent)" in body for body in rules(".stat-value .approx"))


def test_timelines_with_fuchsia_nodes_appear_on_the_technical_reports():
    pages = sorted(p.relative_to(DOCS).as_posix() for p in DOCS.rglob("*.html")
                   if 'class="timeline' in p.read_text(encoding="utf-8"))
    assert len(pages) >= 6, pages
    assert all(p.endswith("/report.html") for p in pages), pages
