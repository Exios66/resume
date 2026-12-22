"""The AI Build-out Ledger page's figures against the bubble-tracker commit it pins.

tests/fixtures/ai-build-out-ledger-<sha>.json is what scripts/content/ai_build_out_ledger_numbers.py
--extract prints for that commit. The page passes as it stands, and a wrong figure makes it fail.
"""
import re
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "content" / "ai_build_out_ledger_numbers.py"
PAGE = ROOT / "projects" / "ai-build-out-ledger.qmd"


def run(page: Path) -> subprocess.CompletedProcess:
    shas = set(re.findall(r"github\.com/Exios66/bubble-tracker/(?:blob|tree)/([0-9a-f]{40})", PAGE.read_text(encoding="utf-8")))
    assert len(shas) == 1, f"the page should pin one bubble-tracker commit, found {sorted(shas)}"
    fixture = ROOT / "tests" / "fixtures" / f"ai-build-out-ledger-{shas.pop()[:7]}.json"
    assert fixture.exists(), f"{fixture.name} is missing: make it with --extract at that commit"
    return subprocess.run([sys.executable, "-I", str(SCRIPT), str(fixture), str(page)],
                          capture_output=True, text=True, check=False)


def test_page_matches_its_pinned_results():
    result = run(PAGE)
    assert result.returncode == 0, result.stdout


# a figure as the page states it, a wrong value, and the check that must catch it
WRONG_FIGURES = [
    ("[+775.9%]{.stat-value}", "[+757.9%]{.stat-value}", "index tile"),
    ("[+89.6%]{.stat-value}", "[+86.9%]{.stat-value}", "S&P 500 tile"),
    ("between 2 June and 20 November 2026", "between 2 June and 23 November 2026", "worst fall tile"),
    ("| Semiconductors (SMH) | +319.5 |", "| Semiconductors (SMH) | +391.5 |", "chart row: SMH"),
    ("| Long Treasuries (TLT) | −7.8 |", "| Long Treasuries (TLT) | +7.8 |", "chart row: TLT"),
    ("returned 1,851% as a group", "returned 1,581% as a group", "builders"),
    ("| 2 February to 18 March 2024 | 31 |", "| 2 February to 18 March 2024 | 13 |", "index stretch from 2024-02-02"),
    ("only 33% of the companies", "only 38% of the companies", "breadth"),
    ("a drop of 27.7%", "a drop of 22.7%", "NVIDIA's fall"),
    ("That has happened 50 times", "That has happened 5 times", "revisions"),
]


@pytest.mark.parametrize(("right", "wrong", "label"), WRONG_FIGURES, ids=[w[2] for w in WRONG_FIGURES])
def test_a_wrong_figure_fails(tmp_path, right, wrong, label):
    text = PAGE.read_text(encoding="utf-8")
    assert text.count(right) == 1, f"{right!r} should appear once on the page"
    # the checker reads the projects index and README next to the page, so copy them too
    (tmp_path / "projects").mkdir()
    shutil.copy(ROOT / "projects" / "index.qmd", tmp_path / "projects" / "index.qmd")
    shutil.copy(ROOT / "README.md", tmp_path / "README.md")
    page = tmp_path / "projects" / PAGE.name
    page.write_text(text.replace(right, wrong), encoding="utf-8")
    result = run(page)
    assert result.returncode == 1, result.stdout
    assert f"FAIL {label}" in result.stdout, result.stdout
