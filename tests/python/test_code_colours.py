"""Code blocks: one typeface, and a syntax theme that reads at AAA in light and dark."""
import pathlib
import re

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
CSS = re.sub(r"/\*.*?\*/", "", (ROOT / "styles.css").read_text(encoding="utf-8"), flags=re.S)
TOKENS = ("cmd", "flag", "str", "op", "val", "note", "err")
# Every class Pandoc's highlighter can write (skylighting's token types), so a new language is never half coloured.
PANDOC = "al an at bn bu cf ch cn co cv do dt dv er ex fl fu im in kw op ot pp sc ss st va vs wa".split()


def block(opening):
    """Custom properties of the first rule that starts with `opening`."""
    body = CSS[CSS.index(opening) + len(opening):]
    return dict(re.findall(r"--([\w-]+):\s*([^;]+);", body[:body.index("}")]))


LIGHT = block(":root {")
MEDIA_DARK = block(':root:not([data-theme="light"]) {')
CHOSEN_DARK = block(':root[data-theme="dark"] {')
PRINT = block(':root:root:root, :root[data-theme="dark"]:root, :root:not([data-theme="light"]):root {')


def resolve(theme, name):
    value = theme[name]
    alias = re.fullmatch(r"var\(--([\w-]+)\)", value)
    return resolve(theme, alias.group(1)) if alias else value


def luminance(colour):
    digits = colour.lstrip("#")
    digits = "".join(d * 2 for d in digits) if len(digits) == 3 else digits
    parts = [int(digits[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    r, g, b = (p / 12.92 if p <= .04045 else ((p + .055) / 1.055) ** 2.4 for p in parts)
    return .2126 * r + .7152 * g + .0722 * b


def contrast(a, b):
    high, low = sorted((luminance(a), luminance(b)), reverse=True)
    return (high + .05) / (low + .05)


@pytest.mark.parametrize("token", TOKENS)
@pytest.mark.parametrize("name, theme, bar", [
    ("light", LIGHT, 7), ("dark", LIGHT | CHOSEN_DARK, 7), ("print", LIGHT | CHOSEN_DARK | PRINT, 4.5)])
def test_every_code_colour_is_readable_on_the_code_background(name, theme, bar, token):
    for surface in ("bg", "paper"):
        ratio = contrast(resolve(theme, f"code-{token}"), resolve(theme, surface))
        assert ratio >= bar, f"{name} --code-{token} on --{surface}: {ratio:.2f}:1"


def test_system_dark_and_chosen_dark_use_the_same_code_colours():
    for token in TOKENS:
        assert resolve(LIGHT | MEDIA_DARK, f"code-{token}") == resolve(LIGHT | CHOSEN_DARK, f"code-{token}"), token


def test_each_theme_gives_every_kind_of_token_its_own_colour():
    for theme in (LIGHT, LIGHT | CHOSEN_DARK):
        assert len({resolve(theme, f"code-{token}") for token in TOKENS}) == len(TOKENS)


def test_every_pandoc_token_class_has_a_colour():
    coloured = {}
    for classes, token in re.findall(r"code\.sourceCode span:is\(([^)]*)\)\s*\{\s*color:\s*var\(--code-(\w+)\);", CSS):
        for cls in re.findall(r"\.(\w+)", classes):
            assert cls not in coloured, f".{cls} is coloured twice"
            coloured[cls] = token
    assert sorted(coloured) == sorted(PANDOC)
    assert set(coloured.values()) == set(TOKENS)


def test_quartos_light_only_palette_is_not_published():
    """styles.css owns the code colours; Quarto's sheet has no dark values and names a different font."""
    linked = [p.relative_to(DOCS).as_posix() for p in DOCS.rglob("*.html")
              if "quarto-syntax-highlighting" in p.read_text(encoding="utf-8")]
    assert linked == []


def test_painted_terminals_use_the_code_font():
    """Canvas text does not inherit --mono, so a bare `monospace` there is the reader's system font."""
    bare = [f"{p.name}: {font}" for p in sorted((ROOT / "assets").rglob("*.js"))
            for font in re.findall(r"""\.font\s*=\s*([^;]*monospace[^;]*);""", p.read_text(encoding="utf-8"))
            if "JetBrains Mono" not in font]
    assert bare == []
