"""Check the figures of the Loss Ledger page against the pipeline's results file.

Usage, from the repository root:
    python3 -I .10x/reviews/loss-ledger-page/check_numbers.py RESULTS_JSON projects/loss-ledger.qmd

RESULTS_JSON is results/results.json from Exios66/insurance-sql at the commit the page links.
The projects index and the README are read from the same checkout as the page. Each number is
looked for inside the phrase that states it, so a stale figure cannot pass because the same
number survives elsewhere on the page. Exit status 1 if any check fails.
"""
import json
import sys
from pathlib import Path

RESULTS = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
PAGE_PATH = Path(sys.argv[2])
ROOT = PAGE_PATH.resolve().parents[1]
PAGE = PAGE_PATH.read_text(encoding="utf-8")
INDEX = (ROOT / "projects" / "index.qmd").read_text(encoding="utf-8")
README = (ROOT / "README.md").read_text(encoding="utf-8")

checks = []  # (label, passed, detail)


def pct(x):
    return f"{100 * x:.0f}%"


def signed(x):
    return f"{100 * x:+.1f}".replace("-", "−")


def expect(label, phrase, doc=PAGE):
    checks.append((label, phrase in doc, phrase))


LOB = {r["lob"]: r for r in RESULTS["backtest_by_lob"]}
TOTAL = LOB["all"]
UNC = RESULTS["uncertainty"]
WIDTH = {w["width_quartile"]: w for w in RESULTS["by_interval_width"]}
SENS = RESULTS["sensitivity"]
REF = RESULTS["reference_mack_1993"]
PIT = [d["triangles"] for d in RESULTS["pit_deciles"]]
FUNNEL = {r["step"]: r["triangles"] for r in RESULTS["quality_funnel"]}
n = TOTAL["triangles"]
ci95 = f"{100 * UNC['coverage_95_ci'][0]:.0f}–{pct(UNC['coverage_95_ci'][1])}"
ci50 = f"{100 * UNC['coverage_50_ci'][0]:.0f}–{pct(UNC['coverage_50_ci'][1])}"
gap = (round(-100 * UNC["q1_minus_rest_ci"][1]), round(-100 * UNC["q1_minus_rest_ci"][0]))

# headline tiles and lead
expect("95% coverage tile", f"[{pct(TOTAL['coverage_95'])}]{{.stat-value}} [of actual outcomes fell inside the nominal 95% intervals on {n} real insurer books (95% CI {ci95})]")
expect("50% coverage tile", f"[{pct(TOTAL['coverage_50'])}]{{.stat-value}} [fell inside the nominal 50% intervals ({ci50})")
expect("narrowest quarter tile", f"[{pct(WIDTH[1]['coverage_95'])}]{{.stat-value}} [coverage for the quarter of books with the narrowest intervals, against {pct(UNC['rest_coverage_95'])} for the rest")
expect("Mack reproduction tile", f"(ultimate {REF['ultimate']:,.0f}, standard error {REF['mack_se']:,.0f})")
expect("lead: book count", f"I took {n} real US insurer books")
expect("in short: commercial auto", f"from {abs(100 * LOB['comauto']['median_error_pct_of_reserve']):.1f}% short in commercial auto")
expect("in short: private passenger auto", f"to {100 * LOB['ppauto']['median_error_pct_of_reserve']:.1f}% over in private passenger auto")
expect("bootstrap draws and groups", f"{UNC['draws']:,} resamples of the {UNC['companies']} insurer groups")
expect("funnel", f"funnel from {FUNNEL[1]} books to {n}")

# results table, one row per line, every column
for r in RESULTS["backtest_by_lob"]:
    name = "**All lines**" if r["lob"] == "all" else r["lob_name"]
    b = (lambda v: f"**{v}**") if r["lob"] == "all" else (lambda v: str(v))
    row = " | ".join([name, b(r["triangles"]), b(pct(r["coverage_95"])), b(pct(r["coverage_50"])),
                      b(pct(r["share_above_95"])), b(pct(r["share_below_95"])),
                      b(signed(r["median_error_pct_of_reserve"]))])
    expect(f"table row {r['lob']}", f"| {row} |")
    expect(f"chart row {r['lob']}", f"| {r['lob_name']} | {100 * r['coverage_95']:.0f} |")

# prose after the table
expect("PIT tails", f": {PIT[0]} and {PIT[-1]} books in the lowest and highest tenths, against about {n / 10:.0f} each")
expect("headline CI in review section", f"a 95% confidence interval of {ci95.replace('–', '% to ')}")
lo, hi = min(s["coverage_95"] for s in SENS[1:]), max(s["coverage_95"] for s in SENS[1:])
expect("sensitivity range", f"Five variations move coverage only between {pct(lo)} and {pct(hi)}")
expect("narrow quarter vs rest", f"covered {pct(WIDTH[1]['coverage_95'])}, against {pct(UNC['rest_coverage_95'])} for the rest")
expect("gap interval", f"puts that gap between {gap[0]} and {gap[1]} points")
expect("other quarters", f"the other quarters covered {pct(WIDTH[2]['coverage_95'])}, {pct(WIDTH[3]['coverage_95'])} and {pct(WIDTH[4]['coverage_95'])}")
tests = RESULTS["dbt_tests"]
expect("dbt test count", f"There are {tests['data_tests'] + tests['unit_tests']} dbt tests")

# framing the review asked for
expect("method applied, not the insurers'", "this tests a standard method on their data, not what they booked")
expect("Meyers cited", "Meyers (2015)")

# index card and README row
expect("index card", f"for {n} real US insurer books", INDEX)
expect("index card coverage", f"caught {pct(TOTAL['coverage_95'])} of outcomes ({ci95})", INDEX)
expect("index card narrow quarter", f"and only {pct(WIDTH[1]['coverage_95'])} for the books where they were narrowest", INDEX)
expect("README row", f"on {n} real US insurer books: chain-ladder's nominal 95% intervals caught {pct(TOTAL['coverage_95'])}", README)

failed = [c for c in checks if not c[1]]
for label, ok, detail in checks:
    print(("ok   " if ok else "FAIL ") + label + ("" if ok else f": {detail!r}"))
print(f"{len(checks)} checks, {len(failed)} mismatches")
sys.exit(1 if failed else 0)
