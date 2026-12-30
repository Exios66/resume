"""The Telematics Risk Model page's figures against the run it pins.

tests/fixtures/telematics-risk-<sha>/ holds the keys of telematics-risk's reports that
scripts/content/telematics_numbers.py reads, at the commit the page links (its --extract option
writes the folder). The site passes the checker as it stands, and a wrong figure makes it fail.
"""
import ast
import json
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


def run(root: Path, data: Path | None = None) -> subprocess.CompletedProcess:
    return subprocess.run([sys.executable, "-I", str(SCRIPT), str(data or pinned_fixture()), str(root / PAGE)],
                          capture_output=True, text=True, check=False)


def copy_site(to: Path) -> None:
    for f in FILES:
        (to / f).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(ROOT / f, to / f)


def test_site_matches_its_pinned_run():
    result = run(ROOT)
    assert result.returncode == 0, "\n".join(x for x in result.stdout.splitlines() if not x.startswith("OK"))
    assert result.stdout.splitlines()[-1] == "78 checks, 0 mismatches"  # none removed unnoticed


# the file, a figure in it, a wrong value, and the check that must catch it
WRONG_FIGURES = [
    (PAGE, "[+0.40]{.stat-value}", "[+0.46]{.stat-value}", "like-for-like gain"),
    (PAGE, "[60%]{.stat-value}", "[80%]{.stat-value}", "drivers discounted"),
    (PAGE, "| LightGBM, traditional factors | 0.261 | 0.338", "| LightGBM, traditional factors | 0.261 | 0.383",
     "row 0: LightGBM, traditional factors"),
    (PAGE, "| LightGBM, traditional factors | 0.338 |", "| LightGBM, traditional factors | 0.383 |",
     "row -1: LightGBM, traditional factors"),
    (PAGE, "| 0.338 | 0.29 | 0.38 |", "| 0.338 | 0.29 | 0.39 |", "row -1: LightGBM, traditional factors"),
    (PAGE, "×0.75, ×1.20 and ×1.25", "×0.70, ×1.15 and ×1.25", "filed factors"),
    (PAGE, "k = 36", "k = 44", "credibility"),
    (PAGE, "run at 1.54 times", "run at 1.45 times", "credit gap"),
    (PAGE, "| Under 700 | 1.54 |", "| Under 700 | 1.45 |", "row -1: Under 700"),
    (PAGE, "None of the 15 groups", "One of the 15 groups", "groups out of line"),
    (PAGE, "in 99.9% of 2,000 simulated", "in 9.9% of 2,000 simulated", "false alarms"),
    (PAGE, "expects only 16 claims", "expects only 61 claims", "thin tier"),
    (PAGE, "all 15,000 test drivers in the same tier", "most test drivers in the same tier", "saved plan"),
    (PAGE, "from 0.34 to 0.74, and", "from 0.28 to 0.74, and", "page description"),
    ("README.md", "Gini from 0.28 to 0.74", "Gini from 0.28 to 0.76", "README: total"),
    ("README.md", "captures 61% of that gain", "captures 60% of that gain", "README: GLM share"),
    ("README.md", "captures 61% of that gain", "captures 161% of that gain", "README: GLM share"),
    ("resume.qmd", "rose from 0.34 to 0.74", "rose from 0.28 to 0.74", "resume: boosted gain"),
    ("resume.qmd", "GLM's from 0.28 to 0.56", "GLM's from 0.28 to 0.65", "resume: GLM gain"),
    ("docs/projects/telematics-risk.html", "LightGBM, traditional factors: 0.338", "LightGBM, traditional factors: 0.34",
     "drawn gbm_traditional"),
]


@pytest.mark.parametrize(("file", "right", "wrong", "label"), WRONG_FIGURES, ids=[f"{w[3]}: {w[2]}" for w in WRONG_FIGURES])
def test_a_wrong_figure_fails(tmp_path, file, right, wrong, label):
    copy_site(tmp_path)
    text = (tmp_path / file).read_text(encoding="utf-8")
    assert right in text, f"{right!r} is not in {file}"
    (tmp_path / file).write_text(text.replace(right, wrong), encoding="utf-8")
    result = run(tmp_path)
    assert result.returncode == 1, result.stdout
    assert f"BAD {label}:" in result.stdout, result.stdout


@pytest.mark.parametrize("copy", [0, 1])
def test_one_stale_copy_of_the_readme_total_fails(tmp_path, copy):
    """The README quotes the gain twice, and a right copy must not hide a wrong one."""
    copy_site(tmp_path)
    parts = (tmp_path / "README.md").read_text(encoding="utf-8").split("Gini from 0.28 to 0.74")
    assert len(parts) == 3
    joins = ["Gini from 0.28 to 0.74", "Gini from 0.28 to 0.74"]
    joins[copy] = "Gini from 0.28 to 0.76"
    (tmp_path / "README.md").write_text(parts[0] + joins[0] + parts[1] + joins[1] + parts[2], encoding="utf-8")
    result = run(tmp_path)
    assert result.returncode == 1, result.stdout
    assert "BAD README: total:" in result.stdout, result.stdout


def test_every_phrase_check_catches_a_changed_figure(tmp_path):
    """Change one digit in each phrase the checker expects on the page: that check must fail."""
    copy_site(tmp_path)
    page, text = tmp_path / PAGE, (ROOT / PAGE).read_text(encoding="utf-8")
    expected = re.findall(r"^OK  (.+?): expected (.+)$", run(ROOT).stdout, re.M)
    phrases = [(label, ast.literal_eval(p)) for label, p in expected if not label.startswith(("README", "resume"))]
    assert len(phrases) > 40
    missed = []
    for label, phrase in phrases:
        i = max((i for i, c in enumerate(phrase) if c.isdigit()), default=None)
        wrong = "" if i is None else f"{phrase[:i]}{(int(phrase[i]) + 1) % 10}{phrase[i + 1:]}"
        page.write_text(text.replace(phrase, wrong), encoding="utf-8")
        if f"BAD {label}:" not in run(tmp_path).stdout:
            missed.append(label)
    assert missed == []


def test_a_saved_plan_that_disagrees_with_the_model_fails(tmp_path):
    data = tmp_path / "data"
    shutil.copytree(pinned_fixture(), data)
    results = json.loads((data / "results.json").read_text(encoding="utf-8"))
    results["filed_plan"]["tier_disagreements"] = 1
    (data / "results.json").write_text(json.dumps(results), encoding="utf-8")
    assert "BAD saved plan agrees:" in run(ROOT, data).stdout


def test_extract_writes_the_folder_the_checker_reads(tmp_path):
    """From a reports/ folder with extra keys, --extract keeps what the checker needs and drops the rest."""
    fixture, reports = pinned_fixture(), tmp_path / "reports"
    (reports / "tables").mkdir(parents=True)
    (reports / "figures" / "data").mkdir(parents=True)
    full = json.loads((fixture / "results.json").read_text(encoding="utf-8"))
    rows = [{"group": "Under 700", "ae": full["fairness"].pop("under_700_gbm")}]
    full["fairness"]["ae_by_group"]["no_sex_no_credit"]["gbm"] = rows
    full["not_needed"] = full["gbm"]["cv_grid"] = [1, 2, 3]
    (reports / "results.json").write_text(json.dumps(full), encoding="utf-8")
    real = json.loads((fixture / "real.json").read_text(encoding="utf-8")) | {"not_needed": 1}
    (reports / "figures" / "data" / "real_data_check.json").write_text(json.dumps(real), encoding="utf-8")
    shutil.copy(fixture / "tiers_test.csv", reports / "tables" / "tiers_test.csv")
    out = tmp_path / "out"
    subprocess.run([sys.executable, "-I", str(SCRIPT), "--extract", str(reports), str(out)], check=True)
    for name in ("results.json", "real.json"):
        assert json.loads((out / name).read_text(encoding="utf-8")) == json.loads(
            (fixture / name).read_text(encoding="utf-8")), name
    assert (out / "tiers_test.csv").read_bytes() == (fixture / "tiers_test.csv").read_bytes()
