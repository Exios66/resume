"""Check the figures of the AI Build-out Ledger page against bubble-tracker's published results.

Usage, from the repository root:
    python3 -I scripts/content/ai_build_out_ledger_numbers.py FACTS_JSON projects/ai-build-out-ledger.qmd
    python3 -I scripts/content/ai_build_out_ledger_numbers.py --extract CHECKOUT > FACTS_JSON

--extract reads an Exios66/bubble-tracker checkout at the commit the page links (4ed8a44) and prints
the facts the page uses. The projects index and the README are read from the same checkout as the
page. Each number is looked for inside the phrase that states it, so a stale figure cannot pass
because the same number survives elsewhere. Exit status 1 if any check fails.
"""
import csv
import json
import sys
from datetime import date
from pathlib import Path

FUNDS = ("SMH", "QQQ", "SPY", "IWM", "AGG", "TLT")


def extract(root):
    """Return the page's facts, computed from the ledger and results files of a checkout."""
    def rows(name):
        with open(root / name, encoding="utf-8", newline="") as handle:
            return list(csv.DictReader(handle))

    def growth(name, key):
        levels = {}
        for row in rows(name):
            levels.setdefault(row[key], []).append(float(row["level"]))
        return {series: values[-1] / values[0] - 1 for series, values in levels.items()}

    index = [(row["session"], float(row["level"])) for row in rows("results/index_daily.csv")]
    peak, worst = index[0], None
    for session, level in index:
        if level > peak[1]:
            peak = (session, level)
        if worst is None or level / peak[1] - 1 < worst["fall"]:
            worst = {"fall": level / peak[1] - 1, "peak": peak[0], "trough": session}
    funds = growth("results/benchmarks_daily.csv", "symbol")
    sleeves = growth("results/sleeves_daily.csv", "sleeve")
    names = rows("results/constituents.csv")
    ten_year = sorted((row["session"], float(row["value"])) for row in rows("data/ledger/yields.csv")
                      if row["series"] == "DGS10" and index[0][0] <= row["session"] <= index[-1][0])
    revisions = rows("data/ledger/revisions.csv")
    summary = (root / "results/summary.md").read_text(encoding="utf-8")
    explosive = (root / "results/explosive.md").read_text(encoding="utf-8")
    table = explosive.split("## Every series")[1].split("## Episodes")[0]
    series = [line for line in table.splitlines() if line.startswith("| ") and not line.startswith("| Series")]
    return {
        "first": index[0][0], "last": index[-1][0], "index_return": index[-1][1] / index[0][1] - 1,
        "peak": peak[0], "below_peak": index[-1][1] / peak[1] - 1, "worst": worst,
        "funds": {name: funds[name] for name in FUNDS}, "n_funds": len(funds),
        "sleeves": {name: {"return": sleeves[name], "names": sum(row["sleeve"] == name for row in names)}
                    for name in sleeves},
        "names": sorted(row["symbol"] for row in names), "n_names": len(names), "ten_year": [ten_year[0][1], ten_year[-1][1]],
        "beta": float(summary.split("index returns on SPY was ")[1].split()[0]),
        "yield_correlation": float(summary.split("10-year yield was ")[1].split()[0]),
        "breadth": explosive.split("Breadth on ")[1].split(". Its low")[0],
        "tested": sum("too short to test" not in line for line in series),
        "critical_walks": int(explosive.split("come from ")[1].split()[0].replace(",", "")),
        "episodes": [{key: row[key] for key in ("series", "start", "end", "sessions", "ongoing", "direction", "return")}
                     for row in rows("results/explosive_episodes.csv")],
        "bars": len(rows("data/ledger/bars.csv")), "intraday": len(rows("data/ledger/intraday.csv")),
        "revisions": len(revisions), "revised": {kind: sum(f"{row['kind']} {row['field']}" == kind for row in revisions)
                    for kind in sorted({f"{row['kind']} {row['field']}" for row in revisions})},
        "views": (root / "sql/views.sql").read_text(encoding="utf-8").count("CREATE VIEW"),
        "queries": len(list((root / "sql/examples").glob("*.sql"))),
    }


def pct(x, places=1):
    return f"{100 * x:+,.{places}f}".replace("-", "−")


def day(iso, year=True):
    d = date.fromisoformat(iso)
    return f"{d.day} {d:%B}" + (f" {d.year}" if year else "")


def check(facts, page, index, readme):
    """Return (label, passed, phrase) for every figure stated on the page, card and README row."""
    checks = []

    def expect(label, phrase, doc=page):
        checks.append((label, phrase in doc, phrase))

    def holds(label, passed, detail):
        checks.append((label, bool(passed), str(detail)))

    funds, sleeves, episodes, last = facts["funds"], facts["sleeves"], facts["episodes"], day(facts["last"])
    mine = [e for e in episodes if e["series"] == "INDEX"]
    spy, total, worst = pct(funds["SPY"]), pct(facts["index_return"]), facts["worst"]

    expect("index tile", f"[{total}%]{{.stat-value}} [return of the {facts['n_names']}-company index from ChatGPT's launch on {day(facts['first'])} to {last}")
    expect("S&P 500 tile", f"[{spy}%]{{.stat-value}} [return of the S&P 500")
    expect("worst fall tile", f"[{pct(worst['fall'])}%]{{.stat-value}} [the index's worst fall from a peak, between {day(worst['peak'], False)} and {day(worst['trough'])}]")
    expect("bubble tile", f"[{len(mine)}]{{.stat-value}} [stretches when the index grew at a bubble pace")
    holds("every index stretch ends before July 2024", all(e["end"] < "2024-07-01" and e["direction"] == "rising" for e in mine), mine)
    expect("prices through", f"with prices through {last}")
    volumes = sum(n for kind, n in facts["revised"].items() if kind.endswith(" volume"))
    readings = sum(facts["revised"].get(kind, 0) for kind in ("fear score", "component value"))
    expect("revisions", f"That has happened {facts['revisions']} times so far: {volumes} times to a trading volume, {readings} times to a CNN Fear & Greed reading, and never to a price")
    holds("no price was revised", volumes + readings == facts["revisions"], facts["revised"])
    expect("ledger rows", f"holds {facts['bars']:,} daily price rows for the companies and {facts['n_funds']} benchmark funds, plus {facts['intraday']:,} fifteen-minute bars")

    names = {"SMH": "Semiconductors", "QQQ": "Nasdaq-100", "SPY": "S&P 500", "IWM": "Small companies",
             "AGG": "US bonds", "TLT": "Long Treasuries"}
    expect("chart row: index", f"| AI Build-out Index | {total} |")
    expect("chart summary: index", f"AI Build-out Index {total}%,")
    for ticker, name in names.items():
        expect(f"chart row: {ticker}", f"| {name} ({ticker}) | {pct(funds[ticker])} |")
        expect(f"chart summary: {ticker}", f"({ticker}) {pct(funds[ticker])}%")
    multiple = int(facts["index_return"] / funds["SMH"])
    times = {2: "twice", 3: "three times", 4: "four times"}.get(multiple, f"{multiple} times")
    expect("chart title", f'title="The AI index returned more than {times} what semiconductors did"')
    expect("chart summary: dates", f"Total return from {day(facts['first'])} to {last}: AI Build-out Index")
    expect("lead image: caption date", f"![The site as built from the {last} close: {facts['n_names']} companies")
    expect("lead image: index dollars", f"put into the AI Build-out Index on {day(facts['first'])} was worth ${100 * (1 + facts['index_return']):,.2f} on {last}")
    expect("lead image: S&P 500 dollars", f"against ${100 * (1 + funds['SPY']):,.2f} in the S&P 500")

    circle, capacity = sleeves["circle"], sleeves["capacity"]
    words = ("zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve")

    def count(sleeve):
        return words[sleeve["names"]] if sleeve["names"] < len(words) else str(sleeve["names"])

    expect("builders", f"{count(capacity).capitalize()} companies that sell servers, networking, power and data centers returned {100 * capacity['return']:,.0f}%")
    expect("financing circle", f"The {count(circle)} chip, cloud and AI-lab companies that finance one another returned {100 * circle['return']:.0f}%")
    holds("the builders ran furthest", capacity["return"] == max(s["return"] for s in sleeves.values()), sleeves)
    expect("beta", f"moved 1%, the index tended to move about {facts['beta']:.0f}% the same way (a **beta** of {facts['beta']:.2f})")
    expect("below the peak", f"On {last} it stood {-100 * facts['below_peak']:.1f}% below its {date.fromisoformat(facts['peak']):%B} peak")
    expect("ten-year yield", f"rose from {facts['ten_year'][0]:.2f}% to {facts['ten_year'][1]:.2f}%")
    expect("yield correlation", f"almost no correlation with the index ({facts['yield_correlation']:.2f})")

    expect("simulated walks", f"with {facts['critical_walks']:,} simulated random walks")
    for e in mine:
        same_year = e["start"][:4] == e["end"][:4]
        expect(f"index stretch from {e['start']}", f"| {day(e['start'], not same_year)} to {day(e['end'])} | {e['sessions']} | {pct(float(e['return']))}% |")
    holds("the index is in no stretch now", not any(e["ongoing"] == "true" for e in mine), mine)
    expect("breadth", f"on {last}, and only {facts['breadth'].split()[-1]} of the companies were above")
    holds("SPY had no stretch", not any(e["series"] == "SPY" for e in episodes), "SPY episodes")
    longest = max((e for e in episodes if e["series"] in facts["names"]), key=lambda e: int(e["sessions"]))
    expect("longest single company", f"was {longest['series']}'s: {longest['sessions']} trading days in autumn 2025, for a gain of {100 * float(longest['return']):.1f}%")
    holds("longest stretch dates", ("2025-08-15", "2025-11-30") < (longest["start"], longest["end"]) and longest["end"] < "2025-11-30", longest)
    nvidia = max((e for e in episodes if e["series"] == "NVDA"), key=lambda e: e["start"])
    expect("NVIDIA's fall", f"is a drop of {-100 * float(nvidia['return']):.1f}% in {'seven' if nvidia['sessions'] == '7' else nvidia['sessions']} trading days in {date.fromisoformat(nvidia['end']):%B %Y}")
    expect("views and queries", f"with seven views and {facts['queries']} example queries")
    holds("seven views", facts["views"] == 7, facts["views"])
    expect("series tested", f"With {facts['tested']} series tested")

    expect("card company count", f"daily share prices of {facts['n_names']} AI companies", index)
    expect("README company count", f"record of {facts['n_names']} AI companies' share prices", readme)
    expect("card returns", f"to {last} the group returned {100 * facts['index_return']:.0f}%, against {100 * funds['SPY']:.0f}% for the S&P 500", index)
    found = words[len(mine)] if len(mine) < len(words) else str(len(mine))
    expect("card stretches", f"found {found} stretches of bubble-like growth, all before July 2024", index)
    expect("README returns", f"{total}% from ChatGPT's launch to {last} against {spy}% for the S&P 500", readme)
    return checks


def main():
    if len(sys.argv) == 3 and sys.argv[1] == "--extract":
        print(json.dumps(extract(Path(sys.argv[2])), indent=1))
        return 0
    if len(sys.argv) != 3:
        print(__doc__)
        return 2
    page = Path(sys.argv[2])
    root = page.resolve().parents[1]
    checks = check(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")), page.read_text(encoding="utf-8"),
                   (root / "projects" / "index.qmd").read_text(encoding="utf-8"),
                   (root / "README.md").read_text(encoding="utf-8"))
    for label, passed, phrase in checks:
        if not passed:
            print(f"FAIL {label}: {phrase}")
    failed = sum(not passed for _, passed, _ in checks)
    print(f"{len(checks)} checks, {failed} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
