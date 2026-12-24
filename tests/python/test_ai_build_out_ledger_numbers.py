"""The AI Build-out Ledger page's figures against the bubble-tracker commit it pins.

tests/fixtures/ai-build-out-ledger-<sha>.json is what scripts/content/ai_build_out_ledger_numbers.py
--extract prints for that commit. The page passes as it stands, and a wrong figure makes it fail.
"""
import csv
import json
import re
import runpy
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "content" / "ai_build_out_ledger_numbers.py"
PAGE = ROOT / "projects" / "ai-build-out-ledger.qmd"


def fixture() -> Path:
    shas = set(re.findall(r"github\.com/Exios66/bubble-tracker/(?:blob|tree)/([0-9a-f]{40})", PAGE.read_text(encoding="utf-8")))
    assert len(shas) == 1, f"the page should pin one bubble-tracker commit, found {sorted(shas)}"
    path = ROOT / "tests" / "fixtures" / f"ai-build-out-ledger-{shas.pop()[:7]}.json"
    assert path.exists(), f"{path.name} is missing: make it with --extract at that commit"
    return path


def run(page: Path) -> subprocess.CompletedProcess:
    return subprocess.run([sys.executable, "-I", str(SCRIPT), str(fixture()), str(page)],
                          capture_output=True, text=True, check=False)


def test_page_matches_its_pinned_results():
    result = run(PAGE)
    assert result.returncode == 0, result.stdout


# the file that states a figure, the figure, a wrong value, and the check that must catch it
PAGE_FILE, CARD_FILE, README_FILE = "projects/ai-build-out-ledger.qmd", "projects/index.qmd", "README.md"
WRONG_FIGURES = [
    (PAGE_FILE, "[+769.6%]{.stat-value}", "[+796.6%]{.stat-value}", "index tile"),
    (PAGE_FILE, "[+90.4%]{.stat-value}", "[+94.0%]{.stat-value}", "S&P 500 tile"),
    (PAGE_FILE, "between 2 June and 20 November 2026", "between 2 June and 23 November 2026", "worst fall tile"),
    (PAGE_FILE, "| Semiconductors (SMH) | +307.7 |", "| Semiconductors (SMH) | +370.7 |", "chart row: SMH"),
    (PAGE_FILE, "| Long Treasuries (TLT) | −7.9 |", "| Long Treasuries (TLT) | +7.9 |", "chart row: TLT"),
    (PAGE_FILE, "Total return from 30 November 2022 to", "Total return from 30 November 2021 to", "chart summary: dates"),
    (PAGE_FILE, "to 23 December 2026: AI Build-out Index", "to 23 December 2025: AI Build-out Index", "chart summary: dates"),
    (PAGE_FILE, "returned more than twice what", "returned more than three times what", "chart title"),
    (PAGE_FILE, "built from the 23 December 2026 close", "built from the 18 December 2026 close", "lead image: caption date"),
    (PAGE_FILE, "was worth $869.56", "was worth $896.56", "lead image: index dollars"),
    (PAGE_FILE, "against $190.36", "against $193.06", "lead image: S&P 500 dollars"),
    (PAGE_FILE, "returned 1,825% as a group", "returned 1,285% as a group", "builders"),
    (PAGE_FILE, "(a **beta** of 2.03)", "(a **beta** of 2.30)", "beta"),
    (PAGE_FILE, "| 2 February to 1 April 2024 | 40 |", "| 2 February to 1 April 2024 | 31 |", "index stretch from 2024-02-02"),
    (PAGE_FILE, "only 33% of the companies", "only 38% of the companies", "breadth"),
    (PAGE_FILE, "a drop of 27.7%", "a drop of 22.7%", "NVIDIA's fall"),
    (PAGE_FILE, "That has happened 766 times", "That has happened 76 times", "revisions"),
    (PAGE_FILE, "692 were to a trading volume", "629 were to a trading volume", "revisions"),
    (PAGE_FILE, "42 to a day's opening", "24 to a day's opening", "revisions"),
    (PAGE_FILE, "28 to a CNN", "27 to a CNN", "revisions"),
    (PAGE_FILE, "The other 4 were", "The other 3 were", "revisions"),
    (PAGE_FILE, "[20%]{.stat-value}", "[2%]{.stat-value}", "bubble tile"),
    (PAGE_FILE, "highest reading is 2.47", "highest reading is 2.74", "whole-history reading"),
    (PAGE_FILE, "the same spells, 20% score", "the same spells, 2% score", "walks with the same spells"),
    (PAGE_FILE, "for that day three times", "for that day four times", "number of stretches"),
    (PAGE_FILE, "73% of random walks this long", "37% of random walks this long", "stretches by chance"),
    (PAGE_FILE, "6 of the 23 series", "9 of the 23 series", "series that pass"),
    (CARD_FILE, "share prices of 20 AI companies", "share prices of 21 AI companies", "card company count"),
    (CARD_FILE, "the group returned 770%", "the group returned 707%", "card returns"),
    (CARD_FILE, "20% of comparable random paths", "2% of comparable random paths", "card bubble test"),
    (README_FILE, "record of 20 AI companies'", "record of 21 AI companies'", "README company count"),
    (README_FILE, "+769.6% from ChatGPT's launch", "+796.6% from ChatGPT's launch", "README returns"),
]


@pytest.mark.parametrize(("name", "right", "wrong", "label"), WRONG_FIGURES,
                         ids=[f"{w[3]}: {w[2]}" for w in WRONG_FIGURES])
def test_a_wrong_figure_fails(tmp_path, name, right, wrong, label):
    # the checker reads the projects index and README next to the page, so copy all three
    (tmp_path / "projects").mkdir()
    for source in (PAGE_FILE, CARD_FILE, README_FILE):
        shutil.copy(ROOT / source, tmp_path / source)
    text = (ROOT / name).read_text(encoding="utf-8")
    assert text.count(right) == 1, f"{right!r} should appear once in {name}"
    (tmp_path / name).write_text(text.replace(right, wrong), encoding="utf-8")
    result = run(tmp_path / PAGE_FILE)
    assert result.returncode == 1, result.stdout
    assert f"FAIL {label}" in result.stdout, result.stdout


def test_a_revised_close_fails():
    """The page says no closing price was revised, so one revised close among the facts must fail it."""
    checker = runpy.run_path(str(SCRIPT))
    facts = json.loads(fixture().read_text(encoding="utf-8"))
    texts = [(ROOT / name).read_text(encoding="utf-8") for name in (PAGE_FILE, CARD_FILE, README_FILE)]
    assert all(passed for _, passed, _ in checker["check"](facts, *texts))
    facts["revised"]["bar volume"] -= 1
    facts["revised"]["bar close"] = 1
    failed = {label for label, passed, _ in checker["check"](facts, *texts) if not passed}
    assert "no closing price was revised" in failed


def bubble_turns_clear(facts):
    facts["bubble"]["same_spells"] = "4%"


def an_index_stretch_falls(facts):
    next(e for e in facts["episodes"] if e["series"] == "INDEX")["direction"] = "falling"


def nvidia_peaks_in_a_rise(facts):
    facts["peaks_in_a_fall"].remove("NVDA")


def nvidia_falls_twice(facts):
    fall = next(e for e in facts["episodes"] if e["series"] == "NVDA" and e["direction"] == "falling")
    facts["episodes"].append({**fall, "start": "2025-04-01", "end": "2025-04-10"})


def iren_passes(facts):
    facts["passing"][facts["passing"].index("ARM")] = "IREN"


def reading_drops_below_the_line(facts):
    facts["bubble"]["reading"] = facts["bubble"]["line"] - 0.01


@pytest.mark.parametrize(("change", "label"), [
    (bubble_turns_clear, "no clear bubble"),
    (an_index_stretch_falls, "every index stretch is a rise"),
    (nvidia_peaks_in_a_rise, "NVIDIA's highest reading is in its only fall"),
    (nvidia_falls_twice, "NVIDIA's highest reading is in its only fall"),
    (iren_passes, "the index passes and IREN does not"),
    (reading_drops_below_the_line, "the reading is above the line"),
])
def test_a_statement_the_facts_no_longer_support_fails(change, label):
    """The page states these in words, so a change in the facts must fail them even with every figure in place."""
    checker = runpy.run_path(str(SCRIPT))
    facts = json.loads(fixture().read_text(encoding="utf-8"))
    texts = [(ROOT / name).read_text(encoding="utf-8") for name in (PAGE_FILE, CARD_FILE, README_FILE)]
    change(facts)
    assert label in {name for name, passed, _ in checker["check"](facts, *texts) if not passed}


@pytest.mark.parametrize(("printed", "holds"), [("4%", False), ("5%", False), ("6%", True)])
def test_a_chance_printed_as_five_percent_is_too_close_to_call(printed, holds):
    """The tracker prints a whole percent, so its 5% may be 4.6%, which is a clear bubble."""
    checker = runpy.run_path(str(SCRIPT))
    facts = json.loads(fixture().read_text(encoding="utf-8"))
    facts["bubble"]["same_spells"] = printed
    assert next(passed for name, passed, _ in checker["check"](facts, "", "", "") if name == "no clear bubble") is holds


def test_a_changed_count_or_a_longer_fund_stretch_is_judged_on_its_own_terms():
    """A stretch count the page does not state fails; a fund's stretch,
    however long, is never taken for the longest company's; and a new group size is spelled out."""
    checker = runpy.run_path(str(SCRIPT))
    facts = json.loads(fixture().read_text(encoding="utf-8"))
    page, card, readme = [(ROOT / name).read_text(encoding="utf-8") for name in (PAGE_FILE, CARD_FILE, README_FILE)]
    fund = {**next(e for e in facts["episodes"] if e["series"] == "QQQ"), "sessions": "999"}
    results = checker["check"]({**facts, "episodes": [*facts["episodes"], fund]}, page, card, readme)
    assert all(passed for _, passed, _ in results)
    fewer = [e for e in facts["episodes"] if e["series"] != "INDEX" or not e["start"].startswith("2023")]
    failed = {label for label, passed, _ in checker["check"]({**facts, "episodes": fewer}, page, card, readme) if not passed}
    assert "number of stretches" in failed
    facts["sleeves"]["capacity"]["names"] = 7
    phrases = {label: phrase for label, _, phrase in checker["check"](facts, page, card, readme)}
    assert phrases["builders"].startswith("Seven companies")


def write_csv(path, rows):
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def test_extract_reads_a_checkout(tmp_path):
    """--extract on a tiny made-up checkout: returns, the worst fall and revisions counted by kind."""
    days = ["2022-11-30", "2022-12-01", "2022-12-02", "2022-12-05"]
    write_csv(tmp_path / "results/index_daily.csv",
              [{"session": d, "level": v} for d, v in zip(days, (100, 200, 150, 180), strict=True)])
    write_csv(tmp_path / "results/benchmarks_daily.csv",
              [{"session": d, "symbol": s, "level": v} for s in ("SMH", "QQQ", "SPY", "IWM", "AGG", "TLT")
               for d, v in ((days[0], 100), (days[-1], 110))])
    write_csv(tmp_path / "results/sleeves_daily.csv",
              [{"session": d, "sleeve": "circle", "level": v} for d, v in ((days[0], 100), (days[-1], 300))])
    write_csv(tmp_path / "results/constituents.csv", [{"symbol": t, "sleeve": "circle"} for t in ("AAA", "BBB")])
    write_csv(tmp_path / "results/explosive_episodes.csv",
              [{"series": "INDEX", "start": days[0], "end": days[1], "sessions": 2, "ongoing": "false",
                "direction": "rising", "return": 1.0}])
    write_csv(tmp_path / "data/ledger/yields.csv",
              [{"session": d, "series": "DGS10", "value": v} for d, v in ((days[0], 3.5), (days[-1], 4.0))])
    write_csv(tmp_path / "data/ledger/bars.csv", [{"session": d} for d in days])
    write_csv(tmp_path / "data/ledger/intraday.csv", [{"session": days[0]}])
    write_csv(tmp_path / "data/ledger/revisions.csv",
              [{"kind": k, "field": f, "key": "SMH", "session": days[1], "snapshot_id": snapshot}
               for k, f, snapshot in (("bar", "volume", "b"), ("bar", "volume", "b"), ("fear", "score", "b"),
                                      ("return", "ret", "b"), ("return", "ret", "c"))])
    # one dividend arrived with snapshot b: it explains the first return revision and not the second
    write_csv(tmp_path / "data/ledger/dividends.csv", [{"symbol": "SMH", "session": days[1], "snapshot_id": "b"}])
    (tmp_path / "results/summary.md").write_text(
        "The slope of index returns on SPY was 1.50 here. The correlation with the 10-year yield was 0.10 here.\n")
    (tmp_path / "results/explosive.md").write_text(
        "Critical values come from 2,000 walks. Breadth on 2022-12-05 was 50%. Its low\n"
        "Of 2,000 random walks as long as the index, 70% have at least one episode and 30% have at least 3. "
        "**The index's whole history.** Its largest reading (GSADF) is 2.50, against 2.25 for 95% of plain random walks. "
        "Of walks that keep the index's own calm and stormy spells, 15% read at least as high.\n"
        "## Every series\n| Series | from | n | GSADF | cv | Whole history |\n| INDEX | d | 4 | 2.50 | 2.25 | above |\n"
        "| AAA | d | 4 | 1.00 | 2.25 | below |\n| BBB | too short to test | | | | |\n## Episodes\n")
    (tmp_path / "sql/examples").mkdir(parents=True)
    (tmp_path / "sql/examples/one.sql").write_text("SELECT 1;\n")
    (tmp_path / "sql/views.sql").write_text("CREATE VIEW a AS SELECT 1;\nCREATE VIEW b AS SELECT 2;\n")
    result = subprocess.run([sys.executable, "-I", str(SCRIPT), "--extract", str(tmp_path)],
                            capture_output=True, text=True, check=True)
    facts = json.loads(result.stdout)
    assert facts["revisions"] == 5
    assert facts["revised"] == {"bar volume": 2, "fear score": 1, "return ret": 2}
    assert facts["late_dividends"] == 1
    assert facts["bubble"] == {"reading": 2.5, "line": 2.25, "same_spells": "15%", "any_stretch": "70%", "as_many": "30%"}
    assert facts["passing"] == ["INDEX"] and facts["peaks_in_a_fall"] == []
    assert facts["index_return"] == pytest.approx(0.8)
    assert facts["below_peak"] == pytest.approx(-0.1)
    assert facts["worst"] == {"fall": pytest.approx(-0.25), "peak": days[1], "trough": days[2]}
    assert facts["names"] == ["AAA", "BBB"]
    assert (facts["n_names"], facts["n_funds"], facts["bars"], facts["tested"]) == (2, 6, 4, 2)
    assert (facts["views"], facts["queries"], facts["beta"], facts["critical_walks"]) == (2, 1, 1.5, 2000)


def test_lead_image_manifest_names_the_pinned_commit():
    manifest = (ROOT / "projects/ai-build-out-ledger/figures/MANIFEST.txt").read_text(encoding="utf-8")
    entry = next(line for line in manifest.splitlines() if line.startswith("ring.jpg <- "))
    assert f"at commit {fixture().stem.rsplit('-', 1)[1]} " in entry
