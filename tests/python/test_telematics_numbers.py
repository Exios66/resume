"""The Telematics Risk Model page's figures against the run it pins.

tests/fixtures/telematics-risk-<sha>/ holds the keys of telematics-risk's reports that
scripts/content/telematics_numbers.py reads, at the commit the page links (its --extract option
writes the folder). The site passes the checker as it stands, and a wrong figure makes it fail.
"""
import re
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "content" / "telematics_numbers.py"
PAGE = "projects/telematics-risk.qmd"
FILES = (PAGE, "README.md", "resume.qmd", "docs/projects/telematics-risk.html")


def pinned_fixture() -> Path:
    page = (ROOT / PAGE).read_text(encoding="utf-8")
    shas = set(re.findall(r"github\.com/Exios66/telematics-risk/blob/([0-9a-f]{40})/", page))
    assert len(shas) == 1, f"the page should pin one telematics-risk commit, found {sorted(shas)}"
    fixture = ROOT / "tests" / "fixtures" / f"telematics-risk-{shas.pop()[:7]}"
    assert fixture.is_dir(), f"{fixture.name} is missing: run the checker's --extract on that commit's reports/"
    return fixture


def run(root: Path) -> subprocess.CompletedProcess:
    return subprocess.run([sys.executable, "-I", str(SCRIPT), str(pinned_fixture()), str(root / PAGE)],
                          capture_output=True, text=True, check=False)


def test_site_matches_its_pinned_run():
    result = run(ROOT)
    assert result.returncode == 0, "\n".join(x for x in result.stdout.splitlines() if not x.startswith("OK"))


# the file, a figure in it, a wrong value, and the check that must catch it
WRONG_FIGURES = [
    (PAGE, "[+0.40]{.stat-value}", "[+0.46]{.stat-value}", "like-for-like gain"),
    (PAGE, "[60%]{.stat-value}", "[80%]{.stat-value}", "drivers discounted"),
    (PAGE, "| LightGBM, traditional factors | 0.261 | 0.338", "| LightGBM, traditional factors | 0.261 | 0.383",
     "row 0: LightGBM, traditional factors"),
    (PAGE, "| LightGBM, traditional factors | 0.338 |", "| LightGBM, traditional factors | 0.383 |",
     "row -1: LightGBM, traditional factors"),
    (PAGE, "×0.75, ×1.20 and ×1.25", "×0.70, ×1.15 and ×1.25", "filed factors"),
    (PAGE, "k = 36", "k = 44", "credibility"),
    (PAGE, "run at 1.54 times", "run at 1.45 times", "credit gap"),
    (PAGE, "| Under 700 | 1.54 |", "| Under 700 | 1.45 |", "row -1: Under 700"),
    (PAGE, "None of the 15 groups", "One of the 15 groups", "groups out of line"),
    (PAGE, "in 99.9% of 2,000 simulated", "in 9.9% of 2,000 simulated", "false alarms"),
    (PAGE, "expects only 16 claims", "expects only 61 claims", "thin tier"),
    (PAGE, "all 15,000 test drivers in the same tier", "most test drivers in the same tier", "saved plan"),
    (PAGE, "from 0.34 to 0.74, and", "from 0.28 to 0.74, and", "page description"),
    ("README.md", "captures 61% of that gain", "captures 60% of that gain", "README: GLM share"),
    ("resume.qmd", "Gini from 0.28 to 0.74", "Gini from 0.28 to 0.76", "resume: total"),
    ("docs/projects/telematics-risk.html", "LightGBM, traditional factors: 0.338", "LightGBM, traditional factors: 0.34",
     "drawn gbm_traditional"),
]


@pytest.mark.parametrize(("file", "right", "wrong", "label"), WRONG_FIGURES, ids=[w[3] for w in WRONG_FIGURES])
def test_a_wrong_figure_fails(tmp_path, file, right, wrong, label):
    for f in FILES:
        (tmp_path / f).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(ROOT / f, tmp_path / f)
    text = (tmp_path / file).read_text(encoding="utf-8")
    assert right in text, f"{right!r} is not in {file}"
    (tmp_path / file).write_text(text.replace(right, wrong), encoding="utf-8")
    result = run(tmp_path)
    assert result.returncode == 1, result.stdout
    assert f"BAD {label}:" in result.stdout, result.stdout
