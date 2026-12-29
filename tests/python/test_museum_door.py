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
    # The hall of mirrors counts the people it guesses at, and the ant's caption tells the story the card opens with.
    assert "241 people" in words and "241 people" in module("rooms.js")
    assert "Two rules move an ant. After about ten thousand steps" in captions
    assert "ant with two rules" in words and "about ten thousand steps" in words
    assert "Digital Mailroom" in words and 'title: "Digital Mailroom"' in module("rotunda.js")
    # The pool is for swimming: a pool hall is for billiards.
    assert "an indoor pool" in words and "pool hall" not in words.lower()


# The windows, in the order the words name what is in them, and what each one's description has to mention, so that two
# descriptions cannot change places.
SEEN = {"The ant": "golden road", "A neuron": "neuron", "The sea": "waves", "Air traffic": "flight paths",
        "The mailroom": "pigeonholes"}


def test_each_window_shows_what_its_name_says():
    windows = re.findall(r'<img src="([^"]+)"[^>]*alt="([^"]+)"[^>]*><figcaption>([^<]+)</figcaption>', card("about"))
    assert [caption for _, _, caption in windows] == list(SEEN)
    for source, described, caption in windows:
        assert (checks.DOCS / source.split("?")[0]).is_file(), source
        assert SEEN[caption] in described, (caption, described)
    words = text(card("about"))
    named = [words.index(subject) for subject in ("ant with two rules", "neurons", "ocean waves", "air traffic", "Digital Mailroom")]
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
    rule = re.search(r"\.museum-door \.btn\.primary:hover \{([^}]*)\}", styles)
    assert rule and "filter: none" in rule.group(1) and "transform: none" in rule.group(1)
