"""Make the planetarium's sky from the recordings of the Neuron Atlas.

    python3 scripts/build/make-atlas.py <checkout of Exios66/LLM_Viz>

Writes assets/emergence/atlas/: sky.bin (one star for each of the 8,192 neurons), stories.json (the openings, the curated
stars and the study's counts) and ring-0.json to ring-7.json (what the model wrote when each neuron of a layer, and each of
its random directions, was pushed). Nothing here is made up or picked by eye: every story is a recorded one. All stars but
the curated ones tell the same opening, pushed by the same share of what their layer bears.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

KINDS = {"f32": "<f4", "f16": "<f2", "u32": "<u4", "u16": "<u2", "u8": "u1", "i8": "i1"}
# The opening every star tells, by its number in the sweep, and how hard it is pushed there: 1 is all its layer bears.
OPENING, PUSH = 2, 1.0
# How long a story may be before it is cut, in letters.
LONGEST = 170


def pack(folder: Path, name: str):
    """Read one of the atlas's packs: its description, and its arrays by name."""
    about = json.loads((folder / f"{name}.json").read_text(encoding="utf-8"))
    data = (folder / f"{name}.bin").read_bytes()
    arrays = {key: np.frombuffer(data, KINDS[a["dtype"]], int(np.prod(a["shape"])), a["offset"]).reshape(a["shape"])
              for key, a in about["arrays"].items()}
    return about["meta"], arrays


def reader(folder: Path):
    """Give the function that turns tokens back into text, as far as the end of the story."""
    book = json.loads((folder / "tokenizer.json").read_text(encoding="utf-8"))
    tokens, eos = book["tokens"], book["eos"]
    # A token spells its bytes in letters that can be printed (GPT-2's table).
    plain = [*range(33, 127), *range(161, 173), *range(174, 256)]
    spelled = {chr(b): b for b in plain}
    spelled.update({chr(256 + n): b for n, b in enumerate(b for b in range(256) if b not in plain)})

    def text(ids) -> str:
        said = []
        for i in ids:
            if i >= len(tokens) or i == eos:
                break
            said.append(tokens[i])
        return bytes(spelled[c] for c in "".join(said)).decode("utf-8", "ignore")
    return text


def tidy(text: str) -> str:
    """One paragraph, cut after a whole sentence where there is one, and otherwise after a whole word."""
    text = " ".join(text.split())
    whole = max(text.rfind(end, 0, LONGEST) + len(end) for end in (".", "!", "?", '."', '!"', '?"'))
    if whole > 60:
        return text[:whole]
    if len(text) > LONGEST:
        text = text[:LONGEST].rsplit(" ", 1)[0]
    # After a full stop the dots stand apart, so that they read as "there is more" and not as four dots.
    text = text.rstrip(" ,;")
    return text + (" …" if text.endswith((".", "!", "?", '"')) else "…")


def main(source: Path, out: Path) -> None:
    folder = source / "web/public/data"
    meta, sweep = pack(folder, "sweep")
    _, atlas = pack(folder, "atlas")
    text = reader(folder)
    findings, studies = (json.loads((folder / f"{name}.json").read_text(encoding="utf-8")) for name in ("findings", "studies"))
    robust = studies["robustness"]
    commit = subprocess.run(["git", "-C", str(source), "rev-parse", "HEAD"], capture_output=True, text=True, check=True).stdout.strip()

    layers, neurons, controls = meta["layers"], meta["neurons"], meta["n_ctrl"]
    name = lambda layer, n: f"L{layer}N{n}"
    above = {(int(layer), int(n)) for layer, n in np.argwhere(sweep["n_z"] > sweep["c_z"].max(1)[:, None])}
    assert {name(*star) for star in above} == set(studies["above"]), "the list of neurons above every control has changed"
    held = {unit["unit"] for unit in robust["units"] if unit["pct"] >= .95}
    assert len(held) == robust["still_above_p95"]

    # A star: its place among the neurons of its layer (two bytes), the share of random pushes it outscores, in
    # hundredths, and whether it beat them all (1) and did so again on stories it had never seen (2).
    sky = np.zeros((layers, neurons, 4), np.uint8)
    sky[..., :2] = np.clip(np.round((atlas["layout"] + 1) * 127.5), 0, 255)
    sky[..., 2] = np.floor(sweep["n_pct"] * 100)
    for layer, n in above:
        sky[layer, n, 3] = 1 + 2 * (name(layer, n) in held)
    # Everything is made before the first file is written, so an input that is not as expected leaves the old atlas whole.
    files = {"sky.bin": sky.tobytes()}

    cell = meta["cells"].index([float(OPENING), PUSH])
    theme = lambda ids: " ".join(meta["words"][i] for i in ids if i < len(meta["words"]))
    for layer in range(layers):
        said = [tidy(text(sweep["roll"][layer, k, cell])) for k in range(neurons + controls)]
        scores = sweep["c_z"][layer]
        # A random push is held against the other random pushes of its layer.
        beaten = [int(100 * (scores < score).sum() // (controls - 1)) for score in scores]
        ring = {
            "neurons": [[theme(sweep["n_theme"][layer, n]), said[n]] for n in range(neurons)],
            "random": [[beaten[k], theme(sweep["c_theme"][layer, k]), said[neurons + k]] for k in range(controls)],
        }
        files[f"ring-{layer}.json"] = (json.dumps(ring, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")

    opening = {prompt: k for k, prompt in enumerate(meta["prompts"])}
    again = {unit["unit"]: round(100 * unit["pct"]) for unit in robust["units"]}
    curated = [{
        "layer": card["layer"], "neuron": card["neuron"], "title": card["title"], "opening": opening[card["prompt"]],
        "story": tidy(card["steered"]), "again": again.get(name(card["layer"], card["neuron"])),
    } for card in findings["cards"] if card["kind"] != "control" and card["dose"] > 0]
    curated.sort(key=lambda card: card["title"] != "Run and hide")
    head = findings["headline"]
    stories = {
        "source": {"repository": "Exios66/LLM_Viz", "commit": commit, "model": "roneneldan/TinyStories-8M"},
        "counts": {
            "neurons": head["neurons"], "controls": head["controls"], "above": head["neurons_above_null"],
            "chance": round(head["neurons"] / (controls + 1)), "held": robust["still_above_p95"],
            "themeNeurons": round(100 * head["neurons_naive_theme"] / head["neurons"]),
            "themeControls": round(100 * head["controls_naive_theme"] / head["controls"]),
        },
        "openings": [{"text": prompt, "plain": tidy(text(sweep["base"][k]))} for k, prompt in enumerate(meta["prompts"])],
        "opening": OPENING,
        "curated": curated,
    }
    files["stories.json"] = (json.dumps(stories, ensure_ascii=False, indent=1) + "\n").encode("utf-8")
    out.mkdir(parents=True, exist_ok=True)
    for file, data in files.items():
        (out / file).write_bytes(data)
    print(stories["counts"], len(curated), "curated,", sum(f.stat().st_size for f in out.iterdir()) // 1024, "KB")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(Path(sys.argv[1]), Path(__file__).resolve().parents[2] / "assets/emergence/atlas")
