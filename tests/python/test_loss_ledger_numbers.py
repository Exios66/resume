"""The Loss Ledger page's figures against the results file it pins.

tests/fixtures/loss-ledger-results-<sha>.json holds the keys of insurance-sql's
results/results.json that scripts/content/loss_ledger_numbers.py reads, at the commit the page
links. The page passes the checker as it stands, and a wrong pricing or ledger figure makes it fail.
"""
import re
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "content" / "loss_ledger_numbers.py"
PAGE = ROOT / "projects" / "loss-ledger.qmd"


def pinned_fixture() -> Path:
    shas = set(re.findall(r"github\.com/Exios66/insurance-sql/blob/([0-9a-f]{40})/", PAGE.read_text(encoding="utf-8")))
    assert len(shas) == 1, f"the page should pin one insurance-sql commit, found {sorted(shas)}"
    fixture = ROOT / "tests" / "fixtures" / f"loss-ledger-results-{shas.pop()[:7]}.json"
    assert fixture.exists(), f"{fixture.name} is missing: copy the checker's keys from that commit's results.json"
    return fixture


def run(page: Path) -> subprocess.CompletedProcess:
    return subprocess.run([sys.executable, "-I", str(SCRIPT), str(pinned_fixture()), str(page)],
                          capture_output=True, text=True, check=False)


def test_page_matches_its_pinned_results():
    result = run(PAGE)
    assert result.returncode == 0, result.stdout


# a pricing or ledger figure on the page, a wrong value, and the check that must catch it
WRONG_FIGURES = [
    ("| All seven rating factors (minimum bias) | 0.277 |", "| All seven rating factors (minimum bias) | 0.271 |", "gini row: all seven"),
    ("| Bonus-malus alone | 0.163 |", "| Bonus-malus alone | 0.613 |", "gini row: bonus-malus"),
    ("claim 2.30 times the base rate", "claim 2.31 times the base rate", "young drivers"),
    ("Of these drivers, 93% have", "Of these drivers, 39% have", "young drivers' bonus-malus"),
    ("a weight of 0.23 on its own experience", "a weight of 0.32 on its own experience", "smallest region's weight"),
    ("on 135,991 held-out policies", "on 135,919 held-out policies", "pricing hold-out"),
    ("160,904 transactions and 62,233 status versions", "160,904 transactions and 62,323 status versions", "ledger rows"),
    ("58.7% begin with a 1", "57.8% begin with a 1", "ledger Benford"),
    ("Only its 26,444 claim amounts", "Only its 26,639 claim amounts", "ledger amounts"),
    ("mostly because four amounts, each beginning with 1, are shared by 10,750 claims", "mostly because four amounts, each beginning with 1, are shared by 10,570 claims", "ledger recurring amounts"),
    ("reads as closed then, though it reopened in July", "reads as closed then, though it reopened in August", "ledger example claim"),
    ("There are 241 dbt data tests and 10 unit tests", "There are 219 dbt data tests and 10 unit tests", "dbt test count"),
    ("rebuilds the four published pages", "rebuilds the three published pages", "report pages"),
    ("moves between the three cases and the SQL console.", "moves between the three cases.", "report tabs"),
    ("**A [SQL console](https://exios66.github.io/insurance-sql/console.html).**", "**A SQL console.**", "console link"),
    ("one standalone query, 13 in all, that", "one standalone query, 12 in all, that", "casebook queries"),
    ("A headless-browser check runs all 13 in", "A headless-browser check runs all 12 in", "console check"),
]


@pytest.mark.parametrize(("right", "wrong", "label"), WRONG_FIGURES, ids=[w[2] for w in WRONG_FIGURES])
def test_a_wrong_figure_fails(tmp_path, right, wrong, label):
    text = PAGE.read_text(encoding="utf-8")
    assert text.count(right) == 1, f"{right!r} should appear once on the page"
    # the checker reads the projects index and README next to the page, so copy them too
    (tmp_path / "projects").mkdir()
    shutil.copy(ROOT / "projects" / "index.qmd", tmp_path / "projects" / "index.qmd")
    shutil.copy(ROOT / "README.md", tmp_path / "README.md")
    page = tmp_path / "projects" / "loss-ledger.qmd"
    page.write_text(text.replace(right, wrong), encoding="utf-8")
    result = run(page)
    assert result.returncode == 1, result.stdout
    assert f"FAIL {label}" in result.stdout, result.stdout
