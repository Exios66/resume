"""The museum's card on About and Research says what is in the museum today.

Its counts and names are checked against the museum's own files, so a room or an exhibit that changes there fails here
until the card says so too. Run from the repository root after a render:
python3 -m pytest -q tests/python/test_museum_door.py
"""

import html
import re

import pytest

import test_links as checks

MUSEUM = checks.DOCS.parent / "assets/emergence"
WORDS = ("no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten")


def card(name):
    page = (checks.DOCS / f"{name}.html").read_text(encoding="utf-8")
    return re.search(r'<div class="museum-door">.*?</figure>\s*</div>\s*</div>', page, re.S).group()


def text(fragment):
    # A project's name stands in a span of its own (translate="no"), which adds no space.
    fragment = re.sub(r"</?span[^>]*>", "", fragment)
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", fragment)).split())


def module(name):
    return (MUSEUM / name).read_text(encoding="utf-8")


def test_both_pages_carry_the_same_card():
    assert card("about") == card("research")


@pytest.mark.parametrize("name", ["about", "research"])
def test_the_card_counts_what_the_museum_holds(name):
    words = text(card(name))
    captions = re.search(r"export const captions = \[(.*?)\n\];", module("exhibits.js"), re.S).group(1)
    exhibits = len(re.findall(r'^  "', captions, re.M))
    assert f"{WORDS[exhibits].capitalize()} exhibits" in words
    # Four bytes a star, one star a neuron (scripts/build/make-atlas.py).
    assert f"{(MUSEUM / 'atlas/sky.bin').stat().st_size // 4:,} neurons" in words
    # The hall of mirrors counts the people it guesses at.
    assert "241 people" in words and "241 people" in module("rooms.js")
    # The pool is for swimming: a pool hall is for billiards.
    assert "a tiled pool" in words and "pool hall" not in words.lower()


# Each project the card names, with the page whose title it has to match.
PROJECTS = {"Digital Mailroom": "digital-mailroom", "AeroGlobe": "aeroglobe", "Wave Laboratory": "wave-laboratory",
            "Neuron Atlas": "neuron-atlas", "Psychometric Digital Twin": "psychometric-digital-twin"}


def test_projects_go_by_the_names_their_own_pages_have():
    words = text(card("about"))
    for title, page in PROJECTS.items():
        heading = re.search(r"<h1[^>]*>(.*?)</h1>", (checks.DOCS / f"projects/{page}.html").read_text(encoding="utf-8"), re.S)
        assert text(heading.group(1)) == title and title in words, title


def test_the_rooms_upstairs_and_to_rest_in_are_named_with_what_is_in_them():
    plan = re.search(r"<dl>(.*?)</dl>", card("about"), re.S).group(1)
    floors = dict(re.findall(r"<dt>(.*?)</dt>(.*?)(?=<dt>|\Z)", plan, re.S))
    rooms = {floor: [text(room) for room in re.findall(r"<strong>(.*?)</strong>", said)] for floor, said in floors.items()}
    assert rooms == {"Ground floor": [], "Upstairs": ["Planetarium", "Hall of Mirrors"],
                     "Somewhere to rest": ["Grand Aquarium", "Glass Garden", "Wave Room"]}
    signs = [name.lower() for name in re.findall(r'^  \["([^"]+)", "', module("rooms.js"), re.M)]
    assert all(room.lower() in signs for named in rooms.values() for room in named), signs
    said = text(plan)
    koi = re.search(r'\["Nishikigoi", "[^"]+", (\d+),', module("pond.js")).group(1)
    assert f"Glass Garden : {koi} koi, a tea pavilion, and fireflies that flash as one" in said
    assert '["Synchronous fireflies"' in module("pond.js")
    hours = [name.lower() for name in re.findall(r'\{ name:"(\w+)", said:', module("poolroom.js"))]
    assert f"{', '.join(hours[:-1])} or {hours[-1]}" in said
    # Quarto drops a space that opens a span, so the space has to stand before it.
    assert "Hall of Mirrors</strong> <span" in card("about") and "Hall of Mirrors (new): " in said
    assert "Grand Aquarium : whale sharks and a ship’s-wheel chandelier overhead" in said
    assert int(re.search(r'\["Whale shark", "[^"]+", (\d+),', module("reef.js")).group(1)) > 1 and "a ship's wheel" in module("chandelier.js")


def test_the_museum_names_no_partner():
    """The museum is a personal project. The capstone's partner is named on the project's own pages, not here."""
    texts = {"card": card("about"), "page": (checks.DOCS / "emergence.html").read_text(encoding="utf-8")}
    texts.update((path.name, path.read_text(encoding="utf-8")) for path in MUSEUM.glob("*.js"))
    assert {"rotunda.js", "rooms.js", "exhibits.js", "terminal.js"} <= texts.keys(), "the museum's files have moved"
    assert [name for name, words in texts.items() if re.search(r"american family insurance|\bamfam\b", words, re.I)] == []


# The windows in order: each project's picture, and a phrase only its description has, so that no picture, description or
# window can change places with another.
WINDOWS = {
    "Neuron Atlas": ("door-atlas", "ring of bright stars spreading over a brass star projector"),
    "Wave Laboratory": ("door-sea", "red-sailed boat riding tall waves"),
    "Digital Mailroom": ("door-mailroom", "wall of glowing pigeonholes"),
}


def test_each_window_shows_what_its_name_says():
    windows = re.findall(r'<img src="([^"]+)" srcset="([^"]+)"[^>]*alt="([^"]+)"[^>]*><figcaption>(.+?)</figcaption>', card("about"))
    windows = [(*picture, text(caption)) for *picture, caption in windows]
    assert [caption for *_, caption in windows] == list(WINDOWS)
    for source, smaller, described, caption in windows:
        picture, phrase = WINDOWS[caption]
        path = checks.DOCS / source.split("?")[0]
        assert path.stem == picture and path.is_file(), (caption, source)
        # A phone is offered the same picture, smaller.
        offered = [option.split()[0].split("?")[0] for option in smaller.split(",")]
        assert [(checks.DOCS / name).stem for name in offered] == [picture + "-360w", picture]
        assert all((checks.DOCS / name).is_file() for name in offered), smaller
        assert phrase in described, (caption, described)


def test_the_whole_card_stays_the_way_in_under_the_pointer():
    """The button's area is stretched over the card. A filter or a transform on the button would shrink it back, and the
    windows' own filter would lift them over it."""
    styles = (checks.DOCS.parent / "styles.css").read_text(encoding="utf-8")
    # The area is measured from the card, which is positioned, and not from the button, which must not be.
    assert re.search(r"^\.museum-door \{\s*position: relative;", styles, re.M)
    assert ".museum-door .btn { position: static; }" in styles
    assert ".museum-door:has(.btn:is(:hover, :focus-visible)) .arcade img { filter: brightness(" in styles
    assert re.search(r"\.museum-door \.btn::after \{[^}]*position: absolute; inset: 0; z-index: 1;", styles)
    assert ".museum-door:is(:hover, :focus-within) { border-color:" in styles
    # One pair of rows for all the windows keeps the floor under them in one line.
    assert ".page .arcade figure { display: grid; grid-row: span 2; grid-template: subgrid /" in styles
    rule = re.search(r"\.museum-door \.btn\.primary:hover \{([^}]*)\}", styles)
    assert rule and "filter: none" in rule.group(1) and "transform: none" in rule.group(1)
