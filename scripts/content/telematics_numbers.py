"""Check the Telematics Risk Model's figures on the site against the run they come from.

Usage, from the repository root:
    python3 -I scripts/content/telematics_numbers.py DATA_DIR projects/telematics-risk.qmd

DATA_DIR holds the keys this script reads from three files of Exios66/telematics-risk, at the
commit the page links: results.json (reports/results.json), tiers_test.csv
(reports/tables/tiers_test.csv) and real.json (reports/figures/data/real_data_check.json).
`--extract REPORTS DATA_DIR` writes that folder from a checkout's reports/. The copy for the pinned
commit is tests/fixtures/telematics-risk-<sha>/, and tests/python/test_telematics_numbers.py runs
this script on it.

Each check builds the sentence fragment the page should contain from the source value, so there is
no second copy of a figure here to fall out of date. The README, the resume page and the built page
in docs/ are read from the same checkout as the page. Exit status 1 if any check fails.
"""
import csv
import datetime
import json
import re
import sys
from pathlib import Path

RESULT_KEYS = ("meta", "data", "headline", "gini_lift", "frequency_metrics", "tiers", "glm_tiers",
               "fairness", "filed_plan", "monitoring", "gbm")


def extract(reports: Path, out: Path) -> None:
    r = json.loads((reports / "results.json").read_text(encoding="utf-8"))
    slim = {k: r[k] for k in RESULT_KEYS}
    slim["data"] = {k: r["data"][k] for k in ("policies", "split_sizes")}
    slim["gbm"] = {"ae_before_recalibration": r["gbm"]["ae_before_recalibration"]}
    for plan in ("tiers", "glm_tiers"):
        slim[plan] = {k: v for k, v in r[plan].items() if k in ("programs", "credibility", "agreement")}
    keep = ("variants", "gini_lost_dropping_both", "ae_by_sex", "migration_vs_all_factors", "proxy")
    slim["fairness"] = {k: r["fairness"][k] for k in keep}
    slim["fairness"]["ae_by_group"] = {
        v: {"telematics_glm": m["telematics_glm"]} for v, m in r["fairness"]["ae_by_group"].items()
        if v in ("all_factors", "no_sex_no_credit")}
    slim["fairness"]["under_700_gbm"] = next(
        g["ae"] for g in r["fairness"]["ae_by_group"]["no_sex_no_credit"]["gbm"] if g["group"] == "Under 700")
    real = json.loads((reports / "figures/data/real_data_check.json").read_text(encoding="utf-8"))
    out.mkdir(parents=True, exist_ok=True)
    (out / "results.json").write_text(json.dumps(slim, indent=1) + "\n", encoding="utf-8")
    (out / "real.json").write_text(json.dumps({k: real[k] for k in (
        "drivers", "claims", "fleet_per_doubling", "synthetic_comparators")}, indent=1) + "\n", encoding="utf-8")
    (out / "tiers_test.csv").write_bytes((reports / "tables/tiers_test.csv").read_bytes())


if sys.argv[1] == "--extract":
    extract(Path(sys.argv[2]), Path(sys.argv[3]))
    sys.exit(0)

DATA, PAGE_PATH = Path(sys.argv[1]), Path(sys.argv[2])
ROOT = PAGE_PATH.resolve().parents[1]
PAGE = PAGE_PATH.read_text(encoding="utf-8")
README = (ROOT / "README.md").read_text(encoding="utf-8")
RESUME = (ROOT / "resume.qmd").read_text(encoding="utf-8")
BUILT = (ROOT / "docs" / "projects" / "telematics-risk.html").read_text(encoding="utf-8")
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


def up(x, digits=2):
    return f"+{x:.{digits}f}"


def times(x):
    return f"×{x:.2f}"


def quotes(doc, phrase):
    """The phrase is there, and a leading figure is the whole figure: "161% of" does not quote "61% of"."""
    return re.search((r"(?<![\d.+−-])" if phrase[0].isdigit() else "") + re.escape(phrase), doc) is not None


def says(label, phrase, doc=PAGE):
    """The page contains this fragment, whose figures come from the source run."""
    checks.append((label, quotes(doc, phrase), f"expected {phrase!r}"))


def row(label, cells, which):
    """A page table row: `which` is 0 for the results table and -1 for the chart's own table."""
    lines = [line for line in PAGE.splitlines() if line.startswith(f"| {label} |")]
    got = [c.strip().strip("*") for c in lines[which].strip("|").split("|")][1:] if lines else None
    checks.append((f"row {which}: {label}", got == cells, f"source {cells}; page {got}"))


def listed(factors):
    v = [times(factors[k]) for k in sorted(factors)]
    return ", ".join(v[:-1]) + " and " + v[-1]


fm, gl, fair = R["frequency_metrics"], R["gini_lift"], R["fairness"]
like, total = gl["gbm_vs_gbm_traditional"], gl["gbm_vs_glm_traditional"]
in_glm = gl["glm_telematics_vs_glm_traditional"]
boosted, filed = (R[k]["programs"]["surcharge_and_discount"] for k in ("tiers", "glm_tiers"))
g = {k: f2(m["gini"]) for k, m in fm.items()}
share = pct(in_glm["delta_gini"] / total["delta_gini"])

# At a glance
says("like-for-like gain", f"[{up(like['delta_gini'])}]{{.stat-value}}")
says("like-for-like scores", f"{g['gbm_traditional']} to {g['gbm']} on 15,000 held-out drivers "
     f"(95% interval {up(like['lo'])} to {up(like['hi'])})")
says("gain in the filed model", f"[{up(in_glm['delta_gini'])}]{{.stat-value}}")
says("filed model's scores", f"{g['glm_traditional']} to {g['glm_telematics']}")
says("drivers discounted", f"[{pct(filed['share_discounted'])}]{{.stat-value}}")
says("filed off-balance", f"the base rate rises {times(filed['off_balance'])}")
says("actual-to-expected", f"[{f2(R['headline']['calibration_ae_test'])}]{{.stat-value}}")

# Source paragraph and caveat
run = datetime.date.fromisoformat(R["meta"]["run_date"])
says("run", f"run of {run.day} {run:%B %Y} (seed {R['meta']['seed']}, {R['meta']['n_boot']:,} bootstrap")
says("test size", f"The test set is {R['data']['split_sizes']['test']:,} drivers")
says("policies", f"dataset of {R['data']['policies']:,} policies")
says("fleet", f"({REAL['drivers']} Irish drivers, {REAL['claims']} claims)")
fleet, synth = REAL["fleet_per_doubling"], REAL["synthetic_comparators"]
says("per doubling",
     f"{f2(fleet['km_per_week']['rate_ratio'])} for mileage and {f2(fleet['harsh_braking']['rate_ratio'])} "
     f"for harsh braking in the fleet, against {f2(synth['km_per_week']['rate_ratio_per_doubling'])} and "
     f"{f2(synth['harsh_braking']['rate_ratio_per_doubling'])} in the synthetic data")

# Results table and chart
NAMES = {
    "glm_traditional": ("GLM, traditional factors",) * 2,
    "glm_telematics": ("GLM, traditional + telematics",) * 2,
    "glm_interactions": ("GLM + top 3 boosted-model interactions", "GLM + top 3 interactions"),
    "gbm_traditional": ("LightGBM, traditional factors",) * 2,
    "gbm_curated": ("LightGBM, the GLM's 11 telematics features", "LightGBM, GLM's features"),
    "gbm": ("LightGBM, all telematics fields",) * 2,
}
for key, (in_table, in_chart) in NAMES.items():
    m = fm[key]
    row(in_table, [f3(m["poisson_deviance"]), f"{f3(m['gini'])} [{f2(m['gini_lo'])}, {f2(m['gini_hi'])}]",
                   f2(m["ae"]), f3(m["auc_any_claim"])], 0)
    row(in_chart, [f3(m["gini"]), f2(m["gini_lo"]), f2(m["gini_hi"])], -1)
    # The drawn chart too, not only its source table: each mark's accessible name, in the wide and
    # the phone drawing, keeps three decimals and its interval (the built page curls the apostrophe).
    name = (f'aria-label="{in_chart.replace(chr(39), chr(8217))}: {f3(m["gini"])}; '
            f'95% interval {f2(m["gini_lo"])} to {f2(m["gini_hi"])}"')
    checks.append((f"drawn {key}", BUILT.count(name) == 2, f"twice in docs/: {name}"))
says("gain in the GLM", f"{up(in_glm['delta_gini'])} Gini within the GLM (95% interval {up(in_glm['lo'])} to {up(in_glm['hi'])})")
says("gain in the boosted model",
     f"{up(like['delta_gini'])} within the boosted model ({up(like['lo'])} to {up(like['hi'])})")
says("boosting alone", f"Boosting alone adds {up(gl['gbm_traditional_vs_glm_traditional']['delta_gini'])}")
says("both together", f"both together give {up(total['delta_gini'])} ({up(total['lo'])} to {up(total['hi'])})")
says("GLM share", f"captures {share} of that total")
says("GLM gap", f"further {up(gl['gbm_vs_glm_telematics']['delta_gini'])}, "
     f"{up(gl['gbm_curated_vs_glm_telematics']['delta_gini'])} is flexibility")
says("extra fields", f"{up(gl['gbm_vs_gbm_curated']['delta_gini'])} comes from using every device field")
says("interactions", f"add only {up(gl['glm_interactions_vs_glm_telematics']['delta_gini'], 3)}")
says("before recalibration", f"by {times(R['gbm']['ae_before_recalibration']['va'])}, so")

# Pricing and credibility
says("filed factors", f"files {listed(filed['factors'])}, discounts {pct(filed['share_discounted'])} of drivers "
     f"and needs a {times(filed['off_balance'])} off-balance")
ind = [float(t["indicated_factor"]) for t in TIERS_TEST]
says("indicated range", f"run from {times(min(ind))} to {times(max(ind))}")
says("boosted plan", f"discounts {pct(boosted['share_discounted'])} of drivers and gives up "
     f"{pct(-boosted['premium_change'])} of premium before a {times(boosted['off_balance'])} off-balance")
says("discount only", f"would need {times(R['tiers']['programs']['discount_only']['off_balance'])}")
cred = R["tiers"]["credibility"]
says("credibility", f"k = {cred['k']:.0f}, so the weights run from {f2(min(cred['z'].values()))}")
says("highest weight", f"to {f2(max(cred['z'].values()))} for the one with the most")
agree = R["glm_tiers"]["agreement"]
says("agreement", f"put {pct(agree['same_tier'])} of drivers in the same tier and {pct(agree['within_one'])} within one")
says("tier Gini", f"reach a Gini of {f3(agree['gini_tiered_gbm'])} and the GLM's {f3(agree['gini_tiered_glm'])}")
says("capped Gini", f"{f3(agree['gini_filed_gbm'])} and {f3(agree['gini_filed_glm'])}")
says("cost of the caps", f"costs {f2(agree['gini_tiered_gbm'] - agree['gini_tiered_glm'])} tier Gini; the caps cost "
     f"the boosted model's plan {f2(agree['gini_tiered_gbm'] - agree['gini_filed_gbm'])} and the GLM's "
     f"{f2(agree['gini_tiered_glm'] - agree['gini_filed_glm'])}")

# Fairness
lost, base = fair["gini_lost_dropping_both"], fair["variants"]["all_factors"]
says("lost, traditional", f"{f3(lost['traditional_glm'])} Gini "
     f"({pct(lost['traditional_glm'] / base['gini_traditional_glm'][0])} of its segmentation)")
says("lost, telematics", f"{f3(lost['telematics_glm'])} ({pct(lost['telematics_glm'] / base['gini_telematics_glm'][0], 1)}) "
     f"and the boosted model {f3(lost['gbm'])} ({pct(lost['gbm'] / base['gini_gbm'][0], 1)})")
none = {r["group"]: r for r in fair["ae_by_group"]["no_sex_no_credit"]["telematics_glm"]}
says("A/E by sex", " and ".join(f"{f2(none[s]['ae'])} for {who} ({f2(none[s]['lo'])} to {f2(none[s]['hi'])})"
                                for s, who in (("Female", "women"), ("Male", "men"))))
groups = fair["ae_by_group"]["all_factors"]["telematics_glm"]
words = {0: "None", 1: "One", 2: "Two", 3: "Three"}
says("groups out of line", f"{words[sum(r['lo'] > 1 or r['hi'] < 1 for r in groups)]} of the {len(groups)} groups")
low = none["Under 700"]
says("credit gap", f"scoring under 700 run at {f2(low['ae'])} times what the filed GLM expects "
     f"({f2(low['lo'])} to {f2(low['hi'])})")
says("credit gap, boosted model", f"and at {f2(fair['under_700_gbm'])} times for the boosted model")
for group, label in (("Under 700", "Under 700"), ("700-749", "700 to 749"), ("750-799", "750 to 799"),
                     ("800-849", "800 to 849"), ("850+", "850 and up")):
    row(label, [f2(none[group]["ae"])], -1)
moved = fair["migration_vs_all_factors"]["no_sex_no_credit"]
says("boosted migration", f"{pct(moved['ubi_tier'])} of drivers change tier")
says("GLM migration", f"Only {pct(moved['glm_tier'])} change GLM tier")
says("proxy", f"with an AUC of {f2(fair['proxy']['sex_auc_from_telematics'])}")

# Scoring and monitoring
mon, plan = R["monitoring"], R["filed_plan"]
perf, status = mon["performance"], [r["status"] for r in mon["review"]]
lo, hi = mon["thresholds"]["ae_band"]
says("the usual band", f"outside {f2(lo)} to {f2(hi)}")
says("false alarms", f"in {pct(perf['false_alarm_fixed_band'], 1)} of {perf['simulations']:,} simulated periods")
says("false alarms, this rule", f"to {pct(perf['false_alarm_rule'], 1)}")
says("thin tier", f"Tier 1 expects only {perf['power']['1']['expected_claims']:.0f} claims in 15,000 drivers, "
     f"so even a doubling would be caught {pct(perf['power']['1']['2'])} of the time")
says("checks run", f"{len(status)} checks")
checks.append(("no false alarm on the test set", status.count("review") == 0, f"{status.count('review')} sent to review"))
checks.append(("saved plan agrees", plan["not_priced"] == 0 and plan["tier_disagreements"] == 0, str(plan)))
says("saved plan", f"all {plan['test_drivers']:,} test drivers in the same tier as the fitted model")

# Wording: what each headline figure is a gain from
says("credits boosting separately", "adding driving data to the same boosted model")
total = f"Gini from {g['glm_traditional']} to {g['gbm']}"
# The README quotes it twice, so every copy has to be right, not just one of them.
gains = re.findall(r"Gini from [\d.]+ to [\d.]+", README)
checks.append(("README: total", bool(gains) and set(gains) == {total}, f"expected {total!r} each time, found {gains}"))
stale = [x for x in README.splitlines() if "Gini from" in x and not quotes(x, f"{share} of ")]
checks.append(("README: GLM share", not stale, f"{share} in each line that quotes the Gini; without it {stale}"))
# The résumé gives each model's own gain instead of the GLM's share.
says("resume: boosted gain", f"rose from {g['gbm_traditional']} to {g['gbm']}", RESUME)
says("resume: GLM gain", f"Poisson GLM's from {g['glm_traditional']} to {g['glm_telematics']}", RESUME)
says("page description", f"from {g['gbm_traditional']} to {g['gbm']}", PAGE.split("---")[1])
pins = {part[:40] for part in PAGE.split("Exios66/telematics-risk/blob/")[1:]}
checks.append(("one pinned commit", len(pins) == 1 and len(next(iter(pins))) == 40, f"pins {sorted(pins)}"))

failed = 0
for label, passed, detail in checks:
    failed += not passed
    print(f"{'OK ' if passed else 'BAD'} {label}: {detail}")
print(f"{len(checks)} checks, {failed} mismatches")
sys.exit(1 if failed else 0)
