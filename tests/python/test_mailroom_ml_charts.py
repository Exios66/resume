"""The six Arm B charts on the Mailroom-ML appendix carry the source run's exact values (#124).

Source: LLM-Mailroom-Services/mailroom-ml at 01c2272, run m9a-local-20260927-014429,
reports/json/eval_m9a-local-20260927-014429.json (Run 3 and Arm A recall from their own
evaluation files). projects/mailroom-ml/figures/MANIFEST.txt names the field behind each chart.
Run from the repository root: python3 -m pytest -q tests/python/test_mailroom_ml_charts.py
"""

import re

from test_charts import chart_and_table, page, strip_tags

APPENDIX = "projects/mailroom-ml/appendix.html"
REPORT = "projects/mailroom-ml/report.html"


def tables(path=APPENDIX):
    """Each chart's caption and its source table as rows of cell text, in page order."""
    out = []
    for figure, table in chart_and_table(page(path)):
        caption = " ".join(strip_tags(re.search(r"<figcaption[^>]*>(.*?)</figcaption>", figure, re.S).group(1)).split())
        body = re.sub(r"<thead>.*?</thead>", "", table, flags=re.S)
        rows = [[" ".join(strip_tags(c).split()) for c in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)]
                for tr in re.findall(r"<tr\b.*?</tr>", body, re.S)]
        out.append((caption, rows))
    return out


def chart(words):
    found = [rows for caption, rows in tables() if caption.startswith(words)]
    assert len(found) == 1, words
    return found[0]


def test_six_charts_in_source_order():
    captions = [caption for caption, _ in tables()]
    assert len(captions) == 6
    for caption, words in zip(captions, ("Which type each test-split document", "Recall by document type",
                                         "Calibration error for each head", "Raising the confidence threshold",
                                         "Document-type accuracy by number", "Subclass accuracy and collapse")):
        assert caption.startswith(words), caption


def test_confusion_counts_match_the_test_split():
    rows = chart("Which type each test-split document")
    counts = {row[0]: [int(c) for c in row[1:]] for row in rows}
    assert counts == {
        "Contract": [53, 5, 1, 0, 1],
        "Corporate record": [0, 42, 5, 0, 0],
        "Correspondence": [3, 1, 81, 0, 0],
        "Insurance claim": [0, 0, 0, 114, 0],
        "Merger agreement": [0, 0, 0, 0, 17],
    }
    assert sum(map(sum, counts.values())) == 323


def test_recall_for_three_runs():
    rows = chart("Recall by document type")
    got = {(t, run): (int(ok), int(of), share) for t, run, ok, of, share in rows}
    expected = {
        ("Contract", "Run 3"): (50, 60), ("Contract", "Arm A"): (41, 60), ("Contract", "Arm B"): (53, 60),
        ("Corporate record", "Run 3"): (27, 47), ("Corporate record", "Arm A"): (38, 47),
        ("Corporate record", "Arm B"): (42, 47),
        ("Correspondence", "Run 3"): (81, 85), ("Correspondence", "Arm A"): (75, 85),
        ("Correspondence", "Arm B"): (81, 85),
        ("Insurance claim", "Run 3"): (114, 114), ("Insurance claim", "Arm A"): (108, 114),
        ("Insurance claim", "Arm B"): (114, 114),
        ("Merger agreement", "Run 3"): (17, 17), ("Merger agreement", "Arm A"): (17, 17),
        ("Merger agreement", "Arm B"): (17, 17),
    }
    assert set(got) == set(expected)
    for key, (ok, of) in expected.items():
        assert got[key][:2] == (ok, of), key
        assert got[key][2] == f"{100 * ok / of:.1f}%", key


def test_calibration_error_per_head():
    rows = dict(chart("Calibration error for each head"))
    assert rows == {"Document type": "0.0200", "Contract": "0.0327", "Corporate record": "0.0710",
                    "Correspondence": "0.1384", "Insurance claim": "0.0025", "Merger agreement": "0.1083"}


def test_selective_risk_sweep_and_chosen_threshold():
    rows = chart("Raising the confidence threshold")
    assert len(rows) == 40
    thresholds = [float(r[0]) for r in rows]
    assert thresholds[0] == 0.60 and thresholds[-1] == 0.99
    assert all(b > a for a, b in zip(thresholds, thresholds[1:]))
    by = {r[0]: r for r in rows}
    assert by["0.60"] == ["0.60", "0.9679", "0.9492", "0.9797", "530"]
    assert by["0.90"] == ["0.90", "0.9936", "0.9814", "0.8688", "470"]
    assert by["0.99"] == ["0.99", "0.9951", "0.9728", "0.3771", "204"]
    for threshold, accuracy, lower, coverage, accepted in rows:
        assert float(lower) <= float(accuracy), threshold
        assert abs(int(accepted) / 541 - float(coverage)) < 5e-5, threshold


def test_accuracy_by_document_length():
    rows = chart("Document-type accuracy by number")
    assert rows == [["1 window", "274", "260", "94.9%"], ["2–3 windows", "25", "23", "92.0%"],
                    ["4–8 windows", "9", "9", "100.0%"], ["9+ windows", "15", "15", "100.0%"]]


def test_subclass_collapse_counts():
    rows = chart("Subclass accuracy and collapse")
    got = {(head, measure): (int(n), int(of)) for head, measure, n, of, _ in rows}
    expected = {"Contract": (53, 2, 30, 7), "Corporate record": (42, 19, 16, 9), "Correspondence": (81, 36, 64, 38),
                "Insurance claim": (114, 113, 34, 34), "Merger agreement": (17, 9, 16, 8)}
    for head, (of, accuracy, top_pred, top_true) in expected.items():
        assert got[(head, "Subclass accuracy")] == (accuracy, of)
        assert got[(head, "Most predicted subclass")] == (top_pred, of)
        assert got[(head, "Most common true subclass")] == (top_true, of)
    for head, measure, n, of, share in rows:
        assert share == f"{100 * int(n) / int(of):.1f}%", (head, measure)


def test_case_study_charts_repeat_the_appendix_values():
    study = tables("projects/mailroom-ml.html")
    appendix = dict(tables())
    assert [caption.split(",")[0] for caption, _ in study] == [
        "Which type each test-split document was routed to", "Subclass accuracy and collapse for each head"]
    for caption, rows in study:
        assert rows == appendix[caption], caption


def test_report_points_to_the_charts_and_shows_no_exported_figures():
    html = page(REPORT)
    assert re.search(r'href="[^"]*mailroom-ml/appendix\.html#arm-b-figures"', html)
    assert "chart-scroll" not in html
    for name in ("confusion", "doc_type_recall", "head_ece", "selective_risk", "accuracy_by_windows", "subclass_collapse"):
        assert f"figures/{name}.svg" not in html, name
