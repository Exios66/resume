"""The published museum names each module and data file by its current content hash, and every
published module is its source (plus those stamps). Run after a render:
python3 -m pytest -q tests/python/test_museum_versions.py
"""

import gzip
import hashlib
import re
import runpy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
POST = runpy.run_path(str(ROOT / "scripts/build/post-render.py"))
SOURCE, PUBLISHED = ROOT / "assets/emergence", ROOT / "docs/assets/emergence"
STAMP = re.compile(r"\?v=[0-9a-f]{10}(?=[\"'])")


def short_hash(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()[:10]


def test_every_museum_reference_names_the_current_content_of_its_target():
    checked = 0
    for module in sorted(PUBLISHED.glob("*.js")):
        for match in POST["MUSEUM_REFERENCE"].finditer(module.read_text(encoding="utf-8")):
            target = PUBLISHED / match.group(3)
            if not target.is_file():
                continue
            stamp = re.search(r"\?v=([0-9a-f]+)", match.group(0))
            assert stamp, f"{module.name} names {target.name} without a version"
            assert stamp.group(1) == short_hash(target), f"{module.name} names a stale {target.name}"
            checked += 1
    assert checked >= 12


def test_each_published_module_is_its_source_minified():
    checked = 0
    for home in ("emergence", "projects"):
        for source in sorted(path for path in (ROOT / "assets" / home).iterdir() if path.suffix in (".js", ".css")):
            rel = f"assets/{home}/{source.name}"
            published = STAMP.sub("", (ROOT / "docs" / rel).read_text(encoding="utf-8"))
            assert published == POST["minify"](source.read_text(encoding="utf-8"), rel), f"docs/{rel} is stale: render again"
            checked += 1
    assert checked >= 40


def test_the_museum_and_the_projects_scene_are_a_fifth_smaller_than_their_sources():
    for home in ("emergence", "projects"):
        size = lambda folder: sum(len(gzip.compress(path.read_bytes(), 9)) for path in folder.glob("*.js"))
        assert size(ROOT / "docs/assets" / home) < .8 * size(ROOT / "assets" / home)


def test_minifying_keeps_the_names_modules_know_each_other_by():
    out = POST["minify"]('import { one } from "./walk.js";\n// note\nexport function shown(first) { return one(first); }\n'
                         'export const data = new URL("rotunda.bin", import.meta.url);\n', "assets/emergence/x.js")
    assert '"./walk.js"' in out and '"rotunda.bin"' in out and "note" not in out
    assert re.search(r"\bshown\b", out) and re.search(r"\bdata\b", out)


def test_the_page_names_the_current_scope_module():
    page = (ROOT / "docs/emergence.html").read_text(encoding="utf-8")
    assert f'assets/emergence/scope.js?v={short_hash(PUBLISHED / "scope.js")}"' in page
