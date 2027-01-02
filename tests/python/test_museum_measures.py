"""The museum KPI's scoring rules: each part has to miss its bar for the reason it names, and pass just inside it."""
import json
import os
import pathlib
import subprocess

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "hillclimb" / "museum.cjs"
PARTS = ["axe", "target", "text", "contrast", "dark", "glare", "heavy", "dense", "slow", "error"]


def call(expression):
    """Evaluate a JavaScript expression against the module's exports (x) and a space that passes every bar (fine)."""
    fine = """() => {
      const view = () => ({ axe: [], controls: [{ sig: 'button', w: 44, h: 44 }], pictures: { arriving: { dark: .05, glare: .01 } },
        words: [{ sig: 'p', px: 14, weight: 400, mono: false, ratio: 7 }, { sig: 'code', px: 13, weight: 400, mono: true, ratio: 7 }, { sig: 'h2', px: 24, weight: 400, mono: false, ratio: 4.5 }] });
      return { name: 'tide', phone: view(), desktop: view(), kb: 400, cost: { corners: 1000000, draws: 100, frame: 15 }, errors: [] };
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
    assert call(f"[({heavy})(2000, 'hall'), ({heavy})(2001, 'hall'), ({heavy})(1e6, 'guided')]") == [0, 1, 0]


def test_black_and_burnt_out_shares_of_a_picture():
    assert call("x.exposure([0,0,4,255, 0,0,5,255, 251,255,255,255, 250,255,255,255])") == {"dark": .25, "glare": .25}


def test_words_are_judged_by_the_worst_twentieth_of_what_is_behind_them():
    white, black = "[255,255,255]", "[0,0,0]"
    behind = lambda bad: call(f"x.behind({white}, [...Array({100 - bad}).fill({black}), ...Array({bad}).fill({white})])")
    assert behind(5) == 21, "a few bright pixels do not fail a word"
    assert behind(6) == 1
    assert call(f"x.behind({white}, [])") == 0, "words with nothing measured behind them have not passed"
    assert call(f"x.behind({white}, [{black}], .5) < x.behind({white}, [{black}])"), "see-through ink is fainter"


def test_the_score_counts_each_space_once_in_each_part():
    metrics = dict(call("""(() => { const a = fine(), b = { ...fine(), name: 'hall' };
      a.phone.words[0].px = a.phone.words[1].px = 9; b.phone.words[0].px = 9; b.errors.push('x'); return x.report([a, b]).metrics; })()"""))
    assert metrics["museum_gaps"] == 3
    assert (metrics["museum_text_spaces"], metrics["museum_text_items"], metrics["museum_error_spaces"]) == (2, 3, 1)
    assert metrics["museum_gaps"] == sum(metrics[f"museum_{part}_spaces"] for part in PARTS)


def test_every_room_of_the_built_museum_is_measured():
    spaces = call(f"x.spacesOf({json.dumps(str(ROOT / 'docs'))})")
    rooms = call(f"import({json.dumps((ROOT / 'docs/assets/emergence/guestbook-rules.js').as_uri())}).then(rules => rules.ROOMS)")
    entrance = call(f"import({json.dumps((ROOT / 'docs/assets/emergence/bays.js').as_uri())}).then(bays => bays.entrance)")
    assert [(s["name"], s["at"]) for s in spaces] == [("guided", None), ("hall", -1), *((name, at) for at, name in enumerate(rooms)), ("entrance", entrance)]
    assert rooms[-1] == "lower" and len(rooms) >= 14
    assert len({s["name"] for s in spaces}) == len(spaces)


def test_what_the_opening_fetched_and_got_wrong_is_counted_once():
    """Whether or not the guided view is read first, the hall is charged from the login on, and an error before the first space is that space's."""
    readings = call("""(async () => {
      const visit = async names => {
        const sent = { bytes: 300 * 1024 }, v = new x.Visit({ evaluate: async () => null }, {}, sent, {});
        v.before = 100 * 1024; v.errors.push('404 /opening.webp');
        v.go = async () => { sent.bytes += 50 * 1024; }; v.words = async () => ({}); v.axe = async () => []; v.picture = async () => ({});
        const read = [];
        for (const name of names) { const { kb, errors } = await v.read({ name, at: name === 'guided' ? null : 0 }); read.push([name, kb, errors.length]); }
        return read;
      };
      return [await visit(['guided', 'hall', 'tide']), await visit(['hall', 'tide'])];
    })()""")
    assert readings == [[["guided", 250, 1], ["hall", 300, 0], ["tide", 50, 0]], [["hall", 250, 1], ["tide", 50, 0]]]


def test_the_helper_hands_its_arguments_to_the_museum_s_measure(tmp_path):
    for name in ("node", "npm"):
        (tmp_path / name).write_text('#!/bin/sh\nprintf "%s" ' + name + '; printf " [%s]" "$@"; echo\n')
        (tmp_path / name).chmod(0o755)
    told = subprocess.run(["bash", "scripts/hillclimb/hc.sh", "museum", "--spaces", "hall,tide", "--json", "a b.json"], cwd=ROOT, capture_output=True, text=True,
                          env={**os.environ, "PATH": f"{tmp_path}:{os.environ['PATH']}"}, check=True).stdout.splitlines()
    assert told[-1].startswith("node [") and told[-1].endswith("museum.cjs] [--spaces] [hall,tide] [--json] [a b.json]")
