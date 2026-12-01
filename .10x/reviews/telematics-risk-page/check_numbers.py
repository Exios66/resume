"""Check the figures and framing of the Telematics Risk Model page against its source run.

Usage, from the repository root:
    python3 -I .10x/reviews/telematics-risk-page/check_numbers.py DATA_DIR \\
        projects/telematics-risk.qmd

DATA_DIR holds three files from Exios66/telematics-risk at commit 249a2c4:
results.json (reports/results.json), tiers_test.csv (reports/tables/tiers_test.csv) and
real.json (reports/figures/data/real_data_check.json). The projects index, the README and the
built page in docs/ are read from the same checkout as the page. Exit status 1 if any check fails.
"""
import csv
import datetime
import json
import sys
from pathlib import Path

DATA = Path(sys.argv[1])
PAGE_PATH = Path(sys.argv[2])
ROOT = PAGE_PATH.resolve().parents[1]
PAGE = PAGE_PATH.read_text(encoding="utf-8")
INDEX = (ROOT / "projects" / "index.qmd").read_text(encoding="utf-8")
README = (ROOT / "README.md").read_text(encoding="utf-8")

R = json.loads((DATA / "results.json").read_text(encoding="utf-8"))
REAL = json.loads((DATA / "real.json").read_text(encoding="utf-8"))
with open(DATA / "tiers_test.csv", encoding="utf-8") as f:
    TIERS_TEST = list(csv.DictReader(f))

checks = []  # (label, passed, detail)


def f2(x):
    return f"{x:.2f}"


def f3(x):
    return f"{x:.3f}"


def pct(x, digits=0):
    return f"{100 * x:.{digits}f}%"


def signed(x, digits=2):
    return f"+{x:.{digits}f}"


def times(x):
    return f"×{x:.2f}"


def expect(label, value, phrase, doc=PAGE):
    """The source value, formatted as the page prints it, appears inside a phrase on the page."""
    checks.append((label, value in phrase and phrase in doc, f"source {value!r}; page {phrase!r}"))


def equal(label, value, actual):
    checks.append((label, value == actual, f"source {value!r}; page {actual!r}"))


def absent(label, phrase, doc=PAGE):
    checks.append((label, phrase not in doc, f"must not appear: {phrase!r}"))


def table_cells(label, which):
    """Cells after the first of a page table row whose first cell is `label`.

    The results table and the chart's source table share some labels: `which` is 0 for the
    results table (first on the page) and -1 for the chart's table (last).
    """
    rows = [line for line in PAGE.splitlines() if line.startswith(f"| {label} |")]
    if not rows:
        return None
    return [cell.strip().strip("*") for cell in rows[which].strip("|").split("|")][1:]


SECTIONS = ("frequency_metrics", "gini_lift", "tiers", "glm_tiers", "fairness")
fm, gl, tiers, glm_tiers, fair = (R[k] for k in SECTIONS)
gbm_plan = tiers["programs"]["surcharge_and_discount"]
glm_plan = glm_tiers["programs"]["surcharge_and_discount"]
head = R["headline"]
total = gl["gbm_vs_glm_traditional"]
glm_lift = gl["glm_telematics_vs_glm_traditional"]

# At a glance
expect("headline lift", signed(head["gini_lift_from_telematics"]), "[+0.46]")
expect("traditional Gini", f2(head["gini_traditional"]), "traditional GLM 0.28 to LightGBM 0.74")
expect("chosen Gini", f2(head["gini_chosen"]), "traditional GLM 0.28 to LightGBM 0.74")
expect("lift interval", f"{signed(total['lo'])} to {signed(total['hi'])}", "+0.42 to +0.50")
expect("GLM share", pct(glm_lift["delta_gini"] / total["delta_gini"]), "[60%]")
expect("discounted", pct(head["share_earning_discount"]), "[81%]")
expect("off-balance", times(gbm_plan["off_balance"]), "×1.21 base-rate")
policy = gbm_plan["policy"]
expect("floor and cap", f"{times(policy['floor'])} to {times(policy['cap'])}", "×0.70 to ×1.25")
expect("A/E", f2(head["calibration_ae_test"]), "[0.99]")

# Source paragraph and caveat
meta = R["meta"]
run_date = datetime.date.fromisoformat(meta["run_date"])
expect("run date", f"{run_date.day} {run_date:%B %Y}", "run of 1 December 2026")
expect("seed", str(meta["seed"]), "seed 20261130")
expect("bootstraps", f"{meta['n_boot']:,}", "1,000 bootstrap")
expect("test size", f"{R['data']['split_sizes']['test']:,}", "15,000")
expect("policies", f"{R['data']['policies']:,}", "100,000 policies")
expect("fleet drivers", str(REAL["drivers"]), "354 Irish")
expect("fleet claims", str(REAL["claims"]), "62 claims")
fleet, synth = REAL["fleet_per_doubling"], REAL["synthetic_comparators"]
expect("fleet per doubling",
       f"{f2(fleet['km_per_week']['rate_ratio'])} for mileage and "
       f"{f2(fleet['harsh_braking']['rate_ratio'])} for harsh braking",
       "1.21 for mileage and 0.98 for harsh braking")
expect("synthetic per doubling",
       f"{f2(synth['km_per_week']['rate_ratio_per_doubling'])} and "
       f"{f2(synth['harsh_braking']['rate_ratio_per_doubling'])} in the synthetic",
       "1.88 and 1.27 in the synthetic")

# Results table and chart
TABLE_ROWS = {
    "glm_traditional": "GLM, traditional factors",
    "glm_telematics": "GLM, traditional + telematics",
    "glm_interactions": "GLM + top 3 boosted-model interactions",
    "gbm_curated": "LightGBM, the GLM's 11 telematics features",
    "gbm": "LightGBM, all telematics fields",
}
for key, label in TABLE_ROWS.items():
    m = fm[key]
    gini = f"{f3(m['gini'])} [{f2(m['gini_lo'])}, {f2(m['gini_hi'])}]"
    row = [f3(m["poisson_deviance"]), gini, f2(m["ae"]), f3(m["auc_any_claim"])]
    equal(f"table {key}", row, table_cells(label, 0))
CHART_ROWS = {
    "glm_traditional": "GLM, traditional factors",
    "glm_telematics": "GLM, traditional + telematics",
    "glm_interactions": "GLM + top 3 interactions",
    "gbm_curated": "LightGBM, GLM's features",
    "gbm": "LightGBM, all telematics fields",
}
BUILT = (ROOT / "docs" / "projects" / "telematics-risk.html").read_text(encoding="utf-8")
for key, label in CHART_ROWS.items():
    equal(f"chart {key}", [f3(fm[key]["gini"])], table_cells(label, -1))
    # The drawn chart, not only its source table: each mark's accessible name, in both the wide
    # and the phone drawing, keeps three decimals (the built page curls the apostrophe).
    name = f'aria-label="{label.replace(chr(39), chr(8217))}: {f3(fm[key]["gini"])}"'
    checks.append((f"drawn {key}", BUILT.count(name) == 2, f"twice in docs/: {name}"))

expect("GLM lift in prose",
       f"{signed(glm_lift['delta_gini'])} Gini within the GLM (95% interval "
       f"{signed(glm_lift['lo'])} to {signed(glm_lift['hi'])})",
       "+0.28 Gini within the GLM (95% interval +0.24 to +0.31)")
expect("total lift in prose",
       f"{signed(total['delta_gini'])} over the traditional GLM "
       f"({signed(total['lo'])} to {signed(total['hi'])})",
       "+0.46 over the traditional GLM (+0.42 to +0.50)")
expect("interactions", signed(gl["glm_interactions_vs_glm_telematics"]["delta_gini"], 3),
       "add only +0.007")
expect("flexibility", signed(gl["gbm_curated_vs_glm_telematics"]["delta_gini"]),
       "+0.13 is flexibility")
expect("raw fields", signed(gl["gbm_vs_gbm_curated"]["delta_gini"]), "+0.05 comes")
expect("A/E before recalibration", times(R["gbm"]["ae_before_recalibration"]["va"]), "×1.46")

# Pricing and credibility
indicated = [float(row["indicated_factor"]) for row in TIERS_TEST]
expect("indicated range", f"{times(min(indicated))} to {times(max(indicated))}",
       "×0.05 to ×3.71")
expect("premium given up", pct(-gbm_plan["premium_change"]), "18% of premium")
expect("discount-only off-balance", times(tiers["programs"]["discount_only"]["off_balance"]),
       "×1.30")
cred = tiers["credibility"]
expect("k", f"k = {cred['k']:.0f}", "k = 44")
expect("lowest Z", f2(min(cred["z"].values())), "0.12 for")
expect("highest Z", f2(max(cred["z"].values())), "0.92 for")
tier4 = f"{times(gbm_plan['uncredible_factors']['4'])} to {times(gbm_plan['factors']['4'])}"
expect("Tier 4", tier4, "×0.70 to ×0.75")
glm_factors = [times(v) for v in glm_plan["factors"].values()]
expect("GLM plan", ", ".join(glm_factors[:-1]) + " and " + glm_factors[-1],
       "×0.70, ×0.70, ×0.70, ×1.15 and ×1.25")
expect("GLM discounted", pct(glm_plan["share_discounted"]), "discounts 60%")
expect("GLM off-balance", times(glm_plan["off_balance"]), "×1.09")
agree = glm_tiers["agreement"]
expect("same tier", pct(agree["same_tier"]), "49% of drivers in the same")
expect("within one", pct(agree["within_one"]), "90% within one")
# Three decimals, so the differences quoted later (0.16, 0.18, 0.10) follow from them.
expect("tier Gini",
       f"{f3(agree['gini_tiered_gbm'])} and the GLM's {f3(agree['gini_tiered_glm'])}",
       "0.699 and the GLM's 0.535")
expect("capped Gini", f"{f3(agree['gini_filed_gbm'])} and {f3(agree['gini_filed_glm'])}",
       "0.516 and 0.434")
expect("tiering gap", f2(agree["gini_tiered_gbm"] - agree["gini_tiered_glm"]),
       "costs 0.16 tier Gini")
expect("cap cost, boosted", f2(agree["gini_tiered_gbm"] - agree["gini_filed_gbm"]), "plan 0.18")
expect("cap cost, GLM", f2(agree["gini_tiered_glm"] - agree["gini_filed_glm"]), "GLM's 0.10")

# Fairness
lost = fair["gini_lost_dropping_both"]
base = fair["variants"]["all_factors"]
trad_share = pct(lost["traditional_glm"] / base["gini_traditional_glm"][0])
expect("lost, traditional", f"{f3(lost['traditional_glm'])} Gini ({trad_share} of its",
       "0.049 Gini (17% of its")
glm_share = pct(lost["telematics_glm"] / base["gini_telematics_glm"][0], 1)
expect("lost, GLM", f"{f3(lost['telematics_glm'])} ({glm_share})", "0.018 (3.3%)")
gbm_share = pct(lost["gbm"] / base["gini_gbm"][0], 1)
expect("lost, boosted", f"{f3(lost['gbm'])} ({gbm_share})", "0.010 (1.4%)")
ae = fair["ae_by_sex"]["no_sex_no_credit"]["telematics_glm"]
expect("A/E by sex", f"{f2(ae['Female'])} for women and {f2(ae['Male'])} for men",
       "0.98 for women and 1.05 for men")
moved = fair["migration_vs_all_factors"]["no_sex_no_credit"]
expect("boosted migration", pct(moved["ubi_tier"]), "23% of drivers change")
expect("GLM migration", pct(moved["glm_tier"]), "Only 5% change")
expect("sex AUC", f2(fair["proxy"]["sex_auc_from_telematics"]), "AUC of 0.67")

# Framing: what each headline figure is a lift or a plan of
for phrase in ("Gini lift from telematics and gradient boosting together",
               "plan tiered on the boosted model",
               "Tiered on the boosted model's telematics relativity"):
    expect(f"names: {phrase}", phrase, phrase)
expect("telematics alone",
       f"(+{f2(glm_lift['delta_gini'])} of +{f2(total['delta_gini'])})", "(+0.28 of +0.46)")
for phrase in ("Gini lift from telematics on", "at the capped filed factors",
               "a filed rating plan", "discount tiers"):
    absent(f"retired: {phrase}", phrase)
expect("README test scope", "whose headline figures a test checks against the run",
       "whose headline figures a test checks against the run")
absent("retired: README test overclaim",
       "except in the README, which a test checks against the run")
expect("index dates the new page", "1 December 2026",
       "Telematics Risk Model, added on 1 December 2026", INDEX)
for name, doc in (("index", INDEX), ("README", README)):
    expect(f"{name} credits boosting", "elematics and gradient boosting lift",
           "elematics and gradient boosting lift", doc)

failed = 0
for label, passed, detail in checks:
    failed += not passed
    print(f"{'OK ' if passed else 'BAD'} {label}: {detail}")
print(f"{len(checks)} checks, {failed} mismatches")
sys.exit(1 if failed else 0)
