"""Owlcot names its journal's author as the owner asked: "Hermes", a nickname, never "Hermes Chan".

Run from the repository root after a render: python3 -m pytest -q tests/python/test_owlcot_naming.py
"""

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCES = ["emergence.qmd", "index.qmd", "about.qmd", "assets/emergence/scope.js", "assets/emergence/rotunda.js",
           "partials/emergence/_studies.qmd", "docs/emergence.html", "docs/index.html", "docs/search-index.json"]
FULL_NAME = re.compile(r"Hermes\s+Chan", re.I)


def test_hermes_goes_by_hermes_alone():
    checked = 0
    for name in SOURCES:
        path = ROOT / name
        if not path.exists():
            continue
        checked += 1
        assert not FULL_NAME.search(path.read_text(encoding="utf-8")), name
    assert checked >= 6


def test_the_terminal_tagline_names_hermes():
    page = (ROOT / "docs/emergence.html").read_text(encoding="utf-8")
    assert "a tribute to Hermes’s journal" in page
