"""Gzip transfer budgets for built portfolio pages.

Shared by scripts/hillclimb/kpi.py and tests/python/test_page_budget.py so the
experience KPI and the correctness gate cannot drift apart. Sizes are gzipped
bytes at compression level 9. Raising a budget is a deliberate pull-request
decision; record the reason and the new measurement in .10x/metrics.md on the
evidence branch (scripts/evidence/notes.py).
"""

# (measured heaviest at the last metrics refresh, budget) in gzip bytes.
PAGE_TYPES = {
    "home": (11366, 16000),
    "projects index": (25397, 28000),
    "case study": (19733, 22000),
    "technical report": (21981, 24000),
    "appendix": (8158, 13000),
    "other page": (8822, 15000),
}
# Every page pays for these two. Their budgets are the room left in the 150 KB first load (excellence.cjs): on 30 December
# 2026 the heaviest page outside the museum took 141 KB, so both files can fill their budgets and it still fits. Raise one
# only with a new first-load measurement. Both are published minified (scripts/build/post-render.py), so comments are free.
SHARED = {
    "styles.css": (18394, 24000),
    "assets/js/site.js": (7044, 10000),
}


def page_type(rel):
    """Return the budget key for a path relative to docs/."""
    if rel == "index.html":
        return "home"
    if rel == "projects/index.html":
        return "projects index"
    if rel.startswith("projects/"):
        if rel.endswith("/report.html"):
            return "technical report"
        if rel.endswith("/appendix.html"):
            return "appendix"
        if rel.count("/") == 1:
            return "case study"
    return "other page"
