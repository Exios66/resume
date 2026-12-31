"""The cache rules and short links in render.yaml hold for every file the site publishes.

When two rules match a file, Render picks one of them at random, so no file may match two rules with different values.
A browser keeps a file marked immutable for a year without asking again, so every address for one has to change with its
content. Run from the repository root after a render: python3 -m pytest -q tests/python/test_render_blueprint.py
"""

import re

import test_links as checks

BLUEPRINT = (checks.ROOT / "render.yaml").read_text(encoding="utf-8")
CACHE = re.findall(r"- path: (\S+)\n\s+name: Cache-Control\n\s+value: (.+)", BLUEPRINT)
FILES = sorted(path.relative_to(checks.DOCS).as_posix() for path in checks.DOCS.rglob("*") if path.is_file())
# Served, but asked for by no page: licences, the notice beside the sky's data, and the files for search engines and GitHub
UNRULED = re.compile(r"\.(?:txt|xml|nojekyll)$")


def matches(path, name):
    """Whether a rule may match a file, read as widely as its pattern allows: ** can also stand for no folder at all."""
    if path == "/":
        return True  # Render applies this one to every file, not only to the home page.
    pattern = re.escape(path).replace(r"/\*\*/", "/(?:.*/)?").replace(r"\*", "[^/]*")
    return re.fullmatch(pattern, "/" + name) is not None


def test_every_file_a_page_asks_for_has_one_cache_time():
    assert CACHE and len(FILES) > 200
    for name in FILES:
        times = {value for path, value in CACHE if matches(path, name)}
        assert len(times) == (0 if UNRULED.search(name) else 1), (name, times)


def test_files_kept_for_a_year_are_asked_for_by_their_content():
    kept = [name for name in FILES if any("immutable" in value and matches(path, name) for path, value in CACHE)]
    assert {"styles.css", "assets/js/site.js", "assets/emergence/rotunda.bin"} <= set(kept)
    named = {}
    for page in (checks.DOCS / name for name in FILES if name.endswith((".html", ".js", ".css"))):
        text = page.read_text(encoding="utf-8")
        # A page also carries the plain name of its stylesheet in a comment or a setting, which loads nothing.
        found = re.findall(r"""(?:(?:href|src)=|from\s*|import\(?\s*|fetch\(\s*|url\(\s*|URL\(\s*)["']([^"'\s<>]+?\.(?:js|css|json|bin))(\?v=[0-9a-f]+)?["']""", text)
        for address, stamp in found:
            named.setdefault(address.rsplit("/", 1)[-1], []).append((bool(stamp), page.name))
    for name in kept:
        base = name.rsplit("/", 1)[-1]
        if re.search(r"-[0-9a-f]{20,}\.", base):
            continue
        assert all(stamped for stamped, _ in named.get(base, [])), (name, [page for stamped, page in named[base] if not stamped][:3])


def test_short_links_lead_somewhere():
    links = dict(re.findall(r"source: (/\w+)\n\s+destination: (\S+)", BLUEPRINT))
    assert {"/cv", "/museum", "/github", "/linkedin"} <= links.keys()
    home = (checks.DOCS / "index.html").read_text(encoding="utf-8")
    for source, destination in links.items():
        assert source[1:] not in FILES and source[1:] + ".html" not in FILES, source
        if destination.startswith("/"):
            assert destination[1:] in FILES, (source, destination)
        else:
            # The profiles are the ones the site itself links to.
            assert destination.rstrip("/") in home, (source, destination)
