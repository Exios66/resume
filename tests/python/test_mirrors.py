"""The hall of mirrors tells the results of the Psychometric Digital Twin. Its numbers must be those of the project's own pages,
and come from summary tables alone. Run: python3 -m pytest -q tests/python/test_mirrors.py
"""

import csv
import importlib.util
import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
MODULE = (ROOT / "assets/emergence/mirror-data.js").read_text(encoding="utf-8")
DATA = json.loads(re.search(r"data = (\{.*\});", MODULE)[1])
STUDY = (ROOT / "projects/psychometric-digital-twin.qmd").read_text(encoding="utf-8")
APPENDIX = (ROOT / "projects/psychometric-digital-twin/appendix.qmd").read_text(encoding="utf-8")
SPEC = importlib.util.spec_from_file_location("make_mirrors", ROOT / "scripts/build/make-mirrors.py")
MAKE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MAKE)


def test_the_numbers_are_those_of_the_case_study():
    assert set(DATA) == {"steps", "always", "written", "crowd"} and len(DATA["steps"]) == 4
    for tier, step in zip(("Demographics", "Employment", "Location", "Transit"), DATA["steps"]):
        assert f"| {tier}, forest | Random forest | {step['model']:.2f} |" in STUDY
        assert f"| {tier}, DeepSeek v2 | DeepSeek v2 | {step['ai']:.2f} |" in STUDY
    assert f"always predicting the cohort mean gives {DATA['always']}" in STUDY
    assert f"When it was given the two open-text answers as well, all 241 could be read, and its error was {DATA['written']} points." in APPENDIX
    for source, who in (("The respondents' own answers", "people"), ("Random forest", "model"), ("DeepSeek, second prompt version", "ai")):
        assert f"| {source} | " + " | ".join(map(str, DATA["crowd"][who])) + " |" in APPENDIX
    # One of the AI's answers could not be read.
    assert [sum(DATA["crowd"][who]) for who in ("people", "model", "ai")] == [241, 241, 240]


def test_only_whole_group_rows_of_four_summary_tables_are_read(tmp_path, monkeypatch):
    """Tables with rows for parts of the group too: none of those is taken, and no other file is opened."""
    rows = {
        "steps": [{"model": name, "target": target, "tier": tier, "mae": mae} for name in MAKE.GUESSERS.values() for target, mae in (("gt_group_ca", 5.004), ("other", 9)) for tier in MAKE.TIERS],
        "bands": [{"model": name, "tier": "transit", "side": side, "predicted_band": band, "n": n} for name in MAKE.GUESSERS.values() for side, n in (("group", 7), ("other", 99)) for band in ("low", "moderate")],
        "people": [{"scope": scope, **{f"group_band_{band}_n": n for band in MAKE.BANDS}} for scope, n in (("overall", 4), ("sex", 1))],
        "run": [{"tier": "full", "mae_group": 5.066}, {"tier": "all", "mae_group": 1}],
    }
    for name, place in MAKE.TABLES.items():
        (tmp_path / place).parent.mkdir(parents=True, exist_ok=True)
        with (tmp_path / place).open("w", encoding="utf-8", newline="") as out:
            table = csv.DictWriter(out, rows[name][0].keys())
            table.writeheader()
            table.writerows(rows[name])
    opened, real = [], Path.open
    monkeypatch.setattr(Path, "open", lambda self, *a, **k: (opened.append(self.relative_to(tmp_path).as_posix()), real(self, *a, **k))[1])
    made = MAKE.gather(tmp_path)
    assert sorted(opened) == sorted(MAKE.TABLES.values()) and len(opened) == 4
    assert made == {"steps": [{"model": 5.0, "ai": 5.0}] * 4, "always": 4.93, "written": 5.07, "crowd": {"people": [4, 4, 4], "model": [7, 7, 0], "ai": [7, 7, 0]}}
    # A guesser with no summary at all is refused, not written down as three noughts.
    bands = tmp_path / MAKE.TABLES["bands"]
    bands.write_text("\n".join(line for line in bands.read_text(encoding="utf-8").splitlines() if "DeepSeek" not in line), encoding="utf-8")
    with pytest.raises(ValueError, match="DeepSeek"):
        MAKE.gather(tmp_path)
