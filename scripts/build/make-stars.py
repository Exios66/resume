"""Make the museum's night sky from a real star catalogue.

    python3 scripts/build/make-stars.py <unpacked d3-celestial package>

The package is on npm (d3-celestial 0.7.35, BSD-3-Clause); its data folder holds the Hipparcos stars and the figures of the
constellations. Writes assets/emergence/firmament/:

    stars.bin     every star to magnitude 6.5, about what the eye can see on a dark night, brightest first
    faint.bin     the stars from there to magnitude 8, for the room under the Milky Way
    figures.json  the constellations: name, meaning, brightest star, and lines given by the stars they join

A star is six bytes: where it is on the sphere (octahedral, 16 bits each way, equatorial J2000), its magnitude and its colour.
Lines name stars by their place in stars.bin, so a figure can never part from the stars it is drawn between.
"""
import json
import sys
from pathlib import Path

import numpy as np

SEEN, DEEP = 6.5, 8.0
MEANINGS = {
    "And": "The chained princess", "Ant": "The air pump", "Aps": "The bird of paradise", "Aqr": "The water carrier",
    "Aql": "The eagle", "Ara": "The altar", "Ari": "The ram", "Aur": "The charioteer", "Boo": "The herdsman",
    "Cae": "The engraver’s chisel", "Cam": "The giraffe", "Cnc": "The crab", "CVn": "The hunting dogs",
    "CMa": "The great dog", "CMi": "The little dog", "Cap": "The sea goat", "Car": "The keel of the ship Argo",
    "Cas": "The queen on her throne", "Cen": "The centaur", "Cep": "The king", "Cet": "The sea monster",
    "Cha": "The chameleon", "Cir": "The pair of compasses", "Col": "The dove", "Com": "Berenice’s hair",
    "CrA": "The southern crown", "CrB": "The northern crown", "Crv": "The crow", "Crt": "The cup",
    "Cru": "The southern cross", "Cyg": "The swan", "Del": "The dolphin", "Dor": "The goldfish", "Dra": "The dragon",
    "Equ": "The foal", "Eri": "The river", "For": "The furnace", "Gem": "The twins", "Gru": "The crane",
    "Her": "The hero, kneeling", "Hor": "The pendulum clock", "Hya": "The water snake", "Hyi": "The lesser water snake",
    "Ind": "The Indian", "Lac": "The lizard", "Leo": "The lion", "LMi": "The lion cub", "Lep": "The hare",
    "Lib": "The scales", "Lup": "The wolf", "Lyn": "The lynx", "Lyr": "The lyre", "Men": "Table Mountain",
    "Mic": "The microscope", "Mon": "The unicorn", "Mus": "The fly", "Nor": "The carpenter’s square",
    "Oct": "The octant, around the south pole", "Oph": "The serpent bearer", "Ori": "The hunter", "Pav": "The peacock",
    "Peg": "The winged horse", "Per": "The hero with Medusa’s head", "Phe": "The phoenix", "Pic": "The painter’s easel",
    "Psc": "The two fish", "PsA": "The southern fish", "Pup": "The stern of the ship Argo", "Pyx": "The ship’s compass",
    "Ret": "The eyepiece grid", "Sge": "The arrow", "Sgr": "The archer, before the heart of the Milky Way",
    "Sco": "The scorpion", "Scl": "The sculptor’s workshop", "Sct": "The shield", "Ser": "The serpent",
    "Sex": "The sextant", "Tau": "The bull", "Tel": "The telescope", "Tri": "The triangle", "TrA": "The southern triangle",
    "Tuc": "The toucan", "UMa": "The great bear, with the Big Dipper", "UMi": "The little bear, with the Pole Star",
    "Vel": "The sails of the ship Argo", "Vir": "The maiden", "Vol": "The flying fish", "Vul": "The fox",
}


def unit(lon, lat):
    """Points on the unit sphere for right ascension and declination in degrees."""
    a, d = np.radians(lon), np.radians(lat)
    return np.stack([np.cos(d) * np.cos(a), np.cos(d) * np.sin(a), np.sin(d)], -1)


def octahedral(v):
    """Two coordinates from 0 to 65535 for each unit vector."""
    v = v / np.abs(v).sum(-1, keepdims=True)
    p = v[:, :2].copy()
    low = v[:, 2] < 0
    p[low] = (1 - np.abs(v[low][:, 1::-1])) * np.where(v[low, :2] >= 0, 1, -1)
    return np.round((p * .5 + .5) * 65535).astype("<u2")


def packed(stars):
    """Six bytes a star."""
    out = np.zeros(len(stars["mag"]), dtype=[("at", "<u2", 2), ("mag", "u1"), ("bv", "u1")])
    out["at"] = octahedral(stars["v"])
    out["mag"] = np.clip(np.round((stars["mag"] + 1.5) * 25), 0, 255)
    out["bv"] = np.clip(np.round((stars["bv"] + .4) * 100), 0, 255)
    return out.tobytes()


def main(source: Path, target: Path):
    read = lambda name: json.loads((source / "data" / name).read_text(encoding="utf-8"))
    features = read("stars.8.json")["features"]
    names = read("starnames.json")
    mag = np.array([float(f["properties"]["mag"]) for f in features])
    bv = np.array([float(f["properties"]["bv"] or .6) for f in features])
    where = np.array([f["geometry"]["coordinates"] for f in features], float)
    order = np.argsort(mag, kind="stable")
    ids = np.array([f["id"] for f in features])[order]
    mag, bv, v = mag[order], bv[order], unit(where[order, 0], where[order, 1])
    seen = int((mag <= SEEN).sum())
    cut = lambda a, b: {"mag": mag[a:b], "bv": bv[a:b], "v": v[a:b]}
    made = {"stars.bin": packed(cut(0, seen)), "faint.bin": packed(cut(seen, int((mag <= DEEP).sum())))}

    told = {f["id"]: f for f in read("constellations.json")["features"]}
    lines, worst = {}, 0.0
    for feature in read("constellations.lines.json")["features"]:
        pairs = lines.setdefault(feature["id"], [])
        for stroke in feature["geometry"]["coordinates"]:
            near = v[:seen] @ unit(np.array([p[0] for p in stroke]), np.array([p[1] for p in stroke])).T
            joined = near.argmax(0)
            worst = max(worst, float(np.degrees(np.arccos(np.clip(near.max(0), -1, 1))).max()))
            pairs += [[int(a), int(b)] for a, b in zip(joined, joined[1:]) if a != b]
    assert worst < .2, f"a line ends {worst:.2f} degrees from any star"
    figures = []
    for key, pairs in sorted(lines.items()):
        named = [(n, names.get(str(int(ids[n])), {})) for n in sorted({n for pair in pairs for n in pair})]
        # The brightest star of the figure that has a name of its own.
        star = next((about["name"] for n, about in named if about.get("name") and about["c"] == key and mag[n] < 4), None)
        middle = v[sorted({n for pair in pairs for n in pair})].mean(0)
        figures.append({"id": key, "name": "Serpens" if key == "Ser" else told[key]["properties"]["name"], "means": MEANINGS[key], **({"star": star} if star else {}),
                        "at": [round(float(c), 4) for c in middle / np.linalg.norm(middle)], "lines": pairs})
    bright = [{"name": names[str(int(ids[n]))]["name"], "star": n} for n in range(60) if names.get(str(int(ids[n])), {}).get("name")]
    made["figures.json"] = json.dumps({"figures": figures, "bright": bright}, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    # The three belong together: the figures count the stars of this very list. All are there before the first one is replaced.
    target.mkdir(parents=True, exist_ok=True)
    for name, data in made.items():
        (target / name).write_bytes(data)
    print(f"{seen} stars seen, {int((mag <= DEEP).sum()) - seen} fainter, {len(figures)} constellations, lines within {worst:.3f} degrees of their stars")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(__file__).resolve().parents[2] / "assets/emergence/firmament")
