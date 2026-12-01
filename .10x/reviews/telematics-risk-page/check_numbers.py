"""Check every figure on projects/telematics-risk.qmd against telematics-risk outputs at 249a2c4."""
import csv, json, sys
SP = sys.argv[1]; PAGE = open(sys.argv[2], encoding="utf-8").read()
R = json.load(open(f"{SP}/results.json")); RD = json.load(open(f"{SP}/real.json"))
T = list(csv.DictReader(open(f"{SP}/tiers_test.csv")))
fm, gl, tr, gt, fa = R["frequency_metrics"], R["gini_lift"], R["tiers"], R["glm_tiers"], R["fairness"]
sd, gd = tr["programs"]["surcharge_and_discount"], gt["programs"]["surcharge_and_discount"]
f2 = lambda x: f"{x:.2f}"; f3 = lambda x: f"{x:.3f}"; pct = lambda x, d=0: f"{100*x:.{d}f}%"
sg = lambda x, d=2: f"+{x:.{d}f}"
checks = []
def c(label, value, text): checks.append((label, value, text))
h = R["headline"]; fd = RD["fleet_per_doubling"]; sc = RD["synthetic_comparators"]
c("headline lift", sg(h["gini_lift_from_telematics"]), "[+0.46]")
c("trad gini", f2(h["gini_traditional"]), "0.28 to 0.74")
c("chosen gini", f2(h["gini_chosen"]), "0.28 to 0.74")
L = gl["gbm_vs_glm_traditional"]; c("lift CI", f"{sg(L['lo'])} to {sg(L['hi'])}", "+0.42 to +0.50")
share = gl["glm_telematics_vs_glm_traditional"]["delta_gini"] / L["delta_gini"]
c("GLM share", pct(share), "[60%]")
c("discounted", pct(h["share_earning_discount"]), "[81%]")
c("off-balance", f"×{sd['off_balance']:.2f}", "×1.21 base-rate")
c("floor/cap", f"×{sd['policy']['floor']:.2f} to ×{sd['policy']['cap']:.2f}", "×0.70 to ×1.25")
c("A/E", f2(h["calibration_ae_test"]), "[0.99]")
c("seed", str(R["meta"]["seed"]), "seed 20261130")
c("n_boot", f"{R['meta']['n_boot']:,}", "1,000 bootstrap")
c("run date", __import__("datetime").date.fromisoformat(R["meta"]["run_date"]).strftime("%-d %B %Y"), "run of 1 December 2026")
c("test size", f"{R['data']['split_sizes']['test']:,}", "15,000")
c("policies", f"{R['data']['policies']:,}", "100,000 policies")
c("fleet drivers", str(RD["drivers"]), "354 Irish")
c("fleet claims", str(RD["claims"]), "62 claims")
c("fleet doubling", f"{f2(fd['km_per_week']['rate_ratio'])} for mileage and {f2(fd['harsh_braking']['rate_ratio'])} for harsh braking", "1.21 for mileage and 0.98 for harsh braking")
c("synthetic doubling", f"{f2(sc['km_per_week']['rate_ratio_per_doubling'])} and {f2(sc['harsh_braking']['rate_ratio_per_doubling'])} in the synthetic", "1.88 and 1.27 in the synthetic")

for k in fd: print("  fleet_per_doubling", k, fd[k]); 
for k in sc: print("  synthetic", k, sc[k])
rows = [("glm_traditional", "GLM, traditional factors"), ("glm_telematics", "GLM, traditional + telematics"),
        ("glm_interactions", "GLM + top 3"), ("gbm_curated", "LightGBM, the GLM's 11"), ("gbm", "LightGBM, all telematics")]
for key, lab in rows:
    m = fm[key]
    line = next(l for l in PAGE.splitlines() if l.startswith(f"| {lab}") or l.startswith(f"| {lab}".replace("top 3", "top 3")))
    cells = [x.strip().strip("*") for x in line.strip("|").split("|")]
    exp = [f3(m["poisson_deviance"]), f"{f3(m['gini'])} [{f2(m['gini_lo'])}, {f2(m['gini_hi'])}]", f2(m["ae"]), f3(m["auc_any_claim"])]
    c(f"table {key}", " | ".join(exp), " | ".join(cells[1:]))
for key, lab in [("glm_traditional", "GLM, traditional factors"), ("glm_telematics", "GLM, traditional + telematics"),
                 ("glm_interactions", "GLM + top 3 interactions"), ("gbm_curated", "LightGBM, GLM's features"), ("gbm", "LightGBM, all telematics fields")]:
    line = [l for l in PAGE.splitlines() if l.startswith(f"| {lab} |")][-1]
    c(f"chart {key}", f2(fm[key]["gini"]), line.strip("|").split("|")[1].strip())
g1, g2 = gl["glm_telematics_vs_glm_traditional"], gl["gbm_vs_glm_traditional"]
c("prose glm lift", f"{sg(g1['delta_gini'])} Gini within the GLM (95% interval {sg(g1['lo'])} to {sg(g1['hi'])})", "+0.28 Gini within the GLM (95% interval +0.24 to +0.31)")
c("prose gbm lift", f"{sg(g2['delta_gini'])} over the traditional GLM ({sg(g2['lo'])} to {sg(g2['hi'])})", "+0.46 over the traditional GLM (+0.42 to +0.50)")
c("interactions", sg(gl["glm_interactions_vs_glm_telematics"]["delta_gini"], 3), "add only +0.007")
c("curated lift", sg(gl["gbm_curated_vs_glm_telematics"]["delta_gini"]), "+0.13 is flexibility")
c("raw fields", sg(gl["gbm_vs_gbm_curated"]["delta_gini"]), "+0.05 comes")
c("ae before recal", f"×{R['gbm']['ae_before_recalibration']['va']:.2f}", "×1.46")
ind = [float(r["indicated_factor"]) for r in T]
c("indicated range", f"×{min(ind):.2f} to ×{max(ind):.2f}", "×0.05 to ×3.71")
c("premium give-up", pct(-sd["premium_change"]), "18% of premium")
c("discount-only OB", f"×{tr['programs']['discount_only']['off_balance']:.2f}", "×1.30")
cr = tr["credibility"]
c("k", f"k = {cr['k']:.0f}", "k = 44"); c("z lo", f2(min(cr["z"].values())), "0.12 for"); c("z hi", f2(max(cr["z"].values())), "0.92 for")
c("tier4", f"×{sd['uncredible_factors']['4']:.2f} to ×{sd['factors']['4']:.2f}", "×0.70 to ×0.75")
fv = [f"×{v:.2f}" for v in gd["factors"].values()]; c("glm plan", ", ".join(fv[:-1]) + " and " + fv[-1], "×0.70, ×0.70, ×0.70, ×1.15 and ×1.25")
c("glm discounted", pct(gd["share_discounted"]), "discounts 60%"); c("glm OB", f"×{gd['off_balance']:.2f}", "×1.09")
a = gt["agreement"]
c("same tier", pct(a["same_tier"]), "49% of drivers in the same"); c("within one", pct(a["within_one"]), "90% within one")
c("tier gini", f"{f2(a['gini_tiered_gbm'])} and the GLM's {f2(a['gini_tiered_glm'])}", "0.70 and the GLM's 0.54")
c("filed gini", f"{f2(a['gini_filed_gbm'])} and {f2(a['gini_filed_glm'])}", "0.52 and 0.43")
c("gbm-glm tier gap", f2(a["gini_tiered_gbm"] - a["gini_tiered_glm"]), "costs 0.16 tier Gini")
c("cap cost gbm", f2(a["gini_tiered_gbm"] - a["gini_filed_gbm"]), "plan 0.18")
c("cap cost glm", f2(a["gini_tiered_glm"] - a["gini_filed_glm"]), "GLM's 0.10")
lost = fa["gini_lost_dropping_both"]; base = fa["variants"]["all_factors"]
c("lost trad", f"{f3(lost['traditional_glm'])} Gini ({pct(lost['traditional_glm']/base['gini_traditional_glm'][0])} of its", "0.049 Gini (17% of its")
c("lost glm", f"{f3(lost['telematics_glm'])} ({pct(lost['telematics_glm']/base['gini_telematics_glm'][0],1)})", "0.018 (3.3%)")
c("lost gbm", f"{f3(lost['gbm'])} ({pct(lost['gbm']/base['gini_gbm'][0],1)})", "0.010 (1.4%)")
ae = fa["ae_by_sex"]["no_sex_no_credit"]["telematics_glm"]
c("ae by sex", f"{f2(ae['Female'])} for women and {f2(ae['Male'])} for men", "0.98 for women and 1.05 for men")
mg = fa["migration_vs_all_factors"]["no_sex_no_credit"]
c("gbm migration", pct(mg["ubi_tier"]), "23% of drivers change"); c("glm migration", pct(mg["glm_tier"]), "Only 5% change")
c("sex auc", f2(fa["proxy"]["sex_auc_from_telematics"]), "AUC of 0.67")
# Framing: what each headline figure is a lift or plan of (final review issues 2 and 3).
def phrase(label, text, where=PAGE):
    checks.append((label, text, text if text in where else "(missing)"))
def absent(label, text):
    checks.append((label, "absent", "absent" if text not in PAGE else text))
phrase("tile1 names both sources", "Gini lift from telematics and gradient boosting together")
phrase("tile1 names the models", "traditional GLM 0.28 to LightGBM 0.74")
phrase("tile2 telematics alone", f"(+{gl['glm_telematics_vs_glm_traditional']['delta_gini']:.2f} of +{L['delta_gini']:.2f})")
phrase("tile3 names its tiering", "plan tiered on the boosted model")
phrase("pricing names its tiering", "Tiered on the boosted model's telematics relativity")
absent("old tile1", "Gini lift from telematics on")
absent("filed for boosted plan", "at the capped filed factors")
absent("filed rating plan", "a filed rating plan")
absent("discount tiers", "discount tiers")
INDEX = open(sys.argv[2].replace("telematics-risk.qmd", "index.qmd"), encoding="utf-8").read()
README = open(sys.argv[2].replace("projects/telematics-risk.qmd", "README.md"), encoding="utf-8").read()
for name, doc in (("index", INDEX), ("README", README)):
    checks.append((f"{name} credits boosting", "telematics and gradient boosting", "telematics and gradient boosting" if "elematics and gradient boosting lift" in doc else "(missing)"))
bad = 0
for label, value, text in checks:
    ok = value in text and text.replace("[", "").replace("]", "") in PAGE.replace("[", "").replace("]", "") if text.startswith("[") else (value in text and text in PAGE) or (label.startswith(("table", "chart")) and value == text) or value == text
    if not ok: bad += 1
    print(("OK  " if ok else "BAD ") + f"{label}: source {value!r}; page {text!r}")
print(f"{len(checks)} checks, {bad} mismatches"); sys.exit(1 if bad else 0)
