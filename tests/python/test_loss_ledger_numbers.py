"""The Loss Ledger page's figures against the results files it pins.

tests/fixtures/loss-ledger-results-<sha>.json holds the keys of insurance-sql's
results/results.json that scripts/content/loss_ledger_numbers.py reads, at the commit the page
links, and loss-ledger-performance-<sha>.json is that commit's results/performance.json. The page passes the checker as it stands, and a wrong pricing, ledger or timing figure makes it fail.
"""
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "content" / "loss_ledger_numbers.py"
PAGE = ROOT / "projects" / "loss-ledger.qmd"


def pinned_fixture(kind: str = "results") -> Path:
    shas = set(re.findall(r"github\.com/Exios66/insurance-sql/blob/([0-9a-f]{40})/", PAGE.read_text(encoding="utf-8")))
    assert len(shas) == 1, f"the page should pin one insurance-sql commit, found {sorted(shas)}"
    fixture = ROOT / "tests" / "fixtures" / f"loss-ledger-{kind}-{shas.pop()[:7]}.json"
    assert fixture.exists(), f"{fixture.name} is missing: copy it from that commit's results/ folder"
    return fixture


def run(page: Path, performance: Path | None = None) -> subprocess.CompletedProcess:
    performance = performance or pinned_fixture("performance")
    return subprocess.run([sys.executable, "-I", str(SCRIPT), str(pinned_fixture()), str(page), str(performance)],
                          capture_output=True, text=True, check=False, encoding="utf-8")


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
    ("rebuilds the five published pages", "rebuilds the four published pages", "report pages"),
    ("moves between the three cases, the SQL console and the performance page.", "moves between the three cases and the SQL console.", "report tabs"),
    ("**A [SQL console](https://exios66.github.io/insurance-sql/console.html).**", "**A SQL console.**", "console link"),
    ("one standalone query, 13 in all, that", "one standalone query, 12 in all, that", "casebook queries"),
    ("A headless-browser check runs all 13 in", "A headless-browser check runs all 12 in", "console check"),
    ("`make postgres` builds 36 of them", "`make postgres` builds 63 of them", "postgres models"),
    ("one part in ten billion of the gross sums", "one part in a trillion of the gross sums", "postgres tolerance"),
    ("| Before (s) | After (s) |", "| Before (ms) | After (ms) |", "timing units"),
    ("| Postgres | 316 | 6.1 |", "| Postgres | 361 | 6.1 |", "timing: statistics"),
    ("with 100 draws per book instead", "with 1,000 draws per book instead", "bootstrap workload"),
    ("| 16 hash calls, then 7 |", "| 93 hash calls, then 18 |", "timing: hash"),
    ("| 14,240,000 rows out of the join, then 3,560 |", "| 14,240,001 rows out of the join, then 3,560 |", "timing: pre-aggregation"),
    ("| DuckDB | 0.041 | 0.008 |", "| DuckDB | 0.041 | 0.080 |", "timing: layout"),
    ("That took 307 of the 316 seconds.", "That took 370 of the 316 seconds.", "repeated median"),
    ("1.4 to 1.2 seconds, and 0.137 to 0.092", "1.4 to 1.2 seconds, and 0.137 to 0.029", "DuckDB timings"),
    ("more of them, four against three", "more of them, three against four", "nested loops"),
    ("In the slowest one, Postgres", "In the quickest one, Postgres", "repeated median"),
    ("one four-core machine", "one two-core machine", "timing machine"),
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


# a timing record that no longer supports what the page says: (query, engine), the change, and the guard's message
UNSUPPORTED = [
    (("pre_aggregation", "DuckDB"), lambda c: c.update(same_answer=False), "both versions of every query give the same answer"),
    (("repeated_hash", "DuckDB"), lambda c: c["plan"].update(draws=1000), "both engines ran the same number of draws"),
    (("repeated_hash", "Postgres"), lambda c: c["before"].update(seconds=400), "the statistics query is the slowest"),
    (("planner_statistics", "Postgres"), lambda c: c["before"]["repeated"].update(outer_estimated=3340), "one row expected"),
    (("repeated_hash", "DuckDB"), lambda c: c["after"].update(seconds=2 * c["before"]["seconds"]), "both rewrites helped DuckDB"),
    (("planner_statistics", "Postgres"), lambda c: c["after"]["joins"].update({"Nested Loop": 1}), "the fast plan has more nested loops"),
]


@pytest.mark.parametrize(("case", "change", "message"), UNSUPPORTED, ids=[u[2] for u in UNSUPPORTED])
def test_a_record_that_does_not_support_the_page_fails(tmp_path, case, change, message):
    record = json.loads(pinned_fixture("performance").read_text(encoding="utf-8"))
    change(next(c for c in record["cases"] if (c["id"], c["engine"]) == case))
    performance = tmp_path / "performance.json"
    performance.write_text(json.dumps(record), encoding="utf-8")
    result = run(PAGE, performance)
    assert result.returncode == 1, result.stdout
    assert f"AssertionError: {message}" in result.stderr, result.stderr


def test_a_failed_case_hidden_by_a_passing_duplicate_fails(tmp_path):
    record = json.loads(pinned_fixture("performance").read_text(encoding="utf-8"))
    record["cases"].insert(0, {**record["cases"][0], "same_answer": False})
    performance = tmp_path / "performance.json"
    performance.write_text(json.dumps(record), encoding="utf-8")
    result = run(PAGE, performance)
    assert result.returncode == 1, result.stdout
    assert "AssertionError: each query is timed once per engine" in result.stderr, result.stderr


def run_with(tmp_path, change) -> subprocess.CompletedProcess:
    record = json.loads(pinned_fixture("performance").read_text(encoding="utf-8"))
    change(record)
    performance = tmp_path / "performance.json"
    performance.write_text(json.dumps(record), encoding="utf-8")
    return run(PAGE, performance)


def test_a_full_size_bootstrap_timing_fails(tmp_path):
    def full_size(record):
        for c in record["cases"]:
            if c["id"] == "repeated_hash":
                c["plan"]["draws"] = 1000

    result = run_with(tmp_path, full_size)
    assert result.returncode == 1, result.stdout
    assert "AssertionError: the timed bootstrap is smaller than the full 1,000 draws" in result.stderr, result.stderr


def test_a_count_past_the_word_list_is_a_named_mismatch(tmp_path):
    result = run_with(tmp_path, lambda record: record["machine"].update(cpus=6))
    assert result.returncode == 1, result.stdout
    assert "FAIL timing machine" in result.stdout, result.stderr
