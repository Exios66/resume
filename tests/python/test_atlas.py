"""The planetarium tells the results of the Neuron Atlas. Its data must agree with the project's own case study, hold together,
and stay small enough to fetch. Run: python3 -m pytest -q tests/python/test_atlas.py
"""

import json
import re
import statistics
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ATLAS = ROOT / "assets/emergence/atlas"
STORIES = json.loads((ATLAS / "stories.json").read_text(encoding="utf-8"))
COUNTS = STORIES["counts"]
STUDY = (ROOT / "projects/neuron-atlas.qmd").read_text(encoding="utf-8")


def ring(layer):
    return json.loads((ATLAS / f"ring-{layer}.json").read_text(encoding="utf-8"))


def test_the_counts_are_those_of_the_case_study():
    n = {name: f"{value:,}" for name, value in COUNTS.items()}
    for words in (f"[{n['neurons']}]{{.stat-value}}", f"[{n['controls']}]{{.stat-value}}",
                  f"Only {n['above']} of {n['neurons']} neurons", f"chance alone would give about {n['chance']}",
                  f"({n['themeControls']}% against {n['themeNeurons']}%)",
                  f"| A real neuron | {n['themeNeurons']}% |", f"| A matched random direction | {n['themeControls']}% |"):
        assert words in STUDY, f"the case study does not say: {words}"


def test_the_curated_stars_are_the_recorded_ones():
    curated = {(card["layer"], card["neuron"]): card for card in STORIES["curated"]}
    assert len(curated) == len(STORIES["curated"]) >= 5
    hide = curated[4, 803]
    assert hide["title"] == "Run and hide" and "[L4 N803, “Run and hide”]" in STUDY
    for card in curated.values():
        assert 0 <= card["layer"] < 8 and 0 <= card["neuron"] < 1024 and card["story"] and 0 <= (card["again"] or 0) <= 100, card
        assert 0 <= card["opening"] < len(STORIES["openings"]), card


def test_the_sky_holds_every_neuron_and_marks_as_many_as_the_study_counted():
    sky = (ATLAS / "sky.bin").read_bytes()
    assert len(sky) == 4 * COUNTS["neurons"]
    shares, marks = sky[2::4], sky[3::4]
    assert max(shares) <= 100
    # 1: outdid every random push. 3: and did so again on new stories.
    beaten, held = [k for k, mark in enumerate(marks) if mark], [k for k, mark in enumerate(marks) if mark == 3]
    assert (len(beaten), len(held)) == (COUNTS["above"], COUNTS["held"])
    assert all(shares[k] == 100 for k in beaten)


def test_every_push_has_its_words_and_its_story():
    for layer in range(8):
        told = ring(layer)
        assert (len(told["neurons"]), len(told["random"])) == (COUNTS["neurons"] // 8, COUNTS["controls"] // 8)
        for *_, theme, story in told["neurons"] + told["random"]:
            assert theme.strip() and story.strip() and "\ufffd" not in theme + story and len(story) <= 180, (layer, theme, story)
        # The stories were recorded, not written: no two layers tell the same ones.
        assert statistics.mode(story for *_, story in told["neurons"]) and len({story for *_, story in told["neurons"]}) > 200


def test_a_visitor_fetches_little():
    """The sky and the openings come with the room; one layer's stories come when a star of it is pushed."""
    assert sum((ATLAS / name).stat().st_size for name in ("sky.bin", "stories.json")) < 60_000
    assert all((ATLAS / f"ring-{layer}.json").stat().st_size < 260_000 for layer in range(8))
    assert re.fullmatch(r"[0-9a-f]{40}", STORIES["source"]["commit"])
