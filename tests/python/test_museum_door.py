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
    # The exhibits it names, as the museum's own signs spell them.
    assert "including the Digital Mailroom, AeroGlobe and the Tide hall" in words
    assert all(f'title: "{title}"' in module("rotunda.js") for title in ("Digital Mailroom", "AeroGlobe"))
    assert '["Tide hall", ' in module("rooms.js")
    # The pool is for swimming: a pool hall is for billiards.
    assert "an indoor pool" in words and "pool hall" not in words.lower()


def test_the_museum_names_no_partner():
    """The museum is a personal project. The capstone's partner is named on the project's own pages, not here."""
    texts = {"card": card("about"), "page": (checks.DOCS / "emergence.html").read_text(encoding="utf-8")}
    texts.update((path.name, path.read_text(encoding="utf-8")) for path in MUSEUM.glob("*.js"))
    assert {"rotunda.js", "rooms.js", "exhibits.js", "terminal.js"} <= texts.keys(), "the museum's files have moved"
    assert [name for name, words in texts.items() if re.search(r"american family insurance|\bamfam\b", words, re.I)] == []


# The windows in order: each name's picture, a phrase only its description has, and the words on the card that name what is
# in it, so that no picture, description or window can change places with another.
WINDOWS = {
    "A neuron": ("door-neuron", "light running out along its branches", "found it in neurons"),
    "The sea": ("door-sea", "red-sailed boat riding tall waves", "in ocean waves"),
    "The Digital Mailroom": ("door-mailroom", "wall of glowing pigeonholes", "in the Digital Mailroom"),
}


def test_each_window_shows_what_its_name_says():
    windows = re.findall(r'<img src="([^"]+)" srcset="([^"]+)"[^>]*alt="([^"]+)"[^>]*><figcaption>(.+?)</figcaption>', card("about"))
    windows = [(*picture, text(caption)) for *picture, caption in windows]
    assert [caption for *_, caption in windows] == list(WINDOWS)
    for source, smaller, described, caption in windows:
        picture, phrase, _ = WINDOWS[caption]
        path = checks.DOCS / source.split("?")[0]
        assert path.stem == picture and path.is_file(), (caption, source)
        # A phone is offered the same picture, smaller.
        offered = [option.split()[0].split("?")[0] for option in smaller.split(",")]
        assert [(checks.DOCS / name).stem for name in offered] == [picture + "-360w", picture]
        assert all((checks.DOCS / name).is_file() for name in offered), smaller
        assert phrase in described, (caption, described)
    words = text(card("about"))
    named = [words.index(subject) for _, _, subject in WINDOWS.values()]
    assert named == sorted(named)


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
