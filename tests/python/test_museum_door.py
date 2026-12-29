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
    for project in ("Digital Mailroom", "AeroGlobe", "Wave Laboratory"):
        assert project in words and f'title: "{project}"' in module("rotunda.js")
    # The pool is for swimming: a pool hall is for billiards.
    assert "an indoor pool" in words and "pool hall" not in words.lower()


# What each room's picture has to mention, so that two descriptions cannot change places.
SEEN = {"Twin orbits": "Lorenz", "Axon grove": "neuron", "Tide hall": "boat", "Sorting hall": "pigeonholes",
        "Hall of mirrors": "mirrors"}


def test_each_window_is_named_as_the_museum_names_the_room():
    rooms = re.search(r"export const spaces = \[(.*?)\n\];", module("rooms.js"), re.S).group(1)
    names = re.findall(r'^  \["([^"]+)"', rooms, re.M)
    windows = re.findall(r'<img src="([^"]+)"[^>]*alt="([^"]+)"[^>]*><figcaption>([^<]+)</figcaption>', card("about"))
    assert [caption for _, _, caption in windows] == list(SEEN)
    for source, described, caption in windows:
        assert (checks.DOCS / source.split("?")[0]).is_file(), source
        assert caption in names and SEEN[caption] in described, (caption, described)


def test_the_whole_card_stays_the_way_in_under_the_pointer():
    """The button's area is stretched over the card. A filter or a transform on the button would shrink it back, and the
    windows' own filter would lift them over it."""
    styles = (checks.DOCS.parent / "styles.css").read_text(encoding="utf-8")
    assert re.search(r"\.museum-door \.btn::after \{[^}]*position: absolute; inset: 0; z-index: 1;", styles)
    assert ".museum-door:is(:hover, :focus-within) { border-color:" in styles
    rule = re.search(r"\.museum-door \.btn\.primary:hover \{([^}]*)\}", styles)
    assert rule and "filter: none" in rule.group(1) and "transform: none" in rule.group(1)
