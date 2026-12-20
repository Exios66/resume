"""The published museum names each module and data file by its current content hash, and every
published module is its source (plus those stamps). Run after a render:
python3 -m pytest -q tests/python/test_museum_versions.py
"""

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


def test_each_published_module_is_its_source():
    for source in sorted(SOURCE.glob("*.js")):
        text = source.read_text(encoding="utf-8")
        if source.name == "scope.js":     # published without comments
            text = POST["strip_comments"](text, "js")
        published = STAMP.sub("", (PUBLISHED / source.name).read_text(encoding="utf-8"))
        assert published == text, f"docs/assets/emergence/{source.name} is stale: render again (delete the copy first)"


def test_the_page_names_the_current_scope_module():
    page = (ROOT / "docs/emergence.html").read_text(encoding="utf-8")
    assert f'assets/emergence/scope.js?v={short_hash(PUBLISHED / "scope.js")}"' in page
