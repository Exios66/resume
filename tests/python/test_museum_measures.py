"""The museum KPI's scoring rules: each part has to miss its bar for the reason it names, and pass just inside it."""
import json
import pathlib
import subprocess

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "hillclimb" / "museum.cjs"
PARTS = ["axe", "target", "text", "contrast", "dark", "glare", "heavy", "dense", "slow", "error"]


def call(expression):
    """Evaluate a JavaScript expression against the module's exports (x) and a space that passes every bar (fine)."""
    fine = """() => {
      const view = () => ({ axe: [], controls: [{ sig: 'button', w: 44, h: 44 }], pictures: { arriving: { dark: x.BAR.dark, glare: x.BAR.glare } },
        words: [{ sig: 'p', px: 14, weight: 400, mono: false, ratio: 7 }, { sig: 'code', px: 13, weight: 400, mono: true, ratio: 7 }, { sig: 'h2', px: 24, weight: 400, mono: false, ratio: 4.5 }] });
      return { name: 'tide', phone: view(), desktop: view(), kb: x.BAR.spaceKB, cost: { corners: x.BAR.corners, draws: x.BAR.draws, frame: x.BAR.frame }, errors: [] };
    }"""
    code = f"const x = require({json.dumps(str(SCRIPT))}), fine = {fine}; (async () => console.log(JSON.stringify(await ({expression}))))();"
    return json.loads(subprocess.run(["node", "-e", code], capture_output=True, text=True, check=True, cwd=ROOT).stdout)


def test_a_space_exactly_on_every_bar_passes_them_all():
    assert call("x.PARTS") == PARTS
    assert call("x.misses(fine())") == {part: [] for part in PARTS}


@pytest.mark.parametrize("change, part", [
    ("s.desktop.axe.push('axe label #a')", "axe"),
    ("s.phone.controls[0].h = 40", "target"),
    ("s.phone.words[0].px = 13", "text"),
    ("s.phone.words[1].px = 12", "text"),
    ("s.desktop.words[0].ratio = 6.9", "contrast"),
    ("s.phone.words[2].ratio = 4.4", "contrast"),
    ("s.phone.pictures.up = { dark: .06, glare: 0 }", "dark"),
    ("s.desktop.pictures.arriving.glare = .02", "glare"),
    ("s.kb++", "heavy"),
    ("s.cost.corners++", "dense"),
    ("s.cost.draws++", "dense"),
    ("s.cost.frame += .1", "slow"),
    ("s.errors.push('404 /a.webp')", "error"),
])
def test_each_fault_is_found_by_its_own_part_and_no_other(change, part):
    found = call(f"(() => {{ const s = fine(); {change}; return x.misses(s); }})()")
    assert [name for name in PARTS if found[name]] == [part]
    assert len(found[part]) == 1


def test_small_controls_and_words_count_on_a_phone_only():
    assert call("(() => { const s = fine(); s.desktop.controls[0].w = 20; s.desktop.words[0].px = 12; return x.misses(s); })()") == {part: [] for part in PARTS}


def test_the_hall_answers_for_opening_the_museum():
    """Everything fetched from logging in to standing in the hall is held to the opening's bar, and is counted once."""
    heavy = "(kb, name) => x.misses({ ...fine(), name, kb }).heavy.length"
    assert call(f"[({heavy})(x.BAR.openKB, 'hall'), ({heavy})(x.BAR.openKB + 1, 'hall'), ({heavy})(1e6, 'guided')]") == [0, 1, 0]


def test_black_and_burnt_out_shares_of_a_picture():
    assert call("x.exposure([0,0,4,255, 0,0,5,255, 251,255,255,255, 250,255,255,255])") == {"dark": .25, "glare": .25}


def test_words_are_judged_by_the_worst_twentieth_of_what_is_behind_them():
    white, black = "[255,255,255]", "[0,0,0]"
    behind = lambda bad: call(f"x.behind({white}, [...Array({100 - bad}).fill({black}), ...Array({bad}).fill({white})])")
    assert behind(5) == 21, "a few bright pixels do not fail a word"
    assert behind(6) == 1
    assert call(f"x.behind({white}, [{black}], .5) < x.behind({white}, [{black}])"), "see-through ink is fainter"


def test_the_score_counts_each_space_once_in_each_part():
    metrics = dict(call("""(() => { const a = fine(), b = { ...fine(), name: 'hall' };
      a.phone.words[0].px = a.phone.words[1].px = 9; b.phone.words[0].px = 9; b.errors.push('x'); return x.report([a, b]).metrics; })()"""))
    assert metrics["museum_gaps"] == 3
    assert (metrics["museum_text_spaces"], metrics["museum_text_items"], metrics["museum_error_spaces"]) == (2, 3, 1)
    assert metrics["museum_gaps"] == sum(metrics[f"museum_{part}_spaces"] for part in PARTS)


def test_every_room_of_the_built_museum_is_measured():
    spaces = call(f"x.spacesOf({json.dumps(str(ROOT / 'docs'))})")
    assert [s["name"] for s in spaces[:2]] == ["guided", "hall"]
    assert [s["at"] for s in spaces[2:15]] == list(range(13))
    assert len({s["name"] for s in spaces}) == len(spaces)
