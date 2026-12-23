"""Project cover motifs: one per project, theme-coloured, reproducible, and wired into the cards."""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
COVERS = ROOT / "partials" / "covers"
PROJECTS = sorted(p.stem for p in (ROOT / "projects").glob("*.qmd") if p.stem != "index")
sys.path.insert(0, str(ROOT / "scripts" / "build"))
from check_versions import WITHOUT_CARD  # noqa: E402


def test_every_project_has_a_cover_and_the_index_uses_it():
    """Each project has one card, except the few whose case study is linked from the capstone or Research."""
    index = (ROOT / "projects" / "index.qmd").read_text(encoding="utf-8")
    for slug in PROJECTS:
        assert (COVERS / f"{slug}.svg").is_file(), slug
        assert index.count(f'::: {{.card cover="{slug}"}}') == (0 if slug in WITHOUT_CARD else 1), slug
        assert f"({slug}.qmd)" in index, f"{slug} must stay reachable from Projects"
    assert sorted(p.stem for p in COVERS.glob("*.svg")) == PROJECTS


def test_covers_take_colour_from_the_theme_only():
    for svg in COVERS.glob("*.svg"):
        text = svg.read_text(encoding="utf-8")
        assert text.startswith('<svg viewBox="0 0 320 120" '), svg.name
        assert not re.search(r'#[0-9a-fA-F]{3,8}\b|rgb\(|\bstyle=|\bid=|\b(fill|stroke)="', text), svg.name
        assert "<text" not in text and "<script" not in text, svg.name


def test_covers_match_their_generator(tmp_path):
    """Require regeneration to reproduce each committed cover byte for byte. The generator writes
    to a temporary folder, so tests running in parallel never read a cover while it is rewritten."""
    subprocess.run([sys.executable, str(ROOT / "scripts" / "build" / "make-covers.py"), str(tmp_path)],
                   check=True, capture_output=True)
    generated = {p.name: p.read_bytes() for p in tmp_path.glob("*.svg")}
    assert generated == {p.name: p.read_bytes() for p in COVERS.glob("*.svg")}


def test_built_cards_show_decorative_covers():
    for page, count in (("index.html", 7), ("projects/index.html", len(PROJECTS) - len(WITHOUT_CARD))):
        html = (ROOT / "docs" / page).read_text(encoding="utf-8")
        assert html.count('<div class="card-cover" aria-hidden="true"><svg') == count, page
        assert "cover=" not in html, page


def test_every_case_study_opens_with_a_picture_and_somewhere_to_go():
    """Above "At a glance", each case study shows a screenshot or its card's drawing (never both) and at
    least one button: the live site, the code, the data or the report."""
    for slug in PROJECTS:
        source = (ROOT / "projects" / f"{slug}.qmd").read_text(encoding="utf-8")
        opening = source[source.index("{.page-title}"):source.index("\n## ")]
        cover = f'::: {{.page-cover cover="{slug}"}}' in opening
        assert cover != ("\n![" in opening), slug
        assert opening.count("{.btn .primary}") == 1, slug
        html = (ROOT / "docs" / "projects" / f"{slug}.html").read_text(encoding="utf-8")
        assert html.count('<div class="card-cover page-cover" aria-hidden="true"><svg') == cover, slug
