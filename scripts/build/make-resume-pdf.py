#!/usr/bin/env python3
"""Regenerate assets/Jack_Burleson_Resume.pdf from the rendered resume page.

Run after `quarto render resume.qmd`; the print stylesheet supplies the two-page
letter layout and hides the site chrome.

The site serves Inter and Newsreader as variable fonts. Chromium prints a
variable font as Type 3 glyph drawings, which doubles the file and which some
résumé parsers and screen readers handle badly. So before printing, this script
cuts static instances from the site's own font files and points the page's sans
and serif stacks at them; the PDF then embeds ordinary TrueType subsets.
"""
import base64
import io
import re
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent.parent
PAGE = ROOT / "docs" / "resume.html"
OUT = ROOT / "assets" / "Jack_Burleson_Resume.pdf"
STYLES = ROOT / "styles.css"
# site family -> (CSS variable, print family, weights the page uses, other axes).
# Every axis must be pinned for the instance to be static. Newsreader's optical
# size follows font size in the browser; its only text in the printed résumé is
# the name, set at 24pt (32px), so the print instance uses opsz 32.
FAMILIES = {
    "Inter": ("--sans", "Inter Print", (400, 600, 700), {}),
    "Newsreader": ("--serif", "Newsreader Print", (400, 600), {"opsz": 32}),
}


def static_faces(family, print_family, weights, axes):
    """Return @font-face rules for static instances of one family, per file and weight."""
    css = STYLES.read_text(encoding="utf-8")
    faces = re.findall(r'@font-face \{ font-family: "' + family + r'";.*?url\("([^"]+)"\).*?unicode-range: ([^;]+);', css)
    if not faces:
        raise SystemExit(f"no {family} @font-face rules found in styles.css")
    rules = []
    for path, ranges in faces:
        for weight in weights:
            font = TTFont(ROOT / path)
            instancer.instantiateVariableFont(font, {"wght": weight, **axes}, inplace=True)
            if "fvar" in font:
                raise SystemExit(f"{path} still has variation axes after pinning")
            font.flavor = None
            data = io.BytesIO()
            font.save(data)
            url = "data:font/ttf;base64," + base64.b64encode(data.getvalue()).decode("ascii")
            rules.append(f'@font-face {{ font-family: "{print_family}"; font-weight: {weight}; '
                         f'src: url("{url}") format("truetype"); unicode-range: {ranges}; }}')
    return "\n".join(rules)


def main():
    rules, stacks, wanted = [], [], []
    for family, (variable, print_family, weights, axes) in FAMILIES.items():
        rules.append(static_faces(family, print_family, weights, axes))
        stacks.append(f'{variable}: "{print_family}", "{family}"')
        wanted += [f'{weight} 1em "{print_family}"' for weight in weights]
    # A static face has no axes; any font-variation-settings left on an element
    # would still send Chromium down the variable-font path. font-weight carries
    # the weight instead (the name heading already sets 600).
    style = ("\n".join(rules) + "\n:root { " + "; ".join(stacks) + "; }"
             "\n*, ::before, ::after { font-variation-settings: normal !important; }")
    with sync_playwright() as p:
        # Let Playwright resolve the browser it installed; a glob over the cache can
        # pick a revision this package does not support.
        browser = p.chromium.launch()
        page = browser.new_page()
        page.goto(PAGE.as_uri(), wait_until="load")
        page.add_style_tag(content=style)
        loaded = page.evaluate(
            """async (wanted) => {
                const sets = await Promise.all(wanted.map(font => document.fonts.load(font)));
                await document.fonts.ready;
                return sets.every(set => set.length > 0);
            }""",
            wanted,
        )
        if not loaded:
            raise SystemExit("static font instances did not load")
        page.pdf(path=str(OUT), prefer_css_page_size=True, print_background=True)
        browser.close()
    print(f"wrote {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
