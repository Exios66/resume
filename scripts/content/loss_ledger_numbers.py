"""Check the figures of the Loss Ledger page against the pipeline's results file.

Usage, from the repository root:
    python3 -I scripts/content/loss_ledger_numbers.py RESULTS_JSON projects/loss-ledger.qmd PERFORMANCE_JSON

RESULTS_JSON is results/results.json from Exios66/insurance-sql at the commit the page links (4b5a186),
and PERFORMANCE_JSON is results/performance.json at the same commit.
The projects index and the README are read from the same checkout as the page. Each number is
looked for inside the phrase that states it, so a stale figure cannot pass because the same
number survives elsewhere on the page. Exit status 1 if any check fails.
"""
import json
import re
import sys
from pathlib import Path

RESULTS = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
PAGE_PATH = Path(sys.argv[2])
PERFORMANCE = json.loads(Path(sys.argv[3]).read_text(encoding="utf-8"))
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
expect("dbt test count", f"There are {tests['data_tests']} dbt data tests and {tests['unit_tests']} unit tests")

# method comparison (M3a): Mack against the ODP bootstrap
METHODS = {m["method"]: m for m in RESULTS["methods"] if m["replicate"] == 1}
MC = RESULTS["method_comparison"]


def num(x, places=2):
    return f"{x:.{places}f}".replace("-", "−")


def ci(c, places=2):
    return f"{num(c[0], places)} to {num(c[1], places)}"


for key, label in (("paid_cl_mack", "Mack (lognormal)"), ("paid_cl_odp", "ODP bootstrap")):
    m = METHODS[key]
    expect(f"method row {key}", f"| {label} | {m['triangles']} | {pct(m['coverage_95'])} | {pct(m['coverage_50'])} "
                                f"| {m['ran_out_covered_95']} of {m['ran_out']} |")
words = {0: "none", 3: "three", 4: "four", 6: "six"}
expect("ran-out prose", f"so Mack missed all {words[METHODS['paid_cl_mack']['ran_out']]} books whose payments after 2007 netted "
                        f"to zero or less; the bootstrap caught {words[METHODS['paid_cl_odp']['ran_out_covered_95']]}")
assert METHODS["paid_cl_mack"]["ran_out_covered_95"] == 0
cov = MC["coverage_95_difference"]
expect("coverage difference", f"caught {100 * cov['value']:.1f} points more (95% CI {100 * cov['ci'][0]:+.1f} to {100 * cov['ci'][1]:+.1f})")
expect("pre-registered wording", f"the two are {MC['wording']}")
expect("paired difference D", f"per unit of premium was {num(MC['d']['value'])} ({num(MC['d']['ci'][0])} to {num(MC['d']['ci'][1])})")
s_ = MC["share_odp_better"]
expect("share of books", f"scored better on {pct(s_['value'])} of books ({100 * s_['ci'][0]:.0f}–{pct(s_['ci'][1])})")
top = MC["d_without_top"]
expect("D without top books", f"without the five most influential it is {num(top['value'])} ({ci(top['ci'])})")
assert top["books_removed"] == 5
expect("prototype disclosed", "One reviewer's rough prototype had scored the books once")
expect("bootstrap draws", f"refits the chain-ladder {RESULTS['bootstrap']['kept_draws'] // RESULTS['bootstrap']['books']:,} times")

# method comparison (M3b): Bornhuetter-Ferguson and Cape Cod against the chain-ladder bootstrap
EX = RESULTS["exploratory_contrasts"]["contrasts"]
E1, E2 = EX["E1"], EX["E2"]
BF, CC = METHODS["paid_bf_odp"], METHODS["paid_cc_odp"]
assert (E1["method"], E2["method"]) == ("paid_bf_odp", "paid_cc_odp")
# the prose states these directions and wordings; fail loudly if the results stop supporting them
assert E1["wording"] == "mixed" and E2["wording"] == "better"
assert E1["share_method_better"]["value"] < 0.5 < E2["share_method_better"]["value"]
assert E1["monte_carlo"]["wording_replicate_2"] == E1["wording"] and E2["monte_carlo"]["wording_replicate_2"] == E2["wording"]
assert BF["coverage_95"] == max(m["coverage_95"] for m in METHODS.values())
assert E1["d_without_top"]["books_removed"] == 5
expect("in short: BF coverage", f"Bornhuetter–Ferguson's 95% intervals caught {pct(BF['coverage_95'])}, but chain-ladder's still scored better on most books")
expect("in short: CC coverage", f"Cape Cod scored better than chain-ladder on most books while catching only {pct(CC['coverage_95'])}")
for e, m, label in ((E1, BF, "Bornhuetter–Ferguson"), (E2, CC, "Cape Cod")):
    d = e["d"]
    expect(f"contrast row {e['method']}",
           f"| {label} | {pct(m['coverage_95'])} | {pct(m['coverage_50'])} | {num(d['value'], 3)} ({ci(d['ci'], 3)}) "
           f"| {pct(e['share_method_better']['value'])} | {e['p_holm']:.3f} |")
expect("BF without top books", f"without the five most influential it is {num(E1['d_without_top']['value'], 3)} ({ci(E1['d_without_top']['ci'], 3)})")
expect("BF share where chain-ladder wins", f"On {pct(1 - E1['share_method_better']['value'])} of books the chain-ladder bootstrap had the lower score, "
                                          f"so by the pre-registered rule the result is {E1['wording']}")
expect("CC share and coverage gap", f"Cape Cod scored better on {pct(E2['share_method_better']['value'])} of books while its 95% intervals caught "
                                    f"{-100 * E2['coverage_95_difference']['value']:.1f} points fewer than the bootstrap's")
INC = RESULTS["incurred_scoreboard"]
LOGN = INC["intervals"][0]
assert LOGN["interval_shape"] == "Lognormal interval"
expect("incurred coverage", f"its 95% intervals caught {pct(LOGN['coverage_95'])} of outcomes on {LOGN['triangles']} books")
CARRIED = next(r for r in RESULTS["point_estimates"] if r["method"] == "carried" and r["lob"] == "all")
expect("carried reserve", f"ran over the tenth-year paid outcome on {pct(CARRIED['share_over'])} of books, "
                          f"by a median of {100 * CARRIED['median_error_pct_of_estimate']:.1f}% of the reserve")
expect("lesson: two books in three", "while chain-ladder was better on two books in three")
# "two books in three": the chain-ladder share must sit within 5 points of two thirds
assert abs((1 - E1["share_method_better"]["value"]) - 2 / 3) < 0.05

# provenance: every insurance-sql link is pinned to one commit, and any label naming a commit names that one
pins = set(re.findall(r"github\.com/Exios66/insurance-sql/blob/([0-9a-f]{40})/", PAGE))
checks.append(("one insurance-sql pin", len(pins) == 1, sorted(pins)))
for short, full in re.findall(r"at ([0-9a-f]{7})\]\(https://github\.com/Exios66/insurance-sql/blob/([0-9a-f]{40})/", PAGE):
    checks.append((f"link label {short} names its pin", full.startswith(short), f"{short} vs {full}"))

# framing the review asked for
expect("method applied, not the insurers'", "this tests a standard method on their data, not what they booked")
expect("Meyers cited", "Meyers (2015)")

# the pricing case (M4): a separate case on separate data
PR = RESULTS["pricing"]
GINI = {g["plan"]: g for g in PR["gini"]}
REL = {(r["factor"], r["level"]): r for r in PR["relativities"]}
YOUNG = REL[("driver_age", "18–20")]
CRED = PR["credibility"]
HOLD = {c["predictor"]: c["poisson_deviance"] for c in CRED["holdout_check"]}
expect("pricing policies", f"It uses {PR['ingest']['policies']:,} real policies from the CASdatasets collection")
expect("pricing hold-out", f"| Rating plan, on {PR['ingest']['holdout_policies']:,} held-out policies | Gini index |")
expect("gini row: all seven", f"| All seven rating factors (minimum bias) | {GINI['minimum_bias']['gini']:.3f} |")
expect("gini row: bonus-malus", f"| Bonus-malus alone | {GINI['one_way:bonus_malus']['gini']:.3f} |")
expect("gini row: flat", f"| Flat rate, one price for all | {GINI['flat']['gini']:.3f} |")
assert PR["glm_relative_difference_below"] == 1e-9
expect("GLM agreement", "match a statsmodels Poisson GLM's to within one part in a billion")
expect("young drivers", f"Drivers aged 18 to 20 claim {YOUNG['one_way_relativity']:.2f} times the base rate on their own, "
       f"but {YOUNG['relativity']:.2f} times once the other factors are fitted")
expect("young drivers' bonus-malus", f"Of these drivers, {pct(PR['high_bonus_malus_share']['drivers_18_20'])} have a bonus-malus of 81 or more")
expect("smallest region's weight", f"give the smallest region a weight of {CRED['regions_by_exposure'][0]['credibility']:.2f} on its own experience")
# "beat both": credibility's hold-out deviance is below each alternative's
assert HOLD["credibility"] < min(HOLD["own_region"], HOLD["collective"])
expect("credibility beat both", "the blend beat both each region's own frequency and one frequency for all")

# the SQL patterns ledger (M5): synthetic, so only its own counts and the real amounts' Benford figures
LED = RESULTS["ledger"]
LC = LED["counts"]
D1 = LED["benford"]["all amounts"]["digits"][0]
expect("ledger amounts", f"Only its {LC['claims']:,} claim amounts (the French motor claims that have a policy, to the cent)")
expect("ledger rows", f"{LC['transactions']:,} transactions and {LC['status_versions']:,} status versions")
expect("ledger Benford", f"{100 * D1['observed_share']:.1f}% begin with a 1 against Benford's {100 * D1['benford_share']:.1f}%")
RECUR = LED["recurring_amounts"]
expect("ledger recurring amounts", f"mostly because {['no', 'one', 'two', 'three', 'four', 'five'][len(RECUR)]} amounts, each beginning with 1, "
       f"are shared by {sum(r['claims'] for r in RECUR):,} claims between them")
# "each beginning with 1": every recurring amount's first significant digit is 1
assert all(f"{r['claim_amount']:e}".startswith("1") for r in RECUR)
# "none comes near the usual flag": every robust z-score stays inside 3.5 with room to spare
assert all(abs(a["robust_z"]) < 3 for a in LED["adjuster_screen"])
EXAMPLE = {r["valuation_date"]: r for r in LED["example"]["as_of"]}
REOPENED = next(v for v in LED["example"]["versions"] if v["change_reason"] == "reopened")
assert EXAMPLE[next(d for d in EXAMPLE if d.endswith("-06-30"))]["status"] == "closed" and REOPENED["valid_from"][5:7] == "07"
expect("ledger example claim", "A claim that was closed on 30 June reads as closed then, though it reopened in July")

# the SQL console (M6a), Postgres run (M6b) and page list: not in results.json, so these are the published facts at the pinned commit.
# scripts/build_report.py writes these five pages, each opening with one tab per page, and casebook/
# holds 13 queries (the insurance-sql README's "13 in all").
REPORT_PAGES = ["index.html", "pricing.html", "ledger.html", "console.html", "performance.html"]
CASEBOOK_QUERIES = 13
expect("report pages", f"`make report` rebuilds the {['no', 'one', 'two', 'three', 'four', 'five'][len(REPORT_PAGES)]} published pages")
expect("report tabs", "A row of tabs at the top of each page moves between the three cases, the SQL console and the performance page.")
expect("console link", f"**A [SQL console](https://exios66.github.io/insurance-sql/{REPORT_PAGES[3]}).**")
expect("casebook queries", f"one standalone query, {CASEBOOK_QUERIES} in all, that reads only the published tables")
expect("console check", f"A headless-browser check runs all {CASEBOOK_QUERIES} in the console")

# the Postgres run (M6b): tests/test_postgres.py asserts 36 models and holds these tolerances
expect("postgres models", "`make postgres` builds 36 of them there, bootstrap included")
expect("postgres tolerance", "decimals must agree to within one part in a billion. The bootstrap's net reserves must agree to within one part in ten billion of the gross sums they come from")

# query performance (M6c), from results/performance.json
PERF = {(c["id"], c["engine"]): c for c in PERFORMANCE["cases"]}
assert len(PERF) == len(PERFORMANCE["cases"]), "each query is timed once per engine"
assert all(c["same_answer"] is True for c in PERF.values()), "both versions of every query give the same answer"


def secs(x):
    return f"{x:.0f}" if x >= 10 else f"{x:.1f}" if x >= 1 else f"{x:.3f}"


expect("timing units", "| Query and its fix | Engine | Before (s) | After (s) | What the query plan showed |")


def timing(label, case, name, plan):
    c = PERF[case]
    expect(label, f"| {name} | {case[1]} | {secs(c['before']['seconds'])} | {secs(c['after']['seconds'])} | {plan} |")


STATS = PERF["planner_statistics", "Postgres"]
HASH = PERF["repeated_hash", "Postgres"]
DRAWS = HASH["plan"]["draws"]
assert PERF["repeated_hash", "DuckDB"]["plan"]["draws"] == DRAWS, "both engines ran the same number of draws"
assert DRAWS < 1000, "the timed bootstrap is smaller than the full 1,000 draws"
PRE = PERF["pre_aggregation", "Postgres"]
LAYOUT = PERF["parquet_layout", "DuckDB"]
timing("timing: statistics", ("planner_statistics", "Postgres"), "A priori loss ratios, once Postgres had statistics",
       f"{STATS['before']['years_estimated']} rows expected, {STATS['plan']['years_actual']:,} found")
timing("timing: hash", ("repeated_hash", "Postgres"), f"Bootstrap reserve draws, {DRAWS} per book, each hash kept once computed",
       f"{HASH['before']['hash_calls_in_plan']} hash calls, then {HASH['after']['hash_calls_in_plan']}")
timing("timing: pre-aggregation", ("pre_aggregation", "Postgres"), "Mean draw factor by line, averaged before the join",
       f"{PRE['before']['join_rows']:,} rows out of the join, then {PRE['after']['join_rows']:,}")
timing("timing: layout", ("parquet_layout", "DuckDB"), "One book read from Parquet, file sorted by book",
       f"{LAYOUT['before']['row_groups_scanned']} blocks of rows read, then {LAYOUT['after']['row_groups_scanned']}")
expect("bootstrap workload", f"a cut-down run on both engines, with {DRAWS} draws per book instead of the full 1,000")
REPEAT = STATS["before"]["repeated"]
assert REPEAT["outer_estimated"] == 1 and REPEAT["loops"] == REPEAT["outer_actual"], "one row expected, one median per row found"
assert STATS["before"]["seconds"] == max(c["before"]["seconds"] for c in PERF.values()), "the statistics query is the slowest"
expect("repeated median", f"In the slowest one, Postgres expected a single row at a step that returned {REPEAT['outer_actual']:,}, so it recomputed the same median once for each of them. "
       f"That took {secs(REPEAT['seconds'])} of the {secs(STATS['before']['seconds'])} seconds")
DUCK = [(PERF[i, "DuckDB"]["before"]["seconds"], PERF[i, "DuckDB"]["after"]["seconds"]) for i in ("repeated_hash", "pre_aggregation")]
assert all(b > a for b, a in DUCK), "both rewrites helped DuckDB"
expect("DuckDB timings", f"{secs(DUCK[0][0])} to {secs(DUCK[0][1])} seconds, and {secs(DUCK[1][0])} to {secs(DUCK[1][1])}")
WORDS = ["no", "one", "two", "three", "four", "five"]


def word(n):
    return WORDS[n] if n < len(WORDS) else str(n)


LOOPS = [STATS[side]["joins"]["Nested Loop"] for side in ("after", "before")]
assert LOOPS[0] > LOOPS[1], "the fast plan has more nested loops"
expect("nested loops", f"the fast version has more of them, {word(LOOPS[0])} against {word(LOOPS[1])}")
expect("timing machine", f"timings from one {word(PERFORMANCE['machine']['cpus'])}-core machine")

# index card and README row
expect("index card", f"I rebuilt chain-ladder reserves for {n} US insurer books", INDEX)
expect("index card coverage", f"The nominal 95% intervals caught {pct(TOTAL['coverage_95'])} of outcomes, "
                              f"and bootstrap intervals {pct(METHODS['paid_cl_odp']['coverage_95'])}", INDEX)
expect("index card BF", f"Bornhuetter–Ferguson's caught {pct(BF['coverage_95'])}, but the chain-ladder bootstrap still scored "
                        f"better on {pct(1 - E1['share_method_better']['value'])} of books", INDEX)
expect("index card pricing", f"price French motor insurance on {PR['ingest']['policies']:,} real policies", INDEX)
expect("README row", f"on {n} real US insurer books: chain-ladder's nominal 95% intervals caught {pct(TOTAL['coverage_95'])}", README)

failed = [c for c in checks if not c[1]]
for label, ok, detail in checks:
    print(("ok   " if ok else "FAIL ") + label + ("" if ok else f": {detail!r}"))
print(f"{len(checks)} checks, {len(failed)} mismatches")
sys.exit(1 if failed else 0)
