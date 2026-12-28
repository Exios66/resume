"""Make the numbers of the museum's hall of mirrors from the owner's study of survey answers.

    python3 scripts/build/make-mirrors.py <checkout of Exios66/psych755-jjb>

Writes assets/emergence/mirror-data.js. It reads the four summary tables named below and nothing else, and takes from them
averages and counts over the whole group only: no row for one person, and none for a part of the group.
"""
import csv
import json
import subprocess
import sys
from pathlib import Path

FULL = "artifacts/posit_full_cohort/"
RUN = "exports/v2/psych755_vllm_deepseek_r1_distill_llama8b_v2_full_cohort_20260730_2213/"
# How far out each guesser was at each step, how many it put in each band, what the people said, and the AI's last step.
TABLES = {
    "steps": FULL + "ml_vs_llm/tier_ablation.csv",
    "bands": FULL + "ml_vs_llm/band_score_profile_ml_llm.csv",
    "people": FULL + "ground_truth_aggregates.csv",
    "run": RUN + "tables/03_metrics_by_tier.csv",
}
TIERS, BANDS = ["demos", "employment", "geo", "transit"], ["low", "moderate", "high"]
GUESSERS = {"model": "random_forest", "ai": "DeepSeek v2"}
# Always guessing the group's average: the case study's own calculation, on the same people it is scored on.
ALWAYS = 4.93


def gather(source: Path) -> dict:
    """Take the room's numbers out of the four tables."""
    table = {name: list(csv.DictReader((source / place).open(encoding="utf-8", newline=""))) for name, place in TABLES.items()}

    def miss(guesser: str, tier: str) -> float:
        [row] = [r for r in table["steps"] if (r["model"], r["target"], r["tier"]) == (guesser, "gt_group_ca", tier)]
        return round(float(row["mae"]), 2)

    def called(guesser: str) -> list[int]:
        # A band that was never named has no row of its own.
        # No row at all means that the table is not the one this script knows.
        rows = {r["predicted_band"]: int(r["n"]) for r in table["bands"] if (r["model"], r["tier"], r["side"]) == (guesser, "transit", "group")}
        if not rows or not set(rows) <= set(BANDS):
            raise ValueError(f"the table of bands has no summary of {guesser} that can be read")
        return [rows.get(band, 0) for band in BANDS]

    [everyone] = [r for r in table["people"] if r["scope"] == "overall"]
    [last] = [r for r in table["run"] if r["tier"] == "full"]
    return {
        "steps": [{name: miss(guesser, tier) for name, guesser in GUESSERS.items()} for tier in TIERS],
        "always": ALWAYS,
        "written": round(float(last["mae_group"]), 2),
        "crowd": {"people": [int(everyone[f"group_band_{band}_n"]) for band in BANDS], **{name: called(guesser) for name, guesser in GUESSERS.items()}},
    }


def main(source: Path, out: Path) -> None:
    """Write the numbers as a module, with the commit they come from."""
    commit = subprocess.run(["git", "-C", str(source), "rev-parse", "--short=7", "HEAD"], check=True, capture_output=True, text=True).stdout.strip()
    out.write_text("// Made by scripts/build/make-mirrors.py from Exios66/psych755-jjb at " + commit + ". Averages and counts over the whole group only.\n"
                   "// steps: how many points each guesser was out on average, told more each time. written: the AI told two written answers as well.\n"
                   "// crowd: how many were calm, in between and nervous, by their own answers and as each guesser had them after the fourth step.\n"
                   "export const data = " + json.dumps(gather(source), separators=(", ", ":")) + ";\n", encoding="utf-8")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(Path(sys.argv[1]), Path(__file__).resolve().parents[2] / "assets/emergence/mirror-data.js")
