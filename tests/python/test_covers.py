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
    index = (ROOT / "projects" / "index.qmd").read_text()
    for slug in PROJECTS:
        assert (COVERS / f"{slug}.svg").is_file(), slug
        assert index.count(f'::: {{.card cover="{slug}"}}') == (0 if slug in WITHOUT_CARD else 1), slug
        assert f"({slug}.qmd)" in index, f"{slug} must stay reachable from Projects"
    assert sorted(p.stem for p in COVERS.glob("*.svg")) == PROJECTS


def test_covers_take_colour_from_the_theme_only():
    for svg in COVERS.glob("*.svg"):
        text = svg.read_text()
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
    for page, count in (("index.html", 6), ("projects/index.html", len(PROJECTS) - len(WITHOUT_CARD))):
        html = (ROOT / "docs" / page).read_text()
        assert html.count('<div class="card-cover" aria-hidden="true"><svg') == count, page
        assert "cover=" not in html, page
