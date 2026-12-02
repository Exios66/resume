# EM: Mailroom-ML native charts

Order (each one experiment, about half a day or less):
1. Segment start and baseline (audit changed this session).
2. Calibration error by head: `bars` + `ref`.
3. Accuracy by window count: `bars`.
4. Recall by document type: `bars`, 3 series.
5. Subclass accuracy and collapse: `bars`, 3 series + `ref`.
6. `heatmap` kind + Lua tests, then the confusion matrix.
7. `line` kind + Lua tests, then selective risk.
8. Content test pinning values; MANIFEST update; owner before/after sheet.
Risks: page weight (check after 6 and 7); line density on phones; values that disagree with the JSON (stop and report).
