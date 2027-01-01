"""The Python scripts that make the museum's skies replace nothing until everything is made.

They need numpy, numba, scipy and Pillow, which the site's tests do not: stand-ins take their place here, and so does the painting.
Run from the repository root: .venv/bin/python -m pytest tests/python/test_museum_builds.py
"""

import json
from pathlib import Path
import runpy
import sys
from unittest.mock import MagicMock, patch

import pytest

BUILD = Path(__file__).resolve().parents[2] / "scripts/build"


@pytest.fixture
def script():
    """Loads one of them with its libraries stood in for."""
    absent = {name: MagicMock() for name in ("numpy", "numba", "scipy", "scipy.ndimage", "PIL")}
    with patch.dict(sys.modules, absent):
        yield lambda name: runpy.run_path(str(BUILD / name))


def saving(*results):
    """A picture that is saved as each of these in turn. An error among them is raised."""
    left = iter(results)

    def save(file, *_, **__):
        result = next(left)
        if isinstance(result, Exception):
            raise result
        file.write(result) if hasattr(file, "write") else Path(file).write_bytes(result)
    return save


def filled(folder, *names):
    for name in names:
        (folder / name).write_bytes(b"old")
    return lambda: [(folder / name).read_bytes() for name in names]


def test_the_milky_way_s_two_sizes_change_together(script, tmp_path):
    made = script("make-galaxy.py")
    made["paint"].__globals__["paint"] = MagicMock()
    there = filled(tmp_path, "galaxy.webp", "galaxy-small.webp")
    image = made["Image"].fromarray.return_value.resize.return_value
    image.save = saving(b"new", OSError("disk"))
    with pytest.raises(OSError):
        made["main"](tmp_path, tmp_path, 8192)
    assert there() == [b"old", b"old"]
    image.save = saving(b"new", b"small")
    made["main"](tmp_path, tmp_path, 8192)
    assert there() == [b"new", b"small"]


def test_a_horizon_that_is_not_known_or_fails_changes_no_other(script, tmp_path):
    made = script("make-vistas.py")
    sheet = made["main"].__globals__["assemble"] = MagicMock()
    sheet.return_value.__getitem__.return_value.__gt__.return_value = True
    for name in ("forecourt", "garden"):
        made["places"][name] = lambda: (1, 2, 3)
    there = filled(tmp_path, "forecourt.webp", "garden.webp")
    image = made["Image"].fromarray.return_value
    image.save = saving(b"new", b"new")
    with pytest.raises(SystemExit, match="No such place: nowhere"):
        made["main"](["forecourt", "nowhere"], tmp_path)
    assert there() == [b"old", b"old"]
    image.save = saving(b"new", OSError("disk"))
    with pytest.raises(OSError):
        made["main"](["forecourt", "garden"], tmp_path)
    assert there() == [b"old", b"old"]
    image.save = saving(b"new", b"newer")
    made["main"](["forecourt", "garden"], tmp_path)
    assert there() == [b"new", b"newer"]


def test_the_stars_change_only_with_the_figures_that_count_them(script, tmp_path):
    made = script("make-stars.py")
    made["main"].__globals__["packed"] = lambda stars: b"new"
    numbers = MagicMock()
    numbers.__getitem__.return_value = numbers.__le__.return_value = numbers
    made["np"].array.return_value = numbers
    source, target = tmp_path / "source", tmp_path / "target"
    (source / "data").mkdir(parents=True)
    target.mkdir()
    star = {"id": 1, "properties": {"mag": 1, "bv": 0}, "geometry": {"coordinates": [0, 0]}}
    for name, told in {"stars.8.json": {"features": [star]}, "starnames.json": {}, "constellations.lines.json": {"features": []}}.items():
        (source / "data" / name).write_text(json.dumps(told), encoding="utf-8")
    there = filled(target, "stars.bin", "faint.bin", "figures.json")
    (source / "data/constellations.json").write_text("{", encoding="utf-8")
    with pytest.raises(json.JSONDecodeError):
        made["main"](source, target)
    assert there() == [b"old", b"old", b"old"]
    (source / "data/constellations.json").write_text('{"features": []}', encoding="utf-8")
    made["main"](source, target)
    assert there() == [b"new", b"new", b'{"figures":[],"bright":[]}']
