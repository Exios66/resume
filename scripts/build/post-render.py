#!/usr/bin/env python3
"""Quarto post-render hook.

1. Recreates docs/.nojekyll (Quarto clears the output directory on each render)
   and removes the unused search.json.
2. Publishes the committed résumé PDF (assets/Jack_Burleson_Resume.pdf) to
   docs/assets unchanged. The PDF is the owner's own two-page layout, not a
   print of resume.html, so the render never rebuilds or rewrites it.
3. Drops the " – <site title>" suffix Quarto adds to <title> when the page
   title already names the site, so tabs do not repeat the name.
4. Gives every shape in an inline-SVG diagram plain `fill`/`stroke` presentation
   attributes, so a diagram still draws as outlines (not solid black boxes) if
   styles.css fails to load. The stylesheet's rules override these attributes.
5. Adds a ?v=<content hash> to the site stylesheet and script links, so a
   browser or the Pages CDN never pairs new HTML with a stale cached copy.
   The museum's modules get the same treatment inside each other: every
   import and data file one module names is stamped with that file's hash,
   which already covers its own imports, so a changed module changes the
   address of everything that leads to it (stamp_museum_modules).
6. Drops Pandoc's empty `div.sourceCode` placeholder. The highlight sheet
   already sets that selector, and the empty copy is a duplicate rule.
7. Prepares every page for browser translators (prepare_translation): code,
   chart and diagram drawings, and project names are marked translate="no",
   and interface hints become real text instead of CSS-generated content.
"""
import hashlib
import html
import json
import os
import platform
import re
import shutil
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
DOCS = ROOT / "docs"
PDF_NAME = "Jack_Burleson_Resume.pdf"


def publish_pdf():
    """Copy the committed résumé PDF to docs/assets.

    Return True after copying. Return False with a warning, leaving docs/
    untouched, if the source PDF is missing. Errors while creating the output
    directory or copying the PDF propagate to the caller.
    """
    source = ROOT / "assets" / PDF_NAME
    if not source.is_file():
        print(f"post-render: {source} is missing; résumé PDF not published", file=sys.stderr)
        return False
    out = DOCS / "assets" / PDF_NAME
    out.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(source, out)
    print(f"post-render: published {PDF_NAME}")
    return True


def site_title():
    """Return website.title from _quarto.yml, or None if it is not set."""
    try:
        config = (ROOT / "_quarto.yml").read_text(encoding="utf-8")
    except FileNotFoundError:
        return None
    match = re.search(r"""^website:\n(?:[ \t]+.*\n)*?[ \t]+title:\s*(["']?)(.+?)\1\s*$""", config, re.M)
    return match.group(2) if match else None


def dedupe_title(text, site):
    """Remove Quarto's site-title suffix from <title> when the page title already contains it."""
    escaped = re.escape(html.escape(site, quote=False))

    def fix(match):
        page = match.group(1)
        return f"<title>{page}</title>" if re.search(escaped, page) else match.group(0)

    return re.sub(r"<title>([^<]*?) – " + escaped + r"</title>", fix, text, count=1)


def dedupe_titles():
    """Apply dedupe_title to every rendered page."""
    site = site_title()
    if not site:
        return
    for page in DOCS.rglob("*.html"):
        text = page.read_text(encoding="utf-8")
        fixed = dedupe_title(text, site)
        if fixed != text:
            page.write_text(fixed, encoding="utf-8")


CANONICAL = re.compile(r'<link rel="canonical" href="([^"]+)">\n?')


def add_og_url(text):
    """Add og:url (the page's canonical address) and og:type after the canonical link.

    Quarto emits neither; LinkedIn's link preview reads both.
    """
    match = CANONICAL.search(text)
    if not match or 'property="og:url"' in text:
        return text
    tags = (f'<meta property="og:url" content="{match.group(1)}">\n'
            '<meta property="og:type" content="website">\n')
    end = match.end()
    prefix = "" if match.group(0).endswith("\n") else "\n"
    return text[:end] + prefix + tags + text[end:]


def add_og_url_pages():
    """Apply add_og_url to every rendered page."""
    for page in DOCS.rglob("*.html"):
        text = page.read_text(encoding="utf-8")
        fixed = add_og_url(text)
        if fixed != text:
            page.write_text(fixed, encoding="utf-8")


CACHE_BUSTED = ("styles.css", "assets/js/site.js", "assets/js/emergence.js", "assets/emergence/scope.js", "assets/emergence/scope.css",
               "assets/projects/owlcot.js", "assets/projects/owlcot.css")

# The site's scripts and stylesheets go through the esbuild that Quarto ships, which makes a script a fifth to a quarter
# smaller to download. A stylesheet only loses its spaces: every rule in it stays the source's. A module's exports, and the
# files it names, keep their names.
MINIFY = {".css": ("--loader=css", "--minify-whitespace"), ".js": ("--loader=js", "--minify")}
MINIFIED_FOLDERS = ("assets/js", "assets/emergence", "assets/projects")


def find_esbuild():
    """Return the esbuild beside the Quarto that is rendering, or beside $QUARTO or the quarto on the PATH."""
    quarto = os.environ.get("QUARTO") or shutil.which("quarto")
    folders = [os.environ.get("QUARTO_BIN_PATH"), quarto and Path(quarto).resolve().parent]
    # Quarto for macOS ships one for each kind of Mac, in tools/aarch64 and tools/x86_64.
    machine = platform.machine().lower()
    arch = {"arm64": "aarch64", "amd64": "x86_64"}.get(machine, machine)
    for folder in filter(None, folders):
        for tool in sorted(Path(folder).glob("tools/**/esbuild*"), key=lambda tool: (tool.parent.name != arch, tool)):
            if tool.is_file() and os.access(tool, os.X_OK):
                return tool
    raise RuntimeError("post-render: Quarto's esbuild was not found; run scripts/setup-agent.sh, or set QUARTO to the quarto command")


def minify(text, rel):
    """Return a script's or stylesheet's text made as small as MINIFY allows. A fault in it stops the render."""
    run = subprocess.run([str(find_esbuild()), "--charset=utf8", "--log-level=warning", *MINIFY[Path(rel).suffix]],
                         input=text, capture_output=True, encoding="utf-8")
    if run.returncode or run.stderr.strip():
        raise RuntimeError(f"post-render: esbuild could not minify {rel}:\n{run.stderr}")
    return run.stdout


def shrink_published_assets():
    """Minify the published scripts and stylesheets (before their hashes are taken).

    Every file is made before the first is replaced, so a fault in one leaves them all as they were.
    """
    published = [DOCS / "styles.css"] + [path for home in MINIFIED_FOLDERS for path in sorted((DOCS / home).glob("*")) if path.suffix in MINIFY]
    made = {}
    for path in published:
        rel = path.relative_to(DOCS).as_posix()
        # Always from the source: a render of one page leaves the last copy here, and minifying twice renames again.
        if path.is_file() and (ROOT / rel).is_file():
            made[path] = minify((ROOT / rel).read_text(encoding="utf-8"), rel)
    for path, small in made.items():
        path.write_text(small, encoding="utf-8")


MUSEUM = "assets/emergence"
# A module or data file named by bare file name ("./walk.js", "rotunda.bin"), or in a folder of the museum's ("atlas/sky.bin"), with any earlier stamp.
MUSEUM_REFERENCE = re.compile(r"""(["'])((?:\./)?)((?:[\w-]+/)?[\w-]+\.(?:js|bin|webp|json))(?:\?v=[0-9a-f]+)?\1""")


def stamp_museum_modules(home=MUSEUM):
    """Stamp each module's imports and data files with their content hashes, leaves first.

    home is the folder of modules: the museum's, or the Projects scene's.

    GitHub Pages lets browsers keep a file for ten minutes. Without stamps, a visitor who returns
    just after a deploy can pair a new walk.js with a cached rooms.js and lose the 3D walk to a
    missing export. A module's hash is taken after its own references are stamped, so a change
    anywhere below scope.js changes scope.js's address too (and cache_bust_pages stamps that).
    """
    folder = DOCS / home
    if not folder.is_dir():
        return {}
    hashes, active = {}, set()

    def version(name):
        if name in hashes:
            return hashes[name]
        path = folder / name
        if name.endswith(".js"):
            if name in active:
                raise ValueError(f"museum modules import each other in a cycle through {name}")
            active.add(name)
            text = path.read_text(encoding="utf-8")
            def stamp(match):
                quote, prefix, target = match.groups()
                if target == name or not (folder / target).is_file():
                    return match.group(0)
                return f"{quote}{prefix}{target}?v={version(target)}{quote}"
            stamped = MUSEUM_REFERENCE.sub(stamp, text)
            if stamped != text:
                path.write_text(stamped, encoding="utf-8")
            active.discard(name)
        hashes[name] = hashlib.sha256(path.read_bytes()).hexdigest()[:10]
        return hashes[name]

    for path in sorted(folder.glob("*.js")):
        version(path.name)
    return hashes


def asset_versions():
    """Return {relative path: short sha256} for each CACHE_BUSTED file present in docs/."""
    versions = {}
    for rel in CACHE_BUSTED:
        path = DOCS / rel
        if path.is_file():
            versions[rel] = hashlib.sha256(path.read_bytes()).hexdigest()[:10]
    return versions


def cache_bust(text, versions):
    """Append ?v=<hash> to href/src links that point at a versioned asset.

    Links may be relative at any ../ depth or absolute under the site path, as on 404.html.
    """
    for rel, version in versions.items():
        pattern = r'((?:href|src)="(?:(?:\.\./)*|/(?:[\w.-]+/)*)' + re.escape(rel) + r')(?:\?v=[0-9a-f]+)?"'
        text = re.sub(pattern, lambda m: f'{m.group(1)}?v={version}"', text)
    return text


def cache_bust_pages():
    """Apply cache_bust to every rendered page."""
    versions = asset_versions()
    if not versions:
        return
    for page in DOCS.rglob("*.html"):
        text = page.read_text(encoding="utf-8")
        fixed = cache_bust(text, versions)
        if fixed != text:
            page.write_text(fixed, encoding="utf-8")


SVG_SHAPE = re.compile(r"<(rect|circle|ellipse|path|line|polygon|polyline)(\s[^<>]*?)?(/?)>")
DIAGRAM = re.compile(r'<figure class="diagram(?=[\s"]).*?</figure>', re.S)
SEARCH_TAGS = re.compile(r"<[^>]+>")


def plain_text(fragment):
    """Return tag-free, whitespace-collapsed text for the search index."""
    return " ".join(html.unescape(SEARCH_TAGS.sub(" ", fragment)).split())


class SearchBodyParser(HTMLParser):
    """Extract page content without navigation, decorative SVGs, or scripts."""

    VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}
    # Interface hints and button labels (prepare_translation) are not page content.
    EXCLUDED = {"back", "project-nav", "project-pager", "page-toc", "scroll-hint", "zoom-hint", "code-copy-button", "role-print",
                # The Owlcot terminal's status bar, boot messages and prompt, and its note for browsers without scripts.
                "scope-bar", "boot", "hints", "needs-script"}
    BLOCKS = {"p", "div", "section", "article", "h1", "h2", "h3", "h4", "h5", "h6", "li", "tr", "td", "th", "br", "pre"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.parts = []

    def handle_starttag(self, tag, attrs):
        given = dict(attrs)
        classes = (given.get("class") or "").split()
        skip = (bool(self.stack and self.stack[-1][1]) or tag in {"nav", "script", "style", "svg", "button", "label", "dialog"}
                or given.get("aria-hidden") == "true" or bool(self.EXCLUDED.intersection(classes)))
        if not skip and tag in self.BLOCKS:
            self.parts.append(" ")
        if tag not in self.VOID:
            self.stack.append((tag, skip))

    def handle_startendtag(self, tag, attrs):
        if tag == "br":
            self.parts.append(" ")

    def handle_endtag(self, tag):
        if self.stack and not self.stack[-1][1] and tag in self.BLOCKS:
            self.parts.append(" ")
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        if not self.stack or not self.stack[-1][1]:
            self.parts.append(data)


def search_body(fragment):
    parser = SearchBodyParser()
    parser.feed(fragment)
    text = " ".join("".join(parser.parts).split())
    # The dot separators carry meaning in rendered labels; flat one-line text reads
    # them as list punctuation, and a wrap can land one at a line edge on phones.
    return re.sub(r"\s*[•·]\s*", "; ", text)


def build_search_index():
    """Write docs/search-index.json from the rendered pages.

    Titles, descriptions and headings carry the weight; the whole page text
    (without navigation, scripts or SVG) is matched and shown as a snippet,
    so a word deep in a report is still found.
    """
    entries = []
    site = site_title()
    # Every result is on this site, so its name after a dash in a title is noise.
    suffix = re.compile(r"\s+[—–-]\s+" + re.escape(site) + r"$") if site else None
    for page in sorted(DOCS.rglob("*.html")):
        rel = page.relative_to(DOCS).as_posix()
        if rel in {"search.html", "404.html"} or "site_libs" in page.parts:
            continue
        source = page.read_text(encoding="utf-8")
        title = re.search(r"<title>(.*?)</title>", source, re.S)
        description = re.search(r'<meta name="description" content="([^"]*)"', source)
        main = re.search(r'<main id="main">(.*?)</main>', source, re.S)
        body_source = main.group(1) if main else source
        # A template is inert: its text is not on the page until a script puts it there.
        body_source = without_templates(body_source)
        headings = " ".join(plain_text(h) for h in re.findall(r"<h[23][^>]*>(.*?)</h[23]>", body_source, re.S))
        entries.append({
            "u": rel,
            "t": (suffix.sub("", plain_text(title.group(1))) if suffix else plain_text(title.group(1))) if title else rel,
            "d": plain_text(description.group(1)) if description else "",
            "h": headings[:400],
            "b": search_body(body_source),
        })
    (DOCS / "search-index.json").write_text(
        json.dumps(entries, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")



def harden_shape(match):
    """Add fill/stroke defaults to one diagram shape that carries a d-* class.

    Shapes without a d-* class (such as the arrowhead inside <marker>) and
    attributes already present are left alone.
    """
    tag, attrs, close = match.group(1), match.group(2) or "", match.group(3)
    if not re.search(r'\sclass="[^"]*\bd-', attrs):
        return match.group(0)
    extra = ""
    if not re.search(r"\sfill=", attrs):
        extra += ' fill="none"'
    if not re.search(r"\sstroke=", attrs):
        extra += ' stroke="currentColor"'
    return f"<{tag}{attrs}{extra}{close}>" if extra else match.group(0)


def harden_diagrams(text):
    """Apply harden_shape to every shape inside each <figure class="diagram">."""
    return DIAGRAM.sub(lambda figure: SVG_SHAPE.sub(harden_shape, figure.group(0)), text)


def harden_diagram_pages():
    """Apply harden_diagrams to every rendered page."""
    for page in DOCS.rglob("*.html"):
        text = page.read_text(encoding="utf-8")
        fixed = harden_diagrams(text)
        if fixed != text:
            page.write_text(fixed, encoding="utf-8")


FOOTNOTES = re.compile(r'<section id="footnotes"[^>]*>.*?</section>\s*?', re.S)


def seat_footnotes(text):
    """Move an end-of-document footnotes section inside <main>.

    Pandoc writes footnotes at the end of the template, after the body: top-level
    content no landmark covers, which axe reports on every page view. Following a
    citation back and forth must stay inside the article.
    """
    section = FOOTNOTES.search(text)
    if not section:
        return text
    end_of_main = "</main>"
    if section.start() > text.find(end_of_main) > -1:
        text = text[:section.start()] + text[section.end():]
        text = text.replace(end_of_main, section.group(0) + end_of_main, 1)
    return text


def seat_footnote_pages():
    """Apply seat_footnotes to every rendered page."""
    for page in DOCS.rglob("*.html"):
        text = page.read_text(encoding="utf-8")
        fixed = seat_footnotes(text)
        if fixed != text:
            page.write_text(fixed, encoding="utf-8")


RASTER_FIGURE = re.compile(r'(?<!title="Open full size">)<img\b(?=[^>]*\bclass="(?:[^"]*\s)?fig(?:\s[^"]*)?")[^>]*\bsrc="([^"]+\.(?:jpe?g|png))"[^>]*>')


def link_raster_figures(text):
    """Wrap each screenshot or raster figure in a link to its full-size file.

    A desktop-app screenshot shown a phone-column wide is too small to read. The
    link opens the image itself, where a reader can zoom. Vector figures stay as
    they are: they are sharp at any size.
    """
    return RASTER_FIGURE.sub(
        lambda m: f'<a class="fig-zoom" href="{m.group(1)}" title="Open full size">{m.group(0)}</a>', text)


def link_raster_figure_pages():
    """Apply link_raster_figures to every rendered page."""
    for page in DOCS.rglob("*.html"):
        text = page.read_text(encoding="utf-8")
        fixed = link_raster_figures(text)
        if fixed != text:
            page.write_text(fixed, encoding="utf-8")


SPRITE = re.compile(r'(<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">)(.*?)(</svg>)', re.S)
SYMBOL = re.compile(r'<symbol id="([\w-]+)".*?</symbol>', re.S)


def prune_sprite(text):
    """Keep only the icons a page uses in its inline sprite.

    site.lua writes the whole icon set into every page; a page uses a few of them.
    Unused symbols are pure weight, so each page keeps the ones it references.
    """
    match = SPRITE.search(text)
    if not match:
        return text
    rest = text[:match.start()] + text[match.end():]
    used = set(re.findall(r'href="#([\w-]+)"', rest))
    kept = SYMBOL.sub(lambda symbol: symbol.group(0) if symbol.group(1) in used else "", match.group(2))
    return text[:match.start(2)] + kept + text[match.end(2):]


EMPTY_HIGHLIGHT = re.compile(r"\ndiv\.sourceCode\n  \{   \}\n")


def drop_empty_highlight_rule(text):
    """Remove Pandoc's empty div.sourceCode block from a rendered page."""
    return EMPTY_HIGHLIGHT.sub("\n", text)


def drop_empty_highlight_pages():
    """Apply drop_empty_highlight_rule to every rendered page."""
    for page in DOCS.rglob("*.html"):
        text = page.read_text(encoding="utf-8")
        fixed = drop_empty_highlight_rule(text)
        if fixed != text:
            page.write_text(fixed, encoding="utf-8")


TOOLTIP_ASSET = re.compile(
    r'[ \t]*<(?:script src="[^"]*site_libs/quarto-html/(?:popper\.min|tippy\.umd\.min)\.js"></script>'
    r'|link href="[^"]*site_libs/quarto-html/(?:tippy|light-border)\.css" rel="stylesheet">)\n?')


# Quarto's after-body script: the only place the pruning below edits code, so a lookalike in a
# page's own script can never start a match or let one run across the HTML between two scripts.
AFTER_BODY = re.compile(r'(<script id="quarto-html-after-body"[^>]*>)(.*?)(</script>)', re.S)

# Comments and raw-text elements, whose contents are text rather than markup: a script string or a
# textarea sample can spell out a tag without being one.
RAW_TEXT = re.compile(r"<!--.*?-->|<(script|style|textarea|title)\b[^>]*>.*?</\1\s*>", re.S | re.I)


def element(text, pattern):
    """The first match of pattern that is a real element, not text inside a comment or raw-text element."""
    for raw in RAW_TEXT.finditer(text):
        match = pattern.match(text, raw.start())
        if match:
            return match
    return None


TEMPLATE_TAG = re.compile(r"<(/?)template\b[^>]*>", re.I)


def without_templates(fragment):
    """Drop <template> elements, nested ones included, reading tags only outside raw text."""
    kept, depth, start, at = [], 0, 0, 0
    tokens = re.compile(RAW_TEXT.pattern + "|" + TEMPLATE_TAG.pattern, re.S | re.I)
    for token in tokens.finditer(fragment):
        tag = TEMPLATE_TAG.fullmatch(token.group())
        if not tag:
            continue
        if not tag.group(1):
            if depth == 0:
                kept.append(fragment[start:token.start()])
            depth += 1
        elif depth:
            depth -= 1
            if depth == 0:
                start = token.end()
    if depth == 0:
        kept.append(fragment[start:])
    return "".join(kept)


def edit_after_body(text, edit):
    """Apply edit to the body of Quarto's after-body script; the rest of the page is untouched."""
    match = element(text, AFTER_BODY)
    if not match:
        return text
    return text[:match.start(2)] + edit(match.group(2)) + text[match.end(2):]


# Quarto's after-body script defines tippyHover even when nothing calls it; it goes with the library.
TOOLTIP_HELPER = re.compile(
    r"[ \t]*function tippyHover\(el, contentFn, onTriggerFn, onUntriggerFn\) \{\n.*?"
    r"window\.tippy\(el, config\); ?\n[ \t]*\}\n", re.S)

# Any remaining mention of tippy( or tippyHover(, with or without space before the bracket.
TIPPY_CALL = re.compile(r"\btippy(?:Hover)?\s*\(")


def drop_unused_tooltips(text):
    """Remove Quarto's tooltip library (Popper, Tippy and their CSS) from a page that never uses it.

    Footnote, cross-reference and citation hovers are off, so Quarto's after-body script only
    defines tippyHover. With that helper taken out of the after-body script, any call left
    anywhere on the page (page code calling window.tippy(el, config) included) keeps the library.
    """
    without_helper = edit_after_body(text, lambda body: TOOLTIP_HELPER.sub("", body, count=1))
    if TIPPY_CALL.search(without_helper):
        return text
    return TOOLTIP_ASSET.sub("", without_helper)


TABS_ASSET = re.compile(r'[ \t]*<script src="[^"]*site_libs/quarto-html/tabby\.min\.js"></script>\n?')


# The after-body script opens with a loop that starts Tabby on every tabset; with none it runs zero times.
TABS_SETUP = re.compile(
    r'[ \t]*const tabsets = +window\.document\.querySelectorAll\("\.panel-tabset-tabby"\)\n'
    r"[ \t]*tabsets\.forEach\(function\(tabset\) \{\n[ \t]*const tabby = new Tabby\('#' \+ tabset\.id\);\n"
    r"[ \t]*\}\);\n")


def drop_unused_tabs(text):
    """Remove Quarto's tabset library and its setup loop from a page with no tabset."""
    if "panel-tabset" in text.replace('".panel-tabset-tabby"', ""):
        return text
    return edit_after_body(TABS_ASSET.sub("", text), lambda body: TABS_SETUP.sub("", body, count=1))


HIGHLIGHT_ASSET = re.compile(
    r'[ \t]*<link href="[^"]*site_libs/quarto-html/quarto-syntax-highlighting-[0-9a-f]+\.css" rel="stylesheet" '
    r'id="quarto-text-highlighting-styles">\n?')


def drop_unused_highlighting(text):
    """Remove the syntax-highlighting stylesheet from a page with no highlighted code block."""
    if 'class="sourceCode' in text:
        return text
    return HIGHLIGHT_ASSET.sub("", text)


# Quarto's after-body script ends with the code-annotation handler (line highlight, resize
# throttle, click handler on each annotation term). It runs from "let selectedAnnoteEl;" to the
# close of the click-handler loop, just before the DOMContentLoaded callback closes at the end
# of the script body.
ANNOTATION_HANDLER = re.compile(
    r"[ \t]*let selectedAnnoteEl;\n.*?for \(const annoteDlNode of annoteDls\) \{\n.*?\n[ \t]*\}\n"
    r"(?=[ \t]*\}\);\n[ \t]*\Z)", re.S)


def drop_unused_annotations(text):
    """Remove Quarto's code-annotation handler from a page with no annotated code.

    An annotated cell renders <dt data-target-cell="...">; the handler itself only reads the
    attribute, so its text never contains 'data-target-cell="'.
    """
    if 'data-target-cell="' in text:
        return text
    return edit_after_body(text, lambda body: ANNOTATION_HANDLER.sub("", body, count=1))


# Quarto's after-body script restores link.href from data-original-href on external links, undoing
# quarto-nav.js. With quarto-nav.js absent nothing sets that attribute, so the loop changes nothing.
EXTERNAL_LINK_RESTORE = re.compile(
    r"[ \t]*var localhostRegex = .*?link\.href = link\.dataset\.originalHref;\n"
    r"[ \t]*\}\n[ \t]*\}\n[ \t]*\}\n", re.S)


# The attribute in markup in any case or quoting (data-original-href="x", DATA-ORIGINAL-HREF=x).
ORIGINAL_HREF = re.compile(r"\bdata-original-href\s*=", re.I)


def drop_inert_link_restore(text):
    """Remove the external-link href restore from a page that loads no quarto-nav.js.

    Only quarto-nav.js writes data-original-href; without it (and with no such attribute in the
    markup) the loop over every link never changes one.
    """
    if "quarto-nav.js" in text.replace("done by quarto-nav.js", "") or ORIGINAL_HREF.search(text):
        return text
    return edit_after_body(text, lambda body: EXTERNAL_LINK_RESTORE.sub("", body, count=1))


PANDOC_STYLE = re.compile(r"<style>\s*/\* Default styles provided by pandoc\..*?</style>", re.S)


def clean_quarto_whitespace(text):
    """Trim generated boilerplate only. Authored samples can depend on trailing spaces."""
    def trim(block):
        return re.sub(r"[ \t]+(?=\n)", "", block)

    match = element(text, PANDOC_STYLE)
    if match:
        text = text[:match.start()] + trim(match.group()) + text[match.end():]
    return edit_after_body(text, trim)


COPY_ASSET = re.compile(r'<script (?=src="[^"]*site_libs/clipboard/clipboard\.min\.js"></script>)[^>]*></script>\n?')
COPY_BUTTON = re.compile(r"""<button\b[^>]*\bcode-copy-button\b""")

# The after-body script's copy code, from its first helper to the handler of the source-code window.
COPY_SETUP = re.compile(r"[ \t]*const isCodeAnnotation = .*?clipboardModal\.on\('success', onCopySuccess\);\n[ \t]*\}\n", re.S)
EMPTY_AFTER_BODY = re.compile(
    r'<script id="quarto-html-after-body"[^>]*>\s*window\.document\.addEventListener\("DOMContentLoaded", '
    r"function \(event\) \{\s*\}\);\s*</script>\n?")


def drop_unused_copy(text):
    """Remove Quarto's copy-to-clipboard library and its setup from a page with no code to copy.

    Where there is a button, the library is deferred: it runs before the DOMContentLoaded that sets it up, and no longer
    holds up the first paint. A page that names the library anywhere else may need it at once, and is left as it is.
    """
    without = edit_after_body(text, lambda body: COPY_SETUP.sub("", body, count=1))
    if "ClipboardJS" in without:
        return text
    if COPY_BUTTON.search(text):
        library = element(text, COPY_ASSET)
        return text[:library.start()] + "<script defer " + text[library.start() + len("<script "):] if library else text
    for unused in (COPY_ASSET, EMPTY_AFTER_BODY):
        match = element(without, unused)
        if match:
            without = without[:match.start()].rstrip(" \t") + without[match.end():]
    return without


def drop_unused_tooltip_pages():
    """Drop the tooltip, tabset, highlighting, annotation, link-restore and copy code a page does not use."""
    for page in DOCS.rglob("*.html"):
        text = page.read_text(encoding="utf-8")
        fixed = drop_unused_highlighting(drop_unused_tabs(drop_unused_tooltips(text)))
        fixed = drop_unused_copy(drop_inert_link_restore(drop_unused_annotations(fixed)))
        fixed = clean_quarto_whitespace(fixed)
        if fixed != text:
            page.write_text(fixed, encoding="utf-8")


def prune_sprite_pages():
    """Apply prune_sprite to every rendered page."""
    for page in DOCS.rglob("*.html"):
        text = page.read_text(encoding="utf-8")
        fixed = prune_sprite(text)
        if fixed != text:
            page.write_text(fixed, encoding="utf-8")


# Browser translators (Chrome, Edge, Safari, Google Translate) skip any element
# marked translate="no". These names stay as written in every language.
PROTECTED_NAMES = (
    "Jack J. Burleson", "AeroGlobe", "Digital-Mailroom", "MORNINGSTAR", "Mailroom Reloaded",
    "Mailroom-Corpus-EDA", "Mailroom-ML", "MapReduce-Reloaded", "Neuron Atlas",
    "Psychometric Digital Twin", "RVL-CDIP-Classifier", "Crypto Signal Research", "Claims Desk MCP", "LLM Island", "RVL-CDIP", "Telematics Risk Model", "Loss Ledger", "AI Build-out Ledger", "The Mandalay Bay",
    "Mandalay Bay", "Wave Laboratory",
    # Display titles of the five projects whose repositories use hyphenated names (the résumé keeps those).
    "Digital Mailroom", "Mailroom Corpus EDA", "Mailroom ML", "MapReduce Reloaded", "RVL-CDIP Classifier",
)
NAME = re.compile(r"(?<![\w-])(" + "|".join(re.escape(n) for n in sorted(PROTECTED_NAMES, key=len, reverse=True)) + r")(?![\w-])")
# Text inside these is not prose, or is already kept as written.
NAME_SKIP = {"script", "style", "svg", "code", "pre", "kbd", "samp", "title", "textarea", "template"}
TAG = re.compile(r"<(/?)([a-zA-Z][\w-]*)([^<>]*?)(/?)>")
VOID = SearchBodyParser.VOID
LITERAL = re.compile(r"<(code|pre|kbd|samp)(?=[\s>])(?![^>]*\stranslate=)")
FIGURE_SVG = re.compile(r'<figure class="(?:chart|diagram)(?=[\s"]).*?</figure>', re.S)
COPY_ICON = '<i class="bi"></i></button>'
COPY_LABELS = '<span class="cc-copy">Copy</span><span class="cc-done">Copied</span></button>'
ZOOM_LINK = re.compile(r'(<a class="fig-zoom"[^>]*><img\b[^>]*>)(</a>)')
CHART = re.compile(r'<figure class="chart(?=[\s"]).*?</figure>', re.S)
# The diagram's figure is role="img" named by its caption, so the hint is aria-hidden: it
# instructs sighted readers and would otherwise start every diagram's accessible name.
DIAGRAM_HINT = '<span class="scroll-hint" aria-hidden="true">Scroll sideways to see the whole diagram. </span>'
CHART_HINT = '<p class="scroll-hint">Scroll sideways to see the whole chart.</p>'


def protect_names(text):
    """Wrap each protected name in prose in <span translate="no">.

    Only text between tags changes; attributes, scripts, code and SVG are left
    alone, as is text already inside a translate="no" element.
    """
    out, skip, last = [], [], 0
    for tag in TAG.finditer(text):
        out.append(_wrap_names(text[last:tag.start()], skip))
        out.append(tag.group(0))
        last = tag.end()
        _track_skipped(tag, skip)
    out.append(_wrap_names(text[last:], skip))
    return "".join(out)


def _wrap_names(chunk, skip):
    """Wrap protected names in a run of text, unless it is inside a skipped element."""
    return chunk if skip else NAME.sub(r'<span translate="no">\1</span>', chunk)


def _track_skipped(tag, skip):
    """Update the stack of open elements whose text keeps its names as written.

    skip holds [name, depth] for the outermost skipped element; nested elements of the
    same name change its depth, and any other tag inside it is ignored.
    """
    closing, name, attrs, self_closing = tag.group(1), tag.group(2).lower(), tag.group(3), tag.group(4)
    if self_closing or name in VOID:
        return
    if skip:
        if name == skip[-1][0]:
            skip[-1][1] += -1 if closing else 1
            if skip[-1][1] == 0:
                skip.pop()
    elif not closing and (name in NAME_SKIP or re.search(r'\stranslate="no"', attrs)):
        skip.append([name, 1])


def prepare_translation(text):
    """Make a rendered page translate cleanly in a browser translator.

    Code and other literal text, and the drawn text in charts and diagrams, are
    marked translate="no": a translator would garble commands, and it replaces
    SVG text line by line, so a phrase split over two lines comes back as two
    fragments that overflow their box. Each chart's data table and each
    diagram's caption carry the same information as translatable prose.
    Project names and the author's name stay as written. Labels the stylesheet
    used to write with `content:` become real text, because translators never
    see generated content; styles.css decides where each one shows.
    """
    body = text.find("<body")
    if body < 0:
        return text
    head, rest = text[:body], text[body:]
    rest = LITERAL.sub(r'<\1 translate="no"', rest)
    rest = FIGURE_SVG.sub(lambda f: re.sub(r"<svg(?=[\s>])(?![^>]*\stranslate=)", '<svg translate="no"', f.group(0)), rest)
    rest = rest.replace(COPY_ICON, COPY_LABELS)
    rest = ZOOM_LINK.sub(r'\1<span class="zoom-hint">Tap to open full size</span>\2', rest)
    # A compact diagram fits its column on every screen, so it has nothing to scroll to.
    rest = DIAGRAM.sub(lambda f: f.group(0) if DIAGRAM_HINT in f.group(0) or "diagram-compact" in f.group(0).split(">", 1)[0]
                       else re.sub(r"(<figcaption[^>]*>)", lambda c: c.group(1) + DIAGRAM_HINT, f.group(0), count=1), rest)
    rest = CHART.sub(lambda f: f.group(0) if CHART_HINT in f.group(0)
                     else f.group(0)[:-len("</figure>")] + CHART_HINT + "</figure>", rest)
    return head + protect_names(rest)


def prepare_translation_pages():
    """Apply prepare_translation to every rendered page."""
    for page in DOCS.rglob("*.html"):
        if "site_libs" in page.parts:
            continue
        text = page.read_text(encoding="utf-8")
        fixed = prepare_translation(text)
        if fixed != text:
            page.write_text(fixed, encoding="utf-8")


def main():
    """Prepare docs for GitHub Pages, remove the search index, and publish the PDF."""
    DOCS.mkdir(exist_ok=True)
    (DOCS / ".nojekyll").touch()
    (DOCS / "search.json").unlink(missing_ok=True)
    dedupe_titles()
    add_og_url_pages()
    harden_diagram_pages()
    seat_footnote_pages()
    link_raster_figure_pages()
    prune_sprite_pages()
    drop_empty_highlight_pages()
    drop_unused_tooltip_pages()
    prepare_translation_pages()
    shrink_published_assets()
    stamp_museum_modules()
    stamp_museum_modules("assets/projects")
    cache_bust_pages()
    build_search_index()
    publish_pdf()


if __name__ == "__main__":
    main()
