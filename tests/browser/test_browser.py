"""Opt-in, real-browser checks of the rendered site; serves it under a subpath.

pip install playwright pytest pypdf && playwright install chromium firefox webkit
RUN_BROWSER_TESTS=1 python -m pytest -q tests/browser/test_browser.py
"""

from contextlib import suppress
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import base64
import gzip
import itertools
import json
import math
import os
from pathlib import Path
import re
import runpy
import subprocess
import sys
import time
from threading import Event, Thread
from urllib.parse import urlsplit

import pytest

if os.environ.get("RUN_BROWSER_TESTS") != "1":
    pytest.skip("Set RUN_BROWSER_TESTS=1 to run Chromium checks", allow_module_level=True)

from playwright.sync_api import Error as PlaywrightError, TimeoutError as PlaywrightTimeout, expect, sync_playwright
import museum_chaos
from museum_chaos import ROOM_OPENS

ROOT = Path(__file__).resolve().parents[2]
PAGES = sorted(path.relative_to(ROOT / "docs").as_posix()
               for path in (ROOT / "docs").rglob("*.html") if "site_libs" not in path.parts)


# A visitor who saves data: the front of the museum stays a picture, and no 3D is fetched until they ask for it.
_SAVING = "Object.defineProperty(navigator, 'connection', { value: { saveData: true } })"

# The hall's own picture. The 3D view may already wait behind it, hidden, and the map and the compass are canvases too.
_DIAL = "canvas[role=img]:not(.walk-view)"


def _into_the_hall(page):
    """Open the museum, which begins before its own front, and go in. A second press goes in at once."""
    page.locator(".museum-entry").click()
    _through_the_doors(page)


def _through_the_doors(page):
    dialog = page.locator(".rotunda")
    enter = dialog.get_by_role("button", name="Enter the museum")
    expect(enter).to_be_enabled()
    # The controls fade for a visitor who does nothing, as one seems to on a slow machine. A hand on the mouse brings them back.
    for x in (200, 210):
        page.mouse.move(x, 300)
    expect(dialog).not_to_have_class(re.compile(r"\bobserving\b"))
    enter.click()
    for _ in range(3):
        # The first press may already be taking the visitor in, and the button goes with it.
        if not dialog.evaluate("""async d => {
            for (let i = 0; i < 20 && d.classList.contains('outside'); i++) await new Promise(go => setTimeout(go, 50));
            return d.classList.contains('outside');
        }"""):
            break
        dialog.locator(".enter-room").evaluate("button => button.click()")
    expect(dialog).not_to_have_class(re.compile(r"\boutside\b"))


@pytest.fixture(scope="module")
def playwright():
    with sync_playwright() as instance:
        yield instance


# The bundled Chromium on macOS can use Metal. The headless shell uses SwiftShader,
# which competes for CPU with every other worker during the museum tests.
CHROMIUM_CHANNEL = "chromium" if sys.platform == "darwin" and not os.getenv("PORTFOLIO_HEADLESS_SHELL") else None


@pytest.fixture(scope="module")
def engines(playwright):
    """One browser per engine per test worker, launched on first use. Tests open their own
    context, so they stay isolated without paying a browser launch each."""
    launched = {}

    def get(name):
        if name not in launched:
            launched[name] = getattr(playwright, name).launch(channel=CHROMIUM_CHANNEL if name == "chromium" else None)
        return launched[name]

    yield get
    for browser in launched.values():
        browser.close()


@pytest.fixture(scope="module")
def site(engines):
    class QuietHandler(SimpleHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def translate_path(self, path):
            # GitHub Pages serves docs/ at /resume/; 404.html links there absolutely
            # because it is shown at whatever depth the missing address had.
            if path.startswith("/resume/"):
                path = "/docs/" + path[len("/resume/"):]
            return super().translate_path(path)

    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=ROOT))
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    browser = engines("chromium")
    yield browser, f"http://127.0.0.1:{server.server_port}/docs/"
    server.shutdown()
    server.server_close()
    thread.join()


@pytest.mark.parametrize("width", [375, 1280])
@pytest.mark.parametrize("theme", ["light", "dark"])
def test_about_signoff_fits_and_follows_site_theme(site, width, theme):
    browser, base = site
    context = browser.new_context(viewport={"width": width, "height": 900},
                                  color_scheme=theme, reduced_motion="reduce")
    page = context.new_page()
    try:
        page.goto(base + "about.html")
        signoff = page.locator(".page > .about-signoff:last-child")
        signature = signoff.get_by_role("img", name="Signature of Jack J. Burleson")
        expect(signature).to_be_visible()
        reach_out = signoff.get_by_role("link", name="reach out", exact=True)
        expect(reach_out).to_have_attribute("href", "mailto:jackjburleson@proton.me")
        reach_out.focus()
        expect(reach_out).to_be_focused()
        assert signature.bounding_box()["width"] <= signoff.bounding_box()["width"]
        name_path = signature.locator("path").first
        initial_fill = name_path.evaluate("(path) => getComputedStyle(path).fill")
        opposite = "dark" if theme == "light" else "light"
        page.get_by_role("button", name=f"Switch to {opposite} theme").click()
        expect(page.locator("html")).to_have_attribute("data-theme", opposite)
        expect(name_path).not_to_have_css("fill", initial_fill)
    finally:
        context.close()


@pytest.mark.parametrize("path,figure,original", [
    ("about.html", ".about-portrait", "graduation-portrait.jpg"), ("about.html", ".signoff-photo", "graduation-smile.jpg"),
    ("index.html", ".hero-photo", "graduation-capitol.jpg"), ("research.html", ".lead-photo", "graduation-whiteboard.jpg"),
    ("research.html", ".poster-photo", "mpa-poster-2025.jpg")])
@pytest.mark.parametrize("width,density", [(375, 1), (375, 2), (390, 3), (412, 2.625), (430, 3), (600, 2), (768, 1.6), (768, 2), (1024, 2),
                                           (1139, 1), (1280, 1), (1280, 1.25), (1280, 1.5), (1280, 2), (1280, 3)])
def test_photographs_are_sharp_and_no_larger_than_the_screen_needs(site, path, figure, original, width, density):
    """The owner wants full quality and quick loading: every screen gets the smallest copy with at least one image pixel per
    screen pixel, counting what a trimmed frame hides, and a link to the original."""
    browser, base = site
    context = browser.new_context(viewport={"width": width, "height": 900}, device_scale_factor=density, reduced_motion="reduce")
    page = context.new_page()
    try:
        page.goto(base + path)
        photo = page.locator(f"{figure} img")
        photo.scroll_into_view_if_needed()
        page.wait_for_function("(img) => img.complete && img.naturalWidth > 0", arg=photo.element_handle())
        file, drawn, declared = photo.evaluate("""(img) => { const box = img.getBoundingClientRect();
            return [img.currentSrc.split('/').pop(), Math.max(box.width, box.height * img.getAttribute('width') / img.getAttribute('height')), img.naturalWidth]; }""")
        chosen = int(re.fullmatch(r".+-(\d+)w\.avif", file)[1])
        # With a srcset, naturalWidth is the width the page declares in sizes. A wrong one fetches the wrong copy.
        assert abs(declared - drawn) <= 2, (file, drawn, declared)
        offered = [int(w) for w in re.findall(r" (\d+)w", page.locator(f"{figure} source").get_attribute("srcset"))]
        assert chosen == min((w for w in offered if w >= (drawn - 1) * density), default=max(offered)), (file, drawn, offered)
        assert chosen >= (drawn - 1) * density, (file, drawn, offered)
        assert page.locator(f"{figure} a").get_attribute("href").endswith(original) and photo.get_attribute("src").endswith(original)
    finally:
        context.close()


@pytest.mark.parametrize("width", [320, 375, 640, 641, 720, 721, 768, 959, 960, 1024, 1139, 1140, 1199, 1200, 1280, 1920])
def test_photographs_line_up_with_the_page_and_never_cover_text(site, width):
    """Each photo is clear of every line of text and shares an edge with what is under it. On a phone, words come first."""
    browser, base = site
    context = browser.new_context(viewport={"width": width, "height": 900}, reduced_motion="reduce")
    page = context.new_page()
    try:
        for path, figures in (("index.html", [".hero-photo"]), ("about.html", [".about-portrait", ".signoff-photo"]),
                              ("research.html", [".lead-photo", ".poster-photo"])):
            page.goto(base + path)
            seen = page.evaluate("""(figures) => {
              const hit = [], lines = [], range = document.createRange();
              const walker = document.createTreeWalker(document.querySelector('.page'), NodeFilter.SHOW_TEXT);
              while (walker.nextNode()) {
                if (walker.currentNode.parentElement.closest('script, style, svg, .print-only')) continue;
                range.selectNodeContents(walker.currentNode);
                for (const r of range.getClientRects()) if (r.width > 1) lines.push([r, walker.currentNode.data.trim().slice(0, 40)]);
              }
              const box = (selector) => { const b = document.querySelector(selector)?.getBoundingClientRect(); return b && { left: b.left, right: b.right, top: b.top, bottom: b.bottom }; };
              for (const name of figures) {
                const b = box(name + ' img');
                for (const [r, text] of lines) if (r.left < b.right && r.right > b.left && r.top < b.bottom - 1 && r.bottom > b.top + 1) hit.push([name, text]);
              }
              return { hit, photos: figures.map((name) => box(name + ' img')), role: box('.role'), contact: box('.contact'), list: box('.field-index'),
                first: box('.page > p, .with-photo > p'), chart: box('.figure-stack > :last-child'), frame: box('.site-header'),
                sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth };
            }""", figures)
            assert seen["hit"] == [] and seen["sideways"] <= 0, seen
            assert all(photo["left"] >= 0 and photo["right"] <= width for photo in seen["photos"]), seen
            photo = seen["photos"][0]
            if path == "index.html":
                assert abs(photo["right"] - seen["list"]["right"]) <= 1, seen
                if width >= 1026:
                    assert abs(photo["left"] - seen["list"]["left"]) <= 1, seen
                if width >= 960:
                    assert photo["left"] > seen["role"]["right"] and seen["role"]["bottom"] - seen["role"]["top"] < 40, seen
                else:
                    assert photo["top"] >= seen["contact"]["bottom"], seen
            elif width <= 640:
                assert photo["top"] >= seen["first"]["bottom"], seen
            if path == "research.html" and not 721 <= width <= 1139:
                assert abs(seen["photos"][1]["left"] - seen["chart"]["left"]) <= 1 and abs(seen["photos"][1]["right"] - seen["chart"]["right"]) <= 1, seen
            if path == "research.html" and width >= 1140:
                assert abs(photo["left"] - seen["chart"]["left"]) <= 1 and abs(photo["right"] - seen["chart"]["right"]) <= 1, seen
    finally:
        context.close()


VIEWED = """() => { const viewer = document.querySelector('.viewer'), img = viewer?.querySelector('img'), box = img?.getBoundingClientRect();
  return img && { open: viewer.open, file: img.src.split('/').pop(), ratio: box.width / box.height, own: img.getAttribute('style').match(/--ratio: ?([\\d.]+)/)[1],
    inside: box.left >= 0 && box.top >= 0 && box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1, moving: img.getAnimations().length,
    count: viewer.querySelector('.viewer-bar span').textContent, copy: img.currentSrc, wide: box.width }; }"""


@pytest.mark.parametrize("engine", ["chromium", "firefox", "webkit"])
@pytest.mark.parametrize("width,height", [(375, 667), (1280, 800), (844, 390)])
def test_the_photo_viewer_shows_each_photo_whole_and_puts_it_back(site, engines, engine, width, height):
    """A photo opens over the page, uncropped and inside the window. The arrows walk the set, Escape closes, and focus,
    scroll position and the photo's place on the page are as they were."""
    _, base = site
    context = engines(engine).new_context(viewport={"width": width, "height": height}, device_scale_factor=2)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(base + "about.html")
        more = page.get_by_role("button", name="See all 7 photos")
        link = page.locator(".about-portrait a.photo")
        link.scroll_into_view_if_needed()
        link.focus()
        before = page.evaluate("scrollY")
        page.keyboard.press("Enter")
        names = []
        for turn in range(7):
            page.wait_for_function("(n) => document.querySelector('.viewer .viewer-bar span')?.textContent === n", arg=f"{turn + 1} of 7")
            page.wait_for_function("() => { const img = document.querySelector('.viewer img'); return img.complete && img.naturalWidth && !img.getAnimations().length; }")
            seen = page.evaluate(VIEWED)
            assert seen["open"] and seen["inside"] and abs(seen["ratio"] - float(seen["own"])) < .02, seen
            names.append(seen["file"])
            page.keyboard.press("ArrowRight")
        assert len(set(names)) == 7 and names[0] == "graduation-portrait.jpg", names
        page.wait_for_function("() => document.querySelector('.viewer .viewer-bar span').textContent === '1 of 7'")
        assert link.locator("img").evaluate("(img) => getComputedStyle(img).visibility") == "hidden"
        page.keyboard.press("Escape")
        page.wait_for_function("() => !document.querySelector('.viewer').open")
        assert link.locator("img").evaluate("(img) => getComputedStyle(img).visibility") == "visible"
        assert link.evaluate("(a) => a === document.activeElement") and abs(page.evaluate("scrollY") - before) <= 1  # WebKit rounds
        assert page.evaluate("document.documentElement.style.overflow") == ""
        more.click()
        page.get_by_role("button", name="Next photo").click()
        page.wait_for_function("() => document.querySelector('.viewer .viewer-bar span').textContent === '2 of 7'")
        # The backdrop fades while the photo travels back. It must not vanish at once.
        page.wait_for_function("() => document.querySelector('.viewer').getAnimations({ subtree: true }).every((a) => a.playState !== 'running')")
        fade = page.evaluate("""() => { const viewer = document.querySelector('.viewer'); viewer.querySelector('.viewer-close').click();
            const back = viewer.getAnimations({ subtree: true }).find((a) => a.effect.pseudoElement === '::before');
            back.pause(); back.currentTime = 40; const seen = +getComputedStyle(viewer, '::before').opacity; back.play(); return seen; }""")
        assert .1 < fade < .95, fade
        page.wait_for_function("() => !document.querySelector('.viewer').open")
        assert errors == []
    finally:
        context.close()


@pytest.mark.parametrize("width,height", [(320, 568), (375, 667)])
def test_viewer_keeps_large_text_clear_of_the_portrait(site, width, height):
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
    try:
        page.goto(base + "about.html")
        page.add_style_tag(content="html { font-size: 200% !important; }")
        page.get_by_role("button", name="See all 7 photos").click()
        page.locator(".viewer img").evaluate("img => img.decode()")
        gaps = page.locator(".viewer").evaluate("""async viewer => {
            await document.fonts.ready;
            const box = selector => viewer.querySelector(selector).getBoundingClientRect();
            const image = box("img"), caption = box("p"), bar = box(".viewer-bar");
            return [image.top - bar.bottom, caption.top - image.bottom, image.width, caption.height];
        }""")
        assert min(gaps) > 0, gaps
    finally:
        page.close()


@pytest.mark.parametrize("media", [{"forced_colors": "active"}, {"media": "print"}])
def test_research_arrows_keep_their_shaft_without_backgrounds(site, media):
    browser, base = site
    page = browser.new_page()
    try:
        page.emulate_media(**media)
        page.goto(base + "index.html")
        arrow = page.locator(".field-index a").first
        assert arrow.evaluate("""link => {
            const shaft = getComputedStyle(link, '::before'), tip = getComputedStyle(link, '::after');
            return shaft.content !== 'none' && shaft.borderTopWidth === '2px' && shaft.transform !== 'none'
                && tip.borderRightWidth === '2px' && tip.borderTopWidth === '2px';
        }""")
    finally:
        page.close()


def test_the_photo_viewer_is_still_for_a_reader_who_wants_no_motion_and_optional_without_script(site):
    browser, base = site
    context = browser.new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    page = context.new_page()
    try:
        page.goto(base + "index.html")
        page.locator(".hero-photo a").click()
        seen = page.evaluate(VIEWED)
        assert seen["open"] and seen["moving"] == 0 and seen["count"] == "", seen
        expect(page.get_by_role("button", name="Next photo")).to_have_count(0)
        page.keyboard.press("Escape")
        assert not page.evaluate("document.querySelector('.viewer').open")
    finally:
        context.close()
    context = browser.new_context(java_script_enabled=False)
    page = context.new_page()
    try:
        page.goto(base + "about.html")
        expect(page.get_by_text("See all 7 photos")).to_have_count(0)
        page.locator(".about-portrait a").click()
        expect(page).to_have_url(base + "assets/media/graduation-portrait.jpg")
    finally:
        context.close()


def test_the_photo_viewer_fetches_a_sharper_copy_when_the_photo_grows(site):
    """Turning a phone or pinching in makes the photo cover more pixels. It must not be stretched from the smaller copy."""
    browser, base = site
    context = browser.new_context(viewport={"width": 375, "height": 667}, has_touch=True, is_mobile=True)
    page = context.new_page()
    chosen = """(least) => { const img = document.querySelector('.viewer img');
        return img.complete && +img.currentSrc.match(/-(\\d+)w[.]avif$/)?.[1] >= least; }"""
    try:
        page.goto(base + "index.html")
        page.locator(".hero-photo a").tap()
        page.wait_for_function(chosen, arg=340)
        assert not page.evaluate(chosen, 700)
        page.set_viewport_size({"width": 844, "height": 600})
        page.wait_for_function(chosen, arg=page.evaluate("document.querySelector('.viewer img').offsetWidth"))
        context.new_cdp_session(page).send("Emulation.setPageScaleFactor", {"pageScaleFactor": 3})
        page.wait_for_function(chosen, arg=1600)
    finally:
        context.close()


def test_printing_with_the_photo_viewer_open_prints_the_page(site):
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    try:
        page.goto(base + "about.html")
        page.locator(".about-portrait a").click()
        page.wait_for_function("() => document.querySelector('.viewer')?.open")
        state = """() => [document.querySelector('.viewer').open, getComputedStyle(document.querySelector('.about-portrait img')).visibility,
            document.documentElement.style.overflow]"""
        assert page.evaluate(state) == [True, "hidden", "hidden"]
        page.evaluate("dispatchEvent(new Event('beforeprint'))")
        assert page.evaluate(state) == [False, "visible", ""]
    finally:
        page.close()


def test_printed_pages_drop_the_extra_photographs_and_their_columns(site):
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
    try:
        page.emulate_media(media="print")
        for path, gone in (("index.html", [".hero-photo"]), ("about.html", [".signoff-photo", ".photo-more"]), ("research.html", [".lead-photo"])):
            page.goto(base + path)
            for selector in gone:
                expect(page.locator(selector)).to_have_count(1)
                expect(page.locator(selector)).to_be_hidden()
            assert page.evaluate("[...document.querySelectorAll('.with-photo, .about-signoff')].every((box) => getComputedStyle(box).display === 'block')")
    finally:
        page.close()


def test_the_photo_viewer_turns_with_a_swipe_and_closes_on_the_backdrop(site):
    browser, base = site
    context = browser.new_context(viewport={"width": 375, "height": 667}, has_touch=True, is_mobile=True)
    page = context.new_page()
    try:
        page.goto(base + "about.html")
        page.locator(".about-portrait a").tap()
        page.wait_for_function("() => document.querySelector('.viewer')?.open")
        page.wait_for_timeout(450)
        touch = context.new_cdp_session(page)
        for start, end, count in ((300, 120, "2 of 7"), (120, 300, "1 of 7")):
            touch.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": start, "y": 330}]})
            for step in range(1, 7):
                touch.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": start + (end - start) * step / 6, "y": 330}]})
            touch.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            expect(page.locator(".viewer-bar span")).to_have_text(count)
        # Straight after a flick, a tap still counts: on a button, then on the backdrop.
        arrow = page.get_by_role("button", name="Next photo").bounding_box()
        page.touchscreen.tap(arrow["x"] + arrow["width"] / 2, arrow["y"] + arrow["height"] / 2)
        expect(page.locator(".viewer-bar span")).to_have_text("2 of 7", timeout=3000)
        page.touchscreen.tap(187, 610)
        page.wait_for_function("() => !document.querySelector('.viewer').open")
    finally:
        context.close()


@pytest.mark.parametrize("width", [375, 768, 1139, 1140, 1280, 1920])
def test_conference_photo_sits_above_the_lab_chart(site, width):
    """The poster photo and the chart share the right column on a wide screen, with the photo on top, beside the lab entry."""
    browser, base = site
    context = browser.new_context(viewport={"width": width, "height": 900}, reduced_motion="reduce")
    page = context.new_page()
    try:
        page.goto(base + "research.html")
        expect(page.locator(".poster-photo figcaption")).to_have_text("Chicago, IL • MPA Conference, 2025")
        photo = page.locator(".poster-photo").bounding_box()
        chart = page.locator(".figure-stack .diagram").bounding_box()
        entry = page.locator(".with-figure:has(.poster-photo) > div").first.bounding_box()
        assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
        if width >= 1140:
            assert photo["x"] >= entry["x"] + entry["width"] and abs(photo["y"] - entry["y"]) < 12
            assert abs(photo["x"] - chart["x"]) < 1
        else:
            assert photo["y"] >= entry["y"] + entry["height"]
        if 720 < width < 1140:
            assert chart["x"] >= photo["x"] + photo["width"]
        else:
            assert chart["y"] >= photo["y"] + photo["height"]
    finally:
        context.close()


@pytest.mark.parametrize("width", [375, 768, 1280])
@pytest.mark.parametrize("theme", ["light", "dark"])
def test_research_coursework_keeps_body_text_prominence(site, width, theme):
    """Qualifications are body copy, as readable as the degree paragraph."""
    browser, base = site
    context = browser.new_context(viewport={"width": width, "height": 900},
                                  color_scheme=theme, reduced_motion="reduce")
    page = context.new_page()
    try:
        page.goto(base + "research.html")
        styles = page.locator(".split > p").evaluate_all("""ps => ps.map(p => {
            const s = getComputedStyle(p);
            return {size: s.fontSize, color: s.color};
        })""")
        assert len(styles) == 2
        assert styles[1] == styles[0], "Coursework must remain as readable as the degree paragraph"
    finally:
        context.close()


@pytest.mark.parametrize("width", [320, 375, 768, 1280])
@pytest.mark.parametrize("theme", ["light", "dark"])
def test_every_page_layout_and_resources(site, width, theme):
    browser, base = site
    context = browser.new_context(viewport={"width": width, "height": 900},
                                  color_scheme=theme, reduced_motion="reduce")
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.on("requestfailed", lambda request: errors.append(request.url))
    page.on("response", lambda response: errors.append(f"{response.status}: {response.url}")
            if response.status >= 400 else None)
    try:
        assert len(PAGES) >= 28
        for path in PAGES:
            assert page.goto(base + path).ok, path
            page.evaluate("document.fonts.ready")
            expect(page.locator("main")).to_have_count(1)
            expect(page.get_by_role("heading", level=1)).to_have_count(1)
            # Standalone pages are outside the main navigation, so no nav item is current there. Writing sits in the
            # footer rather than the menu, so its pages mark the footer link instead.
            writing = path.startswith("writing/")
            expect(page.locator('.site-nav [aria-current="page"]')).to_have_count(0 if path in ("404.html", "emergence.html") or writing else 1)
            expect(page.locator('.site-footer [aria-current="page"]')).to_have_count(1 if writing else 0)
            picker = page.get_by_role("button", name="Browse by category")
            if picker.is_visible():
                picker.click()
                expect(page.locator(".project-jump a").first).to_be_visible()
            failures = page.evaluate("""() => {
              const failures = [];
              if (document.documentElement.scrollWidth > innerWidth + 1) failures.push('page overflow');
              for (const el of document.querySelectorAll('.nav-link, .theme-toggle, .project-jump a, .btn')) {
                if (el.getBoundingClientRect().height < 44) failures.push('small touch target: ' + el.textContent);
              }
              for (const card of document.querySelectorAll('.card')) {
                const paper = card.closest('.page');
                const right = paper.getBoundingClientRect().right - parseFloat(getComputedStyle(paper).paddingRight);
                if (card.getBoundingClientRect().right > right + 1) failures.push('card exceeds content padding');
              }
              for (const link of document.querySelectorAll('a[href^="#"]')) {
                const id = decodeURIComponent(link.getAttribute('href').slice(1));
                if (id && !document.getElementById(id)) failures.push('missing anchor: ' + id);
              }
              return failures;
            }""")
            assert not failures, (path, width, theme, failures)
            for image in page.locator("main img").all():
                image.scroll_into_view_if_needed()
                assert image.evaluate("img => img.decode().then(() => img.naturalWidth > 0)"), path
            assert not errors, (path, errors)
    finally:
        context.close()


def test_project_navigation_theme_and_keyboard(site):
    browser, base = site
    context = browser.new_context(viewport={"width": 375, "height": 812})
    page = context.new_page()
    try:
        page.goto(base)
        page.keyboard.press("Tab")
        expect(page.locator(".skip-link")).to_be_focused()
        page.keyboard.press("Enter")
        expect(page).to_have_url(base + "#main")
        page.get_by_role("link", name="View projects", exact=True).click()
        page.get_by_role("link", name="Neuron Atlas", exact=True).click()
        expect(page.get_by_role("heading", level=1)).to_have_text("Neuron Atlas")
        page.get_by_role("button", name="Switch to dark theme").click()
        page.reload()
        expect(page.locator("html")).to_have_attribute("data-theme", "dark")
        page.get_by_role("link", name="All projects", exact=True).click()
        page.get_by_role("button", name="Browse by category").click()
        # Jump without the smooth scroll: on a busy machine it was still running when the position was checked.
        page.emulate_media(reduced_motion="reduce")
        page.get_by_role("link", name="Document AI", exact=True).click()
        expect(page).to_have_url(base + "projects/index.html#document-intelligence")
        expect(page.locator("#document-intelligence")).to_be_in_viewport()
        for width in (375, 768, 1280):
            # Start each deep link in a new document. Resizing during the previous
            # smooth scroll can otherwise leave the browser targeting the old layout.
            page.goto("about:blank")
            page.set_viewport_size({"width": width, "height": 900})
            page.goto(base + "projects/index.html#document-intelligence")
            page.evaluate("document.fonts.ready")
            expect(page.locator("#document-intelligence")).to_be_in_viewport()
            page.wait_for_function("""() => {
              const top = document.getElementById('document-intelligence').getBoundingClientRect().top;
              window.stillFrames = top === window.lastTop ? window.stillFrames + 1 : 0;
              window.lastTop = top;
              return window.stillFrames >= 3;
            }""")
            assert page.evaluate("""() => {
              const header = document.querySelector('.site-header');
              const target = document.getElementById('document-intelligence').getBoundingClientRect();
              const inset = getComputedStyle(header).position === 'sticky' ? header.getBoundingClientRect().bottom : 0;
              return target.top >= inset && target.bottom <= innerHeight;
            }"""), width
        page.emulate_media(reduced_motion="no-preference")
        page.get_by_role("link", name="Side projects", exact=True).click()
        expect(page.locator("#wave-laboratory.card")).to_have_css("opacity", "1")
    finally:
        context.close()


def test_ecosystem_text_padding_and_code_font(site):
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    try:
        page.goto(base + "projects/")
        page.evaluate("document.fonts.ready")
        failures = page.evaluate("""() => {
          const failures = [];
          const nodes = document.querySelectorAll('.diagram-ecosystem [data-node]');
          if (nodes.length !== 5) failures.push('expected five labeled nodes');
          for (const node of nodes) {
            const box = node.querySelector('rect').getBBox();
            for (const text of node.querySelectorAll('text')) {
              const b = text.getBBox();
              if (b.x < box.x + 16 || b.x + b.width > box.x + box.width - 16 ||
                  b.y < box.y + 16 || b.y + b.height > box.y + box.height - 16)
                failures.push(node.dataset.node + ': insufficient padding for ' + text.textContent);
            }
          }
          for (const text of document.querySelectorAll('.diagram-ecosystem .d-code')) {
            if (!getComputedStyle(text).fontFamily.includes('JetBrains Mono')) failures.push('missing code font');
          }
          return failures;
        }""")
        assert not failures, failures
        page.set_viewport_size({"width": 375, "height": 812})
        diagram = page.locator(".diagram-ecosystem")
        # The visible scroll hint sits in the caption that names the drawing, but not in its name.
        expect(diagram.locator(".scroll-hint")).to_be_visible()
        expect(diagram).to_have_accessible_name(re.compile(r"^(?!Scroll sideways)\S"))
        diagram.focus()
        expect(diagram).to_be_focused()
        assert diagram.evaluate("el => el.scrollWidth > el.clientWidth")
        page.keyboard.press("End")
        page.keyboard.press("ArrowRight")
        page.wait_for_function("document.querySelector('.diagram-ecosystem').scrollLeft > 0")
    finally:
        page.close()


def diagram_pages():
    """Return built pages that carry an inline diagram."""
    return sorted(path.relative_to(ROOT / "docs").as_posix()
                  for path in (ROOT / "docs").rglob("*.html")
                  if 'class="diagram' in path.read_text(encoding="utf-8"))


def test_diagram_text_clears_arrows_and_box_borders(site):
    """Check every built diagram for text crossing an arrow or node border."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
    try:
        pages = diagram_pages()
        assert len(pages) >= 14, pages
        for path in pages:
            page.goto(base + path)
            page.evaluate("document.fonts.ready")
            failures = page.evaluate("""() => {
              const failures = [];
              const svg = document.querySelector('figure.diagram svg');
              if (!svg) return ['missing diagram svg'];
              const name = (text) => text.textContent.trim().replace(/\\s+/g, ' ');
              const texts = [...svg.querySelectorAll('text')].filter((text) => name(text));
              const boxes = [...svg.querySelectorAll('rect.d-box')];
              const points = [];
              for (const path of svg.querySelectorAll('path.d-arrow')) {
                const length = path.getTotalLength();
                for (let at = 0; at <= length; at += 2) points.push(path.getPointAtLength(at));
              }
              for (const text of texts) {
                const b = text.getBBox();
                if (b.width <= 0 || b.height <= 0) continue;
                for (const box of boxes) {
                  const x = +box.getAttribute('x'), y = +box.getAttribute('y');
                  const w = +box.getAttribute('width'), h = +box.getAttribute('height');
                  const inside = b.x >= x && b.x + b.width <= x + w && b.y >= y && b.y + b.height <= y + h;
                  const outside = b.x + b.width <= x || b.x >= x + w || b.y + b.height <= y || b.y >= y + h;
                  if (!inside && !outside) failures.push('text crosses a box border: ' + name(text));
                }
                const pad = 1.5;
                for (const p of points) {
                  if (p.x >= b.x - pad && p.x <= b.x + b.width + pad &&
                      p.y >= b.y - pad && p.y <= b.y + b.height + pad) {
                    failures.push('text touches an arrow: ' + name(text));
                    break;
                  }
                }
              }
              return failures;
            }""")
            assert not failures, (path, failures)
    finally:
        page.close()


@pytest.mark.parametrize("width", [320, 375, 768, 960, 1280])
def test_research_drawings_fit_their_column_and_stay_legible(site, width):
    """The three small drawings on Research never scroll, clip or cross their own lines, and stay readable on a phone."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 900}, reduced_motion="reduce")
    try:
        page.goto(base + "research.html")
        page.evaluate("document.fonts.ready")
        figures = page.locator("figure.diagram-compact")
        expect(figures).to_have_count(3)
        for figure in figures.all():
            expect(figure.locator(".scroll-hint")).to_have_count(0)
            faults = figure.evaluate("""(el, width) => {
                const faults = [], svg = el.querySelector('svg'), view = svg.viewBox.baseVal;
                if (el.scrollWidth > el.clientWidth + 1) faults.push('scrolls');
                const texts = [...svg.querySelectorAll('text')], box = t => t.getBBox();
                const size = parseFloat(getComputedStyle(svg).fontSize) * svg.getBoundingClientRect().width / view.width;
                if (size < (width >= 375 ? 14 : width < 720 ? 12 : 13)) faults.push('text ' + size.toFixed(1) + 'px');
                texts.forEach((text, i) => {
                    const a = box(text);
                    if (a.x < 0 || a.x + a.width > view.width || a.y + a.height > view.height) faults.push('clipped: ' + text.textContent);
                    for (const other of texts.slice(i + 1)) {
                        const b = box(other);
                        if (Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 0
                            && Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 0)
                            faults.push(text.textContent + ' / ' + other.textContent);
                    }
                    for (const rect of svg.querySelectorAll('rect.d-box, rect.d-accent')) {
                        const b = rect.getBBox();
                        const inside = a.x >= b.x && a.x + a.width <= b.x + b.width && a.y >= b.y && a.y + a.height <= b.y + b.height;
                        const outside = a.x + a.width <= b.x || a.x >= b.x + b.width || a.y + a.height <= b.y || a.y >= b.y + b.height;
                        if (!inside && !outside) faults.push('crosses a box: ' + text.textContent);
                    }
                });
                return faults;
            }""", width)
            assert faults == [], faults
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    finally:
        page.close()


def test_site_search_contents_list_and_pager(site):
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
    try:
        page.goto(base + "search.html")
        page.get_by_label("Search this site").fill("mailroom")
        expect(page.locator("#search-status")).to_contain_text('pages match')
        matches = int(page.locator("#search-status").inner_text().split()[0])
        assert matches > 10
        expect(page.locator("#search-results li")).to_have_count(matches)
        snippet = page.locator('#search-results a[href$="projects/digital-mailroom/appendix.html"] + span + p')
        expect(snippet).not_to_contain_text("Case study Case study")
        appendix = page.locator('#search-results a[href$="projects/digital-mailroom/appendix.html"]')
        expect(appendix.locator("..").locator(".result-type")).to_have_text("Appendix")
        report = page.locator('#search-results a[href$="projects/mailroom-ml/report.html"]')
        expect(report.locator("..").locator(".result-type")).to_have_text("Technical report")

        # Whole pages are indexed, not an opening excerpt: "outbound loads" is only deep in the résumé and on About.
        page.get_by_label("Search this site").fill("outbound loads")
        expect(page.locator('#search-results a[href$="resume.html"]')).to_be_visible()

        page.get_by_label("Search this site").fill("M9c")
        expect(page.locator("#search-results a").first).to_be_visible()
        case_study = page.locator('#search-results a[href$="projects/mailroom-ml.html"]')
        expect(case_study).to_have_count(1)
        expect(case_study.locator("..").locator(".result-type")).to_have_text("Case study")
        case_study.click()
        expect(page.get_by_role("heading", level=1)).to_have_text("Mailroom ML")

        page.goto(base + "search.html?q=corpus")
        expect(page.get_by_label("Search this site")).to_have_value("corpus")
        expect(page.locator("#search-results a").first).to_be_visible()

        page.goto(base + "search.html")
        page.get_by_label("Search this site").fill("zzzznothing")
        expect(page.locator("#search-status")).to_contain_text("No pages match")

        page.goto(base + "projects/mailroom-ml/report.html")
        toc = page.locator("nav.page-toc")
        expect(toc).to_be_visible()
        links = toc.get_by_role("link")
        assert links.count() >= 3
        target = links.nth(2).get_attribute("href")
        links.nth(2).click()
        expect(page).to_have_url(re.compile(re.escape(target) + "$"))
        assert page.evaluate("""(id) => {
          const heading = document.getElementById(id);
          const box = heading.getBoundingClientRect();
          return box.top >= 0 && box.top < innerHeight / 2;
        }""", target[1:])

        page.goto(base + "projects/mailroom-ml.html")
        page.locator(".project-pager a", has_text="Next project").click()
        expect(page.get_by_role("heading", level=1)).to_have_text("RVL-CDIP Classifier")
    finally:
        page.close()


def test_slash_opens_search_without_hijacking_typing(site):
    """Verify shortcut focus, modifier handling, typing, and responsive hints."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    try:
        page.goto(base + "index.html")
        link = page.get_by_role("link", name="Search", exact=True)
        expect(link).to_have_attribute("aria-keyshortcuts", "/")
        expect(link.locator(".key-hint")).to_have_text("/")
        expect(link.locator(".key-hint")).to_be_visible()

        # The hint inherits the hovered link's accent color in both themes.
        link.hover()
        assert link.locator('.key-hint').evaluate("el => getComputedStyle(el).color") == link.evaluate("el => getComputedStyle(el).color")

        # Browser/OS shortcuts must remain untouched.
        for modifiers in ({'ctrlKey': True}, {'altKey': True}, {'metaKey': True}):
            assert page.evaluate("""modifiers => document.dispatchEvent(new KeyboardEvent(
                'keydown', {key: '/', bubbles: true, cancelable: true, ...modifiers}))""", modifiers)
        assert page.url.endswith('index.html')

        page.keyboard.press("/")
        search = page.get_by_label("Search this site")
        expect(search).to_be_focused()
        page.keyboard.type("mailroom/")
        expect(search).to_have_value("mailroom/")
        assert page.url.endswith("index.html")

        # The field resolves the relative nav link from a nested page.
        page.goto(base + "projects/digital-mailroom.html")
        page.keyboard.press("/")
        expect(page.get_by_label("Search this site")).to_be_focused()
        page.keyboard.type("calibration")
        page.keyboard.press("Enter")
        expect(page).to_have_url(base + "search.html?q=calibration")
        expect(page.locator("#search-status")).to_contain_text("match “calibration”")

        # On the search page the shortcut focuses the page's own field.
        page.locator("h1").click()
        page.keyboard.press("/")
        expect(page.locator("#site-search-input")).to_be_focused()
        expect(page.get_by_label("Search this site")).to_have_count(1)

        # Model an AltGr slash from an international keyboard layout. Playwright's
        # US keyboard mapping cannot generate this OS-specific modifier state.
        page.goto(base + "index.html")
        page.evaluate("""() => {
            const event = new KeyboardEvent('keydown', {key: '/', ctrlKey: true,
                altKey: true, bubbles: true, cancelable: true});
            Object.defineProperty(event, 'getModifierState', {value: key => key === 'AltGraph'});
            document.dispatchEvent(event);
        }""")
        expect(page.get_by_label("Search this site")).to_be_focused()

        # The phone header hides the key cap but keeps the semantic shortcut.
        page.set_viewport_size({"width": 375, "height": 812})
        page.goto(base + "index.html")
        expect(page.get_by_role("link", name="Search", exact=True)).to_have_attribute("aria-keyshortcuts", "/")
        expect(page.locator(".nav-link .key-hint")).to_be_hidden()
    finally:
        page.close()


def test_search_before_index_load_and_after_failure(site):
    browser, base = site
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("""(() => {
      const originalFetch = window.fetch;
      window.fetch = (...args) => new Promise((resolve, reject) => {
        window.releaseIndex = () => resolve(originalFetch(...args));
        window.rejectIndex = () => reject(new Error('index unavailable'));
      });
    })()""")
    try:
        page.goto(base + "search.html")
        search = page.get_by_label("Search this site")
        expect(page.get_by_label("Page type", exact=True)).to_be_disabled()
        # Nothing is fetched until a search starts.
        assert page.evaluate("typeof window.releaseIndex") == "undefined"
        search.fill("M9c")
        search.press("Enter")
        assert not errors
        page.evaluate("window.releaseIndex()")
        expect(page.locator('#search-results a[href$="projects/mailroom-ml.html"]')).to_have_count(1)
        expect(page.get_by_label("Page type", exact=True)).to_be_enabled()

        page.goto(base + "search.html")
        # The index loads when a search starts, so focus the field before failing the request.
        search.focus()
        page.wait_for_function("typeof window.rejectIndex === 'function'")
        page.evaluate("window.rejectIndex()")
        expect(page.get_by_label("Page type", exact=True)).to_be_disabled()
        expect(page.locator("#search-status")).to_have_text("Search is unavailable right now.")
        search.fill("M9c")
        search.press("Escape")
        assert not errors
        expect(page.locator("#search-status")).to_have_text("Search is unavailable right now.")
    finally:
        page.close()


def test_report_charts_fit_a_phone_without_scrolling(site):
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
    try:
        page.goto(base + "projects/mailroom-ml/report.html")
        themed = page.locator("figure.chart")
        assert themed.count() >= 7, themed.count()
        for figure in themed.all():
            figure.scroll_into_view_if_needed()
            fit = figure.evaluate("""el => [el.scrollWidth <= el.clientWidth + 1, el.getBoundingClientRect().right <= innerWidth + 1,
              [...el.querySelectorAll('*')].every(c => c.getBoundingClientRect().right <= innerWidth + 1)]""")
            assert fit == [True, True, True], (figure.get_attribute("class"), fit)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    finally:
        page.close()


def test_report_charts_fit_print_from_mobile(site):
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812})
    try:
        page.goto(base + "projects/mailroom-ml/report.html")
        page.emulate_media(media="print")
        charts = page.locator(".chart-body")
        assert charts.count() >= 7
        for chart in charts.all():
            assert chart.evaluate("el => el.scrollWidth <= el.clientWidth + 1")
    finally:
        page.close()


@pytest.mark.parametrize("engine", ["firefox", "webkit"])
def test_mobile_report_charts_in_other_engines(site, engines, engine):
    _, base = site
    context = engines(engine).new_context(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(base + "projects/mailroom-ml/report.html")
        charts = page.locator(".chart-body")
        assert charts.count() >= 7
        for chart in charts.all():
            chart.scroll_into_view_if_needed()
            expect(chart.locator("svg.chart-narrow")).to_be_visible()
            assert chart.evaluate("el => el.scrollWidth <= el.clientWidth + 1")
        assert not errors
    finally:
        context.close()


@pytest.mark.parametrize("scheme,stored", [("light", None), ("dark", None), ("light", "dark"), ("dark", "light")])
def test_recording_matches_the_site_theme(site, scheme, stored):
    """Only the take that matches the effective theme is shown, plays, and has its own poster."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900}, color_scheme=scheme, reduced_motion="no-preference")
    try:
        if stored:
            page.add_init_script(f"try {{ localStorage.setItem('theme', '{stored}') }} catch (e) {{}}")
        page.goto(base + "projects/mapreduce-reloaded.html")
        theme = page.evaluate("document.documentElement.getAttribute('data-theme')")
        want = stored or scheme
        if stored:
            assert theme == stored
        shown, hidden = page.locator(f"video.clip-{want}"), page.locator(f"video.clip-{'dark' if want == 'light' else 'light'}")
        expect(shown).to_be_visible()
        expect(hidden).to_be_hidden()
        shown.evaluate("el => el.scrollIntoView({block: 'center'})")
        page.wait_for_function(f"!document.querySelector('video.clip-{want}').paused")
        assert shown.get_attribute("poster").endswith(f"mapreduce-status-{want}.png")
        assert hidden.evaluate("el => el.paused")
        assert hidden.get_attribute("poster") is None, "the hidden take fetched its poster"
    finally:
        page.close()


@pytest.mark.parametrize("engine", ["chromium", "webkit"])
def test_the_museum_buttons_hold_their_words_on_a_phone(site, engines, engine):
    """On a phone the five steering buttons share one row, and each keeps its label inside its own outline."""
    page = engines(engine).new_page(viewport={"width": 375, "height": 800})
    try:
        page.goto(site[1] + "emergence.html")
        for width in (320, 375, 430, 600):
            page.set_viewport_size({"width": width, "height": 800})
            faults = page.locator("dialog.rotunda").evaluate("""dialog => {
              if (!dialog.open) dialog.showModal();
              dialog.classList.add('walking');
              const gaze = dialog.querySelector('.gaze'), faults = [];
              gaze.hidden = false;
              for (const words of ['Look up', 'Look ahead']) {
                gaze.textContent = words;
                for (const button of dialog.querySelectorAll('.gaze, [data-walk]')) {
                  const text = document.createRange();
                  text.selectNodeContents(button);
                  const inner = text.getBoundingClientRect(), outer = button.getBoundingClientRect();
                  if (outer.height < 44 || inner.left < outer.left || inner.right > outer.right || inner.top < outer.top || inner.bottom > outer.bottom)
                    faults.push(button.textContent);
                }
              }
              return faults;
            }""")
            assert not faults, f"{faults} at {width}"
    finally:
        page.close()


def test_recording_pause_survives_theme_switch(site):
    """A reader's pause on one take carries over to the other take after a theme switch."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900}, color_scheme="light", reduced_motion="no-preference")
    try:
        page.goto(base + "projects/mapreduce-reloaded.html")
        light, dark = page.locator("video.clip-light"), page.locator("video.clip-dark")
        light.evaluate("el => el.scrollIntoView({block: 'center'})")
        page.wait_for_function("!document.querySelector('video.clip-light').paused")
        light.evaluate("el => el.pause()")
        page.locator(".theme-toggle").click()
        expect(dark).to_be_visible()
        page.wait_for_timeout(800)
        assert dark.evaluate("el => el.paused"), "the dark take autoplayed after the reader paused"
        assert light.evaluate("el => el.paused")
        dark.evaluate("el => el.play()")
        page.wait_for_function("!document.querySelector('video.clip-dark').paused")
        page.locator(".theme-toggle").click()
        page.wait_for_function("!document.querySelector('video.clip-light').paused")
    finally:
        page.close()


def test_no_script_and_print_from_dark(site, tmp_path):
    """Keep navigation usable without scripts and print the dark résumé legibly."""
    browser, base = site
    context = browser.new_context(java_script_enabled=False, viewport={"width": 375, "height": 812})
    page = context.new_page()
    page.goto(base + "projects/")
    expect(page.get_by_role("link", name="Neuron Atlas", exact=True)).to_be_visible()
    expect(page.locator(".theme-toggle")).to_be_hidden()
    expect(page.locator(".nav-link .key-hint")).to_be_hidden()
    expect(page.get_by_role("link", name="Search", exact=True)).not_to_have_attribute("aria-keyshortcuts")
    context.close()

    page = browser.new_page(color_scheme="dark")
    try:
        page.goto(base + "resume.html")
        page.evaluate("document.fonts.ready")
        page.emulate_media(media="print")
        expect(page.locator("body")).to_have_css("color", "rgb(17, 17, 17)")
        # The name has no print rule of its own: it inherits the print --ink token.
        expect(page.locator(".hero .name")).to_have_css("color", "rgb(17, 17, 17)")
        expect(page.locator(".site-header")).to_be_hidden()
        from pypdf import PdfReader
        output = tmp_path / "resume-print.pdf"
        page.pdf(path=output, prefer_css_page_size=True)
        assert len(PdfReader(output).pages) == 2
    finally:
        page.close()


def test_mailroom_accessible_link_names_and_print_action(site):
    browser, base = site
    page = browser.new_page()
    try:
        page.goto(base + "projects/digital-mailroom.html")
        expect(page.get_by_role("link", name="Mailroom ML case study", exact=True)).to_have_count(2)
        expect(page.get_by_role("link", name="Mailroom ML case study Mailroom ML case study",
                                exact=True)).to_have_count(0)
        page.goto(base + "resume.html")
        page.evaluate("window.printCalls = 0; window.print = () => window.printCalls++")
        page.get_by_role("button", name="Print", exact=True).click()
        assert page.evaluate("window.printCalls") >= 1
        assert not page.url.endswith("#")
    finally:
        page.close()


# Every built page with a chart, so a new chart page is covered without editing a list.
CHART_PAGES = sorted(path.relative_to(ROOT / "docs").as_posix() for path in (ROOT / "docs").rglob("*.html")
                     if '<figure class="chart ' in path.read_text(encoding="utf-8"))


def test_chart_pages_are_found():
    assert len(CHART_PAGES) >= 13, CHART_PAGES


def test_chart_tooltip_hover_and_keyboard(site):
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    try:
        page.goto(base + "projects/natd.html")
        tip = page.locator(".chart-tooltip")
        first = page.locator(".chart .mark").first
        first.scroll_into_view_if_needed()
        first.hover()
        expect(tip).to_be_visible()
        expect(tip).to_contain_text("+14.5 pts")
        expect(tip).to_contain_text("Athena")
        page.mouse.move(0, 0)
        expect(tip).to_be_hidden()
        # The persona chart's last bar (Scarlet); the page's later interval chart has its own marks.
        last = page.locator(".chart").first.locator(".mark").last
        last.focus()
        expect(tip).to_be_visible()
        expect(tip).to_contain_text("−3.6 pts")
        box, tip_box = last.bounding_box(), tip.bounding_box()
        assert 0 <= tip_box["x"] and tip_box["x"] + tip_box["width"] <= 1280
        page.keyboard.press("Escape")
        expect(tip).to_be_hidden()
        assert box["height"] >= 24
    finally:
        page.close()


def test_charts_dark_theme_and_no_script(site):
    browser, base = site
    page = browser.new_page(color_scheme="dark")
    try:
        page.goto(base + "projects/mapreduce-reloaded.html")
        expect(page.locator(".chart .bar.c1").first).to_have_css("fill", "rgb(42, 163, 176)")
        expect(page.locator(".chart text.cat").first).to_have_css("fill", "rgb(230, 237, 239)")
        # Value labels carry a halo in the surface color, so the reference line cannot cut through them.
        label = page.locator(".chart text.val").first
        expect(label).to_have_css("paint-order", "stroke")
        # Compare with the chart's own background rather than a pinned hex, so a new surface token keeps the check.
        surface = page.locator("figure.chart").first.evaluate("el => getComputedStyle(el).backgroundColor")
        assert surface not in ("rgba(0, 0, 0, 0)", "transparent")
        expect(label).to_have_css("stroke", surface)
    finally:
        page.close()
    context = browser.new_context(java_script_enabled=False)
    page = context.new_page()
    try:
        for path in CHART_PAGES:
            page.goto(base + path)
            charts = page.locator("figure.chart svg")
            assert charts.count() >= 1, f"{path}: no chart without JavaScript"
            for chart in charts.all():
                expect(chart).to_be_visible()
                assert chart.bounding_box()["height"] > 60, path
            expect(page.locator(".chart-tooltip")).to_have_count(0)
    finally:
        context.close()


def test_charts_fit_a_phone_and_scroll_only_without_scripts(site):
    browser, base = site
    for width in (320, 375):
        page = browser.new_page(viewport={"width": width, "height": 812}, reduced_motion="reduce")
        try:
            for path in CHART_PAGES:
                page.goto(base + path)
                for body in page.locator(".chart-body").all():
                    # Every chart is drawn for the phone: nothing to scroll, text at 12px or more.
                    assert body.locator("svg").count() == 1, path
                    assert body.evaluate("el => el.scrollWidth <= el.clientWidth + 1"), f"{path} at {width}"
                    assert "scrollable" not in body.get_attribute("aria-label"), path
                    small = body.evaluate("""el => [...el.querySelectorAll('svg text')].filter(t =>
                        t.getBoundingClientRect().height && parseFloat(getComputedStyle(t).fontSize)
                          * (t.ownerSVGElement.getBoundingClientRect().width / t.ownerSVGElement.viewBox.baseVal.width) < 12)
                        .map(t => t.textContent)""")
                    assert small == [], f"{path} at {width}: chart text under 12px: {small}"
                    crowded = body.evaluate("""el => {
                        const boxes = [...el.querySelectorAll('svg text')].map(t => [t.textContent, t.getBoundingClientRect()]);
                        const hits = [];
                        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
                            const a = boxes[i][1], b = boxes[j][1];
                            const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                            const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                            if (w > 1 && h > 6) hits.push(boxes[i][0] + ' / ' + boxes[j][0]);
                        }
                        return hits;
                    }""")
                    assert crowded == [], f"{path} at {width}: chart labels collide: {crowded}"
                assert page.locator("figure.chart").first.evaluate(
                    "el => getComputedStyle(el, '::after').content") in ("none", "normal"), path
        finally:
            page.close()
    # Widening the window brings the wide drawing back, with its marks still wired up.
    # Focus on a mark must survive the switch so keyboard users keep their place.
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
    try:
        page.goto(base + "projects/natd.html")
        assert page.locator(".chart-body svg").first.evaluate("el => el.viewBox.baseVal.width") == 256
        mark = page.locator("figure.chart g.mark").first
        mark.focus()
        row = mark.get_attribute("data-source-row")
        page.set_viewport_size({"width": 1280, "height": 800})
        page.wait_for_function("document.querySelector('.chart-body svg').viewBox.baseVal.width === 640")
        focused = page.locator("figure.chart g.mark:focus")
        expect(focused).to_have_count(1)
        assert focused.get_attribute("data-source-row") == row
        # Bring the restored mark into view; place() hides the tooltip while it is off-screen.
        focused.evaluate("el => el.scrollIntoView({block: 'center'})")
        expect(page.locator(".chart-tooltip")).to_be_visible()
        expect(page.locator("figure.chart g.mark.is-linked")).to_have_count(1)
    finally:
        page.close()
    # Without scripts the wide drawing stays, scrolls, and says so.
    context = browser.new_context(viewport={"width": 375, "height": 812}, java_script_enabled=False)
    page = context.new_page()
    try:
        page.goto(base + "projects/natd.html")
        body = page.locator(".chart-body").first
        assert body.evaluate("el => el.scrollWidth > el.clientWidth")
        expect(page.locator("figure.chart").first.locator(".scroll-hint")).to_have_text("Scroll sideways to see the whole chart.")
        expect(page.locator("figure.chart").first.locator(".scroll-hint")).to_be_visible()
    finally:
        context.close()


def test_chart_text_stays_inside_its_drawing_on_phone(site):
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
    try:
        for path in CHART_PAGES:
            page.goto(base + path)
            for body in page.locator(".chart-body").all():
                compact = body.evaluate("el => el.querySelector('svg').viewBox.baseVal.width <= 320")
                if compact:
                    assert body.evaluate("el => el.scrollWidth <= el.clientWidth + 1"), path
                else:
                    assert body.evaluate("el => el.scrollWidth > el.clientWidth"), path
                    body.focus()
                    page.keyboard.press("ArrowRight")
                    page.wait_for_function("el => el.scrollLeft > 0", arg=body.element_handle())
                outside = body.evaluate("""el => {
                    const svg = el.querySelector('svg').getBoundingClientRect();
                    return [...el.querySelectorAll('svg text')].filter(t => {
                        const b = t.getBoundingClientRect();
                        return b.left < svg.left - 1 || b.right > svg.right + 1 || b.top < svg.top - 1 || b.bottom > svg.bottom + 1;
                    }).map(t => t.textContent);
                }""")
                assert outside == [], f"{path}: text outside the chart: {outside}"
    finally:
        page.close()


def test_chart_tooltip_hides_on_sideways_scroll_and_stays_on_screen(site):
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
    try:
        page.goto(base + "projects/natd.html")
        mark = page.locator("figure.chart g.mark").first
        mark.focus()
        tip = page.locator(".chart-tooltip")
        expect(tip).to_be_visible()
        box = tip.bounding_box()
        assert 0 <= box["y"] and box["y"] + box["height"] <= 812, box
        def follows_mark():
            if tip.is_hidden():
                return True
            t, m = tip.bounding_box(), mark.locator(".bar, .dot").first.bounding_box()
            return t["x"] < m["x"] + m["width"] and m["x"] < t["x"] + t["width"]
        body = page.locator(".chart-body").first
        body.evaluate("el => { el.scrollLeft = 80; }")
        page.wait_for_timeout(100)
        assert follows_mark(), "tooltip stays over its mark after a sideways scroll"
        body.evaluate("el => { el.scrollLeft = el.scrollWidth; }")
        page.wait_for_timeout(100)
        assert follows_mark(), "tooltip follows or hides when its mark scrolls away"
        page.mouse.wheel(0, 300)
        page.wait_for_timeout(200)
        assert follows_mark(), "tooltip follows its mark on page scroll"
    finally:
        page.close()


def test_chart_tooltip_never_covers_its_own_row_label(site):
    """On a phone each row label sits above its marks; the tooltip must leave it readable."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
    try:
        checked = 0
        for path in ("projects/rvl-cdip-classifier.html", "projects/mapreduce-reloaded.html"):
            page.goto(base + path)
            tip = page.locator(".chart-tooltip")
            for mark in page.locator("figure.chart g.mark:has(text.cat)").all():
                mark.scroll_into_view_if_needed()
                mark.focus()
                expect(tip).to_be_visible()
                t, c = tip.bounding_box(), mark.locator("text.cat").first.bounding_box()
                apart = (t["y"] + t["height"] <= c["y"] or c["y"] + c["height"] <= t["y"]
                         or t["x"] + t["width"] <= c["x"] or c["x"] + c["width"] <= t["x"])
                assert apart, (path, mark.get_attribute("data-tip-label"), t, c)
                checked += 1
        assert checked >= 8
    finally:
        page.close()


@pytest.mark.parametrize("scheme", ["light", "dark"])
def test_forced_colours_keep_two_bar_series_and_their_legend_apart(site, scheme):
    """Under forced colours the series colours go; solid and outlined bars, with matching keys, carry identity."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900}, color_scheme=scheme, forced_colors="active")
    try:
        page.goto(base + "projects/natd.html")
        figure = page.locator("figure.chart:has(.bar.c2)").first
        style = """el => { const s = getComputedStyle(el);
            return [s.fill, s.stroke, s.backgroundColor, s.borderTopColor, s.borderTopWidth]; }"""
        bar1 = figure.locator("svg .bar.c1").first.evaluate(style)
        bar2 = figure.locator("svg .bar.c2").first.evaluate(style)
        key1 = figure.locator(".chart-legend .key.c1").evaluate(style)
        key2 = figure.locator(".chart-legend .key.c2").evaluate(style)
        canvas, text = page.evaluate("""() => { const p = document.createElement('p'); document.body.append(p);
            p.style.color = 'CanvasText'; p.style.backgroundColor = 'Canvas';
            const s = getComputedStyle(p); const r = [s.backgroundColor, s.color]; p.remove(); return r; }""")
        assert bar1[0] == text, bar1                      # first series: solid in the text colour
        assert bar2[0] == canvas and bar2[1] == text, bar2  # second series: outlined
        assert key1[2] == text, key1                      # keys match the marks they name
        assert key2[2] == canvas and key2[3] == text and key2[4] == "2px", key2
        # A strip chart's second series is a dot; it is drawn hollow, like its key.
        page.goto(base + "projects/langtons-ant.html")
        dot2 = page.locator("figure.chart svg .dot.c2").first.evaluate(style)
        assert dot2[0] == canvas and dot2[1] == text, dot2
    finally:
        page.close()


def test_code_font_loads_only_where_code_is_shown(site):
    """The search key hint is set in the text face, so a page with no code never downloads the code font."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    try:
        fonts = []
        page.on("request", lambda r: fonts.append(r.url) if r.url.endswith(".woff2") else None)
        page.goto(base + "index.html")
        page.wait_for_load_state("networkidle")
        expect(page.locator(".nav-link .key-hint")).to_be_visible()
        assert not any("jetbrains-mono" in url for url in fonts), fonts
        fonts.clear()
        page.goto(base + "projects/langtons-ant.html")
        page.wait_for_load_state("networkidle")
        assert any("jetbrains-mono" in url for url in fonts), fonts
    finally:
        page.close()


@pytest.mark.parametrize("width", [320, 375, 1280])
def test_short_stat_values_keep_one_line(site, width):
    """A short headline number such as the RVL cost (≈$0.0004) never strands its qualifier on a line of its own."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 900})
    try:
        page.goto(base + "projects/rvl-cdip-classifier.html")
        page.evaluate("document.fonts.ready")
        lines = page.eval_on_selector_all(
            ".stat-value",
            "els => els.map(v => [v.textContent, v.getBoundingClientRect().height / parseFloat(getComputedStyle(v).lineHeight)])",
        )
        assert len(lines) == 4, lines
        assert all(n < 1.5 for _, n in lines), lines
    finally:
        page.close()


@pytest.mark.parametrize("width", [375, 1280])
@pytest.mark.parametrize("theme", ["light", "dark"])
def test_search_type_filter_url_and_restoration(site, width, theme):
    """The new native filter preserves exact route subsets and shareable state."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 900}, color_scheme=theme)
    try:
        page.goto(base + "search.html?q=calibration&type=report")
        control = page.get_by_label("Page type", exact=True)
        results = page.locator("#search-results a.result-title")
        expect(control).to_be_enabled()
        expect(control).to_have_value("report")
        expect(results).to_have_count(3)
        assert all(a.get_attribute("href").endswith("/report.html") for a in results.all())
        control.select_option("all")
        expect(results).to_have_count(13)  # 12 until the Loss Ledger case study, which mentions calibration
        original = [a.get_attribute("href") for a in results.all()]
        for kind, expected in (
            ("case-study", [u for u in original if re.fullmatch(r"projects/(?!index\.html)[^/]+\.html", u)]),
            ("appendix", [u for u in original if u.endswith("/appendix.html")]),
            ("report", [u for u in original if u.endswith("/report.html")]),
            ("other", [u for u in original if not u.startswith("projects/") or u == "projects/index.html"]),
        ):
            control.select_option(kind)
            expect(results).to_have_count(len(expected))
            assert [a.get_attribute("href") for a in results.all()] == expected
            assert page.evaluate("new URLSearchParams(location.search).get('type')") == kind
            expect(page.get_by_label("Search this site")).to_have_value("calibration")
        control.select_option("all")
        assert [a.get_attribute("href") for a in results.all()] == original
        assert page.evaluate("new URLSearchParams(location.search).has('type')") is False
        control.select_option("appendix")
        page.reload()
        expect(control).to_be_enabled()
        expect(control).to_have_value("appendix")
        expect(results).to_have_count(2)
        search = page.get_by_label("Search this site")
        search.fill("zzzznothing")
        expect(results).to_have_count(0)
        expect(page.locator("#search-status")).to_contain_text("in appendices")
        search.press("Escape")
        expect(search).to_have_value("")
        assert page.evaluate("new URLSearchParams(location.search).has('q')") is False
        page.goto(base + "search.html?q=calibration&type=unknown")
        expect(control).to_be_enabled()
        expect(control).to_have_value("all")
        expect(results).to_have_count(13)  # see above
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.emulate_media(media="print")
        expect(page.locator("form.site-search")).to_be_hidden()
    finally:
        page.close()


def test_search_without_javascript_keeps_browse_fallback(site):
    """The disabled filter must not block the existing non-JavaScript browse path."""
    browser, base = site
    page = browser.new_page(java_script_enabled=False)
    try:
        page.goto(base + "search.html")
        expect(page.get_by_label("Page type", exact=True)).to_be_disabled()
        expect(page.locator("noscript p")).to_contain_text("Search needs JavaScript")
        page.get_by_role("link", name="projects index", exact=True).click()
        expect(page.get_by_role("heading", level=1)).to_have_text("Projects")
    finally:
        page.close()


@pytest.mark.parametrize("width", [375, 1280])
@pytest.mark.parametrize("theme", ["light", "dark"])
def test_numbered_research_sources_and_return_links(site, width, theme):
    """Native numbered notes retain sources and return navigation without overlays."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 900}, color_scheme=theme, reduced_motion="reduce")
    try:
        page.goto(base + "projects/natd/report.html")
        refs = page.locator('a[role="doc-noteref"]')
        expect(refs).to_have_count(17)
        for i, ref in enumerate(refs.all(), 1):
            assert ref.inner_text() == str(i)
            note = page.locator(ref.get_attribute("href"))
            expect(note).to_have_count(1)
            assert note.locator('a[href^="https://"]').count() == 1
            expect(note.locator('a[href="#' + ref.get_attribute("id") + '"]')).to_have_count(1)
        first = refs.first
        first.focus()
        page.keyboard.press("Enter")
        expect(page).to_have_url(re.compile(r"#fn1$"))
        note = page.locator("#fn1")
        expect(note).to_be_in_viewport()
        note.locator('a[role="doc-backlink"]').click()
        expect(page).to_have_url(re.compile(r"#fnref1$"))
        expect(first).to_be_in_viewport()
        first.hover()
        expect(page.locator(".tippy-box")).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.emulate_media(media="print")
        expect(page.locator("#footnotes")).to_be_visible()
    finally:
        page.close()


def test_numbered_research_notes_work_without_javascript(site):
    browser, base = site
    page = browser.new_page(java_script_enabled=False)
    try:
        page.goto(base + "projects/natd/report.html")
        page.locator("#fnref17").click()
        expect(page).to_have_url(re.compile(r"#fn17$"))
        page.locator('#fn17 a[role="doc-backlink"]').click()
        expect(page).to_have_url(re.compile(r"#fnref17$"))
    finally:
        page.close()


@pytest.mark.parametrize("width,theme", [(375, "light"), (375, "dark"), (1280, "light"), (1280, "dark")])
def test_chart_source_round_trip_without_script(site, width, theme):
    """Evidence links must move keyboard focus and work without enhancement JS."""
    browser, base = site
    context = browser.new_context(viewport={"width": width, "height": 900}, color_scheme=theme, java_script_enabled=False)
    page = context.new_page()
    try:
        for path in CHART_PAGES:
            page.goto(base + path)
            for figure in page.locator("figure.chart").all():
                forward = figure.locator(".chart-tools a")
                table = page.locator(forward.get_attribute("href"))
                assert table.evaluate("el => el.tagName === 'TABLE'")
                forward.focus()
                page.keyboard.press("Enter")
                expect(table).to_be_focused()
                assert page.url.endswith(forward.get_attribute("href"))
                back = table.locator("xpath=following-sibling::p[1]").locator("a")
                caption = page.locator(back.get_attribute("href"))
                back.focus()
                page.keyboard.press("Enter")
                expect(caption).to_be_focused()
                expect(caption).to_have_text(figure.locator("figcaption").inner_text())
    finally:
        context.close()


EVIDENCE_WALK = r"""(figure, table) => {
    const clean = text => text.split(/\s+/).filter(Boolean).join(' ');
    const ring = el => { const s = getComputedStyle(el.querySelector('.hit'));
                         return [s.stroke, s.strokeWidth, s.strokeDasharray].join(' '); };
    const readout = figure.querySelector('.chart-readout');
    const rows = [...table.querySelectorAll('tbody tr')];
    const marks = [...figure.querySelectorAll('.mark')].map(mark => {
        const row = rows[Number(mark.getAttribute('data-source-row')) - 1];
        mark.focus();
        const values = readout.querySelector('dl');
        const box = values ? values.getBoundingClientRect() : null;
        const others = [...figure.querySelectorAll('.mark.is-linked:not(:focus)')];
        return {
            source: mark.getAttribute('data-source-row'),
            tipLabel: mark.getAttribute('data-tip-label'),
            cells: [...row.querySelectorAll('td')].map(td => clean(td.textContent)),
            rowLinked: row.classList.contains('is-linked'),
            idle: readout.classList.contains('is-idle'),
            valuesVisible: !!box && box.width > 0 && box.height > 0 && getComputedStyle(values).visibility !== 'hidden',
            text: clean(readout.textContent),
            rowOutline: getComputedStyle(row).outlineWidth,
            others: others.length,
            focusVisible: mark.matches(':focus-visible'),
            ring: others.length ? ring(mark) : null,
            otherRing: others.length ? ring(others[0]) : null,
        };
    });
    const selected = rows.map(row => {
        row.focus();
        return [...figure.querySelectorAll('.mark.is-linked')].map(m => Number(m.getAttribute('data-source-row')));
    });
    return {marks, rows: selected};
}"""


@pytest.mark.parametrize("width,theme", [(375, "light"), (375, "dark"), (1280, "light"), (1280, "dark")])
def test_chart_evidence_linking_uses_every_source_row(site, width, theme):
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 1000}, color_scheme=theme, reduced_motion="reduce")
    try:
        for path in CHART_PAGES:
            page.goto(base + path)
            figures = page.locator("figure.chart").all()
            # Every figure is closed until the reader selects something: only the hint shows, no
            # row is pre-selected, and nothing in the chart or table is marked as linked. Checked
            # on the fresh page, because the relayouts below can slide a later table under the
            # test's resting pointer, which then selects its row as a real hover would.
            for figure in figures:
                table = page.locator(figure.locator(".chart-tools a").get_attribute("href"))
                readout = figure.locator(".chart-readout")
                expect(readout).to_be_visible()
                expect(readout).to_have_class(re.compile(r"\bis-idle\b"))
                expect(readout.locator(".chart-readout-hint")).to_be_visible()
                expect(readout.locator(".chart-readout-hint")).to_have_text("Select a mark or data row to see its source row here.")
                expect(readout.locator("dl")).to_be_hidden()
                expect(readout.locator(".chart-readout-name")).to_be_hidden()
                assert figure.locator(".mark.is-linked").count() == 0
                assert table.locator("tr.is-linked").count() == 0
            for figure in figures:
                table = page.locator(figure.locator(".chart-tools a").get_attribute("href"))
                rows = table.locator("tbody tr")
                readout = figure.locator(".chart-readout")
                # Walk every mark, then every table row, in one round trip per figure. The walk calls
                # each element's focus(), as Playwright's focus() does, and site.js links the row, the
                # marks and the readout in that same synchronous focus handler, so each record holds
                # the settled state.
                walk = figure.evaluate(EVIDENCE_WALK, table.element_handle())
                assert walk["marks"], "a chart without marks"
                for record in walk["marks"]:
                    cells = record["cells"]
                    assert record["tipLabel"].startswith(cells[0]), record
                    assert record["rowLinked"], record
                    assert not record["idle"], record
                    assert record["valuesVisible"], record
                    for text in cells:
                        assert text in record["text"], (text, record["text"])
                    assert record["rowOutline"] == "2px", record
                    # The focused mark must read apart from the other marks of its row, which are
                    # linked too (a benchmark strip has several replicates per row). Fail rather
                    # than skip if focus is not visible, so the ring comparison always runs.
                    if record["others"]:
                        assert record["focusVisible"], record
                        assert record["ring"] != record["otherRing"], record
                # Reverse direction: keyboard focus in the table selects all its marks and no others,
                # including every replicate in a benchmark-strip panel.
                for index, selected in enumerate(walk["rows"]):
                    expected = [int(m["source"]) for m in walk["marks"] if int(m["source"]) == index + 1]
                    assert selected, index
                    assert selected == expected, (index, selected, expected)
                page.emulate_media(media="print")
                expect(readout).to_be_hidden()
                expect(table).to_be_visible()
                expect(figure.locator("svg")).to_be_visible()
                page.emulate_media(media="screen")
    finally:
        page.close()


@pytest.mark.parametrize("width", [375, 414, 768, 1280])
@pytest.mark.parametrize("theme", ["light", "dark"])
def test_stacked_benchmark_caption_preserves_reading_width(site, width, theme):
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 1000}, color_scheme=theme)
    try:
        page.goto(base + "projects/langtons-ant.html")
        table = page.locator("table.chart-source")
        caption = table.locator("caption")
        expect(caption).to_contain_text("These are not browser frame rates")
        assert caption.bounding_box()["width"] >= table.bounding_box()["width"] * .9
        if width <= 768:
            assert caption.bounding_box()["height"] < 180
        else:
            expect(caption).to_have_css("display", "table-caption")
        assert table.locator("tbody tr").count() == 2
    finally:
        page.close()


@pytest.mark.parametrize("width,theme", [(375, "light"), (375, "dark"), (1280, "light"), (1280, "dark")])
def test_mapreduce_duration_keeps_condition_and_source_context(site, width, theme):
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 1100}, color_scheme=theme, reduced_motion="reduce")
    try:
        page.goto(base + "projects/mapreduce-reloaded.html")
        panel = page.locator("#mr-backup-duration")
        expect(panel).to_contain_text("five runs")
        expect(panel).to_contain_text("took turns")
        expect(panel).to_contain_text("one shared VM")
        marks = panel.locator(".mark")
        expect(marks).to_have_count(2)
        assert [m.get_attribute("data-tip-value") for m in marks.all()] == ["17.90 s", "11.36 s"]
        if width == 375:
            for label in panel.locator('.chart text.val').all():
                box = label.bounding_box()
                assert box["x"] >= 0 and box["x"] + box["width"] <= width
            assert panel.locator('.chart-body').evaluate("el => el.scrollWidth <= el.clientWidth + 1")
        readout = panel.locator(".chart-readout")
        # The source-row panel stays closed until a mark is chosen (owner decision).
        expect(readout).to_have_class(re.compile(r"\bis-idle\b"))
        expect(readout).not_to_contain_text("Backups o")
        marks.last.focus()
        expect(readout).not_to_have_class(re.compile(r"\bis-idle\b"))
        expect(panel.locator(".chart-readout")).to_contain_text("Backups on")
        expect(panel.locator(".chart-readout")).to_contain_text("11.36")
        expect(panel.locator(".chart-readout")).to_contain_text("Runs")
        citation = panel.locator('a[role="doc-noteref"]')
        note = citation.get_attribute("href")
        citation.click()
        expect(page.locator(note)).to_contain_text("E2 in the benchmark notes")
        assert page.locator(f'{note} a[href*="6d93f33318a4d9195114ed59d7ad1343ce7d2c55"]').count() == 2
    finally:
        page.close()


@pytest.mark.parametrize("width,theme", [(375, "light"), (375, "dark"), (1280, "light"), (1280, "dark")])
def test_mapreduce_interval_distinguishes_mean_bounds_and_zero(site, width, theme):
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 1100}, color_scheme=theme, reduced_motion="reduce")
    try:
        page.goto(base + "projects/mapreduce-reloaded.html")
        panel = page.locator("#mr-backup-uncertainty")
        expect(panel).to_contain_text("ten interleaved pairs")
        expect(panel).to_contain_text("backups on minus off")
        expect(panel).to_contain_text("does not prove zero cost")
        plot = panel.locator("figure.chart")
        mark = plot.locator(".mark")
        expect(mark).to_have_count(1)
        assert mark.get_attribute("data-tip-value") == "−0.14 s; −0.36 s to +0.08 s"
        geometry = plot.evaluate("""el => {
            const line = el.querySelector('.interval-range'), dot = el.querySelector('.dot'), zero = el.querySelector('line.ref');
            return [Number(line.getAttribute('x1')), Number(dot.getAttribute('cx')), Number(zero.getAttribute('x1')), Number(line.getAttribute('x2'))];
        }""")
        assert geometry == sorted(geometry)
        mark.focus()
        for value in ("−0.14", "−0.36", "+0.08", "10"):
            expect(plot.locator(".chart-readout")).to_contain_text(value)
        page.emulate_media(media="print")
        expect(plot.locator("svg")).to_be_visible()
        expect(panel.locator("table")).to_be_visible()
        expect(plot.locator(".chart-readout")).to_be_hidden()
        page.emulate_media(media="screen", forced_colors="active")
        expect(plot.locator(".interval-range")).to_have_css("stroke-width", "2px")
    finally:
        page.close()


def test_routing_gate_chart_lives_in_the_report_and_draws_once(site):
    """The Mailroom ML dot chart sits in the report's routing section, not the home hero. It draws
    when scrolled into view, stays static under forced colours and reduced motion, and names its run."""
    browser, base = site
    running = "() => document.querySelector('.gate-chart').getAnimations({ subtree: true }).length"
    shown = "() => [...document.querySelectorAll('.gate-chart :is(rect, path)')].every(el => getComputedStyle(el).opacity === '1')"
    page = browser.new_page(reduced_motion="no-preference")
    try:
        page.goto(base + "index.html")
        expect(page.locator(".gate")).to_have_count(0)
        page.goto(base + "projects/mailroom-ml/report.html")
        gate = page.locator("figure.gate")
        expect(gate).to_have_count(1)
        expect(page.locator(".gate-title")).to_contain_text("M9b")
        # The figure follows the paragraph that counts the 240 fast-path documents, in Routing and selective risk.
        assert gate.evaluate("el => el.previousElementSibling.textContent.includes('of the 240 documents on the fast path')")
        assert not page.evaluate(shown)
        gate.scroll_into_view_if_needed()
        expect(gate).to_have_class(re.compile(r"\bis-drawn\b"))
        assert page.evaluate(running) > 0
        page.emulate_media(forced_colors="active")
        page.reload()
        gate.scroll_into_view_if_needed()
        assert page.evaluate(running) == 0 and page.evaluate(shown)
        line = page.locator(".gate-line").evaluate("el => getComputedStyle(el).stroke")
        expect(page.locator(".gate .key-gate")).to_have_css("background-color", line)
        page.emulate_media(forced_colors="none", reduced_motion="reduce")
        page.reload()
        assert page.evaluate(running) == 0 and page.evaluate(shown)
    finally:
        page.close()


def test_mapreduce_evidence_audit_rejects_wrong_cpu_and_missing_measurement(site):
    """Review regression: apparently plausible plots cannot hide misstated context."""
    browser, base = site
    page = browser.new_page()
    audit = (ROOT / "autoresearch.audit.cjs").read_text()
    start = audit.index("function inspectMapReduceEvidence()")
    end = audit.index("// Exercise discovery", start)
    inspect = "() => { " + audit[start:end] + "; return inspectMapReduceEvidence(); }"
    try:
        page.goto(base + "projects/mapreduce-reloaded.html")
        assert page.evaluate(inspect) == []
        page.locator('#mr-backup-duration > p').first.evaluate("el => el.textContent = el.textContent.replace('0.2 CPU', '0.5 CPU')")
        assert "slow-worker duration with experiment limits" in page.evaluate(inspect)
        page.reload()
        page.locator('#mr-backup-uncertainty table tbody td').nth(1).evaluate("el => el.textContent = '--'")
        assert "paired effect interval across no change, with limits" in page.evaluate(inspect)
    finally:
        page.close()


def test_unavailable_script_does_not_advertise_search_shortcut(site):
    """A failed script download leaves an ordinary usable search link."""
    browser, base = site
    page = browser.new_page()
    try:
        page.route('**/assets/js/site.js*', lambda route: route.abort())
        page.goto(base + 'index.html')
        link = page.get_by_role('link', name='Search', exact=True)
        expect(link).not_to_have_attribute('aria-keyshortcuts')
        expect(link.locator('.key-hint')).to_be_hidden()
        link.click()
        expect(page).to_have_url(re.compile(r'search\.html$'))
    finally:
        page.close()


@pytest.mark.parametrize("engine", ["chromium", "firefox", "webkit"])
@pytest.mark.parametrize("width", [375, 1280])
def test_recording_respects_visibility_motion_and_manual_pause(site, engines, engine, width):
    """Exercise actual media events, observer thresholds, and live motion changes."""
    _, base = site
    context = engines(engine).new_context(viewport={"width": width, "height": 900}, reduced_motion="no-preference")
    page = context.new_page()
    try:
        page.goto(base + 'projects/mapreduce-reloaded.html')
        video = page.locator('video.clip-light')
        video.evaluate("el => el.scrollIntoView({block: 'center'})")
        page.wait_for_function("!document.querySelector('video').paused")
        # Less than half visible must pause even though it still intersects.
        video.evaluate("el => window.scrollBy(0, el.getBoundingClientRect().top + el.clientHeight * .6)")
        page.wait_for_function("document.querySelector('video').paused")
        video.evaluate("el => el.scrollIntoView({block: 'center'})")
        page.wait_for_function("!document.querySelector('video').paused")

        page.emulate_media(reduced_motion="reduce")
        page.wait_for_function("document.querySelector('video').paused")
        page.evaluate("window.scrollTo(0, 0)")
        video.evaluate("el => el.scrollIntoView({block: 'center'})")
        page.wait_for_timeout(150)
        assert video.evaluate('el => el.paused')
        page.emulate_media(reduced_motion="no-preference")
        page.wait_for_function("!document.querySelector('video').paused")

        # pause() emits the same media pause event as the native controls.
        video.evaluate("el => new Promise(resolve => { el.addEventListener('pause', resolve, {once: true}); el.pause(); })")
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(150)
        video.evaluate("el => el.scrollIntoView({block: 'center'})")
        page.wait_for_timeout(150)
        assert video.evaluate('el => el.paused')
        page.emulate_media(reduced_motion="reduce")
        page.emulate_media(reduced_motion="no-preference")
        assert video.evaluate('el => el.paused')
        video.evaluate('el => el.play()')
        page.wait_for_function("!document.querySelector('video').paused")

        # Loading with reduced motion also suppresses autoplay; manual play works.
        page.emulate_media(reduced_motion="reduce")
        page.reload()
        video.evaluate("el => el.scrollIntoView({block: 'center'})")
        page.wait_for_timeout(150)
        assert video.evaluate('el => el.paused')
        video.evaluate('el => el.play()')
        page.wait_for_function("!document.querySelector('video').paused")
    finally:
        context.close()


def test_split_table_code_reads_as_one_token(site):
    """Long code split at break points keeps no padding gap between its pieces."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    try:
        for width in (1280, 375):
            page.set_viewport_size({"width": width, "height": 900})
            page.goto(base + "projects/mailroom-ml/report.html")
            gaps = page.evaluate("""() => [...document.querySelectorAll('td wbr + code')].map(code => {
                const before = code.previousElementSibling.previousElementSibling.getBoundingClientRect();
                const box = code.getBoundingClientRect();
                const style = getComputedStyle(code), previous = getComputedStyle(code.previousElementSibling.previousElementSibling);
                return {sameLine: Math.abs(before.top - box.top) < 2, gap: box.left - before.right,
                        pad: parseFloat(style.paddingLeft) + parseFloat(previous.paddingRight)};
            })""")
            assert len(gaps) > 20
            assert all(item["pad"] == 0 for item in gaps)
            assert all(abs(item["gap"]) < 0.5 for item in gaps if item["sameLine"])
    finally:
        page.close()


def test_small_charts_keep_labels_near_body_size_on_desktop(site):
    """A chart with one or two rows fills the column without its labels growing past body size."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
    try:
        page.goto(base + "projects/mapreduce-reloaded.html")
        for selector in ("#mr-backup-duration .chart svg", "#mr-backup-uncertainty .chart svg"):
            sizes = page.locator(selector).evaluate("""svg => {
                const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
                return [...svg.querySelectorAll('text')].map(text => parseFloat(getComputedStyle(text).fontSize) * scale);
            }""")
            assert sizes and 12 <= min(sizes) and max(sizes) <= 20, (selector, sizes)
    finally:
        page.close()


def test_phone_source_rows_and_copy_button_clear_their_content(site):
    """Linked source rows keep values off the outline; Copy does not cover code."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
    try:
        page.goto(base + "projects/mapreduce-reloaded.html")
        row = page.locator("#mr-backup-duration table.chart-source tbody tr").first
        row.focus()
        expect(row).to_have_class(re.compile(r"\bis-linked\b"))
        edges = row.evaluate("""tr => {
            const box = tr.getBoundingClientRect(), range = document.createRange();
            const ends = [tr.firstElementChild, tr.lastElementChild].map(cell => {
                range.selectNodeContents(cell); return range.getBoundingClientRect(); });
            return {left: ends[0].left - box.left, right: box.right - ends[1].right,
                    position: getComputedStyle(tr.firstElementChild).position};
        }""")
        assert edges["left"] >= 5 and edges["right"] >= 5, edges
        assert edges["position"] == "static"
        stacked = page.locator("#mr-backup-uncertainty table.chart-source.stack tbody tr").first
        assert stacked.evaluate("tr => parseFloat(getComputedStyle(tr).paddingRight)") >= 8

        page.goto(base + "projects/mailroom-ml/report.html")
        blocks = page.locator("div.code-copy-outer-scaffold")
        assert blocks.count() >= 2
        for block in blocks.all():
            clear = block.evaluate("""el => {
                const button = el.querySelector('.code-copy-button').getBoundingClientRect();
                const range = document.createRange(); range.selectNodeContents(el.querySelector('code'));
                return range.getBoundingClientRect().top - button.bottom;
            }""")
            assert clear >= 0, clear
    finally:
        page.close()


def test_dark_theme_plate_is_for_transparent_figures_only(site):
    """Opaque JPEG screenshots get no white frame in dark mode; other figures keep the plate."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900}, color_scheme="dark")
    try:
        page.goto(base + "projects/neuron-atlas.html")
        expect(page.locator('img.fig[src$=".jpg"]').first).to_have_css("padding", "0px")
        # Every saved figure is a JPEG now, so put a transparent one in place of the first to test the rule.
        page.locator("img.fig").first.evaluate("""img => {
            img.removeAttribute('srcset');
            img.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'/%3E#figure.svg";
        }""")
        plated = page.locator('img.fig[src$=".svg"]').first
        expect(plated).to_have_css("padding", "10px")
        expect(plated).to_have_css("background-color", "rgb(255, 255, 255)")
    finally:
        page.close()
    # Without scripts nothing has measured the tables, so a phone source table keeps
    # its sticky label column in case it scrolls.
    context = browser.new_context(viewport={"width": 320, "height": 800}, java_script_enabled=False)
    page = context.new_page()
    try:
        page.goto(base + "projects/natd.html")
        cell = page.locator("table.chart-source:not(.stack) tbody td:first-child").first
        if cell.count():
            expect(cell).to_have_css("position", "sticky")
    finally:
        context.close()


@pytest.mark.parametrize("width", [320, 360, 375, 414, 600])
def test_phone_header_takes_two_rows(site, width):
    """Title with Search and the theme toggle, then one row of section links."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 800})
    try:
        page.goto(base + "projects/index.html")
        layout = page.evaluate("""() => {
            const box = el => el.getBoundingClientRect();
            const title = document.querySelector('.site-title');
            const text = document.createRange(); text.selectNodeContents(title);
            const items = [...document.querySelectorAll('.nav-list li')]
                .filter(li => li.offsetWidth && getComputedStyle(li).visibility !== 'hidden');
            const control = li => li.querySelector('a, button');
            return {
                tops: [...new Set(items.map(li => Math.round(box(control(li)).top + box(control(li)).height / 2)))].length,
                header: box(document.querySelector('.site-header')).height,
                titleRight: text.getBoundingClientRect().right,
                searchLeft: box(document.querySelector('.nav-link[data-search-shortcut]')).left,
                right: Math.max(...items.map(li => box(li).right)),
                small: items.map(li => box(control(li))).filter(b => b.height < 44 || b.width < 40).length,
                labels: items.map(li => li.textContent.trim().split(/\\s+/)[0]),
                overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            };
        }""")
        assert layout["tops"] == 2, layout
        assert layout["header"] <= 96, layout
        assert layout["titleRight"] + 4 <= layout["searchLeft"], layout
        assert layout["right"] <= width - 15, layout
        assert layout["small"] == 0 and layout["overflow"] <= 0, layout
        assert layout["labels"][:5] == ["About", "Projects", "Research", "Résumé", "Search"], layout
        expect(page.locator(".site-title")).to_have_attribute("href", re.compile(r"index\.html$"))
    finally:
        page.close()


@pytest.mark.parametrize("engine", ["chromium", "firefox", "webkit"])
def test_home_navigation_and_reading_space(site, engines, engine):
    _, base = site
    page = engines(engine).new_page(reduced_motion="reduce")
    try:
        page.goto(base + "index.html")

        def check_layout(width):
            page.set_viewport_size({"width": width, "height": 844})
            layout = page.evaluate("""async () => {
                await document.fonts.ready;
                const boxes = [...document.querySelectorAll('.site-nav a, .site-nav button')]
                    .filter(el => getComputedStyle(el).visibility !== 'hidden' && el.offsetWidth)
                    .map(el => el.getBoundingClientRect());
                const overlap = boxes.some((a,i) => boxes.slice(i+1).some(b =>
                    Math.min(a.right,b.right) > Math.max(a.left,b.left) &&
                    Math.min(a.bottom,b.bottom) > Math.max(a.top,b.top)));
                const grid = document.querySelector('.home .cards');
                const actions = [...document.querySelectorAll('.hero .actions .btn')];
                return {overlap, overflow: document.documentElement.scrollWidth - innerWidth,
                    actionRows: new Set(actions.map(el => el.offsetTop)).size,
                    narrowest: Math.min(...[...grid.children].map(c => c.offsetWidth)),
                    grid: grid.clientWidth};
            }""")
            assert not layout["overlap"] and layout["overflow"] <= 0, (width, layout)
            return layout

        for width in (320, 375, 390, 412, 480, 481, 560, 600, 640, 720, 768, 1280):
            layout = check_layout(width)
            assert layout["narrowest"] >= min(280, layout["grid"]), (width, layout)
            assert layout["actionRows"] == (2 if width <= 480 else 1), (width, layout)
        page.add_style_tag(content="html { font-size: 200% !important; }")
        for width in (320, 390):
            check_layout(width)
            assert page.locator(".site-title").evaluate("el => el.scrollWidth <= el.clientWidth + 1"), width
    finally:
        page.close()


def test_screenshots_open_full_size_and_say_so_on_phones(site):
    browser, base = site
    for width, hint in ((375, True), (1280, False)):
        page = browser.new_page(viewport={"width": width, "height": 800})
        try:
            page.goto(base + "projects/wave-laboratory.html")
            link = page.locator("a.fig-zoom").first
            src = link.locator("img").get_attribute("src")
            assert link.get_attribute("href") == src and src.endswith(".jpg")
            # The hint is real text, so a browser translator can translate it.
            expect(link.locator(".zoom-hint")).to_have_text("Tap to open full size")
            assert link.locator(".zoom-hint").is_visible() == hint
            response = page.request.get(base + "projects/" + src)
            assert response.ok and response.headers["content-type"].startswith("image/")
            expect(page.locator('a.fig-zoom img[src$=".svg"]')).to_have_count(0)
        finally:
            page.close()


def test_wave_report_writes_subscripts_as_subscripts(site):
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 800})
    try:
        page.goto(base + "projects/wave-laboratory/report.html")
        text = page.locator("main").inner_text()
        for raw in ("H_s", "K_d", "ω_p"):
            assert raw not in text, raw
        assert page.locator("main sub", has_text=re.compile(r"^[spd]$")).count() >= 10
    finally:
        page.close()


@pytest.mark.parametrize("slug", ["wave-laboratory", "neuron-atlas"])
@pytest.mark.parametrize("width", [375, 768, 1280])
@pytest.mark.parametrize("theme", ["light", "dark"])
def test_lead_capture_reserves_space_before_image_download(site, slug, width, theme):
    """Delay actual image responses and compare geometry before/after decoding."""
    browser, base = site
    context = browser.new_context(viewport={"width": width, "height": 900},
                                  color_scheme=theme, reduced_motion="reduce")
    page = context.new_page()
    blocked = []
    pattern = "**/figures/**"
    def hold(route):
        blocked.append(route)
    page.route(pattern, hold)
    try:
        page.goto(base + f"projects/{slug}.html", wait_until="domcontentloaded")
        page.evaluate("document.fonts.ready")
        lead = page.locator("main img").first
        expect(lead).to_have_attribute("loading", "eager")
        assert lead.evaluate("img => img.naturalWidth") == 0
        measure = """img => {
          const box = img.getBoundingClientRect();
          const next = img.closest('.quarto-figure').nextElementSibling.getBoundingClientRect();
          return {width: box.width, height: box.height, nextTop: next.top};
        }"""
        before = lead.evaluate(measure)
        assert before["width"] > 200 and before["height"] > 100
        assert blocked, "Image download must actually be delayed"
        for route in blocked:
            route.continue_()
        page.unroute(pattern, hold)
        lead.evaluate("img => img.decode()")
        page.wait_for_timeout(100)
        after = lead.evaluate(measure)
        for key in before:
            assert abs(before[key] - after[key]) < 1, (slug, width, theme, before, after)
        assert lead.evaluate("img => Math.abs(img.width / img.height - img.naturalWidth / img.naturalHeight) < 0.01")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    finally:
        context.close()


TRANSLATE = (ROOT / "tests/browser/pseudo_translate.js").read_text(encoding="utf-8")
TRANSLATED_CHECKS = """() => {
    const vw = document.documentElement.clientWidth;
    const box = el => el.getBoundingClientRect();
    const shown = el => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && box(el).width > 0; };
    const controls = [...document.querySelectorAll('.nav-list li')].filter(shown).map(li => li.querySelector('a, button')).filter(Boolean);
    const title = document.createRange(); title.selectNodeContents(document.querySelector('.site-title'));
    const t = title.getBoundingClientRect();
    const covered = [...document.querySelectorAll('div.code-copy-outer-scaffold')].filter(block => {
        const b = box(block.querySelector('.code-copy-button')); const code = document.createRange();
        code.selectNodeContents(block.querySelector('code'));
        return [...code.getClientRects()].some(r => r.width && r.right > b.left && r.left < b.right && r.bottom > b.top && r.top < b.bottom);
    }).length;
    const stacked = [...document.querySelectorAll('table.stack')].filter(shown).flatMap(table => {
        const heads = [...table.tHead.rows[table.tHead.rows.length - 1].cells].map(c => c.textContent.trim());
        return [...table.tBodies[0].rows[0].cells].map((cell, i) => [cell.getAttribute('data-label'), heads[i]]).filter(([label]) => label !== null);
    });
    return {
        overflow: document.documentElement.scrollWidth - vw,
        small: controls.filter(c => box(c).height < 44 || box(c).width < 40).length,
        overlap: controls.filter(c => { const r = box(c); return t.right > r.left + 1 && t.left < r.right - 1 && t.bottom > r.top + 1 && t.top < r.bottom - 1; }).length,
        covered,
        stale: stacked.filter(([label, head]) => label !== head).length,
        h1: (document.querySelector('h1') || {}).textContent,
        code: [...document.querySelectorAll('main code')].map(c => c.textContent).join('|'),
        drawn: [...document.querySelectorAll('figure.chart svg text, figure.diagram svg text')].map(c => c.textContent).join('|'),
    };
}"""


@pytest.mark.parametrize("engine", ["chromium", "firefox", "webkit"])
@pytest.mark.parametrize("lang", ["de", "ar", "zh"])
@pytest.mark.parametrize("width", [320, 1280])
def test_translated_pages_keep_layout_names_and_code(site, engines, engine, lang, width):
    """A browser translator rewrites text in place; layout, names, code and drawings must survive.

    Simulated translation (tests/browser/pseudo_translate.js): language-shaped pseudo-text,
    not a real translator. German is long with compounds, Chinese is short, Arabic is RTL.
    """
    _, base = site
    context = engines(engine).new_context(viewport={"width": width, "height": 900}, reduced_motion="reduce")
    context.add_init_script(TRANSLATE)
    page = context.new_page()
    try:
        for path in ("index.html", "projects/index.html", "projects/mapreduce-reloaded.html", "projects/mailroom-ml/report.html"):
            page.goto(base + path)
            before = page.evaluate(TRANSLATED_CHECKS)
            summary = page.evaluate("lang => window.pseudoTranslate(lang)", lang)
            assert summary["translated"] > 20, summary
            page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
            after = page.evaluate(TRANSLATED_CHECKS)
            assert after["overflow"] <= 0, (path, after)
            assert after["small"] == 0 and after["overlap"] == 0, (path, after)
            assert after["covered"] == 0, (path, after)
            # Phone table labels follow the translated column headers.
            assert after["stale"] == 0, (path, after)
            assert after["code"] == before["code"] and after["drawn"] == before["drawn"], path
            if path == "projects/mapreduce-reloaded.html":
                assert after["h1"] == before["h1"] == "MapReduce Reloaded"
            elif before["h1"]:
                assert after["h1"] != before["h1"], path
        # The report is last: printed, its code keeps the print spacing, as the Copy button is not printed.
        page.emulate_media(media="print")
        pads = page.evaluate("() => [...document.querySelectorAll('div.code-copy-outer-scaffold div.sourceCode pre')].map(p => getComputedStyle(p).paddingTop)")
        assert pads and set(pads) == {"12px"}, pads
        page.emulate_media(media="screen")
        if lang == "ar":
            # Translated prose reads right to left: its first line starts at the right edge.
            edge = page.evaluate("""() => {
                const p = [...document.querySelectorAll('main p')].find(p => p.textContent.trim().length > 200 && !p.firstElementChild);
                const r = document.createRange(); r.selectNodeContents(p);
                const boxes = [...r.getClientRects()].filter(b => b.width);
                const first = Math.max(...boxes.filter(b => Math.abs(b.top - boxes[0].top) < 2).map(b => b.right));
                return p.getBoundingClientRect().right - first;
            }""")
            assert abs(edge) <= 3, edge
    finally:
        context.close()


CLIP_FIXTURE = """<html lang="de"><body style="margin:8px;font:16px sans-serif"><main>
<p><a class="btn" style="display:inline-block;width:80px;white-space:nowrap;overflow:hidden">Own box cut</a></p>
<div style="width:100px;overflow:hidden"><a class="btn" style="display:inline-block;white-space:nowrap">Cut by a narrower ancestor</a></div>
<div style="width:250px;overflow-x:auto"><div style="width:90px;overflow:hidden"><a class="btn" style="display:inline-block;white-space:nowrap">Cut inside a scroller</a></div></div>
<div style="width:300px;overflow:hidden"><a class="btn" style="display:inline-block;white-space:nowrap">Fits</a></div>
<div style="width:150px;overflow-x:auto"><a class="btn" style="display:inline-block;white-space:nowrap">Wide but scrollable sideways</a></div>
<div style="position:absolute;width:1px;height:1px;overflow:hidden"><a class="btn" style="display:inline-block;white-space:nowrap">Screen reader only</a></div>
</main></body></html>"""


def test_translation_sweep_reports_labels_cut_off_by_hidden_overflow(site):
    """The sweep's clipped check finds labels cut off by their own box or a hidden-overflow ancestor
    below the first sideways scroller, and ignores scrollable and screen-reader-only labels."""
    browser, _ = site
    page = browser.new_page(viewport={"width": 320, "height": 600})
    try:
        page.set_content(CLIP_FIXTURE)
        page.add_script_tag(path=str(ROOT / "scripts/hillclimb/translation-checks.js"))
        found = [line for line in page.evaluate("() => window.translationChecks(null)") if line.startswith("clipped:")]
        labels = [re.search(r'"([^"]*)"', line).group(1) for line in found]
        assert labels == ["Own box cut", "Cut by a narrower ancestor", "Cut inside a scroller"], found
        assert "in a 80px box" in found[0] and "cut off by div (100px)" in found[1] and "cut off by div (90px)" in found[2], found
    finally:
        page.close()


MOTION_PAGES = ["index.html", "projects/index.html", "projects/rvl-cdip-classifier.html",
                "projects/wave-laboratory.html", "projects/mailroom-ml/report.html"]
MOTION_STATE = """() => ({
  running: [...new Set(document.getAnimations().filter(a => a.playState === 'running')
    .map(a => a.animationName || a.transitionProperty))],
  counting: document.querySelectorAll('.is-counting, .sv-real').length,
  stats: [...document.querySelectorAll('.stat-value')].map(v => v.textContent),
  faded: [...document.querySelectorAll('.page, .rv, figure.chart .mark :is(.bar, .dot, .link), .gate :is(rect, path)')]
    .filter(el => getComputedStyle(el).opacity !== '1').length,
  title: (el => el ? getComputedStyle(el).viewTransitionName : 'none')(document.querySelector('h1.page-title')),
  scroll: getComputedStyle(document.documentElement).scrollBehavior,
})"""
RUNNING = """() => [...new Set(document.getAnimations().filter(a => a.playState === 'running')
  .map(a => a.animationName || a.transitionProperty))]"""
SOURCE_STATS = """async () => {
  const html = await (await fetch(location.href)).text();
  return [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('.stat-value')].map(v => v.textContent);
}"""


def exercise_motion(page, base, path, print_media=False):
    """Load a page and pull every motion trigger the site has: theme toggle, card hover, scrolling.
    Running animations are sampled just after each trigger, while a short fade would still be running."""
    page.goto(base + path)
    page.wait_for_timeout(250)
    running = set()
    if print_media:
        page.evaluate("dispatchEvent(new Event('beforeprint'))")
    else:
        page.locator(".theme-toggle").click()
        page.wait_for_timeout(30)
        running.update(page.evaluate(RUNNING))
    card = page.locator("#wave-laboratory h3 a, .card h3 a").first
    if card.count():
        card.hover()
        page.wait_for_timeout(30)
        running.update(page.evaluate(RUNNING))
    for top in ("document.body.scrollHeight / 2", "document.body.scrollHeight"):
        page.evaluate(f"window.scrollTo({{ top: {top}, behavior: 'instant' }})")
        page.wait_for_timeout(200)
        running.update(page.evaluate(RUNNING))
    page.wait_for_timeout(100)
    state = page.evaluate(MOTION_STATE)
    state["running"] = sorted(running.union(state["running"]))
    state["source_stats"] = page.evaluate(SOURCE_STATS)
    return state


@pytest.mark.parametrize("condition", ["reduced-motion", "forced-colours", "print"])
@pytest.mark.parametrize("path", MOTION_PAGES)
def test_motion_is_off_under_reduced_motion_print_and_forced_colours(site, condition, path):
    """Track 2's matrix: stat count-up, page transitions, the cover ride, chart draw-in, card reveals,
    the reading bar and the theme cross-fade all stand still, and every value and mark shows in full."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    try:
        page.emulate_media(reduced_motion="reduce" if condition == "reduced-motion" else "no-preference",
                           forced_colors="active" if condition == "forced-colours" else "none",
                           media="print" if condition == "print" else "screen")
        state = exercise_motion(page, base, path, print_media=condition == "print")
        assert state["running"] == [], state
        assert state["counting"] == 0 and state["faded"] == 0, state
        assert state["stats"] == state["source_stats"], state  # every stat shows the value in the HTML
        if condition != "print":  # a printout never navigates or scrolls, so these are moot there
            assert state["title"] == "none", state
            assert state["scroll"] == "auto", state
    finally:
        page.close()


HOVER_MOVES = [  # (page, hover or keyboard focus, trigger, what moves, pseudo-element)
    ("index.html", "hover", ".theme-toggle", ".theme-toggle", None),
    ("index.html", "hover", ".btn", ".btn", None),
    ("index.html", "hover", "a.chip", "a.chip", None),
    ("index.html", "focus", "a.chip", "a.chip", None),
    ("index.html", "hover", ".explore a.explore-card", ".explore a.explore-card strong", "::after"),
    ("index.html", "focus", ".explore a.explore-card", ".explore a.explore-card strong", "::after"),
    ("index.html", "hover", ".card h3 a", ".card", None),
    ("index.html", "hover", ".more", ".more .icon-go", None),
    ("projects/index.html", "hover", "#aeroglobe h3 a", "#aeroglobe .card-cover svg", None),
    ("projects/index.html", "focus", "#aeroglobe h3 a", "#aeroglobe .card-cover svg", None),
]


# Resolves once the element's own running, finite transitions and animations (its pseudo-elements'
# included) have finished, so the transform read next is the settled value.
SETTLE_ANIMATIONS = """el => Promise.all(document.getAnimations()
    .filter(a => a.effect && a.effect.target === el && a.playState === 'running'
                 && a.effect.getComputedTiming().endTime !== Infinity)
    .map(a => a.finished.catch(() => {})))"""


@pytest.mark.parametrize("condition", ["reduced-motion", "forced-colours", "allowed"])
def test_hover_and_focus_states_do_not_move_under_reduced_motion_or_forced_colours(site, condition):
    """Hover keeps its colour and shadow, but nothing lifts, turns, slides or zooms for a reader who asked
    for less motion or uses forced colours. With neither, every listed target does move (the control)."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    try:
        page.emulate_media(reduced_motion="reduce" if condition == "reduced-motion" else "no-preference",
                           forced_colors="active" if condition == "forced-colours" else "none")
        moved = {}
        for path, how, trigger, target, pseudo in HOVER_MOVES:
            if page.url != base + path:
                page.goto(base + path)
            control = page.locator(trigger).first
            control.scroll_into_view_if_needed()
            # let a scroll reveal finish first: site.js drops .rv about a second after the card comes in
            control.evaluate("el => new Promise(done => { const t0 = performance.now(); (function wait() {"
                             " if (!el.closest('.rv') || performance.now() - t0 > 3000) done();"
                             " else setTimeout(wait, 50); })(); })")
            page.mouse.move(0, 0)
            if how == "hover":
                control.hover()
            else:  # a key press first, so the browser treats the focus as keyboard focus (:focus-visible)
                page.keyboard.press("Shift")
                control.focus()
                assert control.evaluate("el => el.matches(':focus-visible')"), (how, trigger)
            # Wait for the target's transitions to finish rather than a fixed delay.
            page.locator(target).first.evaluate(SETTLE_ANIMATIONS)
            moved[f"{path} {how} {target}{pseudo or ''}"] = page.locator(target).first.evaluate(
                "(el, pseudo) => getComputedStyle(el, pseudo).transform", pseudo)
            control.evaluate("el => el.blur()")
        if condition == "allowed":
            assert all(value != "none" for value in moved.values()), [k for k, v in moved.items() if v == "none"]
        else:
            assert all(value == "none" for value in moved.values()), {k: v for k, v in moved.items() if v != "none"}
    finally:
        page.close()


def test_stat_count_up_never_leaves_a_zero_on_screen(site):
    """A stat that is only partly in view still counts to its real value; it never sits at 0."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="no-preference")
    try:
        page.goto(base + "projects/wave-laboratory.html")
        page.wait_for_timeout(300)
        real = page.evaluate("""() => {
          const el = document.querySelector('.stat-value.is-counting');
          el.id = 'probe';
          const box = el.getBoundingClientRect();
          window.scrollTo({ top: scrollY + box.top - innerHeight + box.height * 0.3, behavior: 'instant' });
          return el.querySelector('.sv-real').textContent;
        }""")
        page.wait_for_timeout(1500)
        state = page.evaluate("""() => {
          const el = document.getElementById('probe'), box = el.getBoundingClientRect();
          return { text: el.textContent, counting: el.classList.contains('is-counting'),
                   inView: (Math.min(box.bottom, innerHeight) - Math.max(box.top, 0)) / box.height };
        }""")
        assert 0.1 < state["inView"] < 0.6, state
        assert state == {**state, "text": real, "counting": False}, (real, state)
    finally:
        page.close()


@pytest.mark.parametrize("turned_on", ["reduced-motion", "forced-colours"])
def test_stat_count_up_stops_when_motion_preferences_change_after_load(site, turned_on):
    """Stats below the fold wait to count; turning on reduced motion or forced colours later shows
    every real value at once, and scrolling to them starts no count."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="no-preference")
    try:
        page.goto(base + "projects/wave-laboratory.html")
        page.wait_for_timeout(300)
        real = page.evaluate("[...document.querySelectorAll('.stat-value .sv-real')].map(e => e.textContent)")
        assert real, "the page should have stats waiting to count"
        page.emulate_media(reduced_motion="reduce" if turned_on == "reduced-motion" else "no-preference",
                           forced_colors="active" if turned_on == "forced-colours" else "none")
        page.wait_for_timeout(100)
        page.evaluate("window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })")
        page.wait_for_timeout(150)
        state = page.evaluate("""() => ({
          counting: document.querySelectorAll('.is-counting, .sv-real').length,
          values: [...document.querySelectorAll('.stat-value')].map(e => e.textContent) })""")
        assert state["counting"] == 0, state
        assert all(value in state["values"] for value in real), (real, state)
    finally:
        page.close()


LIVE_SITE = """<!doctype html><style>@view-transition { navigation: auto }
h1 { view-transition-name: page-title } .page-cover { view-transition-name: page-cover }</style>
<h1 class="page-title">Claims Desk MCP</h1><div class="page-cover">cover</div>"""


@pytest.mark.parametrize("link, scroll, layout, destination, kept", [
    ("Live site", 0, "normal", None, ["page-title", "page-cover"]),
    ("Live site", 5000, "normal", None, ["none", "none"]),
    ("All projects", 0, "normal", None, ["none", "none"]),
    ("Live site", 0, "cover-below", None, ["page-title", "none"]),
    ("Live site", 0, "title-above", None, ["none", "page-cover"]),
    ("Live site", 0, "normal", "/resume/about.html", ["none", "none"]),
    ("unlisted", 0, "normal", "/another-project/", ["none", "none"]),
])
def test_project_title_and_drawing_carry_over_to_its_live_site(site, link, scroll, layout, destination, kept):
    """Leaving a project page for that project's live site on the same origin keeps the shared transition names."""
    browser, _ = site
    page = browser.new_page(viewport={"width": 1280, "height": 900}, reduced_motion="no-preference")
    page.set_default_timeout(8000)
    origin = "https://exios66.github.io"

    def serve(route):
        path = urlsplit(route.request.url).path
        file = ROOT / "docs" / path.removeprefix("/resume/")
        if path in ("/claims-desk-mcp/", "/another-project/"):
            route.fulfill(content_type="text/html", body=LIVE_SITE)
        elif path.startswith("/resume/") and file.is_file():
            route.fulfill(path=file)
        else:
            route.abort()

    try:
        page.route("**/*", serve)
        page.goto(f"{origin}/resume/projects/claims-desk-mcp.html")
        if layout != "normal":
            # Independent visibility: a short viewport can put the drawing below the fold;
            # scrolling past the title can leave only the drawing visible.
            selector = ".page-cover" if layout == "cover-below" else "h1.page-title"
            top = "100vh" if layout == "cover-below" else "-200px"
            page.locator(selector).evaluate("(el, top) => el.style.cssText = 'position:fixed;top:' + top + ';height:100px'", top)
        if destination:
            page.evaluate("""({link, destination}) => {
                const a = link === 'unlisted' ? document.body.appendChild(document.createElement('a')) : document.querySelector('.project-nav a');
                a.textContent = link; a.href = destination;
            }""", {"link": link, "destination": destination})
        # Added after site.js's own handler, so it reads the names the browser is about to capture.
        page.evaluate("""top => {
          scrollTo({ top, behavior: 'instant' });
          addEventListener('pageswap', event => sessionStorage.setItem('names', JSON.stringify([!!event.viewTransition,
            ...['h1.page-title', '.page-cover'].map(part => getComputedStyle(document.querySelector(part)).viewTransitionName)])));
        }""", scroll)
        # A click from script: a pointer click would first scroll the link back into view.
        page.get_by_role("link", name=link, exact=True).first.evaluate("link => link.click()")
        page.wait_for_url(lambda url: not url.endswith("/projects/claims-desk-mcp.html"))
        names = json.loads(page.evaluate("sessionStorage.getItem('names')"))
        assert names == [True, *kept], names
    finally:
        page.close()


def test_page_still_appears_when_site_js_never_runs(site):
    """The head hides .page until site.js plays the enter; if site.js is blocked or fails to load,
    the stylesheet's fallback still reveals the page."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900}, reduced_motion="no-preference")
    try:
        page.route("**/site.js*", lambda route: route.abort())
        page.goto(base + "index.html")
        assert page.evaluate("document.documentElement.classList.contains('page-pending')")
        page.wait_for_timeout(3500)
        assert page.evaluate("getComputedStyle(document.querySelector('.page')).opacity") == "1"
    finally:
        page.close()


def test_motion_matrix_control_sees_motion_when_allowed(site):
    """The same triggers do start motion without those preferences, so the matrix above cannot pass vacuously."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900}, reduced_motion="no-preference")
    try:
        page.goto(base + "projects/rvl-cdip-classifier.html")
        assert page.evaluate("document.querySelectorAll('.stat-value .sv-real').length") >= 1
        assert page.evaluate("getComputedStyle(document.querySelector('h1.page-title')).viewTransitionName") == "page-title"
        page.locator(".theme-toggle").click()
        page.wait_for_timeout(30)
        assert "background-color" in page.evaluate(RUNNING)
        assert page.evaluate("getComputedStyle(document.documentElement).scrollBehavior") == "smooth"
        page.goto(base + "projects/index.html")
        page.locator("#wave-laboratory").scroll_into_view_if_needed()
        page.locator("#wave-laboratory h3 a").hover()
        page.wait_for_timeout(200)
        assert page.evaluate("document.querySelector('#wave-laboratory .cv-ride').getAnimations().length") == 1
    finally:
        page.close()


SETTLED = "() => document.getAnimations().every(a => a.playState !== 'running' || a.effect.getComputedTiming().endTime === Infinity)"


@pytest.mark.parametrize("engine", ["chromium", "firefox", "webkit"])
@pytest.mark.parametrize("width", [320, 375, 768, 1280])
def test_header_search_opens_from_its_icon_and_closes_again(site, engines, engine, width):
    """The Search link stretches into a field over its own row; every way out puts the header back."""
    _, base = site
    page = engines(engine).new_page(viewport={"width": width, "height": 800}, reduced_motion="no-preference")
    try:
        page.goto(base + "about.html")
        page.evaluate("document.fonts.ready")
        page.wait_for_function(SETTLED)
        link = page.get_by_role("link", name="Search", exact=True)
        field = page.get_by_label("Search this site")
        others = page.locator(".nav-list li:not(:has([data-search-shortcut]), :has(.theme-toggle), :first-child) a")
        expect(field).to_be_hidden()
        # Not opened yet, the field takes no room, though it is already in the page.
        assert page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth") <= 0
        # Its height alone: Playwright may scroll a little to click.
        header = "() => document.querySelector('.site-header').offsetHeight"
        before = page.evaluate(header)

        def closed():
            expect(field).to_be_hidden()
            page.wait_for_function(SETTLED)
            for other in others.all():
                expect(other).to_be_visible()
                assert other.evaluate("a => getComputedStyle(a.parentNode).opacity") == "1"
            assert page.evaluate(header) == before

        link.click()
        expect(field).to_be_focused()
        page.wait_for_function(SETTLED)
        bar = page.locator(".nav-search").bounding_box()
        toggle = page.locator(".theme-toggle").bounding_box()
        assert bar["x"] >= 0 and bar["x"] + bar["width"] <= toggle["x"], (bar, toggle)
        assert bar["width"] >= min(236, width - 32 - 52), bar
        assert bar["height"] >= 44 and page.evaluate(header) == before
        # No link shows through the field or can be reached behind it.
        covered = page.evaluate("""() => {
          const bar = document.querySelector('.nav-search').getBoundingClientRect();
          return [...document.querySelectorAll('.site-title, .nav-list li')].filter(el => {
            const b = el.getBoundingClientRect();
            return !el.querySelector('.nav-search') && b.width && getComputedStyle(el).visibility !== 'hidden' &&
              b.right > bar.left + 1 && b.left < bar.right - 1 && b.bottom > bar.top + 1 && b.top < bar.bottom - 1;
          }).map(el => el.textContent.trim());
        }""")
        assert covered == [], covered
        title = page.locator(".site-title")
        expect(title).to_be_visible() if width > 720 else expect(title).to_be_hidden()
        assert page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth") <= 0

        page.keyboard.press("Escape")
        closed()
        expect(link).to_be_focused()
        link.click()
        page.get_by_role("button", name="Close search").click()
        closed()
        expect(link).to_be_focused()
        link.click()
        page.locator("h1").click()  # never a link, wherever the words below it wrap
        closed()
        link.click()
        page.set_viewport_size({"width": width + 40, "height": 800})
        expect(field).to_be_hidden()
        page.set_viewport_size({"width": width, "height": 800})
        link.click()
        field.fill("EEG & sleep")
        field.press("Enter")
        expect(page).to_have_url(re.compile(r"search\.html\?q=EEG\+%26\+sleep$"))
        expect(page.locator("#site-search-input")).to_have_value("EEG & sleep")
    finally:
        page.close()


@pytest.mark.parametrize("place", ["terminal", "museum"])
def test_slash_leaves_the_header_alone_while_it_is_put_away(site, place):
    """The terminal and the museum hide the header, so "/" opens nothing there that would still be open after logging out."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1024, "height": 640}, reduced_motion="reduce")
    link = page.get_by_role("link", name="About", exact=True).first
    try:
        page.goto(base + "emergence.html")
        expect(link).to_be_visible()
        dialog = _open_museum(page, base)
        if place == "terminal":
            page.keyboard.press("Escape")
            expect(dialog).to_be_hidden()
        expect(link).to_be_hidden()
        page.evaluate("document.activeElement.blur()")
        page.keyboard.press("/")
        if place == "museum":
            page.keyboard.press("Escape")
            expect(dialog).to_be_hidden()
        page.get_by_role("button", name="← Log out").press("Enter")  # a mouse click would close the field by itself
        expect(link).to_be_visible()
        expect(page.locator(".nav-search.is-open")).to_have_count(0)
        page.evaluate("document.activeElement.blur()")
        page.keyboard.press("/")
        expect(page.get_by_label("Search this site")).to_be_focused()
    finally:
        page.close()


@pytest.mark.parametrize("path", ["about.html", "search.html"])
def test_the_search_links_glass_sits_beside_its_word(site, path):
    """The glass and the current page's pill are separate drawings, so the search page keeps both."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    try:
        page.goto(base + path)
        glass = page.locator("[data-search-shortcut]").evaluate("""a => { const s = getComputedStyle(a, '::after');
            const words = document.createRange(); words.selectNode(a.firstChild);
            return [s.position, s.maskImage.startsWith('url('), Math.round(words.getBoundingClientRect().left
              - a.getBoundingClientRect().left - parseFloat(getComputedStyle(a).paddingLeft) - parseFloat(s.width))]; }""")
        assert glass == ["static", True, 6], glass
    finally:
        page.close()


def test_the_header_field_becomes_the_search_pages_field_and_no_other(site):
    """Submitting the header search hands its box to the search page's; leaving for any other page does not."""
    browser, base = site
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    # Added on load, so it reads the names after the site's own listener has set them.
    context.add_init_script("""addEventListener('load', () => addEventListener('pageswap', e => {
        const field = document.querySelector('.nav-search');
        sessionStorage.named = String(!!e.viewTransition) + ' ' + (field && field.style.viewTransitionName); }));""")
    page = context.new_page()
    try:
        for leave, name in (("search", "search-field"), ("elsewhere", "")):
            for _ in range(4):  # a busy machine may skip the transition; the names are only set when one runs
                page.goto(base + "about.html")
                page.keyboard.press("/")
                expect(page.get_by_label("Search this site")).to_be_focused()
                if leave == "search":
                    page.keyboard.type("EEG")
                    page.keyboard.press("Enter")
                    page.wait_for_url("**/search.html?q=EEG")
                else:
                    page.evaluate("document.querySelector('.site-nav a[href*=research]').click()")
                    page.wait_for_url("**/research.html")
                ran, _, given = page.evaluate("sessionStorage.named").partition(" ")
                if ran == "true":
                    break
            assert ran == "true", "no page transition ran in four tries"
            assert given == name, (leave, given)
    finally:
        context.close()


def test_the_forecast_panels_edge_light_never_moves(site):
    """The edge has a light, and moving the pointer over the panel changes nothing about it."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 1000})
    try:
        page.goto(base + "index.html")
        panel = page.locator(".forecast")
        light = "p => getComputedStyle(p, '::before').backgroundImage"
        still = panel.evaluate(light)
        assert "radial-gradient" in still
        for x, y in ((40, 60), (300, 200)):
            panel.hover(position={"x": x, "y": y})
            assert panel.evaluate(light) == still
    finally:
        page.close()


@pytest.mark.parametrize("was,now", [("5%", "31%"), ("31%", "5%"), ("99%", "100%"), ("9.5%", "31%")])
def test_the_percentage_rolls_between_figures_of_any_length(site, was, now):
    """Digits line up from the right, so a figure that gains or loses one still rolls, and the page never hangs."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 1000})
    try:
        page.goto(base + "index.html")
        page.evaluate("""([was, now]) => { document.querySelector('div.wide-readout strong').textContent = was;
            document.querySelector('div.narrow-readout strong').textContent = now; }""", [was, now])
        # Not awaited inside the page: a loop that never ends fails here after five seconds.
        page.evaluate("() => { setTimeout(() => document.querySelector('label[for=narrow]').click()); }")
        page.wait_for_function("document.querySelector('.roll')", timeout=5000)
        assert page.evaluate("[...document.querySelectorAll('.roll i')].map(i => i.textContent[0]).join('')") == now
        expect(page.locator(".roll")).to_have_count(0)
    finally:
        page.close()


@pytest.mark.parametrize("change", [{"media": "print"}, {"reduced_motion": "reduce"}, {"forced_colors": "active"}],
                         ids=["print", "reduced-motion", "forced-colours"])
def test_the_real_percentage_shows_if_the_page_changes_mid_roll(site, change):
    """Paper, reduced motion and forced colours show the number itself, never the rolling copy laid over it."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 1000})
    try:
        page.goto(base + "index.html")
        # The roll is held open by never running its clean-up timer, so the check cannot race it.
        look = """() => { const roll = document.querySelector('.roll'), now = document.querySelector('.is-rolling');
            return [getComputedStyle(roll).display, getComputedStyle(now).color === 'rgba(0, 0, 0, 0)']; }"""
        page.evaluate("() => { window.setTimeout = () => 0; document.querySelector('label[for=narrow]').click(); }")
        assert page.evaluate(look) == ["flex", True]
        page.emulate_media(**change)
        assert page.evaluate(look) == ["none", False]
    finally:
        page.close()


@pytest.mark.parametrize("engine", ["chromium", "firefox", "webkit"])
def test_slash_brings_the_search_field_into_view_on_a_scrolled_phone(site, engines, engine):
    """The header scrolls away on phones, so opening search from the keyboard goes back up to it."""
    _, base = site
    page = engines(engine).new_page(viewport={"width": 375, "height": 740})
    try:
        page.goto(base + "about.html")
        page.evaluate("scrollTo(0, 1200)")
        page.wait_for_function("scrollY > 1000")
        page.keyboard.press("/")
        field = page.get_by_label("Search this site")
        expect(field).to_be_focused()
        expect(field).to_be_in_viewport(ratio=1)
    finally:
        page.close()


def test_the_category_menu_closes_from_the_height_it_has_now(site):
    """The cards follow the menu's edge as it closes, so a menu that rewrapped while open is measured again."""
    browser, base = site
    page = browser.new_page(viewport={"width": 700, "height": 800}, reduced_motion="reduce")
    try:
        page.goto(base + "projects/index.html")
        button = page.locator(".project-jump button")
        menu = page.locator("#project-categories")
        button.click()
        wide = menu.evaluate("p => p.offsetHeight")
        page.set_viewport_size({"width": 320, "height": 800})
        narrow = menu.evaluate("p => p.offsetHeight")
        assert narrow > wide
        button.click()
        assert menu.evaluate("p => p.style.getPropertyValue('--tall')") == str(narrow) + "px"
    finally:
        page.close()


def test_header_search_leaves_new_tab_clicks_and_tabbing_alone(site):
    """A Ctrl or Command click still opens the search page in a tab, and tabbing out closes the field."""
    browser, base = site
    context = browser.new_context(viewport={"width": 1280, "height": 800})
    page = context.new_page()
    try:
        page.goto(base + "about.html")
        link = page.get_by_role("link", name="Search", exact=True)
        with context.expect_page() as opened:
            link.click(modifiers=["ControlOrMeta"])
        opened.value.wait_for_url(re.compile(r"search\.html$"))
        field = page.get_by_label("Search this site")
        expect(field).to_be_hidden()
        # Shift, Alt, Meta and the other buttons stay the browser's too. The page's last word keeps this test on the page.
        kept = link.evaluate("""a => [{shiftKey: true}, {altKey: true}, {metaKey: true}, {button: 1}].map(how => {
            let kept; addEventListener('click', e => { kept = !e.defaultPrevented; e.preventDefault(); }, {once: true});
            a.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, ...how})); return kept; })""")
        assert kept == [True] * 4
        expect(field).to_be_hidden()
        link.press("Enter")
        expect(field).to_be_focused()
        page.keyboard.press("Tab")
        expect(page.get_by_role("button", name="Close search")).to_be_focused()
        page.keyboard.press("Tab")
        expect(page.locator(".theme-toggle")).to_be_focused()
        expect(field).to_be_hidden()
        link.press("Enter")
        page.keyboard.press("Shift+Tab")
        expect(link).to_be_focused()
        expect(field).to_be_hidden()
        # A page kept by the browser comes back with its header as it was.
        link.press("Enter")
        page.evaluate("dispatchEvent(new Event('pagehide'))")
        expect(field).to_be_hidden()
    finally:
        context.close()


@pytest.mark.parametrize("condition", ["reduced-motion", "forced-colours", "allowed"])
def test_interface_motion_obeys_the_visitors_preferences(site, condition):
    """Search field, theme icon, category menu and forecast digits all move when motion is allowed,
    and all change at once, with the same end state, when it is not."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812},
                            reduced_motion="reduce" if condition == "reduced-motion" else "no-preference",
                            forced_colors="active" if condition == "forced-colours" else "none")
    moves = condition == "allowed"
    icons = "() => [...document.querySelectorAll('.theme-toggle .icon')].filter(i => i.getClientRects().length).length"
    try:
        page.goto(base + "projects/index.html")
        page.wait_for_function(SETTLED)
        # One evaluate per moment: what runs right after the click, before any frame can pass.
        ran = page.evaluate("""() => { document.querySelector('[data-search-shortcut]').click();
            return document.getAnimations().length; }""")
        assert (ran > 0) == moves
        expect(page.get_by_label("Search this site")).to_be_focused()
        page.keyboard.press("Escape")
        page.wait_for_function(SETTLED)
        if moves:  # the first time too, the close button starts from the link's own icon
            page.reload()
            page.wait_for_function(SETTLED)
            start = page.evaluate("""() => { document.querySelector('[data-search-shortcut]').click();
                return getComputedStyle(document.querySelector('.nav-search button')).translate; }""")
            assert float(start.split("px")[0]) < -20, start
            page.keyboard.press("Escape")
            page.wait_for_function(SETTLED)

        both = page.evaluate("() => { document.querySelector('.theme-toggle').click(); return (" + icons + ")(); }")
        assert both == (2 if moves else 1)
        page.wait_for_function("() => (" + icons + ")() === 1")

        menu = page.locator("#project-categories")
        toggle = "() => { document.querySelector('.project-jump button').click(); return document.getAnimations().length; }"
        assert (page.evaluate(toggle) > 0) == moves
        page.wait_for_function(SETTLED)
        expect(menu.locator("a").last).to_be_visible()
        assert menu.evaluate("p => [...p.children].every(a => getComputedStyle(a).opacity === '1')")
        if moves:  # still drawn while it folds back under the button: held at 100 ms, so a slow machine cannot miss it
            display, fold = page.evaluate("""() => { document.querySelector('.project-jump button').click();
                const running = document.getAnimations(), menu = document.querySelector('#project-categories');
                running.forEach(a => { a.pause(); a.currentTime = 100; });
                const now = getComputedStyle(menu), seen = [now.display, now.clipPath];
                running.forEach(a => a.play());
                return seen; }""")
            assert display == "flex" and 5 < float(re.search(r"([\d.]+)%", fold)[1]) < 95, (display, fold)
        else:
            assert page.evaluate(toggle) == 0
        expect(menu).to_be_hidden()

        page.goto(base + "index.html")
        rolling = page.evaluate("""() => { document.querySelector('label[for=narrow]').click();
            const roll = document.querySelector('.roll');
            return roll && [roll.getAttribute('aria-hidden'), roll.children.length, getComputedStyle(roll).fontVariantNumeric]; }""")
        assert rolling == (["true", 3, "tabular-nums"] if moves else None)
        readout = page.locator("div.narrow-readout strong")
        expect(page.locator(".roll")).to_have_count(0)
        assert readout.inner_html() == "31%"
        assert readout.evaluate("s => getComputedStyle(s).color !== 'rgba(0, 0, 0, 0)'")
    finally:
        page.close()


def test_a_script_may_list_the_animations_of_a_page_transition(site, engines):
    """WebKit's page process crashed when a script listed the animations while a rule of ours faded out the old title
    and cover. The browser's own fade is safe, so this fails if such a rule comes back."""
    _, base = site
    page = engines("webkit").new_page(viewport={"width": 320, "height": 800}, reduced_motion="no-preference")
    try:
        for _ in range(2):
            page.goto(base + "about.html")
            page.wait_for_function(SETTLED)
            page.locator('main a[href*="projects/"]').first.click()
            page.wait_for_function(SETTLED)
            page.wait_for_url("**/projects/**")
            expect(page.locator("h1")).to_be_visible()
    finally:
        if not page.is_closed():
            page.close()


def test_home_buttons_arrive_one_after_another(site):
    """The hero buttons follow the page's entrance in reading order, and rest exactly where they belong."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900}, reduced_motion="no-preference")
    try:
        page.add_init_script("""new MutationObserver(() => { if (window.__delays || !document.querySelector('.page.is-entered')) return;
            window.__delays = [...document.querySelectorAll('.hero .btn')].map(b => b.getAnimations()
              .filter(a => a.animationName).map(a => a.effect.getTiming().delay)).flat();
          }).observe(document, {subtree: true, attributes: true, attributeFilter: ['class']});""")
        page.goto(base + "index.html")
        page.wait_for_function("window.__delays")
        delays = page.evaluate("window.__delays")
        assert len(delays) == 3 and delays == sorted(set(delays)), delays
        page.wait_for_function("!document.querySelector('.is-entered')")
        assert page.evaluate("[...document.querySelectorAll('.hero .btn')].map(b => getComputedStyle(b).translate)") == ["none"] * 3
    finally:
        page.close()


# --- Visitor analytics (Microsoft Clarity) ------------------------------------

PUBLISHED = "https://exios66.github.io/resume/"
CLARITY_EVENTS = ["resume_pdf_download", "outbound_github", "outbound_linkedin", "outbound_email"]


def published_context(browser, clarity_id, init_script=None, clarity_blocked=False):
    """Serve docs/ as the published site, with the clarity-project meta set to clarity_id.

    Returns (context, clarity_requests). Requests to clarity.ms get an empty script,
    so the page keeps Clarity's own queue and the test can read the queued calls.
    With clarity_blocked the tag request fails, as it does under a content blocker.
    """
    context = browser.new_context(reduced_motion="reduce")
    if init_script:
        context.add_init_script(init_script)
    requests = []

    def serve(route):
        path = route.request.url.split("exios66.github.io", 1)[1].split("?", 1)[0].split("#", 1)[0]
        if not path.startswith("/resume/"):
            route.fulfill(status=404, body="")
            return
        rel = path[len("/resume/"):] or "index.html"
        file = ROOT / "docs" / rel
        if not file.is_file():
            route.fulfill(status=404, body="")
            return
        body = file.read_bytes()
        if file.suffix == ".html":
            text = body.decode("utf-8")
            text, count = re.subn(r'(<meta name="clarity-project" content=")[^"]*(")',
                                  lambda m: m.group(1) + clarity_id + m.group(2), text)
            if count == 0 and clarity_id:
                text = text.replace("</head>", f'<meta name="clarity-project" content="{clarity_id}">\n</head>', 1)
            body = text.encode("utf-8")
        route.fulfill(status=200, body=body, headers={"content-type": {
            ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript",
            ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json",
            ".woff2": "font/woff2"}.get(file.suffix, "application/octet-stream")})

    def clarity(route):
        requests.append(route.request.url)
        if clarity_blocked:
            route.abort("blockedbyclient")
            return
        route.fulfill(status=200, body="", headers={"content-type": "text/javascript"})

    context.route("https://exios66.github.io/**", serve)
    context.route("https://www.clarity.ms/**", clarity)
    context.route("https://*.clarity.ms/**", clarity)
    return context, requests


def test_clarity_loads_only_on_the_published_host(site):
    browser, base = site
    context, requests = published_context(browser, "testid1234")
    try:
        page = context.new_page()
        assert page.goto(PUBLISHED + "index.html").ok
        page.wait_for_load_state("load")
        assert requests == ["https://www.clarity.ms/tag/testid1234"]
        assert page.evaluate("typeof window.clarity") == "function"
        # The footer tells visitors about Clarity only while it actually runs.
        expect(page.locator(".site-footer .privacy-note")).to_be_visible()
    finally:
        context.close()

    # The same build opened locally (the test server) never contacts Clarity,
    # even when the page carries a valid ID.
    local = browser.new_context()
    seen = []
    local.route("**/clarity.ms/**", lambda route: (seen.append(route.request.url), route.abort()))
    try:
        page = local.new_page()
        def with_id(route):
            response = route.fetch()
            route.fulfill(response=response, body=response.text().replace(
                'name="clarity-project" content=""', 'name="clarity-project" content="testid1234"'))
        page.route(base + "index.html", with_id)
        assert page.goto(base + "index.html").ok
        page.wait_for_load_state("load")
        assert seen == []
        assert page.evaluate("typeof window.clarity") == "undefined"
    finally:
        local.close()


@pytest.mark.parametrize("clarity_id,init_script", [
    ("", None),
    ("ABC123DEF", None),
    ('abc" onload=x', None),
    ("testid1234", "Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', {get: () => true})"),
    ("testid1234", "Object.defineProperty(Navigator.prototype, 'doNotTrack', {get: () => '1'})"),
    ("testid1234", "window.doNotTrack = '1'"),
    ("testid1234", "Object.defineProperty(Navigator.prototype, 'doNotTrack', {get: () => 'unspecified'});"
                   " window.doNotTrack = '1'"),
], ids=["empty", "uppercase", "markup", "gpc", "dnt", "window-dnt", "window-dnt-under-unspecified"])
def test_clarity_stays_off_without_a_valid_id_or_with_privacy_signals(site, clarity_id, init_script):
    browser, _ = site
    context, requests = published_context(browser, clarity_id, init_script)
    try:
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        assert page.goto(PUBLISHED + "index.html").ok
        page.wait_for_load_state("load")
        page.locator(".site-footer a[href*='github.com']").first.evaluate(
            "a => { window.addEventListener('click', e => e.preventDefault()); a.click(); }")
        assert requests == []
        assert page.evaluate("typeof window.clarity") == "undefined"
        assert errors == []
        expect(page.locator(".site-footer .privacy-note")).to_be_hidden()
    finally:
        context.close()


def test_clarity_note_stays_hidden_when_the_tag_is_blocked(site):
    browser, _ = site
    context, requests = published_context(browser, "testid1234", clarity_blocked=True)
    try:
        page = context.new_page()
        assert page.goto(PUBLISHED + "index.html").ok
        page.wait_for_load_state("load")
        assert requests == ["https://www.clarity.ms/tag/testid1234"]
        page.wait_for_timeout(300)
        # A blocked tag means Clarity is not running, so the footer makes no claim.
        expect(page.locator(".site-footer .privacy-note")).to_be_hidden()
    finally:
        context.close()


def test_clarity_click_events(site):
    browser, _ = site
    context, requests = published_context(browser, "testid1234")
    try:
        page = context.new_page()
        assert page.goto(PUBLISHED + "resume.html").ok
        page.wait_for_load_state("load")
        # A window listener runs after the site's document listener, so the event is
        # still recorded while the test keeps the page from navigating away.
        page.evaluate("window.addEventListener('click', e => e.preventDefault())")
        page.get_by_role("link", name="Download PDF").first.click()
        # A click on the icon inside a link counts as a click on the link.
        page.locator(".site-footer a[href*='github.com']").first.evaluate(
            """a => { const icon = a.appendChild(document.createElement('span')); icon.textContent = '*';
                     icon.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true})); }""")
        page.locator(".site-footer a[href*='linkedin.com']").first.click()
        page.locator(".site-footer a[href^='mailto:']").first.click()
        queued = page.evaluate("(window.clarity && window.clarity.q || []).map(args => Array.from(args))")
        events = [args[1] for args in queued if args and args[0] == "event"]
        assert events == CLARITY_EVENTS
        assert requests == ["https://www.clarity.ms/tag/testid1234"]
    finally:
        context.close()


def test_clarity_counts_only_the_resume_as_a_pdf_download(site):
    """Cited papers are PDFs too; only the résumé link sends resume_pdf_download."""
    browser, _ = site
    context, _ = published_context(browser, "testid1234")
    try:
        page = context.new_page()
        assert page.goto(PUBLISHED + "projects/mapreduce-reloaded.html").ok
        page.evaluate("window.addEventListener('click', e => e.preventDefault())")
        page.locator("main a[href$='mapreduce-osdi04.pdf']").first.click()
        queued = page.evaluate("(window.clarity && window.clarity.q || []).map(args => Array.from(args))")
        assert [args for args in queued if args and args[0] == "event"] == []
    finally:
        context.close()


def test_clarity_counts_links_opened_with_the_middle_button(site):
    browser, _ = site
    context, _ = published_context(browser, "testid1234")
    try:
        page = context.new_page()
        assert page.goto(PUBLISHED + "resume.html").ok
        page.evaluate("""() => { for (const type of ['click', 'auxclick'])
                                   window.addEventListener(type, e => e.preventDefault()); }""")
        page.locator(".site-footer a[href*='linkedin.com']").first.click(button="middle")
        page.get_by_role("link", name="Download PDF").first.click(button="middle")
        # A right-click opens the menu; it is not a visit.
        page.locator(".site-footer a[href*='github.com']").first.click(button="right")
        queued = page.evaluate("(window.clarity && window.clarity.q || []).map(args => Array.from(args))")
        assert [args[1] for args in queued if args and args[0] == "event"] == [
            "outbound_linkedin", "resume_pdf_download"]
    finally:
        context.close()


@pytest.mark.parametrize("width", [320, 375, 430])
def test_phone_project_categories(site, width):
    browser, base = site
    for scripts in (True, False):
        page = browser.new_page(viewport={"width": width, "height": 812},
                                java_script_enabled=scripts, reduced_motion="reduce")
        try:
            page.goto(base + "projects/index.html")
            page.evaluate("document.fonts.ready")
            categories = page.locator(".project-jump a")
            expect(categories).to_have_count(7)
            picker = page.get_by_role("button", name="Browse by category")
            if scripts:
                expect(picker).to_have_attribute("aria-expanded", "false")
                expect(categories.first).to_be_hidden()
                assert page.locator("#neuron-atlas h3").bounding_box()["y"] < 650
                picker.press("Enter")
                expect(picker).to_have_attribute("aria-expanded", "true")
                picker.press("Space")
                expect(categories.first).to_be_hidden()
                page.set_viewport_size({"width": 1280, "height": 812})
                expect(picker).to_be_hidden()
                expect(categories.first).to_be_visible()
                page.set_viewport_size({"width": width, "height": 812})
                picker.click()
            for link in categories.all():
                expect(link).to_be_visible()
                assert link.bounding_box()["height"] >= 44
            page.get_by_role("link", name="Insurance", exact=True).click()
            expect(page).to_have_url(base + "projects/index.html#insurance-pricing")
            expect(page.locator("#insurance-pricing")).to_be_in_viewport()
        finally:
            page.close()


def test_home_contact_links_print_their_addresses(site):
    """The chips read LinkedIn and GitHub on screen; a printed copy needs the addresses."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812})
    try:
        page.goto(base)
        links = page.locator(".home .contact a.chip")
        expect(links).to_have_text(["LinkedIn", "GitHub"], use_inner_text=True)
        expect(page.locator(".home .contact").get_by_role("link", name="LinkedIn", exact=True)).to_be_visible()
        expect(page.locator(".home .contact").get_by_role("link", name="GitHub", exact=True)).to_be_visible()
        page.emulate_media(media="print")
        expect(links).to_have_text(["LinkedIn: linkedin.com/in/jackjburleson", "GitHub: github.com/Exios66"],
                                   use_inner_text=True)
    finally:
        page.close()


@pytest.mark.parametrize("width", [320, 375, 430])
def test_phone_project_categories_do_not_shift_the_cards(site, width):
    """The category menu is in place before first paint, so the cards do not jump up (CLS stays under 0.01)."""
    browser, base = site
    context = browser.new_context(viewport={"width": width, "height": 900}, reduced_motion="reduce")
    context.add_init_script("""window.__cls = 0; new PerformanceObserver(l => { for (const e of l.getEntries())
        if (!e.hadRecentInput) window.__cls += e.value; }).observe({type: 'layout-shift', buffered: true});""")
    # A real network delivers the deferred site.js after first paint; a local server can beat it.
    context.route("**/assets/js/site.js*", lambda route: (time.sleep(0.4), route.continue_()))
    page = context.new_page()
    try:
        page.goto(base + "projects/index.html", wait_until="networkidle")
        page.wait_for_timeout(500)
        assert page.evaluate("window.__cls") < 0.01
        expect(page.get_by_role("button", name="Browse by category")).to_have_count(1)
    finally:
        context.close()


@pytest.mark.parametrize("width", [320, 375, 768, 1280])
def test_the_terminal_does_not_push_the_page_down_when_its_script_arrives(site, width):
    """The boot lines and the prompt hold their places from first paint, so a slow connection does not move the footer."""
    browser, base = site
    context = browser.new_context(viewport={"width": width, "height": 812}, reduced_motion="reduce")
    held = []
    context.route("**/assets/emergence/scope.js*", lambda route: held.append(route))
    page = context.new_page()
    try:
        page.goto(base + "emergence.html", wait_until="commit")
        expect(page.locator(".site-footer")).to_be_attached()
        page.evaluate("document.fonts.ready.then(() => 0)")
        assert not page.locator(".console").is_visible() and not page.locator(".boot").is_visible()
        before = page.locator(".site-footer").bounding_box()["y"]
        for _ in range(200):  # the script's request can reach this test a moment after the footer does
            if held:
                break
            page.wait_for_timeout(25)
        for route in held:
            route.continue_()
        expect(page.locator(".console .login")).to_be_visible()
        expect(page.locator(".boot")).to_be_visible()
        assert held and abs(page.locator(".site-footer").bounding_box()["y"] - before) <= 1
    finally:
        context.close()


def test_a_grid_in_a_side_panel_fades_out_instead_of_ending_in_an_edge(site):
    """The panel beside a wide card is taller than its drawing, so a drawing on a grid would show where it stops."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    try:
        page.goto(base + "projects/index.html")
        masks = page.locator(".cards-side > .card > .card-cover svg:has(.cv-grid)").evaluate_all("all => all.map(svg => getComputedStyle(svg).maskImage)")
        assert masks and all(mask.startswith("linear-gradient") for mask in masks), masks
    finally:
        page.close()


@pytest.mark.parametrize("path", ["about.html", "projects/index.html", "projects/mailroom-ml/report.html"])
@pytest.mark.parametrize("engine", ["chromium", "firefox", "webkit"])
def test_going_back_with_the_keyboard_never_lands_under_the_header(site, engines, engine, path):
    """WCAG 2.4.11: the sticky header does not cover the control that has focus, and jump links still stop just below it."""
    page = engines(engine).new_page(viewport={"width": 1280, "height": 720}, reduced_motion="reduce")
    base = site[1]
    try:
        page.goto(base + path)
        page.locator(".site-footer a").last.focus()
        stops = 0
        for _ in range(70):
            page.keyboard.press("Alt+Shift+Tab" if engine == "webkit" else "Shift+Tab")
            # WebKit scrolls to the control in the next frame, so look once that has been drawn.
            covered = page.evaluate("""async () => {
              for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
              const e = document.activeElement, header = document.querySelector('.site-header');
              if (e === document.body || header.contains(e)) return null;
              return e.getBoundingClientRect().bottom <= header.getBoundingClientRect().bottom ? e.outerHTML.slice(0, 120) : '';
            }""")
            if covered is None:
                break
            assert not covered, covered
            stops += 1
        assert stops > 20
        heading = page.locator("main h2[id]").nth(1)
        page.goto(base + path + "#" + heading.get_attribute("id"))
        page.wait_for_timeout(200)
        assert 76 <= heading.bounding_box()["y"] <= 92
        # The header's own controls sit in the space it reserves. Reaching one from halfway down leaves the page still.
        moved = page.evaluate("""async () => {
          const moved = [];
          for (const control of document.querySelectorAll('.site-header :is(a, button)')) {
            scrollTo(0, 600);
            control.focus();
            for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
            moved.push(scrollY - 600);
          }
          return moved;
        }""")
        assert len(moved) >= 7 and all(abs(by) < 1 for by in moved), moved  # Firefox keeps fractions of a pixel
    finally:
        page.close()


@pytest.mark.parametrize("width", [375, 1280])
def test_a_button_after_a_grid_stands_clear_of_it(site, width):
    """Home's terminal button and Writing's Owlcot button keep the space every other row of buttons has above it."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 900}, reduced_motion="reduce")
    try:
        for path, grid, name in (("index.html", ".explore", "Open the Owlcot terminal"),
                                 ("writing/index.html", ".writing-cards", "Read all entries on Owlcot")):
            page.goto(base + path)
            above, button = page.locator(grid).bounding_box(), page.get_by_role("link", name=name).bounding_box()
            assert button["y"] - (above["y"] + above["height"]) >= 20, path
    finally:
        page.close()


@pytest.mark.parametrize("width", [320, 375, 560, 768, 959, 960, 1280, 1600])
def test_cards_keep_their_parts_apart_and_home_rows_full(site, width):
    """No card draws its text over its tags, and the last row of featured cards reaches both edges of the grid."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 900}, reduced_motion="reduce")
    try:
        for name in ("index.html", "projects/index.html"):
            page.goto(base + name)
            page.evaluate("document.fonts.ready")
            overlaps = page.evaluate("""() => [...document.querySelectorAll('.card')].flatMap(card => {
                const parts = [...card.children].map(part => part.getBoundingClientRect());
                return parts.flatMap((a, i) => parts.slice(i + 1).filter(b =>
                    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1
                    && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1).map(() => card.id));
            })""")
            assert overlaps == [], name
        page.goto(base + "index.html")
        rows = page.evaluate("""() => {
            const grid = document.querySelector('.home .cards'), edge = grid.getBoundingClientRect(), rows = {};
            for (const card of grid.children) {
                const box = card.getBoundingClientRect(), row = rows[Math.round(box.top)] ??= [];
                row.push(box.left - edge.left, edge.right - box.right);
            }
            return Object.values(rows).map(row => Math.max(row[0], row.at(-1)));
        }""")
        assert rows and max(rows) < 2, rows
    finally:
        page.close()


@pytest.mark.parametrize("width", [721, 768, 900, 986, 990, 998, 1280])
def test_cards_alone_on_a_row_put_the_cover_beside_the_text(site, width):
    """A lone card, or the last of three while the grid has two columns, spans its row with the cover at the side.

    Every group fills its rows on wide screens, so the page is also measured with AeroGlobe's card taken out,
    which leaves Wave Laboratory alone."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 900}, reduced_motion="reduce")
    try:
        page.goto(base + "projects/index.html")
        page.evaluate("document.fonts.ready")
        measure = """() => [...document.querySelectorAll('.gallery .cards-wide')].map(grid => {
            const cards = [...grid.children], box = el => el.getBoundingClientRect();
            const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').filter(c => parseFloat(c) > 0).length;
            return cards.map((card, i) => {
                const cover = card.querySelector('.card-cover'), title = card.querySelector('h3');
                return { alone: cards.length === 1 || (i === cards.length - 1 && cards.length % columns === 1),
                         full: Math.abs(box(card).width - box(grid).width) < 2,
                         beside: box(cover).right <= box(title).left + 1 && box(cover).top < box(title).bottom,
                         // Centred on its own rows like a lone card, not held in the row subgrid of the cards above.
                         centred: getComputedStyle(card).alignContent === 'center'
                                  && !getComputedStyle(card).gridTemplateRows.startsWith('subgrid'),
                         id: card.id };
            });
        }).flat()"""
        built = page.evaluate(measure)
        page.evaluate("document.querySelector('#aeroglobe').remove()")
        alone = page.evaluate(measure)
        assert any(card["alone"] for card in alone), "the gallery must have a card alone on its row to check"
        for card in built + alone:
            if card["alone"]:
                assert card["full"] and card["beside"] and card["centred"], card
            else:
                assert not card["beside"], card
    finally:
        page.close()


@pytest.mark.parametrize("width", [375, 1280])
def test_home_prediction_intervals(site, width):
    """The Loss Ledger graphic uses one dot per percentage point, with no JS dependency."""
    browser, base = site
    context = browser.new_context(viewport={"width": width, "height": 900}, java_script_enabled=False)
    page = context.new_page()
    try:
        page.goto(base + "index.html")
        panel = page.locator(".forecast")
        expect(panel.locator("legend")).to_have_text("What share of payouts should fall within the range?")
        expect(panel.locator(".field-key")).to_contain_text("Each dot represents 1% of forecasts.")
        expect(panel.locator(".field-key span")).to_have_text(["Inside the range", "Outside the range"])
        wide = panel.get_by_role("radio", name="95%")
        narrow = panel.get_by_role("radio", name="50%")
        expect(wide).to_be_checked()
        expect(panel.locator(".coverage")).to_have_text(re.compile(r"76% fell inside the range\s*That’s 19 percentage points below the 95% target\."), use_inner_text=True)
        # One dot per percentage point: the 20-unit dot pattern makes 100 cells, and the shown
        # readout path fills as many cells as its percentage (only the shown path is measurable).
        cells = """p => {
            const svg = p.querySelector('.coverage svg'), size = +svg.querySelector('#hits').getAttribute('width');
            const [, , w, h] = svg.getAttribute('viewBox').split(' ').map(Number);
            const shown = [...svg.querySelectorAll('path')].filter(e => getComputedStyle(e).display !== 'none');
            let n = 0;
            for (let y = size / 2; y < h; y += size) for (let x = size / 2; x < w; x += size)
                n += shown[0].isPointInFill(new DOMPoint(x, y));
            return [(w / size) * (h / size), shown.length, n];
        }"""
        assert panel.evaluate(cells) == [100, 1, 76]
        narrow.click()
        expect(narrow).to_be_checked()
        expect(panel.locator(".coverage")).to_have_text(re.compile(r"31% fell inside the range\s*That’s 19 percentage points below the 50% target\."), use_inner_text=True)
        expect(panel.locator("path.narrow-readout")).to_be_visible()
        expect(panel.locator("path.wide-readout")).to_be_hidden()
        assert panel.evaluate(cells) == [100, 1, 31]
        narrow.press("ArrowLeft")
        expect(wide).to_be_checked()
        expect(panel.locator("path.wide-readout")).to_be_visible()
        panel.get_by_role("link").click()
        expect(page).to_have_url(base + "projects/loss-ledger.html")
    finally:
        context.close()


def test_home_forecast_focus_and_print_stay_legible(site):
    """The forecast panel is dark on screen: its link focus ring must be light, and on paper,
    where the panel loses its background, every line of its text must print dark."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    try:
        page.goto(base + "index.html")
        link = page.locator(".forecast a")
        link.focus()
        page.keyboard.press("Shift+Tab")
        page.keyboard.press("Tab")
        assert link.evaluate("a => a.matches(':focus-visible')")
        assert link.evaluate("a => getComputedStyle(a).outlineColor") == "rgb(255, 255, 255)"
        page.emulate_media(media="print")
        colours = page.evaluate("""() => [...document.querySelectorAll(
            '.forecast h2, .forecast p, .forecast .field-label, .forecast a, .coverage strong')]
            .filter(e => e.getClientRects().length).map(e => getComputedStyle(e).color)""")
        assert len(colours) >= 5
        assert set(colours) == {"rgb(17, 17, 17)"}, colours
    finally:
        page.close()


def test_home_research_questions_match_their_destinations():
    """Pin each homepage research question to the study it opens. The Alignment-Gym question once
    asked about keeping users online, which is not what that study tests; re-check a pair when changing it."""
    html = (ROOT / "docs" / "index.html").read_text(encoding="utf-8")
    index = re.search(r'<nav class="field-index"[^>]*>(.*?)</nav>', html, re.S).group(1)
    pairs = re.findall(r'<a href="([^"]+)"><span>([^<]*)</span>([^<]+)</a>', index)
    assert pairs == [
        ("projects/neuron-atlas.html", "Language models", "Can one neuron change the story a model writes?"),
        ("projects/digital-mailroom.html", "Document automation", "Which documents can software route without human review?"),
        ("research.html#cognitive-neuroscience-lab-uwparkside", "Cognitive neuroscience", "What can brain activity tell us about mental effort?"),
        ("projects/psychometric-digital-twin.html", "Survey research", "Can AI predict how anxious someone feels in a group discussion?"),
        ("research.html#alignment-gym", "AI safety", "Would an AI assistant use a coworker’s secret to avoid shutdown?"),
    ]
    research = (ROOT / "research.qmd").read_text(encoding="utf-8")
    assert "when it is about to be replaced, will it use what it knows about people as leverage?" in research


def test_phone_chart_labels_and_number_tables_stay_clear_of_lines_and_edges(site):
    """On a phone a chart's row labels sit over its gridlines, so they carry the paper-coloured halo
    its values have, and a number table's text stands off the edge of its tinted header, with no
    table made too wide for a 320 px screen by it."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
    try:
        page.goto(base + "projects/ai-build-out-ledger.html")
        labels = page.locator("svg.chart-narrow text.cat").evaluate_all(
            "all => all.map(t => { const s = getComputedStyle(t); return [s.paintOrder.split(' ')[0], parseFloat(s.strokeWidth)]; })")
        assert len(labels) == 7
        assert all(order == "stroke" and width >= 3 for order, width in labels), labels
        pads = page.locator(".page table:not(.stack):not(.chart-source) thead tr").evaluate_all(
            "rows => rows.map(r => [parseFloat(getComputedStyle(r.cells[0]).paddingLeft), parseFloat(getComputedStyle(r.cells[r.cells.length - 1]).paddingRight)])")
        assert pads and all(side >= 5 for row in pads for side in row), pads
        page.set_viewport_size({"width": 320, "height": 812})
        page.goto(base + "projects/mailroom-ml/appendix.html")
        assert page.locator(".page table:not(.stack)").evaluate_all("all => all.every(t => t.scrollWidth <= t.clientWidth + 1)")
    finally:
        page.close()


@pytest.mark.parametrize("width", [1280, 960, 768, 375])
def test_document_intelligence_points_sit_side_by_side_under_the_introduction(site, width):
    """The introduction runs across the top; its two points fill the two columns below it, or stack where there is no room."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 900})
    try:
        page.goto(base + "projects/index.html")
        intro, data, service = page.locator(".split > p, .split > ul > li").evaluate_all(
            "all => all.map(e => { const r = e.getBoundingClientRect(); return {left: r.left, right: r.right, top: r.top, bottom: r.bottom}; })")
        frame = page.locator(".diagram-ecosystem").bounding_box()
        assert intro["bottom"] < data["top"]
        if width >= 960:
            assert abs(data["top"] - service["top"]) < 1 and data["right"] < service["left"]
            assert abs(data["left"] - intro["left"]) < 1
            assert abs(service["right"] - (frame["x"] + frame["width"])) < 1, "the second point reaches the edge of the drawing below"
        else:
            assert data["bottom"] <= service["top"] and abs(data["left"] - service["left"]) < 1
    finally:
        page.close()


def _emergence_state(page):
    return page.evaluate("""() => { const s = document.querySelector('.emergence'), q = x => s.querySelector(x);
        return {live: !q('canvas').hidden, still: !q('.emergence-still').hidden, picker: !q('.emergence-studies').hidden,
                time: +q('#emergence-time').value, title: q('.emergence-title').textContent,
                credit: !q('.emergence-credit').hidden, tilt: !q('#emergence-tilt').closest('label').hidden,
                follow: q('.emergence-follow').textContent, overflow: document.documentElement.scrollWidth > innerWidth}; }""")


@pytest.mark.parametrize("width", [375, 1280])
def test_terminal_studies_in_emergence_draws_on_scroll_and_by_hand(site, width):
    """The closing figure swaps its still for a live drawing near the viewport, follows scroll from a quarter
    of the run to the whole, hands time to the slider, and switches between its three studies."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 900})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        expect(page.locator(".emergence")).to_have_count(0)
        page.get_by_role("button", name="Skip intro").click()
        page.evaluate("window.scrollTo(0, 0)")
        # The 600 px margin is measured from the figure: the section's text can be inside it while the figure is not.
        figure_top = page.evaluate("document.querySelector('.emergence-figure').getBoundingClientRect().top + scrollY")
        section_top = page.evaluate("document.querySelector('.emergence').getBoundingClientRect().top + scrollY")
        figure_near = figure_top < page.evaluate("scrollY + innerHeight + 600")
        if not figure_near:
            assert not _emergence_state(page)["live"], "the figure must not start before it nears the viewport"
        page.evaluate(f"window.scrollTo(0, {figure_top} - innerHeight - 700)")
        text_in_margin = section_top < page.evaluate("scrollY + innerHeight + 600")
        figure_near = page.evaluate("document.querySelector('.emergence-figure').getBoundingClientRect().top") < page.evaluate("innerHeight + 600")
        assert text_in_margin or width > 375, "on a phone the text above the figure must reach the margin first"
        if text_in_margin and not figure_near:
            page.wait_for_timeout(300)
            assert not _emergence_state(page)["live"], "the section's text must not start the figure"
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        page.wait_for_function("!document.querySelector('.emergence canvas').hidden")
        # The controls appear with the canvas, so the page grows; scroll to its new end.
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        page.wait_for_function("+document.querySelector('#emergence-time').value === 100")
        state = _emergence_state(page)
        assert state["live"] and not state["still"] and state["picker"] and not state["overflow"]
        assert state["title"] == "The Eternal Return" and state["credit"] and not state["tilt"]
        top = page.evaluate("document.querySelector('.emergence canvas').getBoundingClientRect().top + scrollY")
        page.evaluate(f"window.scrollTo(0, {top} - innerHeight + 10)")
        page.wait_for_function("+document.querySelector('#emergence-time').value < 40")
        assert _emergence_state(page)["time"] >= 25
        drawn = page.evaluate("document.querySelector('.emergence canvas').toDataURL()")
        slider = page.locator("#emergence-time")
        slider.focus()
        slider.press("End")
        assert _emergence_state(page)["time"] == 100
        assert _emergence_state(page)["follow"] == "Follow scroll"
        # The label names the action, so the button carries no pressed state that could contradict it.
        assert page.locator(".emergence-follow").get_attribute("aria-pressed") is None
        assert page.evaluate("document.querySelector('.emergence canvas').toDataURL()") != drawn
        page.mouse.wheel(0, -200)
        page.wait_for_timeout(200)
        assert _emergence_state(page)["time"] == 100, "manual time must ignore scrolling"
        page.get_by_role("button", name="Follow scroll").click()
        expect(page.locator(".emergence-follow")).to_have_text("Pause scroll drawing")
        page.evaluate(f"window.scrollTo(0, {top} - innerHeight + 10)")
        page.wait_for_function("+document.querySelector('#emergence-time').value < 40")
        page.get_by_role("button", name="A fold in time").click()
        state = _emergence_state(page)
        assert state["title"] == "A fold in time" and state["tilt"] and not state["credit"]
        expect(page.get_by_role("button", name="A fold in time")).to_have_attribute("aria-pressed", "true")
        before = page.evaluate("document.querySelector('.emergence canvas').toDataURL()")
        page.locator("#emergence-tilt").fill("0")
        expect(page.locator("#emergence-tilt-value")).to_have_text("0°")
        # Tilt input is coalesced into the next animation frame, like scroll and resize.
        page.wait_for_function("b => document.querySelector('.emergence canvas').toDataURL() !== b", arg=before)
        # On paper the still is The Eternal Return, so another study prints its text without that figure.
        page.emulate_media(media="print")
        expect(page.locator(".emergence-figure")).to_be_hidden()
        page.emulate_media(media="screen")
        page.get_by_role("button", name="Between bursts").click()
        assert _emergence_state(page)["title"] == "Between bursts"
        assert "Between bursts" in page.locator(".emergence canvas").get_attribute("aria-label")
        page.emulate_media(media="print")
        expect(page.locator(".emergence-figure")).to_be_hidden()
        page.emulate_media(media="screen")
        page.get_by_role("button", name="The Eternal Return").click()
        page.emulate_media(media="print")
        expect(page.locator(".emergence-still img")).to_be_visible()
        page.emulate_media(media="screen")
        assert errors == []
    finally:
        page.close()


def test_terminal_studies_in_emergence_without_motion_script_or_screen(site):
    """Reduced motion gives manual control. Print uses the still. No script leaves the terminal locked."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        page.wait_for_function("!document.querySelector('.emergence canvas').hidden")
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(100)
        assert _emergence_state(page)["time"] == 100
        expect(page.locator(".emergence-follow")).to_be_disabled()
        # Reduced motion already counts as calm, so turning forced colours on must still redraw in system colours.
        before = page.evaluate("document.querySelector('.emergence canvas').toDataURL()")
        page.emulate_media(forced_colors="active")
        page.wait_for_function("b => document.querySelector('.emergence canvas').toDataURL() !== b", arg=before)
        # Turning them off again, still with reduced motion and the same colour scheme, redraws in the site's colours.
        forced = page.evaluate("document.querySelector('.emergence canvas').toDataURL()")
        page.emulate_media(forced_colors="none")
        page.wait_for_function("f => document.querySelector('.emergence canvas').toDataURL() !== f", arg=forced)
        assert page.evaluate("document.querySelector('.emergence canvas').toDataURL()") == before
        page.emulate_media(media="print")
        expect(page.locator(".emergence-still img")).to_be_visible()
        expect(page.locator(".emergence canvas")).to_be_hidden()
        expect(page.locator(".emergence-controls")).to_be_hidden()
    finally:
        page.close()
    for scheme, width in (("dark", 1280), ("light", 375)):
        context = browser.new_context(viewport={"width": width, "height": 900}, java_script_enabled=False, color_scheme=scheme)
        page = context.new_page()
        try:
            page.goto(base + "emergence.html#emergence-heading")
            expect(page.locator(".emergence")).to_have_count(0)
            expect(page.locator(".scope")).to_be_visible()
            # The terminal cannot start, so the page shows the first study's finished still instead.
            still = page.locator(".scope-still img")
            expect(still).to_be_visible()
            expect(still).to_have_attribute("alt", re.compile("The Eternal Return, complete"))
            assert page.evaluate("document.querySelector('.scope-still img').naturalWidth") == 640
            box = still.bounding_box()
            assert box["width"] > 200 and box["x"] + box["width"] <= width
            # The terminal is dark in either site theme, so its caption keeps the terminal's colours.
            colours = "s => getComputedStyle(document.querySelector(s)).color"
            assert page.evaluate(colours, ".scope-still figcaption") == page.evaluate(colours, ".scope .tagline")
            page.emulate_media(media="print")
            expect(page.locator(".emergence")).to_have_count(0)
        finally:
            context.close()


@pytest.mark.parametrize("width", [320, 375, 1280])
def test_emergence_gateway(site, width):
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 850}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(base)
        expect(page.locator(".emergence")).to_have_count(0)
        page.get_by_role("link", name="Open the Owlcot terminal").click()
        expect(page.locator(".emergence")).to_have_count(0)
        expect(page.locator(".scope form label")).to_have_text("guest@owlcot:~$")
        command = page.locator("#command")
        page.locator('[data-run="help"]').focus()
        expect(page.locator("#tip-help")).to_be_visible()
        command.fill("help")
        command.press("Enter")
        expect(page.locator(".scope output")).to_contain_text("Type login")
        command.fill("lorenz")
        command.press("Enter")
        expect(page.locator(".scope output")).to_contain_text("Type login")
        expect(page.locator(".emergence")).to_have_count(0)
        command.fill("login")
        command.press("Enter")
        expect(page.locator(".field-nav strong")).to_have_text("The Eternal Return")
        # Even without motion, logging in unlocks Morningstar Unlimited; logging out locks it again.
        expect(page.locator(".scope")).to_have_attribute("data-tui", "morningstar")
        expect(page.locator(".scope form label")).to_have_text("morningstar@unlimited:~$")
        # Reduced motion has no arrival: the title and controls are there at once.
        expect(page.locator(".scope")).not_to_have_class(re.compile(r"\barriving\b"))
        assert page.locator(".field-nav strong").evaluate("e => getComputedStyle(e).opacity") == "1"
        rotation = page.get_by_role("slider", name="Rotate trajectory")
        canvas = page.locator(".scope canvas")
        before = canvas.evaluate("c => c.toDataURL()")
        rotation.press("ArrowRight")
        expect(rotation).to_have_value("1")
        assert canvas.evaluate("c => c.toDataURL()") != before
        for name, reply in [("help", "open neuron"), ("ls", "Between bursts"),
                            ("rotate 181", "Unknown"), ("rotate 45", "45°")]:
            command.fill(name)
            command.press("Enter")
            expect(page.locator(".scope output")).to_contain_text(reply)
        expect(rotation).to_have_value("45")
        command.fill("open neuron")
        command.press("Enter")
        expect(page.locator(".emergence-title")).to_have_text("Between bursts")
        command.fill("nonsense")
        command.press("Enter")
        expect(page.locator(".scope output")).to_contain_text("Unknown command")
        page.locator('[data-run="math"]').click()
        expect(page.locator(".emergence-method math")).to_be_visible()
        expect(page.locator(".scope output")).to_have_text("The equations are open below.")
        # Logging out returns to the Owlcot prompt in place, without a reload.
        page.evaluate("window.stayed = true")
        rotation.press("Escape")
        expect(page.locator(".login")).to_be_focused()
        expect(page.locator(".scope output")).to_contain_text("Connection to unlimited closed.")
        expect(page.locator(".scope output")).to_contain_text("Last login:")
        assert page.locator(".scope").get_attribute("data-tui") is None
        expect(page.locator(".scope form label")).to_have_text("guest@owlcot:~$")
        expect(page.locator(".field-controls")).to_be_hidden()
        expect(page.locator(".emergence")).to_be_hidden()
        expect(page.locator(".scope-copy .console")).to_be_visible()
        expect(page.locator(".scope-bar")).to_be_visible()
        expect(page.locator(".site-header")).to_be_visible()
        assert page.evaluate("window.stayed") is True
        command.fill("lorenz")
        command.press("Enter")
        expect(page.locator(".scope output")).to_contain_text("Locked.")
        page.locator(".login").click()
        expect(page.locator(".emergence")).to_be_visible()
        # The next session resumes the study the last one left open.
        expect(page.locator(".field-nav strong")).to_have_text("Between bursts")
        expect(page.locator(".emergence-title")).to_have_text("Between bursts")
        command.fill("logout")
        command.press("Enter")
        expect(page.locator(".login")).to_be_visible()
        page.locator(".login").click()
        page.get_by_role("button", name="Next system").click()
        page.get_by_role("button", name="Next system").click()
        page.get_by_role("link", name="Explore this study").click()
        expect(page.locator(".emergence-title")).to_have_text("A fold in time")
        expect(page.locator("#emergence-tilt")).to_be_visible()
        assert not _emergence_state(page)["overflow"]
        assert errors == []
    finally:
        page.close()


@pytest.mark.parametrize("width", [375, 1280])
def test_terminal_logout_boots_down_to_the_owlcot_prompt(site, width):
    """With motion, logging out plays the boot in reverse and lands on the login prompt, not a reload."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 850}, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(base + "emergence.html")
        page.evaluate("window.stayed = true")
        page.locator(".login").click()
        page.get_by_role("button", name="Skip intro").click()
        expect(page.locator(".field-nav strong")).to_have_text("The Eternal Return")
        page.get_by_role("button", name="Next system").click()
        page.get_by_role("button", name="Log out").click()
        shutdown = page.get_by_role("dialog", name="Shutting down Morningstar Unlimited")
        expect(shutdown).to_be_visible()
        expect(shutdown.get_by_role("button", name="Skip")).to_be_visible()
        expect(page.locator(".field-controls")).to_be_visible()
        # The whole scene plays through to the prompt without errors.
        expect(shutdown).to_have_count(0, timeout=9000)
        expect(page.locator(".login")).to_be_focused()
        expect(page.locator(".scope output")).to_contain_text("Connection to unlimited closed.")
        expect(page.locator(".emergence")).to_be_hidden()
        assert page.evaluate("window.stayed") is True
        assert page.locator(".scope canvas").evaluate("c => c.style.backgroundImage") == ""
        # Skip cuts the shutdown short, and a new session can start at once.
        page.locator(".login").click()
        page.get_by_role("button", name="Skip intro").click()
        expect(page.locator(".field-nav strong")).to_have_text("A fold in time")
        assert "sky-" in page.locator(".scope canvas").evaluate("c => c.style.backgroundImage")
        page.get_by_role("button", name="Log out").click()
        page.get_by_role("dialog", name="Shutting down Morningstar Unlimited").get_by_role("button", name="Skip").click()
        expect(page.locator(".scope output")).to_contain_text("Connection to unlimited closed.")
        assert errors == []
    finally:
        page.close()


@pytest.mark.parametrize("width,height", [(1280, 800), (375, 812)])
def test_owlcot_arrival_hands_over_without_a_pause(site, width, height):
    """The boot ends once the sky fills the screen, not after a fixed 5.3 s; then the orbit arrives first and
    the title and controls settle in behind it, except a control that already shows keyboard focus."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(base + "emergence.html")
        command = page.locator("#command")
        command.fill("login")
        command.press("Enter")
        expect(page.get_by_role("dialog", name="Starting Morningstar Unlimited")).to_be_visible()
        opened = page.evaluate("performance.now()")
        page.wait_for_function("!document.querySelector('.departure')", polling="raf", timeout=9000)
        lasted = page.evaluate("performance.now()") - opened
        # A landscape screen is filled by the glass at about 4.5 s; a phone needs most of the push.
        assert lasted < (5000 if width > height else 5600), lasted
        state = page.evaluate("""() => ({
            arriving: document.querySelector('.scope').classList.contains('arriving'),
            title: +getComputedStyle(document.querySelector('.field-nav strong')).opacity,
            exit: +getComputedStyle(document.querySelector('.scope-exit')).opacity,
            focused: document.activeElement.matches('.scope-exit:focus-visible')})""")
        assert state["arriving"] and state["title"] < 0.5, state
        assert state["focused"] and state["exit"] == 1, state
        expect(page.locator(".scope")).not_to_have_class(re.compile(r"\barriving\b"), timeout=3000)
        assert page.locator(".field-nav strong").evaluate("e => getComputedStyle(e).opacity") == "1"
        assert errors == []
    finally:
        page.close()


def test_owlcot_obeys_reduced_motion_even_without_a_change_event(site):
    # A frame that reads the media query before the browser's change check updates its copy of the value, and the
    # change event is then never sent. Withhold the event outright: the animation loop must still notice.
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="no-preference")
    try:
        page.add_init_script("""(() => {
            const add = MediaQueryList.prototype.addEventListener;
            MediaQueryList.prototype.addEventListener = function (type, ...rest) {
                if (type === "change" && this.media.includes("prefers-reduced-motion")) return;
                return add.call(this, type, ...rest);
            };
        })()""")
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        expect(page.locator(".departure")).to_be_visible()
        expect(page.locator(".departure")).to_have_count(0, timeout=10000)
        canvas = page.locator(".scope canvas")
        initial = canvas.evaluate("c => c.toDataURL()")
        page.wait_for_function("initial => document.querySelector('.scope canvas').toDataURL() !== initial", arg=initial)
        expect(page.get_by_role("button", name="Pause motion")).to_be_visible()
        page.emulate_media(reduced_motion="reduce")
        expect(page.locator(".motion")).to_be_hidden()
        still = canvas.evaluate("c => c.toDataURL()")
        page.wait_for_timeout(200)
        assert canvas.evaluate("c => c.toDataURL()") == still
    finally:
        page.close()


def test_observation_motion_and_pause(site):
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="no-preference")
    try:
        # The curved glass uses standard paths even when roundRect is unavailable.
        page.add_init_script("delete CanvasRenderingContext2D.prototype.roundRect")
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        canvas = page.locator(".scope canvas")
        expect(page.locator(".departure")).to_be_visible()
        expect(page.locator(".emergence")).to_have_count(0)
        expect(page.locator(".departure")).to_have_count(0, timeout=10000)
        page.wait_for_timeout(3900)
        assert canvas.bounding_box()["height"] >= 812
        initial = canvas.evaluate("c => c.toDataURL()")
        page.wait_for_function("initial => document.querySelector('.scope canvas').toDataURL() !== initial", arg=initial)
        page.get_by_role("button", name="Pause motion").click()
        stopped = canvas.evaluate("c => c.toDataURL()")
        page.wait_for_timeout(180)
        assert canvas.evaluate("c => c.toDataURL()") == stopped
        page.get_by_role("button", name="Play motion").click()
        page.wait_for_function("stopped => document.querySelector('.scope canvas').toDataURL() !== stopped", arg=stopped)
        page.emulate_media(reduced_motion="reduce")
        expect(page.locator(".motion")).to_be_hidden()
    finally:
        page.close()


def test_terminal_forced_colors(site):
    browser, base = site
    page = browser.new_page(forced_colors="active", reduced_motion="no-preference")
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        expect(page.locator(".departure")).to_have_count(0)
        expect(page.locator(".field-nav")).to_be_visible()
        expect(page.locator(".motion")).to_be_hidden()
        assert page.locator(".field-nav").evaluate(
            "el => getComputedStyle(el).backgroundColor !== 'rgba(0, 0, 0, 0)'")
    finally:
        page.close()


def test_terminal_studies_in_emergence_still_and_picker_follow_theme_and_forced_colours(site):
    """After login, the still follows the site's theme toggle, and the chosen study stays marked
    when forced colours remove its shadow."""
    browser, base = site
    context = browser.new_context(viewport={"width": 1280, "height": 900}, color_scheme="light", reduced_motion="reduce")
    context.add_init_script("localStorage.setItem('theme', 'dark')")
    page = context.new_page()
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        expect(page.locator(".emergence")).to_have_count(1)
        # Load the still now, before the live drawing would replace it.
        page.evaluate("document.querySelector('.emergence-still img').loading = 'eager'")
        src = "document.querySelector('.emergence-still img').currentSrc"
        page.wait_for_function(f"{src}.endsWith('eternal-return-dark.svg')")
        page.evaluate("document.documentElement.setAttribute('data-theme', 'light')")
        page.wait_for_function(f"{src}.endsWith('eternal-return-light.svg')")
        page.emulate_media(forced_colors="active")
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        page.wait_for_function("!document.querySelector('.emergence canvas').hidden")
        pressed = page.get_by_role("button", name="The Eternal Return")
        expect(pressed).to_have_attribute("aria-pressed", "true")
        assert pressed.evaluate("b => getComputedStyle(b).textDecorationLine") == "underline"
        assert page.get_by_role("button", name="A fold in time").evaluate("b => getComputedStyle(b).textDecorationLine") == "none"
    finally:
        context.close()


@pytest.mark.parametrize("width", [375, 1280])
def test_rotunda(site, width):
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 800}, reduced_motion="reduce")
    page.add_init_script(_SAVING)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(base + "emergence.html")
        command = page.locator("#command")
        gallery = page.locator(".rotunda")
        command.fill("museum")
        command.press("Enter")
        expect(gallery).to_be_hidden()
        expect(page.locator(".scope output")).to_contain_text("Locked")
        page.locator(".login").click()
        entry = page.locator(".museum-entry")
        entry.click()
        page.keyboard.press("Escape")
        expect(gallery).to_be_hidden()
        expect(entry).to_be_visible()
        command.fill("museum")
        command.press("Enter")
        _through_the_doors(page)
        expect(gallery.locator(".caption")).to_contain_text("Drag")
        canvas = gallery.locator(_DIAL)
        floor = canvas.evaluate("c => c.toDataURL()")
        page.mouse.move(width * .75, 350)
        page.mouse.down()
        page.mouse.move(width * .30, 350, steps=4)
        page.mouse.up()
        expect(gallery.locator("strong")).to_have_text("AeroGlobe")
        page.keyboard.press("ArrowUp")
        expect(gallery.locator(".caption")).to_contain_text("aircraft")
        assert canvas.evaluate("c => c.toDataURL()") != floor
        for slug in ("aeroglobe", "wave-laboratory", "digital-mailroom"):
            expect(gallery.locator("a")).to_have_attribute("href", f"projects/{slug}.html")
            if slug != "digital-mailroom":
                page.keyboard.press("ArrowRight")
                expect(gallery.locator(".observe")).to_be_visible()
                page.keyboard.press("ArrowRight")
        page.keyboard.press("ArrowRight")
        expect(gallery.locator("a")).to_have_attribute("href", "projects/langtons-ant.html")
        page.keyboard.press("ArrowRight")
        page.keyboard.press("ArrowDown")
        gallery.locator(".plan").click()
        assert canvas.evaluate("c => c.toDataURL()") != floor
        canvas.click(position={"x": width/2, "y": 344 - min(width*.91, 800*.62)*.38})
        expect(gallery.locator(".observe")).to_be_visible()
        page.keyboard.press("ArrowRight")
        page.keyboard.press("ArrowRight")
        gallery.locator(".observe").click()
        page.locator(".reader").get_by_role("button", name="See it in the sky").click()
        expect(gallery).to_be_hidden()
        expect(page.locator(".field-nav strong")).to_have_text("Between bursts")
        expect(page.locator(".emergence-title")).to_have_text("Between bursts")
        entry.click()
        _through_the_doors(page)
        page.keyboard.press("ArrowLeft")
        gallery.locator("a").click()
        expect(page.locator(".reader h1")).to_have_text("AeroGlobe")
        with page.context.expect_page() as whole:
            page.locator(".reader-full").click()
        expect(whole.value).to_have_url(base + "projects/aeroglobe.html")
        expect(gallery).to_be_visible()
        assert not errors
    finally:
        page.close()


@pytest.mark.parametrize("width", [375, 1280])
def test_walk_downloads_overlap(site, width):
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 800}, reduced_motion="reduce")
    held, images = [], set()
    needed = {"murals.webp", "signs.webp"}
    # Saving data keeps the court before the doors a picture, so that the hall's own walk is the first to ask for anything.
    page.add_init_script(_SAVING)
    page.route("**/rotunda.bin*", lambda route: held.append(route))
    page.on("request", lambda request: images.add(request.url.split("?")[0].split("/")[-1]))
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        _into_the_hall(page)
        expect(page.locator(".caption").filter(has_text="Drag to turn")).to_be_visible()
        assert not held and needed.isdisjoint(images)
        page.locator(".walk").click()
        # No image should need a single byte of geometry to start downloading.
        for _ in range(100):
            if held and needed <= images:
                break
            page.wait_for_timeout(50)
        assert held and needed <= images, needed - images
        held[0].continue_()
        expect(page.locator(".walk-view")).to_be_visible(timeout=ROOM_OPENS)
    finally:
        page.close()


@pytest.mark.parametrize("width", [375, 1280])
def test_rotunda_walk(site, width):
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 800}, reduced_motion="reduce")
    requests = []
    page.add_init_script(_SAVING)
    page.on("request", lambda request: requests.append(request.url))
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        _into_the_hall(page)
        expect(page.locator(".caption").filter(has_text="Drag to turn")).to_be_visible()
        # The projection must cover the wall outside the transparent exhibit tiles.
        assert page.locator(".rotunda " + _DIAL).evaluate("""canvas => {
          const ctx=canvas.getContext("2d");
          const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
          const colors=new Set();
          for(let i=0;i<rgba.length;i+=4*73) colors.add(rgba[i]);
          return colors.size>12 && rgba[3]===255;
        }""")
        assert not any(url.split("?")[0].endswith(("walk.js", "rotunda.bin")) for url in requests)
        page.locator(".walk").click()
        # The 3D load compiles shaders in a software renderer; under a parallel suite it can pass 5 s.
        expect(page.locator(".walk-view")).to_be_visible(timeout=ROOM_OPENS)
        assert any(url.split("?")[0].endswith("rotunda.bin") for url in requests)
        # Read the actual camera uniform used to draw the room.
        page.evaluate("""() => {
          const gl = document.querySelector('.walk-view').getContext('webgl2');
          const program = gl.getParameter(gl.CURRENT_PROGRAM);
          const eye = gl.getUniformLocation(program, 'eye');
          window.camera = () => Array.from(gl.getUniform(program, eye));
        }""")
        assert page.evaluate("camera()") == [0, 0, 0, 1]
        if width == 1280:
            page.set_viewport_size({"width": 1280, "height": 720})
            page.locator(".quality").select_option("uhd")
            assert page.locator(".walk-view").evaluate("""c => {
              const gl=c.getContext('webgl2');
              return [gl.drawingBufferWidth,gl.drawingBufferHeight,gl.getError()];
            }""") == [3840, 2160, 0]
            page.locator(".quality").select_option("auto")
            page.set_viewport_size({"width": width, "height": 800})
        page.keyboard.down("w")
        page.wait_for_function("camera()[1] > 0 && camera()[1] < 2")
        # Walking pace follows the frame rate once frames take over 0.15 s, as on the suite's CPU-drawn 3D under load.
        expect(page.locator(".observe")).to_be_visible(timeout=20000)
        page.wait_for_function("camera()[1] > 3.44")
        page.wait_for_timeout(250)
        page.keyboard.up("w")
        assert 3.44 < page.evaluate("camera()[1]") <= 3.581
        page.keyboard.down("a")
        page.wait_for_function("camera()[0] < -.25")
        page.keyboard.up("a")
        page.locator('[data-walk="right"]').hover()
        page.mouse.down()
        page.wait_for_function("camera()[2] > .85")
        page.mouse.up()
        expect(page.locator(".observe")).to_be_hidden()
        page.keyboard.press("Escape")
        expect(page.locator(".museum-entry")).to_be_visible()
        _into_the_hall(page)
        expect(page.locator(".walk-view")).to_be_hidden()
        page.locator(".observe").click()
        expect(page.locator(".field-nav strong")).to_have_text("The Eternal Return")
    finally:
        page.close()


def test_a_press_before_the_museum_is_ready_is_not_lost(site):
    """The dialog opens before the code behind its controls has arrived. A press made meanwhile is carried out once it
    has, and the way out works at once. Presses there used to vanish: now and then on a quick line, always on a slow one."""
    browser, base = site
    page = browser.new_page(reduced_motion="reduce")
    held, waiting = [], True
    try:
        page.route("**/rotunda.js*", lambda route: held.append(route) if waiting else route.continue_())
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        page.locator(".museum-entry").click()
        dialog = page.locator(".rotunda")
        expect(dialog.locator(".leave")).to_be_visible()
        dialog.locator(".plan").click()
        dialog.locator(".leave").click()
        expect(dialog).not_to_be_visible()
        # What was pressed on the visit that ended is forgotten; what is pressed on this one is kept.
        page.locator(".museum-entry").click()
        # Only what works before the doors is shown there, from the first moment on.
        expect(dialog.get_by_role("button", name="Next exhibit")).to_be_hidden()
        dialog.get_by_role("button", name="Enter the museum").click()
        waiting = False
        assert held, "the code must still be on its way when the buttons are pressed"
        for route in held:
            route.continue_()
        expect(dialog).not_to_have_class(re.compile(r"\boutside\b"))
        expect(dialog.locator(".caption")).to_contain_text("Drag to turn")
        expect(dialog.locator(".plan")).to_have_attribute("aria-pressed", "false")
    finally:
        page.close()


@pytest.mark.parametrize("saving", [True, False], ids=["asked for", "found out outside"])
def test_rotunda_walk_fallback(site, saving):
    """A device without WebGL 2 keeps the guide, and the keyboard is left on the map the caption points to. It is found out
    when a visitor asks for 3D, or already before the doors, where the still picture then stays."""
    browser, base = site
    page = browser.new_page(reduced_motion="reduce")
    try:
        page.add_init_script("""(() => {
          const get = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function(kind, ...rest) { return kind === "webgl2" ? null : get.call(this, kind, ...rest); };
        })()""")
        if saving:
            page.add_init_script(_SAVING)
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        if saving:
            _into_the_hall(page)
            page.locator(".walk").click()
        else:
            page.locator(".museum-entry").click()
            expect(page.locator(".walk")).to_have_text("Walk offline", timeout=ROOM_OPENS)
            expect(page.locator(".rotunda .caption")).to_contain_text("in through the bronze doors")
            _through_the_doors(page)
        expect(page.locator(".walk")).to_be_disabled()
        expect(page.locator(".walk")).to_have_text("Walk offline")
        if saving:
            expect(page.locator(".plan")).to_be_focused()
        page.locator(".plan").click()
        # The rooms are shut on such a device, so the map does not offer them.
        expect(page.locator(".rotunda .caption")).to_have_text("3D unavailable. Explore with the map or arrows.")
        page.keyboard.press("ArrowRight")
        page.keyboard.press("ArrowUp")
        expect(page.locator(".rotunda a")).to_have_attribute("href", "projects/aeroglobe.html")
    finally:
        page.close()


@pytest.mark.parametrize("dropped", ["rotunda.bin", "walk.js"])
def test_a_room_that_did_not_download_can_be_tried_again(site, dropped):
    """One dropped download, of the rooms or of the code that draws them, does not turn 3D off for the rest of the visit."""
    browser, base = site
    page = browser.new_page(reduced_motion="reduce")
    try:
        page.route(f"**/{dropped}*", lambda route: route.abort())
        dialog = _open_museum(page, base)
        dialog.locator(".garden").focus()
        page.keyboard.press("Enter")
        expect(dialog.locator(".caption")).to_contain_text("did not load")
        for name in (".walk", ".enter-room", ".aquarium", ".garden", ".waves", ".upstairs", ".below"):
            expect(dialog.locator(name)).to_be_enabled()
        expect(dialog.locator(".walk")).to_have_text("Free walk")
        expect(dialog.locator(".garden")).to_be_focused()
        page.unroute(f"**/{dropped}*")
        page.keyboard.press("Enter")
        expect(page.locator(".rotunda.walking .walk-view")).to_be_visible(timeout=ROOM_OPENS)
        assert dialog.get_attribute("data-space") == "7"
        expect(page.locator(".walk-view")).to_have_role("img")
    finally:
        page.close()


def test_a_failed_download_is_still_explained_once_the_hall_is_painted(site):
    """The hall's picture arriving after the rooms had failed to load used to wipe the message that said so."""
    browser, base = site
    page = browser.new_page(reduced_motion="reduce")
    held = []
    try:
        page.route("**/rotunda.bin*", lambda route: route.abort())
        page.route("**/atrium.webp*", lambda route: held.append(route))
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        _into_the_hall(page)
        caption = page.locator(".rotunda .caption")
        expect(caption).to_have_text("Lighting the gallery…")
        page.locator(".walk").click()
        expect(caption).to_contain_text("did not load")
        dark = page.locator(".rotunda " + _DIAL).evaluate("c => c.toDataURL()")
        for route in held:
            route.continue_()
        page.wait_for_function(f"dark => document.querySelector('.rotunda {_DIAL}').toDataURL() !== dark", arg=dark, timeout=20000)
        expect(caption).to_contain_text("did not load")
        page.locator(".gallery-nav > button").last.click()
        expect(caption).to_contain_text("Drag to turn")
    finally:
        page.close()


def _press_awake(page, dialog, name, x, y):
    """Move the pointer and press a button of the walk. On a busy machine six seconds can pass between the two, and
    then the controls have faded and the picture takes the click: move again, as a visitor would. A press can also count
    and still be reported late. The button has another name by then, so there is nothing left to press."""
    button = page.get_by_role("button", name=name)
    for last in (False, False, False, True):
        dialog.locator(".walk-view").hover(position={"x": x, "y": y})
        try:
            return button.click(timeout=30000 if last else 5000)
        except PlaywrightTimeout:
            if button.count() == 0:
                return
            if last:
                raise



def test_museum_rooms_and_living_collections(site):
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 800}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(base + "emergence.html")
        assert page.locator(".boot a").bounding_box()["height"] >= 44
        page.emulate_media(media="print")
        expect(page.locator(".scope h1")).to_be_visible()
        page.emulate_media(media="screen")
        page.locator(".login").click()
        _into_the_hall(page)
        dialog = page.locator(".rotunda")
        expect(dialog.locator(".caption")).to_contain_text("Drag to turn")
        dialog.locator(".plan").click()
        # A pool tap is ignored while the rooms load (the buttons are disabled then too), so wait for them.
        expect(dialog.locator(".walk")).to_be_enabled(timeout=ROOM_OPENS)
        dialog.locator(_DIAL).click(position={"x": 187, "y": 344})
        expect(dialog).to_have_attribute("data-space", "6", timeout=ROOM_OPENS)
        page.evaluate("""() => {
          const gl=document.querySelector('.walk-view').getContext('webgl2');
          window.uniform=name=>{ const p=gl.getParameter(gl.CURRENT_PROGRAM); return gl.getUniform(p,gl.getUniformLocation(p,name)); };
          // Each room has its own programs, so the one in use names the room being drawn.
          window.hall=()=>Number(gl.getShaderSource(gl.getAttachedShaders(gl.getParameter(gl.CURRENT_PROGRAM))[0]).match(/#define hall \\((-?\\d+)\\)/)[1]);
        }""")
        assert page.evaluate("hall()") == 6
        assert page.evaluate("uniform('clockTime')") == 0
        paused = dialog.locator(".walk-view").screenshot()
        # The controls fade after 6 s still (by design); moving the pointer brings them back,
        # as it would for a visitor, so a slow run cannot click into the faded bar.
        _press_awake(page, dialog, "Play aquarium", 180, 300)
        page.wait_for_function("uniform('clockTime') > .2")
        _press_awake(page, dialog, "Pause aquarium", 200, 320)
        assert dialog.locator(".walk-view").screenshot() != paused
        stopped = page.evaluate("uniform('clockTime')")
        page.wait_for_timeout(150)
        assert page.evaluate("uniform('clockTime')") == stopped
        # From the keyboard: a loaded machine can take the five still seconds after which the controls fade.
        dialog.locator(".garden").press("Enter")
        expect(dialog.locator("strong")).to_have_text("Glass garden", timeout=ROOM_OPENS)
        assert page.evaluate("hall()") == 7
        # Every room moves now, so every room has the switch. The garden opens still here too.
        expect(dialog.locator(".pause-reef")).to_have_text("Play")
        dialog.locator(".walk").click()
        dialog.locator(".plan").click()
        for room, title, slug in [(0, "Twin orbits", None), (1, "Flight deck", "aeroglobe"), (2, "Axon grove", None),
                                  (3, "Tide hall", "wave-laboratory"), (4, "Spiral pavilion", None),
                                  (8, "Sorting hall", "digital-mailroom"), (5, "The lattice", "langtons-ant")]:
            dialog.locator(".enter-room").click()
            expect(dialog.locator("strong")).to_have_text(title, timeout=ROOM_OPENS)
            assert page.evaluate("hall()") == room
            if slug:
                expect(dialog.locator("a")).to_have_attribute("href", f"projects/{slug}.html")
            else:
                expect(dialog.locator(".observe")).to_be_visible()
            dialog.locator(".walk").click()
            page.keyboard.press("ArrowRight")
        assert not errors
    finally:
        page.close()


# Every animal and every hanging skeleton that the aquarium's opening view shows at a moment of its clock: projected here from the
# pose data and the walk's camera, and only those no wall hides.
_SEEN_IN_TANK = """async clock => {
  const { aquarium, counts, species } = await import('./assets/emergence/reef.js');
  const { throughGlass } = await import('./assets/emergence/walk.js');
  const { arrival } = await import('./assets/emergence/aquarium.js');
  const { hung } = await import('./assets/emergence/bones.js');
  const p = aquarium(clock), c = document.querySelector('.walk-view').getBoundingClientRect();
  const f = Math.min(c.width*1.64, c.height*1.16), eye = { x: 0, y: arrival }, seen = [];
  let i = 0;
  counts.forEach((n, k) => {
    for (const end = i+n; i < end; i++) {
      const [x, y, z, size] = p.subarray(i*8, i*8+4), far = y-eye.y;
      const nx = (x-eye.x)*f/c.width/far, ny = (z-1.8)*f/c.height/far+.07;
      if (far < .6 || Math.abs(nx) > 1 || Math.abs(ny) > 1 || !throughGlass(eye, x, y, z)) continue;
      seen.push({ i, name: species[k][0], latin: species[k][1], z: far, nx, ny, x: c.left+(1+nx)/2*c.width, y: c.top+(1-ny)/2*c.height,
        r: Math.max(16, species[k][4]*size*f/c.width/far*c.width/2) });
    }
  });
  // The skeletons over the halls, by the points of them that are in view and not behind the museum's own controls.
  const controls = [...document.querySelectorAll('.rotunda button, .rotunda select')].map(b => b.getBoundingClientRect()).filter(r => r.width);
  hung.forEach(([name, latin, points, size], k) => points.forEach(([x, y, z]) => {
    const far = y-eye.y, nx = (x-eye.x)*f/c.width/far, ny = (z-1.8)*f/c.height/far+.07;
    if (far < .7 || far > 13 || Math.abs(nx) > .96 || Math.abs(ny) > .92 || !throughGlass(eye, x, y, z)) return;
    const px = c.left+(1+nx)/2*c.width, py = c.top+(1-ny)/2*c.height;
    if (controls.some(r => px > r.left-9 && px < r.right+9 && py > r.top-24 && py < r.bottom+9)) return;
    seen.push({ i: -1-k, name, latin, z: far, nx, ny, x: px, y: py, r: Math.max(18, size*f/far/2) });
  }));
  return seen;
}"""


@pytest.mark.parametrize("width", [375, 1280])
def test_aquarium_species_guide_and_observing(site, width):
    """Tapping an animal names its species and lights its rim; Identify steps through every species;
    the open water keeps moving while the camera holds still; idling fades the controls, input returns them."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 800})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        _into_the_hall(page)
        dialog = page.locator(".rotunda")
        expect(dialog.locator(".caption")).to_contain_text("Drag to turn")
        expect(dialog.locator(".species")).to_be_hidden()
        dialog.locator(".aquarium").click()
        expect(dialog).to_have_attribute("data-space", "6", timeout=ROOM_OPENS)
        expect(dialog.locator(".species")).to_be_visible()
        # Press Pause from the keyboard. Focus wakes controls that faded while slow software
        # frames drew, and needs no hit test, which a fade can race under parallel load.
        dialog.locator(".pause-reef").press("Enter", timeout=90000)
        expect(dialog.locator(".pause-reef")).to_have_text("Play")
        page.evaluate("""() => {
          const gl=document.querySelector('.walk-view').getContext('webgl2');
          const program=gl.getParameter(gl.CURRENT_PROGRAM);
          window.uniform=name=>gl.getUniform(program,gl.getUniformLocation(program,name));
        }""")
        clock = page.evaluate("uniform('clockTime')")
        # Tap the largest animal well inside the view that nothing nearer covers. The tap below drifts
        # 12 px down before release, and the release point picks.
        seen = page.evaluate(_SEEN_IN_TANK, clock)
        clear = [a for a in seen if abs(a["nx"]) < .8 and abs(a["ny"]) < .8 and not any(
            o["z"] < a["z"] and math.hypot(o["x"] - a["x"], o["y"] - a["y"] - 12) < o["r"] for o in seen)]
        assert clear, "an animal stands clear in the opening view"
        at = max(clear, key=lambda a: a["r"])
        # A tap that drifts vertically still counts: only sideways movement turns the view.
        page.mouse.move(at["x"], at["y"])
        page.mouse.down()
        page.mouse.move(at["x"], at["y"]+12)
        page.mouse.up()
        expect(dialog.locator("strong")).to_have_text(at["name"])
        expect(dialog.locator(".collection")).to_have_text("Species guide")
        expect(dialog.locator(".caption")).to_contain_text(at["latin"])
        # Identify visits every species with an animal in view, each exactly once per cycle.
        visible = {a["name"] for a in seen}
        assert len(visible) >= 4
        names = []
        for _ in range(len(visible)):
            # From the keyboard: a frame drawn in software can outlast the wait that fades the controls.
            dialog.locator(".species").press("Enter")
            names.append(dialog.locator("strong").text_content())
        assert sorted(names) == sorted(visible), names
        # The guide ends with the skeletons, whose drawings keep still. Round again to an animal, whose drawing swims.
        dialog.locator(".species").press("Enter")
        assert dialog.locator("strong").text_content() == names[0]
        portrait = dialog.locator(".field-art")
        expect(portrait).to_be_visible()
        first_frame = portrait.evaluate("c => c.toDataURL()")
        # Light shafts, caustics and marine snow move with the clock even though the reef is cached.
        dialog.locator(".pause-reef").click()
        still = dialog.locator(".walk-view").screenshot()
        page.wait_for_function("uniform('clockTime') > %f" % (clock + .5))
        assert dialog.locator(".walk-view").screenshot() != still
        page.wait_for_function("first => document.querySelector('.field-art').toDataURL() !== first", arg=first_frame)
        # Observing: no input for six seconds fades the controls; a key brings them back.
        page.mouse.move(2, 2)
        page.wait_for_function("document.querySelector('.rotunda').classList.contains('observing')", timeout=9000)
        page.wait_for_function("getComputedStyle(document.querySelector('.gallery-top')).opacity < .05", timeout=5000)
        page.keyboard.press("Shift")
        expect(dialog).not_to_have_class(re.compile("observing"))
        # Facing back into the lobby, Identify says so instead of doing nothing.
        page.keyboard.down("ArrowLeft")
        page.wait_for_function("uniform('eye')[3] < -.95")
        page.keyboard.up("ArrowLeft")
        dialog.locator(".species").click()
        expect(dialog.locator("strong")).to_have_text("No animals in view")
        expect(portrait).to_be_hidden()
        dialog.locator(".walk").click()
        expect(dialog.locator(".species")).to_be_hidden()
        assert not errors
    finally:
        page.close()


@pytest.mark.parametrize("motion", ["no-preference", "reduce"])
def test_museum_room_door_leads_back_to_the_hall(site, motion):
    """Behind the visitor every room has a door with the hall's light in it. A tap on it leaves the room; a tap
    on the wall beside it does not."""
    browser, base = site
    page = browser.new_page(viewport={"width": 700, "height": 500}, reduced_motion=motion)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".enter-room").press("Enter")
        expect(dialog).to_have_attribute("data-space", "0", timeout=ROOM_OPENS)
        canvas = dialog.locator(".walk-view")
        page.evaluate("""() => {
          const gl = document.querySelector('.walk-view').getContext('webgl2');
          const program = gl.getParameter(gl.CURRENT_PROGRAM);
          window.camera = () => Array.from(gl.getUniform(program, gl.getUniformLocation(program, 'eye')));
        }""")
        # A visitor walks in through the door, so a place on the picture holds only once they have arrived.
        page.wait_for_function("camera()[1] > -4.43", timeout=20000)
        # Turn about with the keys until the door is ahead.
        page.keyboard.down("ArrowLeft")
        page.wait_for_function("camera()[3] < -.97", timeout=20000)
        page.keyboard.up("ArrowLeft")
        page.wait_for_timeout(400)
        # Where a point beside or in the doorway is on the picture, from the walk's own camera.
        spot = lambda x, z: page.evaluate("""async ([u, w]) => {
          const { door } = await import('./assets/emergence/landmarks.js');
          const c = document.querySelector('.walk-view').getBoundingClientRect(), [x, y, sin, cos] = camera();
          const f = Math.min(c.width*1.24, c.height*1.16), dx = u-x, dy = door.at(0)-y, far = dx*sin+dy*cos;
          return [c.left+(1+(dx*cos-dy*sin)*f/c.width/far)/2*c.width, c.top+(1-((w-1.8)*f/c.height/far+.07))/2*c.height];
        }""", [x, z])
        page.mouse.move(*spot(0, 1.4))
        expect(canvas).to_have_css("cursor", "pointer")
        page.mouse.click(*spot(1.6, 3.6))
        page.wait_for_timeout(300)
        expect(dialog).to_have_attribute("data-space", "0")
        page.mouse.click(*spot(0, 1.4))
        expect(dialog).not_to_have_attribute("data-space", "0", timeout=ROOM_OPENS)
        expect(dialog.locator(".walk")).to_have_text("Free walk")
        expect(dialog.locator("strong")).to_have_text("The Eternal Return")
        assert not errors
    finally:
        page.close()


def test_aquarium_skeletons_answer_a_tap_and_identify(site):
    """The skeletons in the halls are in the guide with the animals: a tap on the whale's bones names it, pins the spot
    and draws its card; its card gives way to the next animal; and once it is out of sight the room's own title returns."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".aquarium").click()
        expect(dialog).to_have_attribute("data-space", "6", timeout=ROOM_OPENS)
        expect(dialog.locator(".pause-reef")).to_have_text("Play")
        name, pin = dialog.locator(".placard strong"), dialog.locator(".pin")
        # From where a visitor stops inside the door, the whale is overhead and part of it is in the picture.
        seen = page.evaluate(_SEEN_IN_TANK, 0)
        bones = [a for a in seen if a["name"] == "Bryde’s whale"]
        # Not only its spine, which hangs above the picture: the ribs, jaw and flipper that show.
        bones = [a for a in bones if abs(a["nx"]) < .7 and .2 < a["ny"] < .85]
        assert len(bones) > 2, "the whale is in view from the entrance"
        spot = min(bones, key=lambda a: abs(a["nx"]))
        expect(pin).to_have_js_property("hidden", True)
        page.mouse.click(spot["x"], spot["y"])
        expect(name).to_have_text("Bryde’s whale")
        expect(dialog.locator(".placard .collection")).to_have_text("Species guide")
        expect(dialog.locator(".placard .caption")).to_contain_text("Balaenoptera edeni")
        expect(pin).to_have_js_property("hidden", False)
        box = pin.bounding_box()
        assert math.hypot(box["x"] - spot["x"], box["y"] - spot["y"]) < 40, (box, spot)
        art = dialog.locator(".field-art")
        expect(art).to_be_visible()
        # The card holds a drawing in the color of bone.
        assert art.evaluate("""c => { const p = c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n = 0;
          for (let i = 0; i < p.length; i += 4) n += p[i] === 236 && p[i+1] === 224 && p[i+2] === 196; return n; }""") > 60
        dialog.locator(".species").press("Enter")
        expect(name).not_to_have_text("Bryde’s whale")
        expect(pin).to_have_js_property("hidden", True)
        assert not errors, errors
    finally:
        page.close()


def test_a_skeleton_seen_across_the_tank_does_not_shine(site):
    """Pale bone faces the sea's own light. From inside its hall the whale is ivory; from the dome, through the
    tank, it is a pale shape in the blue and not a lamp."""
    browser, base = site
    page = browser.new_page(viewport={"width": 480, "height": 300})
    try:
        page.goto(base + "404.html")
        seen = page.evaluate("""async () => {""" + LIVE_ROOM + """
          // How much of the part of the picture the whale hangs in is lit, and how much is as bright as a lamp.
          const shown = (x, y, angle, [x0, x1, y0, y1]) => { draw(x, y, angle, 6, 40, false, 0, false); const { w, h, data } = read(canvas); let lit = 0, hot = 0, n = 0;
            for (let v = Math.round(y0*h); v < y1*h; v++) for (let u = Math.round(x0*w); u < x1*w; u++) { const g = Math.min(data[4*(v*w+u)+1], data[4*(v*w+u)+2]); n++; lit += g > 120; hot += g > 190; }
            return { lit:lit/n, hot:hot/n }; };
          return { across:shown(0, 8, Math.PI, [.31, .67, .18, .35]), under:shown(-1, -6, Math.PI/18, [.47, .85, .02, .28]) };
        }""")
        assert seen["across"]["lit"] > .05, seen
        # What is left is the backs of the silver fish that pass in front, and a glint or two. It was .16 before.
        assert seen["across"]["hot"] < .02, seen
        assert seen["under"]["lit"] > .1, seen
    finally:
        page.close()


def test_aquarium_tap_names_the_nearest_animal(site):
    """Where two animals overlap on screen, a tap names the one in front."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        _into_the_hall(page)
        dialog = page.locator(".rotunda")
        expect(dialog.locator(".caption")).to_contain_text("Drag to turn")
        dialog.locator(".aquarium").click()
        expect(dialog).to_have_attribute("data-space", "6", timeout=ROOM_OPENS)
        # Reduced motion opens the tank paused at clock 0, so the poses are fixed.
        expect(dialog.locator(".pause-reef")).to_have_text("Play")
        # A farther animal of another species whose centre lies inside a nearer one.
        # Tapping that centre, the nearer animal covers the point and must win.
        seen = page.evaluate(_SEEN_IN_TANK, 0)
        spot = next(({"x": far["x"], "y": far["y"], "near": near["name"]} for far in seen for near in seen
                     if near["z"] < far["z"] - .5 and near["name"] != far["name"] and max(abs(far["nx"]), abs(far["ny"])) < .8
                     and math.hypot(far["x"] - near["x"], far["y"] - near["y"]) < near["r"] * .8
                     and all(o["z"] >= near["z"] or math.hypot(far["x"] - o["x"], far["y"] - o["y"]) >= o["r"] for o in seen)), None)
        assert spot, "the opening view has overlapping animals"
        page.mouse.click(spot["x"], spot["y"])
        expect(dialog.locator(".collection")).to_have_text("Species guide")
        expect(dialog.locator("strong")).to_have_text(spot["near"])
    finally:
        page.close()


def test_aquarium_kelp_sways_with_the_water(site):
    """Every kelp plant is drawn as an animated instance each frame, on the same clock as the
    animals: the clock runs while the tank plays and holds while it is paused."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    page.add_init_script("""(() => {
      const draw = WebGL2RenderingContext.prototype.drawElementsInstanced;
      window.instanced = [];
      WebGL2RenderingContext.prototype.drawElementsInstanced = function(mode, count, type, offset, n) {
        const program = this.getParameter(this.CURRENT_PROGRAM);
        window.instanced.push({ count, n, clock: this.getUniform(program, this.getUniformLocation(program, 'clockTime')) });
        if (window.instanced.length > 600) window.instanced.splice(0, 300);
        return draw.call(this, mode, count, type, offset, n);
      };
    })()""")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        _into_the_hall(page)
        dialog = page.locator(".rotunda")
        expect(dialog.locator(".caption")).to_contain_text("Drag to turn")
        dialog.locator(".aquarium").click()
        expect(dialog).to_have_attribute("data-space", "6", timeout=ROOM_OPENS)
        expect(dialog.locator(".pause-reef")).to_have_text("Pause")
        kelp = page.evaluate("""async () => {
          const { models } = await import('./assets/emergence/reef.js');
          const { weld } = await import('./assets/emergence/mesh.js');
          return [models.kelp(), models.kelp(false, true), models.kelp(true)].map(m => weld(m).index.length);
        }""")
        plants = lambda: page.evaluate(
            "sizes => window.instanced.filter(d => sizes.includes(d.count)).slice(-4)", kelp)
        page.wait_for_function("() => window.instanced.length > 40")
        early = plants()
        # A frame draws the plants in view, whole when near and simpler beyond, or the light bed of a slow device.
        assert early and all(0 < d["n"] <= 176 for d in early), early
        assert any(d["n"] > 20 for d in early), early
        # Kelp sways on the running clock (slow software rendering advances it slowly).
        page.wait_for_function("""([sizes, from]) => window.instanced.some(d => sizes.includes(d.count) && d.clock > from + .5)""",
                               arg=[kelp, early[-1]["clock"]], timeout=30000)
        # Pause from the keyboard: focus keeps the faded controls shown, where a click on a slow machine
        # can find them faded again (5 s idle) before it lands and then never moves the pointer to wake them.
        dialog.locator(".pause-reef").press("Enter")
        expect(dialog.locator(".pause-reef")).to_have_text("Play")
        page.evaluate("window.instanced.length = 0")
        page.keyboard.down("ArrowLeft")
        # At least three frames of the turn, however long the software renderer takes over each.
        page.wait_for_function("sizes => window.instanced.filter(d => sizes.includes(d.count)).length > 2", arg=kelp, timeout=30000)
        page.keyboard.up("ArrowLeft")
        held = plants()
        assert len(held) > 1 and len({d["clock"] for d in held}) == 1, "paused kelp holds still while the camera turns"
        assert not errors
    finally:
        page.close()


@pytest.mark.parametrize("width", [1000, 1600])
def test_the_reading_panel_covers_the_edge_the_exhibit_leaves_bare(site, width):
    """The exhibit steps aside for the panel. Opening and closing, each moment of both slides is checked: the panel
    always reaches the exhibit's edge, and it leaves with its page still on it. Closing used to drop the panel at once
    and show a blank strip while the exhibit came back."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 720}, reduced_motion="no-preference")
    try:
        dialog = _open_museum(page, base)
        moments = """async press => {
          document.querySelector(press).click();
          const panel = document.querySelector(".reader"), canvas = document.querySelector(".rotunda > canvas:not([hidden])");
          const sliding = () => [panel, canvas].flatMap(e => e.getAnimations()).filter(a => a.transitionProperty === "translate");
          for (let k = 0; k < 8 && sliding().length < 2; k++) await new Promise(requestAnimationFrame);
          const all = document.getAnimations().filter(a => a.transitionProperty), seen = [];
          all.forEach(a => a.pause());
          for (const at of [1, 60, 120, 200, 300, 355]) {
            all.forEach(a => { a.currentTime = at; });
            const p = panel.getBoundingClientRect(), c = canvas.getBoundingClientRect();
            seen.push({ at, bare: Math.max(0, Math.min(innerWidth, p.left)-c.right), shown: getComputedStyle(panel).display,
              page: panel.querySelector(".reader-body").childElementCount });
          }
          all.forEach(a => a.finish());
          return { slides: sliding().length, all: all.length, seen };
        }"""
        opening = page.evaluate(moments, ".gallery-nav .observe")
        assert opening["all"] and all(m["bare"] < 1.5 for m in opening["seen"]), opening
        expect(page.locator(".reader h1, .reader h2").first).to_be_visible()
        closing = page.evaluate(moments, ".reader-close")
        assert all(m["bare"] < 1.5 and m["shown"] == "grid" and m["page"] for m in closing["seen"]), closing
        expect(page.locator(".reader")).to_be_hidden()
        page.wait_for_function("!document.querySelector('.reader-body').childElementCount")
        dialog.locator(".gallery-nav > button").last.click()
    finally:
        page.close()


def test_no_empty_animal_card_shows_on_the_way_into_a_room(site):
    """The card that names an animal is made with the 3D view, before the first frame that could hide it, and
    used to stand empty beside the title until then."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1000, "height": 700}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        page.evaluate("""() => {
          window.cards = { made: 0, shown: 0 };
          new MutationObserver(() => {
            const card = document.querySelector(".rotunda .field-art");
            if (card) { cards.made++; if (card.checkVisibility()) cards.shown++; }
          }).observe(document.querySelector(".rotunda"), { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "class"] });
        }""")
        dialog.locator(".enter-room").click()
        expect(dialog.locator(".walk-view")).to_be_visible(timeout=60_000)
        found = page.evaluate("cards")
        assert found["made"] > 0 and found["shown"] == 0, found
    finally:
        page.close()


def test_no_footstep_or_note_starts_with_a_click(site):
    """A minute of walking on stone and wood, rendered offline: no lone sample jumps out. A note's gain used to pass
    everything until its first event, so about one footstep in ten let a sample through at full level."""
    browser, base = site
    page = browser.new_page()
    try:
        page.goto(base + "emergence.html")
        found = page.evaluate("""async () => {
          const { createAmbience } = await import("./assets/emergence/ambience.js");
          const ctx = new OfflineAudioContext(2, 44100*30, 44100), own = OfflineAudioContext.prototype;
          const halt = own.suspend.bind(ctx), go = own.resume.bind(ctx);
          ctx.resume = ctx.suspend = () => Promise.resolve();
          const ambience = createAmbience(ctx);
          ambience.stand(0, 0, 0, 7);
          ambience.play("garden");
          let steps = 0;
          for (let t = .5; t < 29; t += .137) halt(t).then(() => {
            ambience.stand(++steps%2*.75, 0, 0, 7, 0, steps%4 < 2 ? "stone" : "wood");
            go();
          });
          const heard = (await own.startRendering.call(ctx)).getChannelData(0);
          ambience.stop();
          let clicks = 0, peak = 0;
          for (let i = 1; i < heard.length-1; i++) {
            peak = Math.max(peak, Math.abs(heard[i]));
            if (Math.min(Math.abs(heard[i]-heard[i-1]), Math.abs(heard[i]-heard[i+1])) > .12) clicks++;
          }
          return { steps, clicks, peak };
        }""")
        assert found["steps"] > 200 and .02 < found["peak"] < .6 and found["clicks"] == 0, found
    finally:
        page.close()


def test_museum_music_resumes_on_return(site):
    """After a long visit elsewhere, the garden's chords should restart as promptly as on first entry."""
    browser, base = site
    page = browser.new_page()
    try:
        page.goto(base + "emergence.html")
        starts = page.evaluate("""async () => {
          let seed = 7;
          Math.random = () => (seed = (seed*1664525+1013904223)>>>0)/2**32;
          const { createAmbience } = await import("./assets/emergence/ambience.js");
          const ctx = new OfflineAudioContext(2, 44100*24, 44100);
          const halt = ctx.suspend.bind(ctx), go = ctx.resume.bind(ctx);
          ctx.resume = ctx.suspend = () => Promise.resolve();
          let beat;
          window.setInterval = f => { beat = f; return 0; };
          const starts = [], start = AudioBufferSourceNode.prototype.start;
          AudioBufferSourceNode.prototype.start = function(at, ...args) {
            // Held notes loop from a scheduled start. Background noise loops start immediately.
            if (this.loop && at > 0) starts.push(at);
            return start.call(this, at, ...args);
          };
          const ambience = createAmbience(ctx);
          ambience.stand(0, -5.5, 0, 7);
          ambience.play("garden");
          for (let t = .25; t < 24; t += .25) halt(t).then(() => {
            if (t === 4) ambience.scene("hall");
            if (t === 22) { starts.length = 0; ambience.scene("garden"); }
            beat();
            go();
          });
          await ctx.startRendering();
          ambience.stop();
          return starts;
        }""")
        assert starts and 22.99 < starts[0] < 23.01, starts
    finally:
        page.close()


def test_museum_sound_stays_gentle(site):
    """The sound lies under the pictures. Rendered offline, in loudness as the ear weighs it (BS.1770): every space
    sits near the same quiet level, a whale passing or an exhibit setting off rises only a little out of it, peaks
    stay far below full scale, and little energy lies between 2 and 5 kHz, where the ear tires first. The garden once
    had a third of its energy there, its falls were 13 dB over its gate, and a whale raised the room by 8 dB.
    And no two spaces share their music: the hall and the seven study rooms once had one bed between them.
    Everything is measured a second time as a phone's small speaker gives it, without the deep part. There the beds once
    were a steady hiss, like a fan, and the garden was 19 dB over the hall. So the noise between the notes has to sink
    away again and again, and all spaces have to be as quiet as each other on a phone too.
    What the owner asked for next is held as well: next to no noise above 700 Hz in any space, music and not noise in the
    lead in all of them but one, a garden quieter than every room, and a wave room where the water leads."""
    browser, base = site
    # The performances are independent, so four pages share them.
    pages = [browser.new_page() for _ in range(4)]
    try:
        for part, page in enumerate(pages):
            page.goto(base + "emergence.html")
            page.evaluate("""([part, parts]) => { window.heard = (async () => {
          // The same performance each time: the noise and the moments of the calls are drawn from one seed. The sound's
          // code keeps its own Math.random from the moment it loads, so the seeded one must be there before it.
          const chance = Math.random;
          let k = 7;
          Math.random = () => (k = (k*1664525+1013904223)>>>0)/2**32;
          const { createAmbience, spaceOf } = await import("./assets/emergence/ambience.js");
          const rate = 44100, own = OfflineAudioContext.prototype, every = window.setInterval;
          // The recordings of pool water load while the sound runs. How far a performance had come by then hung on how busy
          // the machine was, and the highest peak moved with it by 5 dB. So they are all in before the first sample.
          let loading = 0;
          const fetched = window.fetch, decode = own.decodeAudioData;
          window.fetch = (...what) => {
            if (!String(what[0]).includes(".mp3")) return fetched(...what);
            loading++;
            return fetched(...what).then(answer => { if (!answer.ok) loading--; return answer; }, error => { loading--; throw error; });
          };
          own.decodeAudioData = function(...what) { const sound = decode.apply(this, what), done = () => { loading--; }; sound.then(done, done); return sound; };
          const loaded = async () => {
            const since = performance.now();
            do {
              if (performance.now()-since > 20000) throw new Error("the recordings of pool water did not load");
              await new Promise(go => setTimeout(go, 10));
            } while (loading > 0);
          };
          const through = async (buffer, chain) => {
            const ctx = new OfflineAudioContext(2, buffer.length, rate), source = ctx.createBufferSource();
            source.buffer = buffer;
            let last = source;
            for (const [type, frequency, gain, q] of chain) {
              const f = ctx.createBiquadFilter();
              f.type = type; f.frequency.value = frequency; f.gain.value = gain; f.Q.value = q;
              last = last.connect(f);
            }
            last.connect(ctx.destination);
            source.start();
            return own.startRendering.call(ctx);
          };
          // Mean square of both channels in blocks of a tenth of a second, from the fourth second on.
          const blocks = buffer => {
            const out = [], n = rate/10, L = buffer.getChannelData(0), R = buffer.getChannelData(1);
            for (let i = rate*4; i+n <= L.length; i += n) { let e = 0; for (let j = i; j < i+n; j++) e += L[j]**2+R[j]**2; out.push(e/n); }
            return out;
          };
          const mean = list => list.reduce((a, b) => a+b, 0)/list.length, dB = v => 10*Math.log10(v+1e-12);
          // How much of each note from A2 to A5 there is, against its neighbours: what a room's music is made of.
          const pitches = buffer => {
            const step = 8, L = buffer.getChannelData(0), R = buffer.getChannelData(1), n = 2048, low = [];
            for (let i = rate*4; i+step <= L.length; i += step) { let v = 0; for (let j = i; j < i+step; j++) v += L[j]+R[j]; low.push(v/step); }
            const levels = Array.from({ length:37 }, (_, k) => {
              const w = 2*Math.PI*110*2**(k/12)*step/rate, c = 2*Math.cos(w);
              let sum = 0;
              for (let at = 0; at+n <= low.length; at += n) { let a = 0, b = 0; for (let i = 0; i < n; i++) { const v = low[at+i]*(.5-.5*Math.cos(2*Math.PI*i/n))+c*a-b; b = a; a = v; } sum += a*a+b*b-c*a*b; }
              return dB(sum);
            });
            return levels.map((v, k) => v-mean(levels.slice(Math.max(0, k-6), k+7)));
          };
          // What a phone's speaker gives of it, weighed as above: how loud it is, and how loud its noise is at its quietest,
          // over about half a second at a time. Noise is what lies between the notes: the middle of the levels around a pitch.
          const small = buffer => {
            const n = 4096, L = buffer.getChannelData(0), R = buffer.getChannelData(1), from = 12, to = 480, whole = [], noise = [], air = [];
            const window_ = Float32Array.from({ length:n }, (_, i) => .5-.5*Math.cos(2*Math.PI*i/n));
            const weigh = Float32Array.from({ length:n/2 }, (_, k) => { const f = k*rate/n || 1; return (1+1.51*f**4/(f**4+1500**4))/(1+(420/f)**6); });
            for (let at = rate*4; at+n <= L.length; at += n) {
              const re = new Float64Array(n), im = new Float64Array(n);
              for (let i = 0; i < n; i++) { let j = 0; for (let b = 1, v = i; b < n; b <<= 1, v >>= 1) j = j<<1|v&1; re[j] = L[at+i]*window_[i]; im[j] = R[at+i]*window_[i]; }
              for (let size = 2; size <= n; size <<= 1) for (let k = 0; k < size/2; k++) {
                const c = Math.cos(2*Math.PI*k/size), s = -Math.sin(2*Math.PI*k/size);
                for (let i = k; i < n; i += size) { const j = i+size/2, a = re[j]*c-im[j]*s, b = re[j]*s+im[j]*c; re[j] = re[i]-a; im[j] = im[i]-b; re[i] += a; im[i] += b; }
              }
              // Left and right went in as the two halves of one signal, so a pitch and its mirror hold both.
              const power = Array.from({ length:to+13 }, (_, k) => k ? re[k]**2+im[k]**2+re[n-k]**2+im[n-k]**2 : 0);
              let all = 0, rest = 0, high = 0;
              for (let k = from; k < to; k++) {
                const middle = power.slice(Math.max(1, k-12), k+13).sort((a, b) => a-b)[12]/.69;
                all += power[k]*weigh[k];
                const between = Math.min(power[k], middle)*weigh[k];
                rest += between;
                if (k*rate/n > 700) high += between;
              }
              const scale = 1/(n*n*.375);
              whole.push(all*scale); noise.push(rest*scale); air.push(high*scale);
            }
            const spells = noise.slice(5).map((_, i) => mean(noise.slice(i, i+6))).sort((a, b) => a-b);
            return { loud: dB(mean(whole)), hiss: dB(spells[Math.floor(spells.length/10)]), air: dB(mean(air)), water: mean(noise)/mean(whole) };
          };
          async function listen(space, room, [x, y], { mass = 0, mark, cue, once, apart = 2, seconds = 12, seed = 7 } = {}) {
            k = seed;
            const ctx = new OfflineAudioContext(2, rate*seconds, rate);
            const halt = own.suspend.bind(ctx), go = own.resume.bind(ctx);
            ctx.resume = ctx.suspend = () => Promise.resolve();
            let beat;
            window.setInterval = f => { beat = f; return 0; };
            const ambience = createAmbience(ctx);
            ambience.stand(x, y, 0, room, mass);
            ambience.play(space);
            window.setInterval = every;
            await loaded();
            for (let t = .25; t < seconds; t += .25) halt(t).then(() => {
              if (mark !== undefined && t === 4) ambience.mark(mark);
              if (cue && (once ? t === 4 : t >= 4 && (t-4)%apart === 0)) ambience.cue(cue);
              beat();
              go();
            });
            const buffer = await own.startRendering.call(ctx);
            ambience.stop();
            let peak = 0;
            for (const c of [0, 1]) for (const v of buffer.getChannelData(c)) peak = Math.max(peak, Math.abs(v));
            const weighed = blocks(await through(buffer, [["highshelf", 1500, 4, .7], ["highpass", 38, 0, -6]]));
            const moments = weighed.slice(3).map((_, i) => mean(weighed.slice(i, i+4)));
            const band = blocks(await through(buffer, [["highpass", 2000, 0, -3], ["highpass", 2000, 0, -3], ["lowpass", 5000, 0, -3], ["lowpass", 5000, 0, -3]]));
            return { loud: dB(mean(weighed)), moment: dB(Math.max(...moments)), peak: 2*dB(peak), phone: small(buffer), sharp: mean(band)/mean(blocks(buffer)), pitches: pitches(buffer) };
          }
          let turn = 0;
          const take = async (...what) => turn++%parts === part ? listen(...what) : undefined;
          const places = { hall: [-1, [0, 0], [0, 5]], orbits: [0, [0, -1]], flight: [1, [0, -1]], grove: [2, [0, -1]], tide: [3, [0, -1], [0, 4]],
            pavilion: [4, [0, -1]], lattice: [5, [0, -1]], sorting: [8, [0, -1]], waves: [9, [0, -4.4], [1.8, -.1], [-9, 11]], aquarium: [6, [0, -4], [-.8, 4], [0, 9], [16.8, 4], [0, 18]],
            garden: [7, [0, -5.5], [-2.6, 1], [3.5, 1], [0, 9.2], [3.5, 20.5], [-1, 21.6]], gallery: [10, [4.1, 7.1], [8.9, 0]], planetarium: [11, [0, -4]], mirrors: [12, [0, -2.7]], lower: [13, [0, 2.05]] };
          const out = { places: {}, marks: {}, music: {} };
          for (const [space, [room, ...spots]] of Object.entries(places)) for (const spot of spots) out.places[space+" "+spot] = await take(space, room, spot, { seconds: room < 0 || room > 5 && room !== 8 ? 12 : 16,
            // The wave room's swells reach its steps about this often.
            ...space === "waves" && { cue: "lap", apart: 5.5 } });
          out.whale = await take("aquarium", 6, [-.8, 4], { mass: 1 });
          for (const room of [0, 1, 2, 3, 4, 5, 8]) out.marks[room] = await take(spaceOf(room), room, [0, -1], { mark: room, seconds: 16 });
          out.spout = await take("garden", 7, [-3.7, 10.3], { cue: "spout" });
          out.frog = await take("garden", 7, [-2.6, 9.6], { cue: "frog0" });
          // The swell at the wave room's steps, heard sitting over them, and the bell under a finger there.
          for (const cue of ["lap", "bell1"]) out[cue] = await take("waves", 9, [1.8, -.1], { cue, once: true });
          // The lift and its bell upstairs; a star chosen in the planetarium, pushed, and the sky going out; the mirrors told more, and the crowd.
          out.upstairs = {};
          for (const [name, room, spot, ...cues] of [["gallery", 10, [4.1, 7.1], "lift", "arrive"], ["planetarium", 11, [0, -4], "star0", "star7", "push", "sift"], ["mirrors", 12, [0, -2.7], "told0", "told3", "crowd"], ["lower", 13, [0, 0], "lift", "arrive"]]) {
            for (const cue of cues) out.upstairs[name+" "+cue] = await take(name, room, spot, { cue, once: true });
          }
          // An airliner leaving the Flight deck's west runway, and one landing on its east one.
          for (const cue of ["roll", "land"]) out[cue] = await take("flight", 1, [0, -1], { cue, once: true, seconds: 16 });
          out.again = await take("hall", -1, [0, 0]);
          for (const [name, room, spot] of [["hall", -1, [0, 3]], ["orbits", 0, [0, -1]], ["flight", 1, [0, -1]], ["grove", 2, [0, -1]], ["tide", 3, [0, -1]], ["pavilion", 4, [0, -1]],
            ["lattice", 5, [0, -1]], ["sorting", 8, [0, -1]], ["aquarium", 6, [0, -4]], ["garden", 7, [0, 9]], ["waves", 9, [0, -4.4]], ["gallery", 10, [4.1, 7.1]], ["planetarium", 11, [0, -4]], ["mirrors", 12, [0, -2.7]], ["lower", 13, [0, 2.05]], ["forecourt", 14, [0, -33]]]) {
            for (const seed of [7, 11]) out.music[name+" "+seed] = (await take(name, room, spot, { seconds: 26, seed }))?.pitches;
          }
          // Last, so that every other performance stays on the page, and in the order, in which its limits were set.
          out.places["forecourt 0,-33"] = await take("forecourt", 14, [0, -33], { seconds: 16 });
          Math.random = chance;
          return out;
        })(); }""", [part, len(pages)])
        heard = {"places": {}, "marks": {}, "music": {}, "upstairs": {}}
        for page in pages:
            for name, value in page.evaluate("() => window.heard").items():
                if name in heard and value:
                    heard[name].update({key: sound for key, sound in value.items() if sound})
                elif value:
                    heard[name] = value
        # Two rooms with one music would agree note for note. Two performances of each are compared both ways round:
        # by chance alone, one of them can sit further from its neighbor than the rooms are.
        music = {}
        for name, pitches in heard.pop("music").items():
            music.setdefault(name.split()[0], []).append(pitches)
        assert len(music) == 16 and all(len(both) == 2 for both in music.values())

        def like(a, b):
            return sum(v * w for v, w in zip(a, b)) / math.sqrt(sum(v * v for v in a) * sum(v * v for v in b))

        alike = sorted(((max(like(x, y) for x in music[a] for y in music[b]), a, b) for a, b in itertools.combinations(music, 2)), reverse=True)
        for sound in [*heard["places"].values(), *heard["marks"].values(), *heard["upstairs"].values(), *(v for k, v in heard.items() if k not in ("places", "marks", "upstairs"))]:
            sound.pop("pitches")
        rounded = json.dumps(heard, indent=1, default=str)
        places = heard["places"]
        everything = [*places.values(), *heard["upstairs"].values(), heard["whale"], *heard["marks"].values(), heard["spout"], heard["frog"], heard["roll"], heard["land"], heard["lap"], heard["bell1"]]
        levels = [place["loud"] for place in places.values()]
        assert len(places) == 30 and len(heard["marks"]) == 7 and len(heard["upstairs"]) == 11
        assert abs(heard["again"]["loud"] - places["hall 0,0"]["loud"]) < .001, "one seed must give one performance"
        assert len(alike) == 120 and alike[0][0] < .78, "every space has music of its own: " + str(alike[:3])
        # The garden is the quietest place of all, and the wave room, where water is what one comes to hear, the fullest.
        garden, waves = ([place for name, place in places.items() if name.startswith(room)] for room in ("garden", "waves"))
        others = [place for name, place in places.items() if not name.startswith(("garden", "waves"))]
        loud = {name: [place["loud"] for place in group] for name, group in (("garden", garden), ("waves", waves), ("rooms", others))}
        assert max(loud["rooms"]) < -28.5 and max(loud["rooms"]) - min(loud["rooms"]) < 6 and min(levels) > -39, rounded
        assert max(loud["garden"]) < min(loud["rooms"]) and max(loud["waves"]) < -25, rounded
        assert max(sound["peak"] for sound in everything) < -10, rounded
        assert max(sound["sharp"] for sound in everything) < .005, rounded
        # As a phone gives it: no room stands out, and no noise runs on. Before, the garden's never sank below -28.
        small = {name: [place["phone"] for place in group] for name, group in (("garden", garden), ("waves", waves), ("rooms", others))}
        most = {name: {key: max(one[key] for one in group) for key in group[0]} for name, group in small.items()}
        assert most["rooms"]["loud"] < -39.5 and most["garden"]["loud"] < -44 and most["waves"]["loud"] < -33, rounded
        assert max(most["rooms"]["hiss"], most["garden"]["hiss"]) < -50 and most["waves"]["hiss"] < -43, rounded
        # Hiss is noise above 700 Hz. It stood at -55 in the garden, the pavilion and the Tide hall, and at -44 over the pool.
        assert max(most["rooms"]["air"], most["garden"]["air"]) < -62 and most["waves"]["air"] < -48, rounded
        # Notes lead in every room but the wave room, where it is the water.
        # Far from the pool, in the alcove, the gulps along the walls lead, and they have a pitch, so this measure takes them
        # for notes: over six performances the share there is .45 to .53, and .42 to .51 with the chords silenced.
        assert max(most["rooms"]["water"], most["garden"]["water"]) < .3, rounded
        assert min(places[name]["phone"]["water"] for name in ("waves 0,-4.4", "waves 1.8,-0.1")) > .55 and places["waves -9,11"]["phone"]["water"] > .4, rounded
        assert min(one["loud"] for one in small["waves"]) > most["garden"]["loud"], rounded
        assert heard["whale"]["loud"] - places["aquarium -0.8,4"]["loud"] < 3, rounded
        rooms = ["orbits", "flight", "grove", "tide", "pavilion", "lattice", None, None, "sorting"]
        for room, mark in heard["marks"].items():
            assert mark["moment"] - places[rooms[int(room)] + " 0,-1"]["moment"] < 3, (room, rounded)
        # What a visitor sets off upstairs is plainly heard and no more: it never outdoes the swell in the wave room.
        for what, sound in heard["upstairs"].items():
            assert 0 < sound["moment"] - places[{"gallery": "gallery 4.1,7.1", "planetarium": "planetarium 0,-4", "mirrors": "mirrors 0,-2.7", "lower": "lower 0,2.05"}[what.split()[0]]]["loud"] < 12, (what, rounded)
            assert sound["moment"] < heard["lap"]["moment"] + 1, (what, rounded)
    finally:
        for page in pages:
            page.close()


def _watch_sound_start(button):
    """Start the one wall-clock budget at the click, before the museum handles it."""
    button.evaluate("""button => button.addEventListener("click", () => {
        const start = performance.now();
        const timer = setInterval(() => {
            const elapsed = performance.now() - start;
            if (elapsed > 10000) window.soundStart = "late";
            else if (window.tap && tap.context.state === "running" && listen().rms > .003)
                window.soundStart = "audible";
            else return;
            clearInterval(timer);
        }, 50);
    }, {capture:true, once:true})""")


@pytest.mark.parametrize("delay, expected", [(500, "audible"), (2000, "late")])
def test_sound_start_includes_initialization(site, delay, expected):
    """Nine seconds of startup leave one second for the first audible sample."""
    browser, _ = site
    page = browser.new_page()
    try:
        page.clock.install()
        page.set_content("<button>Sound</button>")
        button = page.get_by_role("button")
        _watch_sound_start(button)
        button.evaluate("""(button, delay) => {
            button.onclick = () => setTimeout(() => {
                window.tap = {context: {state: 'running', currentTime: 0}};
                window.listen = () => ({rms: 0});
                setTimeout(() => {
                    tap.context.currentTime = delay / 1000;
                    window.listen = () => ({rms: .01});
                }, delay);
            }, 9000);
            button.click();
        }""", delay)
        page.clock.run_for(11500)
        assert page.evaluate("listen().rms") > .003
        assert page.evaluate("window.soundStart") == expected
    finally:
        page.close()


@pytest.mark.parametrize("width", [375, 1280])
def test_museum_ambient_sound_is_opt_in_and_follows_the_space(site, width):
    """Sound stays silent until pressed. Then each space starts a generated bed of its own, and none is bright: the garden
    once hissed at twice the aquarium's pitch and more. Pressing again fades out and suspends the audio."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 800})
    page.add_init_script("""(() => {
      const connect = AudioNode.prototype.connect;
      window.contexts = [];
      // The water and air of a bed are noises that go round, started when its space is first entered.
      window.rounds = 0;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function(...when) { if (this.loop && this.playbackRate.value) window.rounds++; return start.apply(this, when); };
      const Context = window.AudioContext;
      window.AudioContext = function(...args) { const c = new Context(...args); window.contexts.push(c); return c; };
      AudioNode.prototype.connect = function(target, ...rest) {
        if (target === this.context.destination && !window.tap) {
          window.tap = this.context.createAnalyser();
          window.tap.fftSize = 4096;
          connect.call(this, window.tap);
        }
        return connect.call(this, target, ...rest);
      };
      window.listen = () => {
        const wave = new Float32Array(tap.fftSize);
        tap.getFloatTimeDomainData(wave);
        return { rms: Math.sqrt(wave.reduce((s, x) => s + x*x, 0)/wave.length), state: tap.context.state };
      };
      // The notes fall at random, so one moment says little of a space. This hears three seconds of it.
      window.hear = async () => {
        const sum = new Float64Array(tap.frequencyBinCount), bins = new Float32Array(sum.length);
        let rms = 0;
        // Three seconds by the sound's own clock, which a busy computer slows. There the notes come late as well, so this
        // listens on for up to half a minute until some are heard. Undisturbed, no three seconds of a space stay under .005.
        const end = tap.context.currentTime+3, late = performance.now()+30000;
        for (; (tap.context.currentTime < end || rms <= .003) && performance.now() < late; await new Promise(r => setTimeout(r, 90))) {
          tap.getFloatFrequencyData(bins);
          rms = Math.max(rms, listen().rms);
          bins.forEach((db, i) => { sum[i] += 10 ** (db/10); });
        }
        return { rms, rounds, state: tap.context.state, centroid: sum.reduce((m, v, i) => m + v*i, 0)/sum.reduce((p, v) => p + v, 0)*tap.context.sampleRate/tap.fftSize };
      };
    })()""")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        _into_the_hall(page)
        dialog = page.locator(".rotunda")
        expect(dialog.locator(".caption")).to_contain_text("Drag to turn")
        sound = dialog.locator(".sound")
        expect(sound).to_be_visible()
        expect(sound).to_have_attribute("aria-pressed", "false")
        assert page.evaluate("window.contexts.length") == 0, "no audio until the visitor asks"
        box = sound.bounding_box()
        assert box["width"] >= 44 and box["height"] >= 44
        assert box["x"] >= 0 and box["x"] + box["width"] <= width

        def heard(space):
            page.mouse.move(5, 5)
            page.mouse.move(9, 9)
            # From the keyboard: a frame drawn in software can outlast the wait that fades the controls.
            dialog.locator("." + space).press("Enter")
            expect(dialog).to_have_attribute("data-space", "6" if space == "aquarium" else "7", timeout=ROOM_OPENS)
            return settled()

        def settled():
            """Allow the audio clock five seconds to settle independently of startup."""
            page.evaluate("window.since = tap.context.currentTime")
            page.wait_for_function("tap.context.currentTime > since + 5", polling=50, timeout=40000)
            return page.evaluate("hear()")

        _watch_sound_start(sound)
        sound.click()
        expect(sound).to_have_attribute("aria-pressed", "true")
        # The extra second is only for delivery of the result. Late audio cannot pass.
        page.wait_for_function("() => window.soundStart", polling=50, timeout=11000)
        assert page.evaluate("window.soundStart") == "audible", "no sound within 10 seconds of the click"
        hall = settled()
        water = heard("aquarium")
        garden = heard("garden")
        for bed in (hall, water, garden):
            assert bed["state"] == "running" and .003 < bed["rms"] < .2, bed
            assert bed["centroid"] < 600, bed
        assert water["rounds"] - hall["rounds"] > 5 and garden["rounds"] - water["rounds"] > 5, (hall, water, garden)
        page.mouse.move(5, 5)
        page.mouse.move(9, 9)
        sound.click()
        expect(sound).to_have_attribute("aria-pressed", "false")
        page.wait_for_function("() => listen().state === 'suspended'", timeout=5000)
        assert page.evaluate("listen().rms") < .001
        # Leaving the museum with the sound on stops it as well.
        sound.press("Enter")
        page.wait_for_function("() => listen().state === 'running' && listen().rms > .003", timeout=10000)
        page.keyboard.press("Escape")
        expect(dialog).to_be_hidden()
        page.wait_for_function("() => listen().state === 'suspended'", timeout=5000)
        assert page.evaluate("window.contexts.length") == 1
        assert not errors
    finally:
        page.close()


def test_walk_reopen_and_second_pointer(site):
    browser, base = site
    page = browser.new_page(reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    # Only the hall's own walk downloads the mesh here: the court before the doors would do so first.
    page.add_init_script(_SAVING)
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        _into_the_hall(page)
        # Simulate a transport which delivers a stale response after cancellation.
        page.evaluate("""() => {
          const original = window.fetch;
          window.fetch = async (input,init) => {
            if (!String(input).split('?')[0].endsWith('rotunda.bin')) return original(input,init);
            window.fetch = original;
            await new Promise(resolve => {window.releaseMesh = resolve;});
            const response = await original(input), read = response.arrayBuffer.bind(response);
            // Mark the stale attempt as settled one task after it has read the mesh: everything it does next
            // (the abort checks, the catch and the finally) runs before that task.
            response.arrayBuffer = async () => {
              const bytes = await read();
              setTimeout(() => {window.staleSettled = true;});
              return bytes;
            };
            return response;
          };
        }""")
        page.locator(".walk").click()
        page.wait_for_function("!!window.releaseMesh")
        page.keyboard.press("Escape")
        _into_the_hall(page)
        with page.expect_response("**/rotunda.bin*"):
            page.evaluate("releaseMesh()")
        page.wait_for_function("window.staleSettled === true")
        # The canceled attempt must not start a walk in the reopened museum.
        expect(page.locator(".rotunda")).to_have_attribute("open", "")
        expect(page.locator(".rotunda")).not_to_have_class(re.compile(r"\bwalking\b"))
        expect(page.locator(".walk-view")).to_have_count(0)
        expect(page.locator(".walk")).to_be_enabled()
        expect(page.locator(".walk")).not_to_have_text("Loading…")
        page.locator(".walk").click()
        expect(page.locator(".walk-view")).to_be_visible(timeout=ROOM_OPENS)
        page.evaluate("""() => {
          const gl = document.querySelector('.walk-view').getContext('webgl2');
          const program = gl.getParameter(gl.CURRENT_PROGRAM);
          window.heading=()=>gl.getUniform(program,gl.getUniformLocation(program,'eye'))[2];
        }""")
        page.mouse.move(610, 310)
        page.mouse.down()
        page.locator(".walk-view").evaluate("""c => {
          for (const type of ['pointerdown','pointermove','lostpointercapture'])
            c.dispatchEvent(new PointerEvent(type, {pointerId: 99, clientX: 920, isPrimary: false}));
        }""")
        assert page.evaluate("heading()") == 0
        page.mouse.move(470, 310)
        page.mouse.up()
        assert page.evaluate("heading()") > .2
        assert not errors
    finally:
        page.close()


@pytest.mark.parametrize("width", [375, 1280])
def test_owlcot_terminal_uses_the_owlcot_tui_design(site, width):
    """The entry terminal wears Owlcot's own TUI: amber glowing OWLCOT banner under the owl, green OK
    tags, an amber motd rule, a live clock on wide screens, and the heading stays in the terminal."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 812}, reduced_motion="reduce")
    try:
        page.goto(base + "emergence.html")
        assert page.locator("#title-block-header h1").count() == 0
        expect(page.locator(".scope-copy h1")).to_have_text("Owlcot")
        banner = page.locator(".owl-card .banner")
        expect(banner).to_be_visible()
        style = banner.evaluate("e => { const c = getComputedStyle(e); return [c.color, c.textShadow, c.fontFamily]; }")
        # The glow is the accent mixed toward transparent, which Chromium reports as color(srgb …).
        assert style[0] == "rgb(255, 184, 108)" and "16px" in style[1] and "JetBrains" in style[2], style
        card, copy = page.locator(".owl-card").bounding_box(), page.locator(".scope-copy").bounding_box()
        assert card["x"] + card["width"] <= copy["x"] + copy["width"] + 1, (card, copy)
        assert page.locator(".boot > div:nth-child(2) b").evaluate("e => getComputedStyle(e).color") == "rgb(74, 222, 128)"
        assert page.locator(".motd").evaluate("e => getComputedStyle(e).borderLeftColor") == "rgb(255, 184, 108)"
        assert page.locator("label[for=command]").evaluate("e => getComputedStyle(e).color") == "rgb(74, 222, 128)"
        if width == 1280:
            expect(page.locator(".scope-bar .clock")).to_have_text(re.compile(r"^\d\d:\d\d:\d\d CT$"))
            bar = page.locator(".scope-bar").bounding_box()
            exit_link = page.locator(".scope-bar a").bounding_box()
            assert exit_link["x"] + exit_link["width"] > bar["x"] + bar["width"] - 40, "Exit sits at the right end"
        assert page.locator(".scope-bar a").bounding_box()["height"] >= 44
        # The status bar is visible text: at least the 13 px monospace floor on a phone (.10x/metrics.md).
        if width < 800:
            assert page.locator(".scope-bar .host").evaluate("e => parseFloat(getComputedStyle(e).fontSize)") >= 13
        # The canvas forest is Owlcot's green-black treeline with amber fireflies.
        page.wait_for_timeout(300)
        forest = page.locator(".scope-screen > canvas").evaluate("""c => {
          const d = c.getContext('2d').getImageData(0, Math.round(c.height*.6), c.width, Math.round(c.height*.4)).data;
          let green = 0, blue = 0, amber = 0;
          for (let i = 0; i < d.length; i += 4) {
            const [r, g, b, a] = [d[i], d[i+1], d[i+2], d[i+3]];
            if (a > 200 && r + g + b > 30 && r + g + b < 200) g > b && g > r ? green++ : b > g && blue++;
            if (a > 60 && r > 150 && r > g && g > b + 30) amber++;
          }
          return { green, blue, amber };
        }""")
        assert forest["green"] > 10 * max(1, forest["blue"]) and forest["amber"] > 0, forest
        page.emulate_media(forced_colors="active")
        expect(page.locator(".scope-bar .crt")).to_be_hidden()
    finally:
        page.close()


def test_morningstar_boot_continues_the_unlocked_lines_and_colours(site):
    """After the unlock the CRT types the page's own Morningstar boot lines in the same palette: a violet
    prompt with a gold path, gold OK tags and pale text, every line inside the glass."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    page.add_init_script("""(() => {
      window.drawn = [];
      const fillText = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) {
        if (this.canvas.closest && this.canvas.closest('.departure'))
          window.drawn.push([String(text), this.fillStyle, rest[0] + this.measureText(String(text)).width]);
        return fillText.call(this, text, ...rest);
      };
    })()""")
    read = """els => els.map(e => e.textContent.replace(/\\s+/g, ' ').trim())"""
    try:
        page.goto(base + "emergence.html")
        locked = page.locator(".scope .boot > div:not(.bar)").evaluate_all(read)
        assert locked[0] == "[ OK ] Owlcot · Hermes — dark forest edition", locked
        page.locator(".login").click()
        expect(page.locator(".scope")).to_have_attribute("data-tui", "morningstar")
        lines = page.locator(".scope .boot > div:not(.bar)").evaluate_all(read)
        ok = [line[6:] for line in lines if line.startswith("[ OK ]")]
        assert ok and ok[0] == " Morningstar Unlimited — museum of emergence", lines
        expect(page.get_by_role("dialog", name="Starting Morningstar Unlimited")).to_be_visible(timeout=8000)
        page.wait_for_function("last => drawn.some(([t]) => t === last)", arg=ok[-1], timeout=8000)
        drawn = page.evaluate("drawn")
        full = {text for text, _, _ in drawn}
        colour = {text: fill for text, fill, _ in drawn}
        # Every boot line ends inside the glass, which curves in at x ≈ 126 in the monitor's units.
        right = max(end for _, _, end in drawn)
        assert right <= 120, right
        for rest in ok:
            assert rest in full and colour[rest] == "#eee8f8", (rest, sorted(full)[:40])
        assert colour.get("OK") == "#fcd34d"
        assert colour.get("~") == "#fde68a" and colour.get("morningstar@unlimited:") == "#c4b5fd"
        assert colour.get(" enter museum") == "#eee8f8"
    finally:
        page.close()


@pytest.mark.parametrize("width", [375, 1280])
def test_login_unlocks_morningstar_unlimited_before_the_boot(site, width):
    """Owlcot guards the session: logging in unlocks Morningstar Unlimited on the page (title card, palette,
    host, boot log, horizon) before the monitor boots, and logging out locks it back to Owlcot."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 812})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    sample = """c => {
      const d = c.getContext('2d').getImageData(0, Math.round(c.height*.6), c.width, Math.round(c.height*.4)).data;
      let green = 0, violet = 0;
      for (let i = 0; i < d.length; i += 4) {
        const [r, g, b, a] = [d[i], d[i+1], d[i+2], d[i+3]];
        if (a < 200 || r + g + b < 30 || r + g + b > 260) continue;
        if (g > r && g > b) green++;
        else if (b > g && r > g) violet++;
      }
      return { green, violet };
    }"""
    try:
        page.goto(base + "emergence.html")
        expect(page.locator(".scope-bar .host")).to_have_text("guest@owlcot")
        expect(page.locator(".owl-card")).to_be_visible()
        expect(page.locator(".star-card")).to_be_hidden()
        page.locator(".login").click()
        scope = page.locator(".scope")
        expect(scope).to_have_attribute("data-tui", "morningstar")
        # The unlock comes first: the monitor has not taken over yet.
        assert page.locator(".departure").count() == 0
        expect(page.locator(".scope output")).to_contain_text("unlocking Morningstar Unlimited")
        expect(page.locator(".star-card")).to_be_visible()
        expect(page.locator(".owl-card")).to_be_hidden()
        expect(page.locator(".scope-copy h1")).to_have_text("Morningstar Unlimited")
        expect(page.locator(".scope-bar .host")).to_have_text("morningstar@unlimited")
        expect(page.locator(".scope-bar .theme b")).to_have_text("dawn")
        expect(page.locator(".scope form label")).to_have_text("morningstar@unlimited:~$")
        expect(page.locator(".scope .commands button")).to_have_count(0)
        # Colours fade across to dawn over 0.7 s; wait for where they settle.
        page.wait_for_function("""() => getComputedStyle(document.querySelector('.boot > div:nth-child(2) b')).color === 'rgb(252, 211, 77)'
          && getComputedStyle(document.querySelector('.motd')).borderLeftColor === 'rgb(249, 168, 212)'""", timeout=3000)
        assert page.locator(".departure").count() == 0, "the palette settles before the monitor takes over"
        card, copy = page.locator(".star-card").bounding_box(), page.locator(".scope-copy").bounding_box()
        assert card["x"] + card["width"] <= copy["x"] + copy["width"] + 1, (card, copy)
        page.wait_for_timeout(250)
        dawn = page.locator(".scope-screen > canvas").evaluate(sample)
        assert dawn["violet"] > 10 * max(1, dawn["green"]), dawn
        # Then the Morningstar boot plays on the monitor and lands in the sky.
        page.get_by_role("button", name="Skip intro").click()
        expect(page.locator(".field-nav strong")).to_have_text("The Eternal Return")
        page.get_by_role("button", name="Log out").click()
        page.get_by_role("dialog", name="Shutting down Morningstar Unlimited").get_by_role("button", name="Skip").click()
        expect(page.locator(".login")).to_be_focused()
        assert scope.get_attribute("data-tui") is None
        expect(page.locator(".owl-card")).to_be_visible()
        expect(page.locator(".scope-copy h1")).to_have_text("Owlcot")
        expect(page.locator(".scope-bar .host")).to_have_text("guest@owlcot")
        expect(page.locator(".scope form label")).to_have_text("guest@owlcot:~$")
        page.wait_for_timeout(250)
        forest = page.locator(".scope-screen > canvas").evaluate(sample)
        assert forest["green"] > 10 * max(1, forest["violet"]), forest
        assert not errors, errors
    finally:
        page.close()



@pytest.mark.parametrize("width", [375, 1280])
def test_morningstar_unlock_holds_a_dawn_beat_before_the_boot(site, width):
    """After the unlock the page holds a short animated beat: the morning star rises out of the pines,
    a light runs across the banner and an alignment meter fills before the monitor boots."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 812})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    # The brightest pixel in the right half of the sky is the star; its row falls as it rises.
    star = """c => {
      const x0 = Math.round(c.width*.5), d = c.getContext('2d').getImageData(x0, 0, c.width - x0, c.height).data;
      let best = -1, row = 0;
      for (let i = 0; i < d.length; i += 4) {
        const v = d[i] + d[i+1] + d[i+2];
        if (d[i+3] > 200 && v > best) { best = v; row = Math.floor(i / 4 / (c.width - x0)); }
      }
      return row;
    }"""
    try:
        page.goto(base + "emergence.html")
        sync = page.locator(".dawn-sync")
        expect(sync).to_be_hidden()
        page.locator(".login").click()
        expect(sync).to_be_visible()
        unlocked = time.monotonic()
        expect(sync).to_contain_text("aligning to the morning star")
        assert page.locator(".star-card .banner").evaluate(
            "b => b.getAnimations({ subtree: true }).some(a => a.animationName === 'banner-shine')")
        # Read the star, meter and boot state together. Several Python round trips
        # can otherwise straddle the start of the next scene on a busy machine.
        def sample(percent):
            return page.wait_for_function("""threshold => {
                const pct = parseInt(document.querySelector('.dawn-sync .pct').textContent);
                if (!(pct >= threshold)) return false;
                const row = (""" + star + """)(document.querySelector('.scope-screen > canvas'));
                const box = selector => document.querySelector(selector).getBoundingClientRect().toJSON();
                return [row, pct, !!document.querySelector('.departure'), box('.dawn-sync'), box('.scope-copy')];
            }""", arg=percent, timeout=5000).json_value()

        low, first, *_ = sample(10)
        high, later, departed, sync_box, copy = sample(90)
        assert later > first and high < low, (first, later, low, high)
        assert not departed, "the monitor waits for the beat"
        assert sync_box["x"] + sync_box["width"] <= copy["x"] + copy["width"] + 1, (sync_box, copy)
        expect(sync.locator(".venus")).to_have_text("risen", timeout=3000)
        page.wait_for_selector(".departure", timeout=5000)
        assert time.monotonic() - unlocked >= 2, "the beat is held, not flashed"
        expect(sync).to_be_hidden()
        assert not errors, errors
    finally:
        page.close()


@pytest.mark.parametrize("width", [375, 1280])
def test_living_rooms_keep_the_view_open(site, width):
    """In the aquarium and the garden the overlay stays light: no repeated museum title, a compact
    placard, translucent buttons and a short shade, and both rooms fade the controls when still."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 812}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        if width > 1020:
            expect(dialog.locator(".museum-name")).to_be_visible()
        expect(dialog.locator(".aquarium")).to_be_enabled(timeout=ROOM_OPENS)
        for room, space in ((".aquarium", "6"), (".garden", "7"), (".waves", "9")):
            dialog.locator(room).click()
            expect(dialog).to_have_attribute("data-space", space, timeout=ROOM_OPENS)
            page.mouse.move(width / 2, 400)
            look = dialog.evaluate("""d => {
              const box = s => d.querySelector(s).getBoundingClientRect(), css = s => getComputedStyle(d.querySelector(s));
              const alpha = c => { const m = c.match(/rgba?\\(([^)]+)\\)/g) || []; return Math.max(0, ...m.map(x => { const v = x.slice(x.indexOf('(')+1, -1).split(','); return v.length > 3 ? +v[3] : 1; })); };
              return { name: css('.museum-name').visibility, title: parseFloat(css('.placard strong').fontSize),
                share: (box('.gallery-top').height + box('.gallery-base').height) / innerHeight,
                shade: alpha(css('.gallery-base').backgroundImage), button: alpha(css('.gallery-nav [data-walk="up"]').backgroundColor),
                words: alpha(css('.gallery-top .tools').backgroundColor) };
            }""")
            assert look["name"] == "hidden", look
            assert dialog.locator(".collection").evaluate("e => parseFloat(getComputedStyle(e).fontSize)") >= 13
            assert look["title"] <= 32, look
            assert look["share"] <= (.43 if width < 600 else .34), look
            assert look["shade"] <= .8 and look["button"] <= .6, look
            assert look["words"] >= .7, look  # at .6 "Sound" stood at 6.7:1 over the bright water, where 7:1 is the limit
            page.wait_for_function("document.querySelector('.rotunda').classList.contains('observing')", timeout=9000)
            page.mouse.move(width / 2 + 10, 420)
            expect(dialog).not_to_have_class(re.compile(r"\bobserving\b"))
    finally:
        page.close()


def test_a_stalled_workstation_plate_cannot_hold_login_or_logout(site):
    """The boot and shutdown scenes need the workstation plate. A request that never answers, or
    reduced motion switched on while waiting, takes the plain path; a failed request is retried."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 812})
    held, served = [], {"fail": True}
    page.route("**/workstation-*.webp", lambda route: held.append(route))
    try:
        page.goto(base + "emergence.html")
        expect(page.locator(".scope-bar .host")).to_have_text("guest@owlcot")
        page.locator("#command").fill("login")
        page.keyboard.press("Enter")
        # Held open, not rejected: the dawn beat runs, then reduced motion releases the wait.
        expect(page.locator(".dawn-sync")).to_be_visible(timeout=5000)
        page.emulate_media(reduced_motion="reduce")
        expect(page.locator(".field-nav strong")).to_have_text("The Eternal Return", timeout=4000)
        assert page.locator(".departure").count() == 0
        page.emulate_media(reduced_motion="no-preference")
        start = page.evaluate("performance.now()")
        page.locator(".scope-exit").click()
        expect(page.locator(".scope-bar .host")).to_have_text("guest@owlcot", timeout=8000)
        assert page.evaluate("performance.now()") - start < 6500
    finally:
        page.close()
    # A failed plate is dropped, and the next attempt asks again and plays its scene.
    page = browser.new_page(viewport={"width": 1280, "height": 812})
    def answer(route):
        if served["fail"]:
            served["fail"] = False
            return route.abort()
        route.continue_()
    page.route("**/workstation-*.webp", answer)
    try:
        page.goto(base + "emergence.html")
        page.locator("#command").fill("login")
        page.keyboard.press("Enter")
        expect(page.locator(".field-nav strong")).to_have_text("The Eternal Return", timeout=15000)
        assert not served["fail"]
        page.locator(".scope-exit").click()
        page.wait_for_selector(".departure", timeout=8000)
    finally:
        page.close()


def test_a_right_click_on_the_map_garden_gate_keeps_the_map(site):
    """On the floor plan, a right click on the garden gate leaves the map open; a left click at the same
    point opens the garden."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".plan").click()
        # The gate panel's centre, from rotunda.js floorPlan, in CSS pixels.
        gate = dialog.locator("canvas:not(.walk-view)").first.evaluate("""c => {
          const w = c.width, h = c.height, size = Math.min(w*.88, h*.57), r = size*.38;
          const k = c.clientWidth/w, b = c.getBoundingClientRect();
          return { x: b.left + (w/2 + r*.65)*k, y: b.top + h*.43*k };
        }""")
        page.mouse.click(gate["x"], gate["y"], button="right")
        page.wait_for_timeout(600)
        expect(dialog).not_to_have_class(re.compile(r"\bwalking\b"))
        expect(dialog.locator("canvas:not(.walk-view)").first).to_have_attribute("aria-label", re.compile("^Floor plan"))
        page.mouse.click(gate["x"], gate["y"])
        expect(dialog).to_have_attribute("data-space", "7", timeout=ROOM_OPENS)
        expect(dialog).to_have_class(re.compile(r"\bwalking\b"))
    finally:
        page.close()


def test_museum_ignores_right_clicks_and_quiets_sound_while_it_loads(site):
    """A right click is not a tap on the hall, and Sound turned off before its generator has loaded
    leaves the audio context suspended rather than running."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 812}, reduced_motion="reduce")
    page.add_init_script("""(() => {
      const Real = window.AudioContext;
      window.AudioContext = function (...args) { const c = new Real(...args); window.__audio = c; return c; };
    })()""")
    held = []
    try:
        dialog = _open_museum(page, base)
        box = dialog.locator(_DIAL).bounding_box()
        # A tap in the hall steps up to the exhibit; a right click must not.
        spot = (box["x"] + box["width"] / 2, box["y"] + box["height"] * .45)
        page.mouse.click(*spot, button="right")
        page.wait_for_timeout(600)
        expect(dialog.locator(".approach")).to_have_text("Step closer")
        page.mouse.click(*spot)
        expect(dialog.locator(".approach")).to_have_text("Step back", timeout=5000)
        page.route("**/ambience.js*", lambda route: held.append(route))
        dialog.locator(".sound").click()
        page.wait_for_function("window.__audio && window.__audio.state === 'running'", timeout=5000)
        dialog.locator(".sound").click()
        page.wait_for_function("window.__audio.state === 'suspended'", timeout=3000)
        for route in held:
            route.continue_()
        page.wait_for_timeout(500)
        assert page.evaluate("window.__audio.state") == "suspended"
        dialog.locator(".sound").click()
        page.wait_for_function("window.__audio.state === 'running'", timeout=5000)
    finally:
        page.close()


def test_late_museum_failure_and_other_studies_leave_the_page_alone(site):
    """A museum load that fails after the visitor closed it does not report over the prompt, and the
    Lorenz still never stands in for another study before the live figure starts."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 812}, reduced_motion="reduce")
    held = []
    page.route("**/rotunda.js*", lambda route: held.append(route))
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        expect(page.locator(".field-nav strong")).to_have_text("The Eternal Return")
        still = page.evaluate("""() => {
          const section = document.querySelector('section.emergence'), img = section.querySelector('.emergence-still img');
          const seen = key => { section.setAttribute('data-study', key); return getComputedStyle(img).visibility; };
          return [seen('rossler'), seen('lorenz')];
        }""")
        assert still == ["hidden", "visible"], still
        page.locator(".museum-entry").click()
        expect(page.locator(".rotunda")).to_be_visible()
        page.keyboard.press("Escape")
        expect(page.locator(".rotunda")).to_be_hidden()
        page.wait_for_timeout(200)
        assert held, "the museum module was requested"
        for route in held:
            route.abort()
        page.wait_for_timeout(800)
        assert "Museum unavailable" not in page.locator(".scope output").first.inner_text()
    finally:
        page.close()


def test_a_museum_reopened_while_loading_reports_once_and_logout_stays_quiet(site):
    """Closing and reopening the museum while its module is pending leaves one visit on screen: a failure
    closes that visit and says so once. After logout the same failure leaves the locked prompt alone."""
    browser, base = site
    for logout in (False, True):
        page = browser.new_page(viewport={"width": 1280, "height": 812}, reduced_motion="reduce")
        errors, held = [], []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/rotunda.js*", lambda route: held.append(route))
        try:
            page.goto(base + "emergence.html")
            page.locator(".login").click()
            expect(page.locator(".field-nav strong")).to_have_text("The Eternal Return")
            gallery, output = page.locator(".rotunda"), page.locator(".scope output").first
            page.locator(".museum-entry").click()
            expect(gallery).to_be_visible()
            page.keyboard.press("Escape")
            expect(gallery).to_be_hidden()
            if logout:
                page.get_by_role("button", name="Log out").click()
                expect(page.locator(".scope-bar .host")).to_have_text("guest@owlcot")
                said = output.inner_text()
            else:
                page.locator(".museum-entry").click()
                expect(gallery).to_be_visible()
            page.wait_for_function("() => true")
            assert held, "the museum module was requested"
            for route in held:
                route.abort()
            if logout:
                page.wait_for_timeout(800)
                assert output.inner_text() == said
                expect(page.locator(".owl-card")).to_be_visible()
            else:
                expect(gallery).to_be_hidden()
                expect(output).to_have_text("Museum unavailable. Reload to try again.")
            assert not errors, errors
        finally:
            page.close()


def test_a_workstation_failure_during_the_dawn_meter_lets_the_beat_end_once(site):
    """If the workstation image fails while the dawn meter is on screen, login waits for the beat, which ends
    once; then the attempt is retired and the session opens without the boot scene or a second beat."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 812}, reduced_motion="no-preference")
    errors, held = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/workstation-*.webp", lambda route: held.append(route))
    try:
        page.goto(base + "emergence.html")
        page.evaluate("""() => {
          window.doneMarks = 0;
          new MutationObserver(() => {
            const sync = document.querySelector('.dawn-sync');
            if (sync && sync.classList.contains('done')) window.doneMarks++;
          }).observe(document.querySelector('.scope'), {subtree: true, attributes: true, attributeFilter: ['class']});
        }""")
        page.locator(".login").click()
        expect(page.locator(".dawn-sync .meter")).to_be_visible()
        page.wait_for_function("document.querySelector('.dawn-sync .pct').textContent !== ''")
        assert held, "the workstation image was requested"
        for route in held:
            route.abort()
        expect(page.get_by_role("button", name="Log out")).to_be_visible(timeout=6000)
        expect(page.locator(".dawn-sync")).to_be_hidden()
        expect(page.locator(".departure")).to_have_count(0)
        page.wait_for_timeout(3200)
        assert page.evaluate("window.doneMarks") == 1
        expect(page.locator(".dawn-sync")).to_be_hidden()
        expect(page.locator(".departure")).to_have_count(0)
        assert not errors, errors
    finally:
        page.close()


def test_choosing_a_study_before_the_figure_starts_hides_the_lorenz_still(site):
    """With the figure's idle start held, a study chosen from the terminal hides the Lorenz still at once;
    the still returns for Lorenz, and the canvas takes over once the figure starts."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 812}, reduced_motion="reduce")
    page.add_init_script("window.requestIdleCallback = fn => { (window.idle ||= []).push(fn); return 1; };")
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        expect(page.locator(".field-nav strong")).to_have_text("The Eternal Return")
        section = page.locator("section.emergence")
        section.locator(".emergence-figure").scroll_into_view_if_needed()
        page.wait_for_function("(window.idle || []).length > 0")
        still = section.locator(".emergence-still img").first
        expect(still).to_be_visible()
        command = page.locator("#command")
        for name, title, shown in [("rossler", "A fold in time", False), ("lorenz", "The Eternal Return", True),
                                   ("neuron", "Between bursts", False)]:
            command.fill("open " + name)
            command.press("Enter")
            expect(section.locator(".emergence-title")).to_have_text(title)
            expect(still).to_be_visible() if shown else expect(still).to_be_hidden()
        assert section.locator("canvas").first.is_hidden()
        page.evaluate("window.idle.splice(0).forEach(fn => fn())")
        expect(section.locator("canvas").first).to_be_visible()
        expect(section.locator(".emergence-title")).to_have_text("Between bursts")
    finally:
        page.close()


def test_back_closes_the_museum_and_keeps_the_session(site):
    """Back, the usual way out of a full-screen view on a phone, returns from the museum to the sky
    instead of leaving the page. Leaving by ← Sky leaves no extra history entry behind."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(base + "index.html")
        page.goto(base + "emergence.html")
        length = page.evaluate("history.length")
        page.locator(".login").click()
        _into_the_hall(page)
        dialog = page.locator(".rotunda")
        expect(dialog.locator(".caption")).to_contain_text("Drag to turn", timeout=ROOM_OPENS)
        page.go_back()
        expect(dialog).not_to_be_visible()
        assert page.url.endswith("emergence.html")
        expect(page.locator(".scope-bar .host")).to_have_text("morningstar@unlimited")
        expect(page.locator(".field-nav strong")).to_have_text("The Eternal Return")
        _into_the_hall(page)
        expect(dialog.locator(".caption")).to_contain_text("Drag to turn", timeout=ROOM_OPENS)
        dialog.locator(".leave").click()
        expect(dialog).not_to_be_visible()
        page.wait_for_timeout(300)
        assert page.evaluate("[history.length, history.state]") == [length + 1, None]
        page.go_back()
        page.wait_for_url("**/index.html")
        assert not errors, errors
    finally:
        page.close()


def test_living_rooms_recover_from_a_lost_gpu_context(site):
    """Phones drop WebGL contexts when a tab is backgrounded. The museum returns to the hall, says so,
    and the next room chosen opens in a fresh view instead of 3D staying off until a reload."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        dialog = _open_museum(page, base)
        expect(dialog.locator(".aquarium")).to_be_enabled(timeout=ROOM_OPENS)
        dialog.locator(".aquarium").click()
        expect(dialog).to_have_attribute("data-space", "6", timeout=ROOM_OPENS)
        assert page.evaluate("document.querySelector('.walk-view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext() ?? true")
        expect(dialog).not_to_have_attribute("data-space", "6", timeout=5000)
        expect(dialog.locator(".caption")).to_have_text("The 3D view was interrupted. Choose a room to reopen it.")
        assert page.locator(".walk-view").count() == 0
        for room in (".garden", ".aquarium"):
            expect(dialog.locator(room)).to_be_enabled()
        dialog.locator(".garden").click()
        expect(dialog).to_have_attribute("data-space", "7", timeout=ROOM_OPENS)
        fresh = page.evaluate("""() => { const c = document.querySelector('.walk-view'), gl = c.getContext('webgl2');
          const p = new Uint8Array(4); gl.readPixels(c.width >> 1, c.height >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p);
          return { lost: gl.isContextLost(), views: document.querySelectorAll('.walk-view').length, visible: !c.hidden }; }""")
        assert fresh == {"lost": False, "views": 1, "visible": True}, fresh
        assert not errors, errors
    finally:
        page.close()


@pytest.mark.parametrize("save_data", [False, True])
def test_login_warms_the_museum_hall(site, save_data):
    """Logging in fetches the hall's panorama before the museum is opened, so the hall opens lit
    instead of waiting on the network, unless the visitor has asked to save data."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 812}, reduced_motion="reduce")
    if save_data:
        page.add_init_script("Object.defineProperty(navigator, 'connection', { value: { saveData: true } })")
    fetched = []
    page.on("request", lambda request: fetched.append(request.url))
    try:
        page.goto(base + "emergence.html")
        expect(page.locator(".scope-bar .host")).to_have_text("guest@owlcot")
        page.wait_for_timeout(500)
        assert not any(url.endswith("atrium.webp") for url in fetched)
        page.locator("#command").fill("login")
        page.keyboard.press("Enter")
        expect(page.locator(".field-nav strong")).to_have_text("The Eternal Return")
        page.wait_for_timeout(1500)
        assert any(url.endswith("atrium.webp") for url in fetched) != save_data, fetched
        assert not any(url.split("?")[0].endswith(("walk.js", "rotunda.bin")) for url in fetched)
        _into_the_hall(page)
        expect(page.locator(".rotunda .caption")).to_contain_text("Drag to turn", timeout=ROOM_OPENS)
    finally:
        page.close()


@pytest.mark.parametrize("worker", ["works", "fails"])
def test_museum_paints_its_panorama_off_the_main_thread(site, worker):
    """The hall's panorama is read back and remapped in a worker, and a worker that cannot start
    (a policy blocking blob: scripts, say) falls back to the page instead of leaving the hall dark."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 812}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("""(() => {
      const Real = window.Worker, broken = %s;
      window.__workers = 0;
      window.Worker = function (url, options) {
        window.__workers++;
        if (!broken) return new Real(url, options);
        const fake = new EventTarget();
        fake.postMessage = () => setTimeout(() => fake.dispatchEvent(new ErrorEvent("error", { cancelable: true })));
        fake.terminate = () => {};
        return fake;
      };
    })()""" % ("true" if worker == "fails" else "false"))
    try:
        dialog = _open_museum(page, base)
        expect(dialog.locator(".caption")).to_contain_text("Drag to turn", timeout=ROOM_OPENS)
        expect(dialog.locator(".aquarium")).to_be_enabled(timeout=ROOM_OPENS)
        assert page.evaluate("window.__workers") == 1
        lit = page.evaluate("""() => {
          const c = [...document.querySelectorAll('.rotunda canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0];
          const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, seen = new Set();
          for (let i = 0; i < d.length; i += 4 * 97) seen.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]);
          return seen.size;
        }""")
        assert lit > 200, lit
        assert not errors, errors
    finally:
        page.close()


def test_terminal_captions_stay_short(site):
    """The terminal's captions are short, plain and exact: tagline, motd, boot log, tips, replies,
    the unlock lines and the dawn motd, with no reply line running past 48 characters."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 812})
    lines = "e => e.textContent.split('\\n').map(l => l.trim().length)"
    try:
        page.goto(base + "emergence.html")
        expect(page.locator(".tagline")).to_have_text("a tribute to Hermes’s journal")
        expect(page.locator(".motd")).to_have_text(
            "owlcot — the way into Jack J. Burleson’s studies.type login to begin · help for commands")
        expect(page.locator(".scope .boot > div").last).to_have_text("[ WARN ] session locked")
        expect(page.locator("#tip-login")).to_have_text("Start a session. No password needed.")
        expect(page.locator("#tip-help")).to_have_text("List the commands.")
        output, command = page.locator(".scope output"), page.locator("#command")
        for name, reply in [("help", "Type login to begin. No password needed."),
                            ("lorenz", "Locked. Type login to begin. No password needed.")]:
            command.fill(name)
            command.press("Enter")
            expect(output).to_have_text(reply)
        command.fill("login")
        command.press("Enter")
        expect(output).to_have_text("[ OK ] welcome back, morningstar\n[ OK ] unlocking Morningstar Unlimited…")
        expect(page.locator(".tagline")).to_have_text("dawn edition · studies in emergence")
        expect(page.locator(".motd")).to_have_text("morningstar unlimited — unlocked.booting the museum…")
        page.get_by_role("button", name="Skip intro").click()
        expect(page.locator(".field-nav strong")).to_have_text("The Eternal Return")
        for name, reply in [("help", "museum  enter the museum\nls  list the studies\nopen <name>  open a study, e.g. open neuron\n"
                                     "rotate <degrees>  set the angle, −180 to 180\nmath  show the equations\nlogout  return to Owlcot"),
                            ("xyzzy", "Unknown command. Type help for commands.")]:
            command.fill(name)
            command.press("Enter")
            expect(output).to_have_text(reply)
            assert max(output.evaluate(lines)) <= 48, output.text_content()
    finally:
        page.close()



def test_dawn_beat_reuses_the_painted_night(site):
    """The dawn beat redraws the terminal sky every frame. The stars and pines never move, so they are
    painted once and reused: during the beat no pine path is traced on the visible canvas. Retracing
    them held the beat near 35 frames a second at 1280 px."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 812}, reduced_motion="no-preference")
    try:
        page.add_init_script("""
          window.__traced = 0;
          const lineTo = CanvasRenderingContext2D.prototype.lineTo;
          CanvasRenderingContext2D.prototype.lineTo = function (...args) {
            if (this.canvas.isConnected && this.canvas.closest('.scope-screen')) window.__traced++;
            return lineTo.apply(this, args);
          };
        """)
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        page.wait_for_function("parseInt(document.querySelector('.dawn-sync .pct')?.textContent) >= 10")
        before = page.evaluate("window.__traced")
        page.wait_for_function("parseInt(document.querySelector('.dawn-sync .pct').textContent) >= 90")
        assert page.evaluate("window.__traced") == before, "the beat retraced the pines on the visible canvas"
        # The night is still drawn: violet pines fill the lower canvas at dawn.
        violet = page.locator(".scope-screen > canvas").evaluate("""c => {
          const d = c.getContext('2d').getImageData(0, Math.round(c.height*.75), c.width, Math.round(c.height*.25)).data;
          let n = 0;
          for (let i = 0; i < d.length; i += 4) if (d[i+3] > 200 && d[i+2] > d[i+1] && d[i] > d[i+1]) n++;
          return n;
        }""")
        assert violet > 1000, violet
    finally:
        page.close()

@pytest.mark.parametrize("turned_on", ["reduced-motion", "forced-colours"])
def test_dawn_beat_settles_when_motion_preferences_change(site, turned_on):
    """Turning on reduced motion or forced colours during the dawn beat stops it at once: the star
    stops moving, the meter goes and the session opens without the monitor."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 812}, reduced_motion="no-preference")
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        page.wait_for_function("parseInt(document.querySelector('.dawn-sync .pct')?.textContent) >= 4")
        page.emulate_media(reduced_motion="reduce" if turned_on == "reduced-motion" else "no-preference",
                           forced_colors="active" if turned_on == "forced-colours" else "none")
        expect(page.locator(".dawn-sync")).to_be_hidden(timeout=1000)
        canvas = page.locator(".scope-screen > canvas")
        still = canvas.evaluate("c => c.toDataURL()")
        page.wait_for_timeout(300)
        assert canvas.evaluate("c => c.toDataURL()") == still, "the star stops rising"
        expect(page.locator(".field-nav strong")).to_have_text("The Eternal Return")
        assert page.locator(".departure").count() == 0
    finally:
        page.close()


def test_dawn_meter_starts_at_zero_when_its_first_frame_is_stale(site):
    """On a busy machine an animation frame can carry a time from well before the beat began. The meter then
    starts empty and fills as usual, rather than asking for a negative number of blocks and stopping."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 812}, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    # Until the meter has drawn once, every frame on it is stamped half a second early.
    page.add_init_script("""
      window.readings = [];
      const frame = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = callback => frame(time => {
        const sync = document.querySelector('.dawn-sync:not([hidden])'), pct = sync && sync.querySelector('.pct');
        callback(pct && !pct.textContent ? time - 500 : time);
        if (pct && pct.isConnected) window.readings.push([pct.textContent, sync.querySelector('.meter b').textContent.length, sync.querySelector('.meter i').textContent.length]);
      });
    """)
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        page.locator(".dawn-sync.done").wait_for(state="attached", timeout=8000)
        assert not errors, errors
        readings = page.evaluate("window.readings")
        assert readings[0] == ["0%", 0, 18], readings[0]
        assert all(filled + rest == 18 for _, filled, rest in readings), readings
        assert any(50 <= int(shown[:-1]) < 100 for shown, _, _ in readings), "the meter filled frame by frame"
    finally:
        page.close()


def test_failed_room_image_cannot_unlock_after_logout(site):
    """If the workstation image fails, login opens the session at once; logging out straight away must
    leave Owlcot locked even after the retired unlock's delay would have ended."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 812}, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        failed = []
        page.route("**/workstation-*.webp", lambda route: (failed.append(route.request.url), route.abort()))
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        # The workstation image really failed, and the session opened without its boot scene.
        logout = page.get_by_role("button", name="Log out")
        expect(logout).to_be_visible()
        assert failed, "the workstation image was never requested"
        expect(page.locator(".departure")).to_have_count(0)
        expect(page.locator(".field-nav strong")).to_have_text("The Eternal Return")
        logout.click()
        expect(page.locator(".scope-bar .host")).to_have_text("guest@owlcot")
        page.wait_for_timeout(3500)
        scope = page.locator(".scope")
        assert scope.get_attribute("data-tui") is None
        expect(scope).not_to_have_class(re.compile(r"\bunlocking\b"))
        expect(page.locator(".scope-bar .host")).to_have_text("guest@owlcot")
        expect(page.locator(".scope form label")).to_have_text("guest@owlcot:~$")
        expect(page.locator(".owl-card")).to_be_visible()
        expect(page.locator(".dawn-sync")).to_be_hidden()
        assert not errors, errors
    finally:
        page.close()

def _open_museum(page, base):
    page.goto(base + "emergence.html")
    page.locator(".login").click()
    _into_the_hall(page)
    dialog = page.locator(".rotunda")
    expect(dialog.locator(".caption")).to_contain_text("Drag to turn")
    return dialog


def test_museum_map_names_and_aquarium_label(site):
    """The map renames the canvas while it shows, and the Aquarium label opens the tank like its pool."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        canvas = dialog.locator(_DIAL)
        first_person = canvas.get_attribute("aria-label")
        dialog.locator(".plan").click()
        expect(canvas).to_have_attribute("aria-label", re.compile(r"^Floor plan of the rotunda"))
        dialog.locator(".plan").click()
        expect(canvas).to_have_attribute("aria-label", first_person)
        dialog.locator(".plan").click()
        # The label's centre, from the plan's own layout (rotunda.js floorPlan), in CSS pixels.
        x, y = canvas.evaluate("""c => {
          const w = c.width, h = c.height, size = Math.min(w*.88, h*.57), unit = Math.min(w/375, h/800);
          const font = Math.round(Math.min(18*unit, size*.039)), k = c.clientWidth/w, r = c.getBoundingClientRect();
          return [r.left + w/2*k, r.top + (h*.43 + size*.136 - font*.35)*k];
        }""")
        page.mouse.click(x, y)
        expect(dialog).to_have_attribute("data-space", "6", timeout=ROOM_OPENS)
    finally:
        page.close()


@pytest.mark.parametrize("width, height", [(375, 667), (1280, 800)])
def test_the_whole_wave_room_on_the_map_answers_a_tap(site, width, height):
    """The wave room lies at an angle on the plan. Its far corners used to miss, and the wing beside it answered."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        plan = page.locator(".rotunda > canvas:not(.walk-view)").first
        dialog.locator(".plan").click()
        for across, out in ((.058, .575), (-.058, .575), (0, .41)):
            # Back from the wave room, the map is still open.
            expect(plan).to_have_attribute("aria-label", re.compile("^Floor plan"))
            # A point of the room, from floor-plan.js: across it, and out from the middle of the plan, on its axis.
            x, y = plan.evaluate("""(c, [u, v]) => {
              const w = c.width, h = c.height, k = c.clientWidth/w, r = c.getBoundingClientRect(), a = 2.5*Math.PI/3;
              // A tall screen fits the plan between the toolbar and the placard.
              const edge = (s, side) => (document.querySelector('.rotunda ' + s).getBoundingClientRect()[side] - r.top)/k, free = w < h ? [edge('.tools', 'bottom'), edge('.placard', 'top')] : [0, h];
              const size = Math.min(w*.88, h*.57, (free[1]-free[0])/1.17), cy = Math.max(free[0]+size*.563, Math.min(free[1]-size*.607, h*.43));
              return [r.left + (w/2 + size*(u*Math.cos(a) + v*Math.sin(a)))*k, r.top + (cy + size*(u*Math.sin(a) - v*Math.cos(a)))*k];
            }""", [across, out])
            page.mouse.click(x, y)
            expect(dialog).to_have_attribute("data-space", "9", timeout=ROOM_OPENS)
            page.mouse.move(width / 2, height / 2)     # the controls fade for someone who only looks
            page.mouse.move(width / 2 + 5, height / 2)
            dialog.locator(".walk").click()
            expect(dialog.locator(".plan")).to_be_visible()
    finally:
        page.close()


@pytest.mark.parametrize("width, height", [(320, 640), (375, 667), (390, 844), (768, 1024)])
def test_the_map_keeps_its_names_on_the_screen_and_off_the_text(site, width, height):
    """On a phone the plan fits between the toolbar and the placard. "Tide hall" used to run into the placard, and
    "Garden" into the edge of the screen."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
    page.add_init_script("""window.names = {}; const write = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function(text, x, y) {
        const m = this.measureText(text), c = this.canvas, k = c.clientWidth / c.width, from = this.textAlign === "right" ? x - m.width : x - m.width/2;
        if (c.closest(".rotunda")) names[text] = [from*k, (from+m.width)*k, (y-m.actualBoundingBoxAscent)*k, (y+m.actualBoundingBoxDescent)*k];
        return write.apply(this, arguments); };""")
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".plan").click()
        page.wait_for_function("'Tide hall' in names")
        names, tools, placard = page.evaluate("""[names, document.querySelector('.rotunda .tools').getBoundingClientRect().bottom,
          document.querySelector('.rotunda .placard').getBoundingClientRect().top]""")
        assert {"Twin orbits", "Tide hall", "Garden", "Sorting hall", "Aquarium", "Wave room", "Upstairs",
                "AeroGlobe", "Digital Mailroom", "Wave Laboratory", "Langton’s Ant"} <= set(names), names
        for name, (left, right, top, bottom) in names.items():
            assert left >= 2 and right <= width - 2 and top >= tools and bottom <= placard, (name, left, right, top, bottom, tools, placard)
    finally:
        page.close()


def test_a_tool_that_is_on_stays_readable_under_the_pointer(site):
    """Pointing at a pressed tool fills it with cream, so its brass label has to turn dark."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".plan").click()
        dialog.locator(".plan").hover()
        page.wait_for_function("() => getComputedStyle(document.querySelector('.plan')).backgroundColor === 'rgb(255, 240, 199)'")
        page.wait_for_function("() => getComputedStyle(document.querySelector('.plan')).color === 'rgb(8, 20, 38)'")
    finally:
        page.close()


def test_the_mailroom_is_the_seventh_exhibit(site):
    """The mailroom is met between the pavilion and the lattice. The map's west wing opens it, and its room has
    a round of sorting to set going and the way to its case study."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        dialog = _open_museum(page, base)
        ordinal, title = dialog.locator(".ordinal"), dialog.locator("strong")
        dialog.get_by_role("button", name="Previous exhibit").click()
        expect(ordinal).to_have_text("7 of 7")
        expect(title).to_have_text("Langton’s Ant")
        dialog.get_by_role("button", name="Previous exhibit").click()
        expect(ordinal).to_have_text("6 of 7")
        expect(title).to_have_text("Digital Mailroom")
        dialog.get_by_role("button", name="Previous exhibit").click()
        expect(dialog.locator(".collection")).to_have_text("Spiral pavilion")
        dialog.locator(".plan").click()
        # The middle of the round room west of the rotunda, from floor-plan.js.
        x, y = dialog.locator(_DIAL).evaluate("""c => {
          const w = c.width, h = c.height, size = Math.min(w*.88, h*.57), k = c.clientWidth/w, r = c.getBoundingClientRect();
          return [r.left + (w/2 - size*.438)*k, r.top + h*.43*k];
        }""")
        page.mouse.click(x, y)
        expect(ordinal).to_have_text("6 of 7")
        expect(dialog.locator(".gallery-nav a")).to_have_attribute("href", "projects/digital-mailroom.html")
        dialog.locator(".enter-room").click()
        expect(dialog).to_have_attribute("data-space", "8", timeout=ROOM_OPENS)
        expect(title).to_have_text("Sorting hall")
        expect(dialog.locator(".species")).to_be_hidden()
        expect(dialog.locator(".gallery-nav a")).to_be_visible()
        dialog.locator(".pause-reef").click()
        begin = dialog.locator(".begin")
        expect(begin).to_have_text("Sort the mail")
        begin.click()
        expect(dialog.locator(".caption")).to_contain_text("read once")
        dialog.locator(".walk").click()
        expect(title).to_have_text("Digital Mailroom")
        assert not errors, errors
    finally:
        page.close()


@pytest.mark.parametrize("width", [375, 1280])
def test_every_exhibit_is_read_without_leaving_the_museum(site, width):
    """From the hall, each of the seven exhibits opens its case study or study notes beside it. A case study is
    whole: the same headings, figures and tables as the project's own page. The museum stays as it was."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 800}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    parts = """root => ['h1,h2,h3', 'figure', 'table', 'video', '.stat'].map(s => s[0] === 'h'
      ? [...root.querySelectorAll(s)].map(e => e.textContent.trim()) : root.querySelectorAll(s).length)"""
    try:
        dialog, reader = _open_museum(page, base), page.locator(".reader")
        read = []
        for step in range(7):
            title = dialog.locator("strong").inner_text()
            button = dialog.locator(".gallery-nav :is(a, .observe):visible")
            expect(button).to_have_count(1)
            slug = (button.get_attribute("href") or "").removeprefix("projects/")
            button.click()
            expect(reader.locator("h1")).to_have_text(title)
            expect(reader).to_have_attribute("aria-label", title)
            assert page.url == base + "emergence.html"
            if slug:
                source = page.evaluate("""async ([url, parts]) => eval(parts)(new DOMParser()
                  .parseFromString(await (await fetch(url)).text(), 'text/html').querySelector('main .page'))""",
                                       ["projects/" + slug, parts])
                assert reader.locator(".page").evaluate(parts) == source
                assert len(source[0]) > 5
                expect(reader.locator(".reader-full")).to_have_attribute("href", base + "projects/" + slug)
            else:
                expect(reader.locator("math mtr")).to_have_count(3)
                expect(reader.locator(".reader-full")).to_be_hidden()
                assert reader.locator("canvas").evaluate("""c => { const d = c.getContext('2d')
                  .getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 60; return n; }""") > 5000
            # Nothing runs off the side of the panel, and every address in it is whole.
            assert reader.evaluate("""r => [...r.querySelectorAll('.reader-body *')].filter(e =>
              !e.closest('svg, pre, table, .chart-body, .diagram') && e.getBoundingClientRect().right > r.getBoundingClientRect().right + 1).length""") == 0
            assert reader.evaluate("""r => [...r.querySelectorAll('img,video,a[href]')].map(e => e.getAttribute('poster') || e.getAttribute('src') || e.getAttribute('href'))
              .filter(u => u && !/^(#|https?:|mailto:)/.test(u))""") == []
            read.append(title)
            if step % 2:
                page.keyboard.press("Escape")
            else:
                reader.get_by_role("button", name="Close").click()
            expect(reader).to_be_hidden()
            expect(dialog).to_be_visible()
            expect(button).to_be_focused()
            expect(dialog.locator("strong")).to_have_text(title)
            dialog.get_by_role("button", name="Next exhibit").click()
        assert len(set(read)) == 7
        expect(dialog.locator("strong")).to_have_text(read[0])
        assert not errors, errors
    finally:
        page.close()


def test_the_reading_panel_finds_its_way_back(site):
    """An appendix opens in the same panel and leads back to its case study, by its button or the browser's Back.
    Back again closes the panel, then the museum. A press beside the panel closes it, and a page that does not
    load says so and can be asked for again."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        broken = [True]
        page.route("**/projects/langtons-ant.html", lambda route: route.abort() if broken[0] else route.continue_())
        dialog, reader = _open_museum(page, base), page.locator(".reader")
        back = reader.get_by_role("button", name="Back")
        dialog.get_by_role("button", name="Previous exhibit").click()
        dialog.locator(".gallery-nav a").click()
        expect(reader.get_by_role("alert")).to_contain_text("did not load")
        broken[0] = False
        reader.get_by_role("button", name="Try again").click()
        expect(reader.locator("h1")).to_have_text("Langton’s Ant")
        expect(back).to_be_hidden()
        # Outside addresses get a tab of their own; the project's own pages stay here.
        assert reader.locator("a[href^='https://arxiv.org']").first.get_attribute("target") == "_blank"
        reader.locator(".project-nav").get_by_role("link", name="Appendix").click()
        expect(reader.locator("h1")).to_contain_text("ppendix")
        back.click()
        expect(reader.locator("h1")).to_have_text("Langton’s Ant")
        reader.locator(".project-nav").get_by_role("link", name="Appendix").click()
        expect(reader.locator("h1")).to_contain_text("ppendix")
        page.go_back()
        expect(reader.locator("h1")).to_have_text("Langton’s Ant")
        expect(back).to_be_hidden()
        page.go_back()
        expect(reader).to_be_hidden()
        expect(dialog).to_be_visible()
        dialog.locator(".gallery-nav a").click()
        expect(reader.locator("h1")).to_have_text("Langton’s Ant")
        page.mouse.click(120, 400)
        expect(reader).to_be_hidden()
        expect(dialog).to_be_visible()
        assert page.url == base + "emergence.html"
        page.go_back()
        expect(dialog).to_be_hidden()
        assert not errors, errors
    finally:
        page.close()


def test_links_to_a_place_on_the_page_being_read_go_there(site):
    """In the panel, a link to a section goes there whether it is written "#place" or with the page's own address, a bare
    "#" goes to the top, and a badly written one does nothing. None of them raises an error or loads the page again."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        dialog, reader = _open_museum(page, base), page.locator(".reader")
        dialog.get_by_role("button", name="Previous exhibit").click()
        dialog.locator(".gallery-nav a").click()
        expect(reader.locator("h1")).to_have_text("Langton’s Ant")
        address = base + "projects/langtons-ant.html"
        place = reader.locator(".reader-body").evaluate("""(body, address) => {
            const last = [...body.querySelectorAll('h2[id], section[id]')].at(-1);
            const links = {own: address+'#'+last.id, bare: '#', bad: '#%zz', short: '#'+last.id};
            const bar = document.createElement('p');
            bar.style = 'position:sticky;top:0;z-index:9';
            for (const [name, href] of Object.entries(links)) bar.append(Object.assign(document.createElement('a'), {href, textContent: 'to '+name, className: name}), ' ');
            body.prepend(bar);
            return last.id;
        }""", address)
        assert place
        top = "document.querySelector('.reader-body').scrollTop === 0"
        arrived = f"!({top}) && (box => box.top >= 0 && box.top < innerHeight)(document.getElementById('{place}').getBoundingClientRect())"
        reader.locator("a.own").click()
        page.wait_for_function(arrived, timeout=5000)
        reader.locator("a.bare").click()
        page.wait_for_function(top, timeout=5000)
        reader.locator("a.short").click()
        page.wait_for_function(arrived, timeout=5000)
        reader.locator("a.bad").click()
        page.wait_for_timeout(100)
        assert page.evaluate(arrived)
        # The same page is still here: the links added to it were not swept away by a second load.
        expect(reader.locator("a.own")).to_be_visible()
        assert not errors, errors
    finally:
        page.close()


def test_a_room_waits_while_its_case_study_is_read(site):
    """In a room the same button opens the case study. The room's clock and the visitor stand still meanwhile,
    the arrow keys scroll the page, and walking goes on once the panel closes."""
    browser, base = site
    page = browser.new_page(viewport={"width": 900, "height": 600}, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("""(() => { const draw = WebGL2RenderingContext.prototype.drawElements;
      WebGL2RenderingContext.prototype.drawElements = function(...a) { const p = this.getParameter(this.CURRENT_PROGRAM), u = n => this.getUniform(p, this.getUniformLocation(p, n));
        try { const c = u('eye'); if (c) window.seen = [...c, u('clockTime')]; } catch {} return draw.apply(this, a); }; })()""")
    try:
        dialog, reader = _open_museum(page, base), page.locator(".reader")
        dialog.get_by_role("button", name="Next exhibit").click()
        dialog.locator(".enter-room").click()
        expect(dialog).to_have_attribute("data-space", "1", timeout=ROOM_OPENS)
        page.wait_for_function("window.seen && window.seen.at(-1) > .3", timeout=30000)
        page.keyboard.down("ArrowUp")
        dialog.locator(".gallery-nav a").click()
        expect(reader.locator("h1")).to_have_text("AeroGlobe")
        page.keyboard.up("ArrowUp")
        page.wait_for_timeout(300)
        held = page.evaluate("window.seen")
        page.keyboard.press("PageDown")
        page.wait_for_function("document.querySelector('.reader-body').scrollTop > 200")
        page.wait_for_timeout(900)
        assert page.evaluate("window.seen") == held
        page.keyboard.press("Escape")
        expect(reader).to_be_hidden()
        page.wait_for_function("t => window.seen.at(-1) > t + .1", arg=held[-1], timeout=30000)
        page.keyboard.down("ArrowLeft")
        page.wait_for_function("a => Math.abs(window.seen[2] - a) > .1", arg=held[2], timeout=30000)
        page.keyboard.up("ArrowLeft")
        assert not errors, errors
    finally:
        page.close()


# The museum's real page with only the drawing of triangles left out, so that walking runs at full speed on a machine
# without a GPU. Everything a control touches is the page's own: input, movement, rooms and labels. pose() is what
# the last frame was drawn from: x, y, heading and how far the view is lowered.
_UNDRAWN = """(() => {
  const P = WebGL2RenderingContext.prototype, name = new WeakMap(), pose = [0, 0, 0, 0], ours = gl => gl.canvas.classList?.contains('walk-view');
  const locate = P.getUniformLocation, vector = P.uniform4f, one = P.uniform1f;
  P.getUniformLocation = function(program, n) { const at = locate.call(this, program, n); if (at) name.set(at, n); return at; };
  P.uniform4f = function(at, x, y, s, c) { if (at && ours(this) && name.get(at) === 'eye' && !(y && x === pose[0]/2 && y === pose[1]/2)) { pose[0] = x; pose[1] = y; pose[2] = Math.atan2(s, c); window.frames3d++; } return vector.call(this, at, x, y, s, c); };
  P.uniform1f = function(at, v) { if (at && ours(this) && name.get(at) === 'lift') pose[3] = v; if (at && ours(this) && name.get(at) === 'clockTime') window.clock = v; return one.call(this, at, v); };
  for (const call of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear', 'blitFramebuffer']) {
    const real = P[call]; P[call] = function(...a) { if (!ours(this)) return real.apply(this, a); };
  }
  window.frames3d = 0; window.pose = () => pose.slice();
})()"""
# A clock that every frame moves on by as much as the test says, so a busy machine changes nothing.
_PACED = """(() => {
  let now = 1000; const next = window.requestAnimationFrame.bind(window);
  window.pace = () => 1000/60; performance.now = () => now;
  window.requestAnimationFrame = call => next(() => { now += window.pace(); call(now); });
})()"""
_SPACES = {-1: "Free walk", 0: "Twin orbits", 1: "Flight deck", 2: "Axon grove", 3: "Tide hall", 4: "Spiral pavilion",
           5: "The lattice", 6: "Grand aquarium", 7: "Glass garden", 8: "Sorting hall", 9: "Wave room", 10: "The gallery", 11: "Planetarium",
           12: "Hall of mirrors", 13: "The lower level", 14: "Museum of Emergence"}
# The spaces reached with a button of their own.
_WAYS = {6: ".aquarium", 7: ".garden", 9: ".waves", 10: ".upstairs", 13: ".below"}


def _enter(page, dialog, space):
    """From the hall's guide into a space, with its own button."""
    if space in _WAYS:
        dialog.locator(_WAYS[space]).click()
    elif space == -1:
        dialog.locator(".walk").click()
    elif space == 14:
        dialog.locator(".forecourt").click()
        expect(dialog).to_have_attribute("data-space", "14", timeout=ROOM_OPENS)
    elif space > 10:
        # Through its door from the gallery. test_a_visitor_can_take_the_lift_and_find_the_planetarium walks there.
        _enter(page, dialog, 10)
        dialog.evaluate("(d, room) => d.dispatchEvent(new CustomEvent('through', { detail: room }))", space)
    else:
        for _ in range(7):
            if dialog.locator(".collection").inner_text() == _SPACES[space]:
                break
            dialog.get_by_role("button", name="Next exhibit").click()
        dialog.locator(".enter-room").click()
    expect(dialog.locator("strong")).to_have_text(_SPACES[space], timeout=ROOM_OPENS)
    expect(dialog.locator(".walk-view")).to_be_visible(timeout=ROOM_OPENS)


class _Hands:
    """A visitor in one space, trying everything in it."""
    # A quarter-turn each way never crosses the seam behind the visitor.
    SWING = "(was) => Math.abs(Math.atan2(Math.sin(pose()[2] - was[2]), Math.cos(pose()[2] - was[2]))) > .12"
    STRIDE = "(was) => Math.hypot(pose()[0] - was[0], pose()[1] - was[1]) > .12"
    LEVEL = "level => Math.abs(pose()[3] - level) < .01"
    NOD = "(was) => Math.abs(pose()[3] - was[3]) > .12"

    def __init__(self, page, dialog, space, width):
        self.page, self.dialog, self.space, self.width = page, dialog, space, width
        # Before the museum the view is raised, to take in its whole height.
        self.level = -.34 if space == 14 else 0
        self.gallery, self.room = space in _WAYS or space > 10, space >= 0

    def pose(self):
        return self.page.evaluate("pose()")

    def wait(self, test, arg=None):
        self.page.wait_for_function(test, arg=arg, timeout=15000)

    def rest(self):
        # Keep the seven stable animation frames, but fail with the control that never settled.
        state = self.page.evaluate_handle("({was: '', same: 0})")
        try:
            self.wait("""state => {
                const now = pose().map(v => v.toFixed(5)).join();
                state.same = now === state.was ? state.same + 1 : 0;
                state.was = now;
                return state.same > 6;
            }""", state)
        finally:
            state.dispose()

    def names(self):
        """The name of every control this space should show."""
        # On foot the compass is the map.
        plan = "Expand map of " + (_SPACES[self.space] if self.room else "the rotunda")
        upstairs = self.space >= 10
        shown = {"← Sky", "Sound", "Aquarium", "Garden", "Wave room", plan, "← Gallery" if self.space in (11, 12) else "← Hall" if self.room else "End walk", "Turn left", "Turn right",
                 "Walk forward", "Walk backward", "Look up", "Render quality", "Hide the controls"} - {{6: "Aquarium", 7: "Garden", 9: "Wave room"}.get(self.space)}
        if self.width == 375 and self.room and (upstairs or not self.gallery):
            shown.remove("Wave room")      # a phone's study rooms leave it to the hall
        if not upstairs and not (self.width == 375 and self.room):
            shown |= {"Upstairs", "Downstairs"}
        if self.room:
            shown.add("pause")
        if self.space == -1:
            shown.add("Outside")
        if self.space == 14:
            shown = (shown - {"← Hall"}) | {"Hall →"}
        if self.room and self.space != 10:      # the gallery has no labels
            shown.add("Labels")
        own = {
            **dict.fromkeys((3, 5), {"Case study", "begin", "Use the computer"}),
            8: {"Case study", "begin", "Use the computer", "Review desk"},
            6: {"identify", "Sit down"},
            7: {"identify", "Feed the koi"},
            9: {"begin", "Touch the water", "Sit down"},
            10: set(),      # nothing to press until one stands before the lift, a door or a bench
            13: set(),      # nor here, until one stands before the lift or a site
            11: {"identify", "begin", "Push at random", "What is left", "Case study"},
            12: {"Case study", "begin", "See the crowd"},
            14: {"Enter the museum"},
        }
        study = {"Case study" if self.space == 1 else "Study notes", "begin"} if self.room else set()
        return shown | own.get(self.space, study)

    def find_every_button(self):
        """Every button a space shows is one listed here, large enough to press and wholly on the screen."""
        dialog, width = self.dialog, self.width
        named = dialog.evaluate("""d => [...d.querySelectorAll('button, a, select')].filter(e => e.checkVisibility()).map(e =>
          e.matches('.begin') ? 'begin' : e.matches('.species') ? 'identify' : e.matches('.pause-reef') ? 'pause' :
          e.getAttribute('aria-label') || e.textContent.trim())""")
        assert sorted(named) == sorted(self.names())
        # Each is large enough to press and wholly on the screen.
        for box in dialog.evaluate("""d => [...d.querySelectorAll('button, a, select')].filter(e => e.checkVisibility()).map(e => {
              const r = e.getBoundingClientRect(); return [e.textContent.trim(), r.left, r.top, r.right, r.bottom]; })"""):
            assert box[1] >= 0 and box[2] >= 0 and box[3] <= width and box[4] <= 800 and box[4] - box[2] >= (44 if width == 375 else 36), box

    def steer(self):
        """The four steering buttons, held and let go; then every key that does the same."""
        page, dialog = self.page, self.dialog
        for hold, test in [("Walk forward", self.STRIDE), ("Walk backward", self.STRIDE),
                           ("Turn left", self.SWING), ("Turn right", self.SWING)]:
            was = self.pose()
            dialog.get_by_role("button", name=hold).hover()
            page.mouse.down()
            self.wait(test, was)
            page.mouse.up()
            self.rest()
        for key, test in [("ArrowUp", self.STRIDE), ("ArrowDown", self.STRIDE), ("w", self.STRIDE), ("s", self.STRIDE),
                          ("ArrowLeft", self.SWING), ("ArrowRight", self.SWING), ("a", self.STRIDE), ("d", self.STRIDE),
                          ("PageUp", self.NOD), ("PageDown", self.NOD)]:
            was = self.pose()
            page.keyboard.down(key)
            self.wait(test, was)
            page.keyboard.up(key)
            self.rest()

    def look_up(self):
        """Look up, and level again."""
        gaze = self.dialog.locator(".gaze")
        if gaze.inner_text() == "Look ahead":
            gaze.click()
            self.wait(self.LEVEL, self.level)
        gaze.click()
        self.wait("pose()[3] < -.7")
        expect(gaze).to_have_text("Look ahead")
        gaze.click()
        self.wait(self.LEVEL, self.level)
        expect(gaze).to_have_text("Look up")
        self.rest()

    def drag(self):
        """Drag to turn, and up and down to look."""
        page, width, gaze = self.page, self.width, self.dialog.locator(".gaze")
        for to, test in [((width * .8, 330), self.SWING), ((width * .5, 480), self.NOD)]:
            was = self.pose()
            page.mouse.move(width * .5, 330)
            page.mouse.down()
            page.mouse.move(*to, steps=6)
            page.mouse.up()
            self.wait(test, was)
            self.rest()
        if gaze.inner_text() == "Look ahead":
            gaze.click()
            self.wait(self.LEVEL, self.level)

    def unfold_the_compass(self):
        """The compass opens into the space's map and folds up again."""
        dialog = self.dialog
        compass = dialog.locator(".compass")
        small = compass.bounding_box()["width"]
        compass.click()
        expect(compass).to_have_attribute("aria-expanded", "true")
        assert compass.bounding_box()["width"] > small * 1.4
        compass.click()
        expect(compass).to_have_attribute("aria-expanded", "false")

    def change_sound_and_quality(self):
        """Sound on and off; UHD and back to Auto."""
        dialog = self.dialog
        sound = dialog.locator(".sound")
        for pressed in ("true", "false"):
            sound.click()
            expect(sound).to_have_attribute("aria-pressed", pressed)
        dialog.locator(".quality").select_option("uhd")
        self.wait("document.querySelector('.walk-view').width >= 3840 || document.querySelector('.walk-view').height >= 2160")
        dialog.locator(".quality").select_option("auto")
        self.wait("document.querySelector('.walk-view').width < 3840 && document.querySelector('.walk-view').height < 2160")

    def put_the_controls_away(self):
        """The eye clears the picture of every other control, and brings back the same ones."""
        hud, buttons = self.dialog.locator(".hud"), "d => [...d.querySelectorAll('button, a, select')].filter(e => e.checkVisibility({ visibilityProperty: true })).length"
        before = self.dialog.evaluate(buttons)
        hud.click()
        assert self.dialog.evaluate(buttons) == 1
        hud.click()
        assert self.dialog.evaluate(buttons) == before

    def stop_time(self):
        """Time stops and starts."""
        page, dialog = self.page, self.dialog
        toggle = dialog.locator(".pause-reef")
        toggle.click()
        expect(toggle).to_have_text("Play")
        self.rest()
        stopped = page.evaluate("clock")
        page.wait_for_timeout(300)
        assert page.evaluate("clock") == stopped
        toggle.click()
        self.wait("was => clock > was + .1", stopped)

    def try_what_only_this_space_has(self):
        """The guides, the koi and the exhibit's own act and case study."""
        page, dialog = self.page, self.dialog
        if self.space in (6, 7):
            dialog.locator(".species").click()
            expect(dialog.locator(".collection")).to_contain_text("guide", ignore_case=True)
        if self.space in (6, 9):
            rest, was = dialog.locator(".rest"), self.pose()
            for says, floor in (("Stand up", False), ("Sit down", True)):
                rest.click()
                expect(rest).to_have_text(says)
                self.rest()
                # In the wave room the first press walked over from the door, and the visitor gets up beside the pool.
                beside = self.space == 9 and museum_chaos.walkable(9, *self.pose()[:2])
                assert (beside or math.dist(self.pose()[:2], was[:2]) < .1) is floor
        if self.space == 9:
            hours = []
            dialog.locator(".begin").click()
            computer = page.locator(".terminal")
            expect(computer).to_be_visible(timeout=15000)
            for hour in ("Noon", "Neon", "Lavender", "Dusk"):
                computer.get_by_role("button", name="Hour").or_(computer.get_by_role("button", name=hour)).first.click()
                computer.get_by_role("button", name=hour).click()
                hours.append(dialog.locator(".caption").inner_text())
            assert len(set(hours)) == 4, hours
            page.keyboard.press("Escape")
            expect(computer).to_be_hidden()
            expect(dialog.locator(".begin")).to_be_focused()
            self.rest()
        if self.space == 11:
            said = [dialog.locator(".placard").inner_text()]
            for button in (".species", ".begin", ".feed", ".sail", ".sail", ".sail"):
                dialog.locator(button).click()
                expect(dialog.locator(".caption")).not_to_have_text(said[-1].split("\n")[-1])
                said.append(dialog.locator(".placard").inner_text())
            assert "41 stars left" in said[4] and "21 stars left" in said[5] and "8,192 stars" in said[6], said
            dialog.locator(".gaze").click()
            self.rest()
        # What stands on a desk opens over the room, and closing it gives the visitor back to the button that asked.
        for button, over in {3: [(".sail", ".terminal")], 5: [(".sail", ".terminal")], 8: [(".feed", ".terminal"), (".sail", ".review")]}.get(self.space, []):
            dialog.locator(button).click()
            opened = page.locator(over)
            expect(opened).to_be_visible(timeout=15000)
            page.keyboard.press("Escape")
            expect(opened).to_be_hidden()
            expect(dialog.locator(button)).to_be_focused()
            self.rest()
        if self.room and self.space != 10:
            dialog.locator(".labels").click()
            expect(page.locator(".label-reader h2")).not_to_be_empty()
            page.keyboard.press("Escape")
            expect(page.locator(".label-reader")).to_have_count(0)
            expect(dialog.locator(".labels")).to_be_focused()
            self.rest()
        if self.space in (7, 9):
            before = dialog.locator(".caption").inner_text()
            dialog.locator(".feed").click()
            expect(dialog.locator(".caption")).not_to_have_text(before)
        if self.room and not self.gallery:
            before = dialog.locator(".caption").inner_text()
            dialog.locator(".begin").click()
            expect(dialog.locator(".caption")).not_to_have_text(before)
            dialog.locator(".gallery-nav :is(a, .observe):visible").click()
            expect(page.locator(".reader h1")).to_be_visible()
            page.keyboard.press("Escape")
            expect(page.locator(".reader")).to_be_hidden()

    def go_the_rounds(self):
        """The other two living collections open from here, and the way back leads to the hall. Then Escape."""
        page, dialog, space = self.page, self.dialog, self.space
        if space in (11, 12):
            dialog.locator(".walk").click()
            expect(dialog.locator("strong")).to_have_text("The gallery")
        dialog.locator(".garden" if space != 7 else ".aquarium").click()
        expect(dialog).to_have_attribute("data-space", "7" if space != 7 else "6", timeout=ROOM_OPENS)
        dialog.locator(".walk").click()
        expect(dialog.locator(".walk")).to_have_text("Free walk")
        for pressed in ("true", "false"):
            dialog.locator(".plan").click()
            expect(dialog.locator(".plan")).to_have_attribute("aria-pressed", pressed)
        _enter(page, dialog, space)
        page.keyboard.press("Escape")
        expect(dialog).to_be_hidden()
        expect(page.locator(".museum-entry")).to_be_focused()


@pytest.mark.parametrize("width", [375, 1280])
def test_a_visit_begins_before_the_entrance_and_leads_in_through_the_doors(site, width):
    """The museum opens in its forecourt, first as a picture and then as the court itself. Enter the museum climbs the steps
    and opens the bronze doors into the hall, where a visit used to begin, and Outside leads back before them."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 800}, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_BRISK + _UNDRAWN)
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        page.locator(".museum-entry").click()
        dialog = page.locator(".rotunda")
        expect(dialog).to_have_class(re.compile(r"\boutside\b"))
        expect(dialog.locator("strong")).to_have_text("Museum of Emergence")
        enter = dialog.get_by_role("button", name="Enter the museum")
        expect(enter).to_be_visible()
        expect(dialog).to_have_attribute("data-space", "14", timeout=ROOM_OPENS)
        page.wait_for_function("frames3d > 2", timeout=ROOM_OPENS)
        # A visitor arrives well before the steps, facing the doors.
        where = dialog.locator(".compass").get_attribute("aria-description")
        assert 35 < int(re.search(r"(\d+) m south of the doors", where)[1]) < 50 and "facing north" in where, where
        # A tap on the paving walks there.
        was = page.evaluate("pose()[1]")
        page.mouse.click(width * .5, 570)
        page.wait_for_function("was => pose()[1] > was + .5", arg=was, timeout=ROOM_OPENS)
        assert not errors, errors
        enter.click()
        # Up the steps first, and then in: nobody is put in the hall at once.
        page.wait_for_function("pose()[1] > 2", timeout=ROOM_OPENS)
        expect(dialog).not_to_have_class(re.compile(r"\boutside\b"), timeout=ROOM_OPENS)
        expect(dialog.locator("strong")).not_to_have_text("Museum of Emergence")
        assert dialog.get_attribute("data-space") in (None, "-1")
        dialog.get_by_role("button", name="Outside").click()
        expect(dialog).to_have_attribute("data-space", "14", timeout=ROOM_OPENS)
        assert not errors, errors
    finally:
        page.close()


def test_going_in_before_the_court_is_ready_keeps_the_stars(site):
    """Whoever presses Enter the museum at once calls the court's download off. The sky's pictures went with it, and every room
    after that had neither stars nor a horizon."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    came = set()
    page.on("requestfinished", lambda request: came.add(request.url.split("?")[0].split("/")[-1]))
    try:
        # The press lands while the walk is made and the court's own pictures are still on their way.
        page.route("**/firmament/**", lambda route: (page.wait_for_timeout(150), route.continue_()))
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        with page.expect_request("**/firmament/stars.bin*", timeout=ROOM_OPENS):
            page.locator(".museum-entry").click()
        _through_the_doors(page)
        dialog = page.locator(".rotunda")
        dialog.evaluate("(d, room) => d.dispatchEvent(new CustomEvent('through', { detail: room }))", 0)
        expect(dialog).to_have_attribute("data-space", "0", timeout=ROOM_OPENS)
        for _ in range(100):
            if {"stars.bin", "figures.json", "observatory.webp"} <= came and came & {"galaxy.webp", "galaxy-small.webp"}:
                break
            page.wait_for_timeout(100)
        assert {"stars.bin", "figures.json", "observatory.webp"} <= came, came
        assert came & {"galaxy.webp", "galaxy-small.webp"}, came
    finally:
        page.close()


def test_outside_calls_off_a_room_that_is_still_loading(site):
    """Upstairs was pressed and then Outside. The gallery came all the same and took the visitor from the front of the museum."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    held = []
    try:
        page.add_init_script(_SAVING)
        page.route("**/upper.js*", lambda route: held.append(route), times=1)
        dialog = _open_museum(page, base)
        with page.expect_request("**/upper.js*", timeout=ROOM_OPENS):
            dialog.locator(".upstairs").click()
        dialog.locator(".forecourt").click()
        expect(dialog).to_have_class(re.compile(r"\boutside\b"))
        for name in (".walk", ".aquarium", ".garden", ".waves", ".upstairs", ".below", ".enter-room"):
            expect(dialog.locator(name)).to_be_enabled()
        expect(dialog.locator(".walk")).to_have_text("Free walk")
        with page.expect_event("requestfinished", lambda request: "upper.js" in request.url):
            held[0].continue_()
        page.wait_for_timeout(1000)
        assert dialog.get_attribute("data-space") is None
        expect(dialog.locator("strong")).to_have_text("Museum of Emergence")
        # Nothing is left behind that stands in the way of going there after all.
        _through_the_doors(page)
        dialog.locator(".upstairs").click()
        expect(dialog).to_have_attribute("data-space", "10", timeout=ROOM_OPENS)
    finally:
        page.close()


@pytest.mark.parametrize("width", [375, 1280])
def test_an_entrance_that_does_not_load_says_so_and_can_be_asked_for_again(site, width):
    """The 3D view was there and the court's own light was not: the picture stayed without a word. Going in works meanwhile."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 800}, reduced_motion="reduce")
    try:
        page.route("**/firmament/entrance.png*", lambda route: route.abort(), times=1)
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        page.locator(".museum-entry").click()
        dialog = page.locator(".rotunda")
        again = dialog.get_by_role("button", name="Try again")
        expect(again).to_be_visible(timeout=ROOM_OPENS)
        expect(dialog.locator(".caption")).to_contain_text("did not open in 3D")
        expect(dialog.get_by_role("button", name="Enter the museum")).to_be_enabled()
        box = again.bounding_box()
        assert box["height"] >= 44 and box["x"] >= 0 and box["x"] + box["width"] <= width and box["y"] + box["height"] <= 800, box
        again.click()
        expect(dialog.locator(".enter-room")).to_be_focused()
        expect(dialog).to_have_attribute("data-space", "14", timeout=ROOM_OPENS)
        expect(again).to_be_hidden()
        _through_the_doors(page)
        expect(dialog.locator(".caption")).not_to_contain_text("did not open")
    finally:
        page.close()


def test_the_focus_is_on_something_visible_once_the_court_opens(site):
    """A visitor had tabbed to Map while the court was loading. The court has no map button, and the focus went with it."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    held = []
    try:
        page.route("**/firmament/entrance.png*", lambda route: held.append(route), times=1)
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        with page.expect_request("**/firmament/entrance.png*", timeout=ROOM_OPENS):
            page.locator(".museum-entry").click()
        dialog = page.locator(".rotunda")
        for _ in range(20):
            if dialog.locator(".plan").evaluate("button => button === document.activeElement"):
                break
            page.keyboard.press("Tab")
        expect(dialog.locator(".plan")).to_be_focused()
        held[0].continue_()
        expect(dialog).to_have_attribute("data-space", "14", timeout=ROOM_OPENS)
        expect(dialog.locator(".plan")).to_be_hidden()
        expect(dialog.get_by_role("button", name="Enter the museum")).to_be_focused()
    finally:
        page.close()


def test_a_night_sky_that_does_not_load_says_so_and_comes_the_next_time(site):
    """The room opens without its sky, and its placard says how to get it."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    came = []
    page.on("requestfinished", lambda request: came.append(request.url.split("?")[0].split("/")[-1]))
    try:
        page.add_init_script(_SAVING)
        page.route("**/firmament/garden.webp*", lambda route: route.abort(), times=1)
        dialog = _open_museum(page, base)
        caption = dialog.locator(".caption")
        dialog.locator(".garden").click()
        expect(dialog).to_have_attribute("data-space", "7", timeout=ROOM_OPENS)
        expect(caption).to_contain_text("The night sky did not load")
        dialog.locator(".walk").click()
        expect(caption).not_to_contain_text("night sky")
        dialog.locator(".garden").click()
        expect(dialog).to_have_attribute("data-space", "7", timeout=ROOM_OPENS)
        expect(caption).not_to_contain_text("did not load")
        assert "garden.webp" in came
    finally:
        page.close()


def test_the_garden_opens_with_bare_trees_when_their_blossom_does_not_come(site):
    """The picture of the blossom is fetched with the room. The garden opens without it, and asks for it again at the next visit."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    came = []
    page.on("requestfinished", lambda request: came.append(request.url.split("?")[0].split("/")[-1]))
    try:
        page.add_init_script(_SAVING)
        page.route("**/firmament/blossom.webp*", lambda route: route.abort(), times=1)
        dialog = _open_museum(page, base)
        for turn in range(2):
            dialog.locator(".garden").click()
            expect(dialog).to_have_attribute("data-space", "7", timeout=ROOM_OPENS)
            assert ("blossom.webp" in came) == (turn == 1)
            dialog.locator(".walk").press("Enter")  # the focus brings back controls that faded while a slow device drew
            expect(dialog).not_to_have_attribute("data-space", "7")
    finally:
        page.close()


def test_the_figures_of_the_sky_stand_as_they_should_in_a_still_view(site):
    """Without motion a view is drawn once. Before the museum the figures had only begun to light up when a visitor looked up,
    and a room entered by somebody who had looked up in the last one still had its figures lit."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    try:
        page.add_init_script("""(() => {
          const gl = WebGL2RenderingContext.prototype, send = gl.uniform1fv, programs = [];
          window.lit = [];
          gl.uniform1fv = function(at, values, ...rest) {
            if (values.length === 88) {
              const program = this.getParameter(this.CURRENT_PROGRAM);
              if (!programs.includes(program)) programs.push(program);
              // All but the one in the middle of the view are lit alike.
              lit.push([programs.indexOf(program), [...values].sort((a, b) => a-b)[44]]);
            }
            return send.call(this, at, values, ...rest);
          };
        })()""")
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        page.locator(".museum-entry").click()
        dialog = page.locator(".rotunda")
        expect(dialog).to_have_attribute("data-space", "14", timeout=ROOM_OPENS)
        assert page.evaluate("lit.at(-1)[1]") == pytest.approx(.09, abs=.001)
        page.evaluate("lit.length = 0")
        dialog.locator(".gaze").click()
        page.wait_for_function("lit.length", timeout=ROOM_OPENS)
        assert page.evaluate("lit[0][1]") == pytest.approx(.32, abs=.001)
        _through_the_doors(page)
        go = "(d, room) => d.dispatchEvent(new CustomEvent('through', { detail: room }))"
        dialog.evaluate(go, 1)
        expect(dialog).to_have_attribute("data-space", "1", timeout=ROOM_OPENS)
        dialog.locator(".gaze").click()
        page.wait_for_function("lit.at(-1)[1] > .3", timeout=ROOM_OPENS)
        last = page.evaluate("lit.at(-1)[0]")
        page.evaluate("lit.length = 0")
        dialog.evaluate(go, 7)
        expect(dialog).to_have_attribute("data-space", "7", timeout=ROOM_OPENS)
        page.wait_for_function("lit.some(([program]) => program > %d)" % last, timeout=ROOM_OPENS)
        assert page.evaluate("lit.find(([program]) => program > %d)[1]" % last) == pytest.approx(.09, abs=.001)
    finally:
        page.close()


@pytest.mark.parametrize("width", [375, 1280])
@pytest.mark.parametrize("space", list(_SPACES), ids=lambda s: _SPACES[s].replace(" ", "-").lower())
def test_every_control_answers_in_every_space(site, space, width):
    """Every button a space shows is one listed here, and every one of them, every key and every drag does its work.
    Then the way out: the map, the hall and Escape."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 800}, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_BRISK + _UNDRAWN)
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, space)
        page.mouse.move(width * .5, 330)
        hands = _Hands(page, dialog, space, width)
        hands.rest()
        hands.find_every_button()
        hands.steer()
        hands.look_up()
        hands.drag()
        hands.unfold_the_compass()
        hands.change_sound_and_quality()
        hands.put_the_controls_away()
        if hands.room:
            hands.stop_time()
        hands.try_what_only_this_space_has()
        hands.go_the_rounds()
        assert not errors, errors
    finally:
        page.close()


def _walk_to(page, x, y, near=.45):
    """Turn to a spot with a drag and walk there with the forward key, as a visitor does. Returns where it ended."""
    size = page.viewport_size
    middle, height = size["width"] / 2, 330
    for _ in range(4):
        a, b, heading, _lift = page.evaluate("pose()")
        if math.hypot(x - a, y - b) < near:
            return a, b
        # Turn the short way round. The picture follows the pointer: three radians to the width of the view.
        turn = math.remainder(math.atan2(x - a, y - b) - heading, 2 * math.pi)
        far = turn * size["width"] / 3
        # A half-turn is wider than the window, so it takes two drags.
        reaches = [far] if abs(far) < size["width"] * .8 else [far / 2, far / 2]
        for far in reaches if abs(far) > 7 else []:
            page.mouse.move(middle + far / 2, height)
            page.mouse.down()
            page.mouse.move(middle - far / 2, height, steps=4)
            page.wait_for_timeout(90)          # held still first, so the view does not coast on
            page.mouse.up()
            page.wait_for_timeout(60)
        page.keyboard.down("w")
        page.wait_for_function("""([x, y]) => { const [a, b, h] = pose(), left = (x-a)*Math.sin(h)+(y-b)*Math.cos(h), now = performance.now();
          if (!window.stood || Math.hypot(a-stood[0], b-stood[1]) > .05) window.stood = [a, b, now];
          return left < .3 || now-stood[2] > 1500; }""", arg=[x, y], timeout=90000, polling="raf")
        page.keyboard.up("w")
        page.evaluate("window.stood = null")
        page.wait_for_timeout(250)
    a, b, *_ = page.evaluate("pose()")
    assert math.hypot(x - a, y - b) < near, f"could not walk to {(x, y)}; stopped at {(round(a, 2), round(b, 2))}"
    return a, b


# A long walk need not take its real time: the page's own clock runs two and a half times as fast.
_BRISK = """(() => { const frame = requestAnimationFrame.bind(window), now = performance.now.bind(performance);
  window.requestAnimationFrame = f => frame(t => f(t * 2.5)); performance.now = () => now() * 2.5; })();"""
# A way through each space that sets foot on all of it. The aquarium's is its loop; the garden's takes in every path.
_ROUTES = {
    6: [(0, -2), (0, 8), (1.5, 8), (0, 9.8), (0, 15.5), (0, 17.4), (-5.5, 17.4), (-5.5, 20.95), (0, 20.95), (8, 20.95), (16, 20.5),
        (16, 13), (16, 8), (16, 3), (16, -4.6), (10, -4.6), (7, -4.6), (3, -4.6), (0, -4.6), (-2.6, -4.2), (-5.6, -3.2), (-5.6, -1.3), (0, -1.3)],
    7: [(0, -4.5), (-6, -4.5), (-6, 1.5), (0, 1.5), (6, 1.5), (6, -4.5), (0, -4.5), (0, 7.4), (-6, 7.4), (-6, 21.4), (0, 21.4), (6, 21.4),
        (6, 7.4), (0, 7.4), (0, 14.4), (1.6, 14.4), (-1.6, 14.4), (0, 14.4), (0, 21.4)],
    # Up the west walk behind the piers, into each alcove in turn, and down the narrow east one.
    9: [(-1, -4.6), (-5.6, -4.6), (-5.9, 1.2), (-8.4, 1.2), (-5.9, 1.2), (-5.9, 6.2), (-8.4, 6.2), (-5.9, 6.2), (-5.9, 11.2), (-8.4, 11.2), (-5.9, 11.2), (-5.6, 13.5),
        (-5.6, 15.9), (-5.6, 13.6), (0, 13.6), (0, 16.6), (0, 13.6), (5.6, 13.6), (5.6, 15.9), (5.6, 13.6), (7, 13.5), (7, 11.2), (8.4, 11.2), (7, 11.2), (7, 6.2), (8.4, 6.2),
        (7, 6.2), (7, 1.2), (8.4, 1.2), (7, 1.2), (7, -3), (0, -4.4)],
    # Right round behind the rail, and round the projector.
    10: [(8.5 * math.sin(k * math.pi / 6), 8.5 * math.cos(k * math.pi / 6)) for k in range(2, 14)],
    11: [(-3.2, -3), (-5, 0), (-3.2, 3.6), (0, 5), (0, 1.8), (3.2, 3.6), (5, 0), (3.2, -3), (0, -4.4)],
    # Up the west side past the abacus, round the figure close to the end mirrors, and back by the candles.
    # Along the four barriers from west to east, and behind the lift on either side.
    13: [(-1.8, -.5), (-5.2, -.5), (-5, 1.9), (-2, 4.8), (2, 4.8), (5, 1.9), (5.2, -.5), (1.8, -.5), (2.2, 2), (0, 3)],
    12: [(-1.9, -4), (-1.2, 0), (-1.9, 2.6), (-1.8, 5.6), (0, 5.8), (1.8, 5.6), (1.9, 2.6), (1.2, 0), (1.9, -4), (0, -5.6)],
    8: [(-4.6, -3), (-4.9, 1.4), (-3.5, 4.9), (0, 6.4), (3.5, 4.9), (4.9, 1.4), (4.6, -3), (0, -3)],
    **{i: [(-w, -5.4), (-w, end), (w, end), (w, -5.4)] for i, (w, end) in enumerate((w - .3, end - .3) for w, end in museum_chaos.LIMITS)},
    # In each of these two a study's panel stands at the west edge.
    0: [(-3.04, -5.4), (-3.04, -3.2), (-2.4, -1.86), (-3.04, -.5), (-3.04, .7), (3.04, .7), (3.04, -5.4)],
    2: [(-2.46, -5.4), (-2.46, -3.2), (-1.9, -1.86), (-2.46, -.5), (-2.46, .69), (2.46, .69), (2.46, -5.4)],
    # Up to the computer in the far corner of the pier, across before it, and back.
    # The panel stands at the east edge.
    3: [(-1.16, -5.4), (-1.16, 3), (0, 3.8), (1.16, 3.82), (1.16, 0), (.5, -1.3), (1.16, -2.6), (1.16, -5.4)],
    # The Flight deck's panel stands at the west edge.
    1: [(-3.7, -5.4), (-3.7, -3.9), (-2.9, -2.6), (-3.7, -1.2), (-3.7, .7), (3.7, .7), (3.7, -5.4)],
    # In through the open bay and out to each corner, and round the brass ant's step.
    4: [(0, -5.6), (-2.7, -5.6), (0, -5.6), (0, -3), (-2.7, .65), (2.7, .65), (0, -3), (0, -5.6), (2.7, -5.6)],
    # Past the panel on the way up, and past the computer beside the door on the way back.
    5: [(-1.83, -5.4), (-1.83, -3.7), (-1, -2.4), (-1.83, -1.1), (-1.83, 3.7), (1.83, 3.7), (1, 3.6), (1, 1.1), (1.83, 1), (1.83, -3.2), (.8, -4.3), (1.83, -5.4)],
}


# How to reach a spot that cannot be walked to straight from the door.
_ON_THE_WAY = {7: [(0, -4.5), (6, -4.5)], 9: [(-1, -4.6), (-5.4, -4.6)]}
_STORE = "https://script.google.com/macros/s/guest-book/exec"


def _guest_book(page, base, entries, answer=None):
    """Open the museum with its guest book kept at a made-up address, answered here. Returns the dialog, the book and
    what was sent to be signed. answer(entry) may refuse, and an answer that is not a dict drops the connection."""
    signed = []

    def reply(route):
        if route.request.method == "GET":
            body = entries() if callable(entries) else {"entries": entries}
        else:
            signed.append(json.loads(route.request.post_data))
            body = answer(signed[-1]) if answer else {"ok": True}
        if not isinstance(body, dict):
            return route.abort()
        route.fulfill(json=body, headers={"access-control-allow-origin": "*"})
    page.route(_STORE, reply)
    page.add_init_script("addEventListener('DOMContentLoaded', () => { const museum = document.querySelector('.rotunda'); if (museum) museum.dataset.guestBook = '%s'; })" % _STORE)
    return _open_museum(page, base), page.locator(".book"), signed


def _visitors(count):
    return [{"name": f"Visitor {chr(65 + i)}", "message": "A good afternoon." if i % 2 else "", "signed": f"2026-12-{20 - i:02}T12:00:00Z"} for i in range(count)]


@pytest.mark.parametrize("width", [375, 1280])
def test_a_visitor_reads_and_signs_the_guest_book(site, width):
    """The book opens over the hall without leaving it, shows what others wrote as plain text, helps with a signature
    it cannot take, and keeps one it can: at once for its writer, who sees it again on the next visit."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 800}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        entries = [{"name": "<img src=x onerror=alert(1)>", "message": "<b>bold</b>", "signed": "2026-12-21T12:00:00Z"}] + _visitors(8)
        dialog, book, signed = _guest_book(page, base, entries)
        dialog.get_by_role("button", name="Guest book").click()
        names = book.locator(".book-name")
        expect(names).to_have_text([entry["name"] for entry in entries[:4]])
        assert book.locator("li img, li b").count() == 0, "what a visitor writes is only ever text"
        assert page.evaluate("document.fonts.check('27px \\'La Belle Aurore\\'')")
        assert page.evaluate("[document.documentElement, document.querySelector('.book-spread')].every(e => e.scrollWidth <= e.clientWidth)")
        # Leaves turn both ways, and the focus stays on them at either end.
        newer, older = book.get_by_role("button", name="Newer"), book.get_by_role("button", name="Older")
        expect(newer).to_be_disabled()
        older.click()
        expect(names.first).to_have_text("Visitor D")
        older.click()
        expect(names).to_have_text(["Visitor H"])
        expect(newer).to_be_focused()
        newer.click()
        newer.click()
        expect(older).to_be_focused()
        # What cannot be taken is said at the line it was written on.
        name, message, sign = book.get_by_label("Your name"), book.get_by_label("A message"), book.locator(".book-sign")
        sign.click()
        expect(name).to_be_focused()
        expect(name).to_have_accessible_description("Write your name.")
        name.fill("Wren Halloran")
        expect(name).to_have_attribute("aria-invalid", "false")
        message.fill("More at https://example.org")
        sign.click()
        expect(message).to_be_focused()
        expect(message).to_have_accessible_description(re.compile("Leave out links"))
        assert signed == []
        message.fill("  Stayed for\n the koi. ")
        sign.click()
        expect(book.get_by_role("heading", name="Thank you for visiting")).to_be_visible()
        assert signed == [{"name": "Wren Halloran", "message": "Stayed for the koi.", "website": "", "rooms": []}]
        # Asked for less motion, the name is on the leaf at once, whole and on one line.
        ink = book.locator(".book-ink bdi")
        expect(ink).to_have_text("Wren Halloran")
        assert ink.evaluate("ink => !ink.getAnimations().length && !ink.closest('.wet')")
        expect(names.first).to_have_text("Wren Halloran")
        expect(book.locator("li").first).to_contain_text("Only you can see this until it has been read.")
        expect(book.locator(".book-stamp")).to_be_visible()
        book.get_by_role("button", name="Sign for someone else").click()
        expect(name).to_be_focused()
        expect(name).to_have_value("")
        # The browser's Back closes the book, not the museum, and hands the focus back.
        page.go_back()
        expect(book).to_be_hidden()
        expect(dialog).to_be_visible()
        expect(dialog.locator(".guest-book")).to_be_focused()
        # On the next visit it is still there, until everyone can see it.
        dialog = _open_museum(page, base)
        dialog.locator(".guest-book").click()
        expect(names.first).to_have_text("Wren Halloran")
        book.get_by_role("button", name="Close").click()
        entries.insert(0, {"name": "Wren Halloran", "message": "Stayed for the koi.", "signed": "2026-12-22T12:00:00Z"})
        dialog.locator(".guest-book").click()
        expect(book.locator("li").first).to_contain_text("December 22, 2026")
        expect(book.locator("li", has_text="Wren")).to_have_count(1)
        assert page.evaluate("localStorage.getItem('museum-guest-book')") is None
        # One that is never shown to everyone does not stay in a browser that others may use.
        for days, shown in ((29, 1), (31, 0)):
            page.evaluate("""days => localStorage.setItem('museum-guest-book',
                JSON.stringify({ name: 'Marlow Finch', message: '', signed: new Date(Date.now() - days*864e5).toISOString() }))""", days)
            page.keyboard.press("Escape")
            expect(book).to_be_hidden()
            dialog.locator(".guest-book").click()
            expect(book.locator("li", has_text="Wren")).to_have_count(1)
            expect(book.locator("li", has_text="Marlow")).to_have_count(shown)
        assert page.evaluate("localStorage.getItem('museum-guest-book')") is None
        page.keyboard.press("Escape")
        expect(book).to_be_hidden()
        expect(dialog).to_be_visible()
        assert page.url == base + "emergence.html"
        assert not errors, errors
    finally:
        page.close()


def test_the_aquarium_s_screen_sized_pictures_are_freed_when_the_3d_view_is_put_away(site):
    """A driver keeps a deleted texture for as long as a framebuffer that is not bound still holds it, so each one is
    deleted with its own framebuffer bound, or that framebuffer goes too. Counted from the page's own calls."""
    browser, base = site
    page = browser.new_page(viewport={"width": 640, "height": 420}, reduced_motion="reduce")
    page.add_init_script("""(() => {
      const P = WebGL2RenderingContext.prototype, held = new Map(), kept = new Map(), freed = window.freed = { all: 0, get stranded() { return kept.size; } };
      let bound = null;
      const wrap = (name, before) => { const real = P[name]; P[name] = function(...a) { before(...a); return real.apply(this, a); }; };
      wrap("bindFramebuffer", (target, buffer) => { if (target !== P.READ_FRAMEBUFFER) bound = buffer; });
      wrap("framebufferTexture2D", (target, point, kind, texture) => { if (texture) held.set(texture, bound); });
      wrap("deleteTexture", texture => { freed.all++; if (held.has(texture) && held.get(texture) !== bound) kept.set(texture, held.get(texture)); });
      wrap("deleteFramebuffer", buffer => { for (const all of [held, kept]) for (const [texture, by] of all) if (by === buffer) all.delete(texture); });
    })()""")
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".aquarium").press("Enter")
        expect(dialog).to_have_attribute("data-space", "6", timeout=ROOM_OPENS)
        page.wait_for_timeout(500)
        before = page.evaluate("freed.all")
        dialog.locator(".walk").press("Enter")
        expect(dialog).not_to_have_class(re.compile("walking"))
        assert page.evaluate("freed.all") - before >= 2
        assert page.evaluate("freed.stranded") == 0
    finally:
        page.close()


@pytest.mark.parametrize("engine", ["chromium", "webkit"])
def test_a_case_study_in_the_museum_asks_only_for_pictures_that_exist(site, engines, engine):
    """A case study opened beside its exhibit comes from another folder. Safari fetches a picture as soon as it joins
    the page, so every address must already be whole by then."""
    _, base = site
    page = engines(engine).new_context(viewport={"width": 1280, "height": 800}, reduced_motion="reduce").new_page()
    missing = []
    page.on("response", lambda answer: answer.status >= 400 and missing.append(answer.url))
    try:
        dialog, seen = _open_museum(page, base), 0
        reader, link = page.locator(".reader"), dialog.locator(".gallery-nav a")
        for _ in range(7):
            # The three studies have notes of their own instead.
            if link.is_visible():
                link.click()
                expect(reader.locator("h1")).to_be_visible()
                seen += reader.locator("img, video").count() > 0
                page.wait_for_timeout(250)
                page.keyboard.press("Escape")
                expect(reader).to_be_hidden()
            dialog.locator(".gallery-nav > button").last.press("Enter")
        assert seen >= 3
        assert not missing, missing
    finally:
        page.context.close()


def test_a_signature_carries_a_mark_for_each_room_the_visitor_saw(site):
    """A visitor who has only stood in the hall is told how a stamp is earned. One who walked into the aquarium and the
    garden sees both marks before signing, sends them with the name, and finds them beside it."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
    page.add_init_script(_UNDRAWN)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        entries = [{"name": "Noor", "message": "", "signed": "2026-12-21T12:00:00Z", "rooms": ["flight", "<img src=x>", "cellar"]}, *_visitors(1)]
        dialog, book, signed = _guest_book(page, base, entries)
        dialog.locator(".guest-book").click()
        marks = book.locator("li").first.get_by_role("img")
        expect(marks).to_have_accessible_name("Visited: Flight deck")
        assert book.locator("li img").count() == 0, "only the museum's own drawings"
        expect(book.locator("li").nth(1).get_by_role("img")).to_have_count(0)
        expect(book.locator(".book-carried")).to_contain_text("Each room you walk into")
        page.keyboard.press("Escape")
        for space in (7, 6):
            _enter(page, dialog, space)
            dialog.locator(".walk").click()
            expect(dialog.locator(".guest-book")).to_be_visible()
        dialog.locator(".guest-book").click()
        expect(book.locator(".book-carried").get_by_role("img")).to_have_accessible_name("Visited: Grand aquarium, Glass garden")
        book.get_by_label("Your name").fill("Wren Halloran")
        book.locator(".book-sign").click()
        expect(book.get_by_role("heading", name="Thank you for visiting")).to_be_visible()
        assert signed[0]["rooms"] == ["aquarium", "garden"]
        expect(marks).to_have_accessible_name("Visited: Grand aquarium, Glass garden")
        assert page.evaluate("document.querySelector('.book-spread').scrollWidth <= document.querySelector('.book-spread').clientWidth")
        assert not errors, errors
    finally:
        page.close()


@pytest.mark.parametrize("engine", ["chromium", "webkit"])
@pytest.mark.parametrize("name", ["Wren Halloran", "مریم", "Maximiliana Featherstonehaugh-Cholmonde", "W" * 40])
def test_the_ink_writes_the_visitor_s_name(site, engines, engine, name):
    """The name grows along its line with the pen at its wet end, from the side its script starts on, then dries and stays."""
    page = engines(engine).new_page(viewport={"width": 375, "height": 812}, reduced_motion="no-preference")
    try:
        _, book, _ = _guest_book(page, site[1], [])
        page.locator(".rotunda .guest-book").click()
        book.get_by_label("Your name").fill(name)
        book.locator(".book-sign").click()
        line = book.locator(".book-ink")
        if name == "W" * 40:  # no line on a phone can hold it, so it wraps and there is no line for the pen
            expect(line).to_have_class(re.compile("long"))
            assert line.evaluate("line => line.scrollWidth <= line.clientWidth && !line.getAnimations({ subtree: true }).length")
            return
        expect(line).to_have_class(re.compile("wet"))
        line.evaluate("""line => { window.held = line.getAnimations({ subtree: true }).filter(a => a.effect.getTiming().iterations === 1 && a.effect.target.matches('bdi, i') && a.constructor.name === 'Animation');
          window.at = share => { held.forEach(a => { a.pause(); a.currentTime = a.effect.getTiming().duration * share; });
            return line.querySelector('i').getBoundingClientRect().left - line.querySelector('bdi').getBoundingClientRect().left; }; }""")
        assert page.evaluate("held.length") == 2
        start, middle, end = (page.evaluate("share => at(share)", share) for share in (0, .5, 1))
        assert (start > middle > end) if name == "مریم" else (start < middle < end), (start, middle, end)
        assert line.evaluate("line => line.scrollWidth <= line.parentNode.clientWidth && line.getBoundingClientRect().height < 80"), "one line, inside the leaf"
        page.evaluate("held.forEach(a => a.finish())")
        expect(line).not_to_have_class(re.compile("wet"))
        expect(line).to_be_in_viewport()
        assert line.locator("bdi").evaluate("ink => getComputedStyle(ink).clipPath") == "none"
    finally:
        page.close()


def test_a_name_fits_its_line_when_the_book_was_closed_before_the_answer_came(site):
    """The visitor signs and closes the book at once. The name is fitted and written when they open the book again."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="no-preference")
    # The answer waits until the test lets it through.
    page.add_init_script("""const ask = window.fetch; window.fetch = (...all) => all[1]?.method === 'POST'
      ? new Promise(go => { window.answer = () => go(); }).then(() => ask(...all)) : ask(...all);""")
    try:
        _, book, signed = _guest_book(page, base, [])
        for name, long in (("Maximiliana Featherstonehaugh-Cholmonde", False), ("W" * 40, True)):
            page.locator(".rotunda .guest-book").click()
            if signed:
                book.get_by_role("button", name="Sign for someone else").click()
            book.get_by_label("Your name").fill(name)
            book.locator(".book-sign").click()
            page.wait_for_function("() => !!window.answer")
            page.keyboard.press("Escape")
            expect(book).not_to_be_visible()
            page.evaluate("() => { answer(); window.answer = null; }")
            page.wait_for_function("who => document.querySelector('.book-ink bdi')?.textContent === who", arg=name)
            page.locator(".rotunda .guest-book").click()
            line = book.locator(".book-ink")
            expect(line).to_have_class(re.compile("long" if long else "wet"))
            assert line.evaluate("line => line.scrollWidth <= line.parentNode.clientWidth && line.querySelector('bdi').getBoundingClientRect().right <= innerWidth"), name
            page.keyboard.press("Escape")
    finally:
        page.close()


def test_an_open_guest_book_drops_a_signature_that_was_taken_out(site):
    """The owner can untick a signature while someone has the book open. The open book looks again every minute, keeps
    its place when nothing has changed or the line fails, and stops looking once it is closed."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    state, asked = {"entries": _visitors(6)}, []
    try:
        page.clock.install()
        dialog, book, _ = _guest_book(page, base, lambda: asked.append(1) or (state["entries"] and {"entries": state["entries"]}))
        dialog.locator(".guest-book").click()
        names = book.locator(".book-name")
        expect(names).to_have_count(4)
        book.get_by_role("button", name="Older").click()
        expect(names).to_have_text(["Visitor E", "Visitor F"])
        for answer in (state["entries"], None):
            state["entries"] = answer
            before = len(asked)
            page.clock.run_for(60000)
            page.wait_for_function("() => true")
            expect(names).to_have_text(["Visitor E", "Visitor F"])
            assert len(asked) == before + 1
        state["entries"] = [entry for entry in _visitors(6) if entry["name"] != "Visitor F"]
        page.clock.run_for(60000)
        expect(names).to_have_text(["Visitor E"])
        # When the last page goes, its buttons go too, and the keyboard is left on the book's title.
        book.get_by_role("button", name="Newer").focus()
        state["entries"] = _visitors(4)
        page.clock.run_for(60000)
        expect(names).to_have_count(4)
        expect(book.get_by_role("heading", name="Guest book")).to_be_focused()
        page.keyboard.press("Escape")
        expect(book).to_be_hidden()
        before = len(asked)
        page.clock.run_for(180000)
        assert len(asked) == before
    finally:
        page.close()


def test_the_guest_book_says_what_went_wrong_and_loses_nothing(site):
    """Signatures that do not load can be asked for again. One that does not send, or that the store refuses, stays on
    the page as it was written."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        state = {"entries": None, "answer": None}
        dialog, book, signed = _guest_book(page, base, lambda: state["entries"], lambda entry: state["answer"])
        dialog.locator(".guest-book").click()
        expect(book.get_by_role("status")).to_contain_text("did not load")
        state["entries"] = {"entries": []}
        book.get_by_role("button", name="Try again").click()
        expect(book.get_by_role("status")).to_contain_text("This page is blank")
        name, message, sign = book.get_by_label("Your name"), book.get_by_label("A message"), book.locator(".book-sign")
        name.fill("Wren Halloran")
        message.fill("Hello")
        sign.click()
        expect(book.get_by_role("alert")).to_contain_text("did not send")
        state["answer"] = {"ok": False, "problem": "The book is busy. Try again in an hour."}
        sign.click()
        expect(book.get_by_role("alert")).to_have_text("The book is busy. Try again in an hour.")
        state["answer"] = {"ok": False, "field": "message", "problem": "Please keep it kind."}
        sign.click()
        expect(message).to_be_focused()
        expect(message).to_have_accessible_description("Please keep it kind.")
        expect(book.get_by_role("alert")).to_be_empty()
        expect(name).to_have_value("Wren Halloran")
        expect(message).to_have_value("Hello")
        expect(sign).to_be_enabled()
        assert len(signed) == 3 and page.evaluate("localStorage.getItem('museum-guest-book')") is None
        assert not errors, errors
    finally:
        page.close()


def test_pressing_twice_while_the_guest_book_loads_opens_one_book(site):
    """On a slow line the button can be pressed again before the book's code arrives. One book opens, one Close shuts
    it, and a line that fails is tried again at the next press."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    held = []
    try:
        dialog, book, _ = _guest_book(page, base, _visitors(2))
        page.route("**/guestbook.js*", lambda route: held.append(route))
        with page.expect_request("**/guestbook.js*"):
            dialog.locator(".guest-book").click()
        dialog.locator(".guest-book").click()
        page.wait_for_timeout(100)
        for route in held:
            route.continue_()
        expect(book).to_have_count(1)
        expect(book).to_be_visible()
        book.locator(".book-close").click()
        expect(book).to_be_hidden()
        assert page.locator("dialog[open]").count() == 1
        dialog.locator(".guest-book").click()
        expect(book).to_be_visible()
        expect(book).to_have_count(1)
    finally:
        page.close()


@pytest.mark.parametrize("panel", ["guest book", "case study"])
def test_a_room_on_its_way_waits_for_what_is_being_read(site, panel):
    """A panel opened while a room is still loading comes first: nothing walks behind it, and the room opens when
    the panel closes. The seeded chaos run found the room opening behind the guest book."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="no-preference")
    # The press on the exhibit is to start the download that is held, not the court that opens by itself before the museum.
    page.add_init_script(_SAVING + ";" + _BRISK + _UNDRAWN)
    held = []
    try:
        dialog, book, _ = _guest_book(page, base, _visitors(2))
        dialog.locator(".gallery-nav > button").last.click()
        expect(dialog.locator("strong")).to_have_text("AeroGlobe")
        page.route("**/rotunda.bin*", lambda route: held.append(route))
        with page.expect_request("**/rotunda.bin*"):
            dialog.locator(".enter-room").click()
        dialog.locator(".guest-book" if panel == "guest book" else ".gallery-nav a").click()
        reading = book if panel == "guest book" else page.locator(".reader")
        expect(reading).to_be_visible()
        for route in held:
            route.continue_()
        page.wait_for_timeout(2500)
        expect(reading).to_be_visible()
        assert page.evaluate("[document.querySelector('.rotunda').matches('.walking'), window.frames3d || 0]") == [False, 0]
        page.keyboard.press("Escape")
        expect(reading).to_be_hidden()
        expect(page.locator(".rotunda.walking .walk-view")).to_be_visible(timeout=15000)
        assert dialog.get_attribute("data-space") == "1"
    finally:
        page.close()


@pytest.mark.parametrize("ending", ["left for the sky", "lost its view"])
def test_a_room_overtaken_while_its_notes_are_read_can_be_opened_again(site, ending):
    """Study notes are read while a room loads. Leaving from them for the sky once left every 3D button off until a
    reload, and losing the graphics context behind them once opened a room with nothing in it."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    held = []
    try:
        page.add_init_script(GL_CONTEXTS + """;(() => {
          const ask = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function(kind, ...rest) {
            const ctx = ask.call(this, kind, ...rest);
            if (kind === "webgl2") window.lastGl = ctx;
            return ctx;
          };
        })()""")
        # The court before the museum would fetch the mesh by itself, and the press that is tested here would find it on its way.
        page.add_init_script(_SAVING)
        page.route("**/rotunda.bin*", lambda route: held.append(route), times=1)
        dialog = _open_museum(page, base)
        expect(dialog.locator("strong")).to_have_text("The Eternal Return")
        with page.expect_request("**/rotunda.bin*"):
            dialog.locator(".enter-room").click()
        dialog.locator(".observe").click()
        reader = page.locator(".reader")
        expect(reader).to_be_visible()
        for route in held:
            route.continue_()
        page.wait_for_selector(".rotunda > .walk-view", state="attached", timeout=ROOM_OPENS)
        if ending == "left for the sky":
            reader.get_by_role("button", name="See it in the sky").click()
            expect(dialog).to_be_hidden()
            _into_the_hall(page)
        else:
            page.evaluate("lastGl.getExtension('WEBGL_lose_context').loseContext()")
            expect(page.locator(".rotunda > .walk-view")).to_have_count(0)
            page.keyboard.press("Escape")
            expect(reader).to_be_hidden()
            expect(dialog.locator(".caption")).to_contain_text("interrupted")
        expect(dialog.locator(".walk")).to_have_text("Free walk")
        for name in (".walk", ".enter-room", ".aquarium", ".garden", ".waves", ".upstairs", ".below"):
            expect(dialog.locator(name)).to_be_enabled()
        dialog.locator(".enter-room").click()
        expect(page.locator(".rotunda.walking .walk-view")).to_be_visible(timeout=ROOM_OPENS)
        assert dialog.get_attribute("data-space") == "0"
        # One view is alive, and nothing was left behind.
        page.wait_for_function("window.__gl.alive() === 1", timeout=5000)
    finally:
        page.close()


def test_escape_held_down_leaves_the_museum_but_not_the_terminal(site):
    """The key repeats once the museum has closed, and only a fresh press logs out."""
    browser, base = site
    page = browser.new_page(reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        for _ in range(4):      # a second keyboard.down without an up is a repeat
            page.keyboard.down("Escape")
            page.wait_for_timeout(60)
        page.keyboard.up("Escape")
        expect(dialog).to_be_hidden()
        expect(page.locator(".museum-entry")).to_be_visible()
        page.keyboard.press("Escape")
        expect(page.locator(".login")).to_be_visible()
    finally:
        page.close()


@pytest.mark.parametrize("width", [375, 1280])
def test_a_chart_in_the_reading_panel_fits_the_screen(site, width):
    """The panel shows a phone the narrow drawing the page itself would, so no bar is cut off."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 800}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".gallery-nav > button").last.click()
        dialog.locator(".gallery-nav > button").last.click()
        for _ in range(7):
            if dialog.locator("strong").text_content() == "Digital Mailroom":
                break
            dialog.locator(".gallery-nav > button").last.click()
        expect(dialog.locator("strong")).to_have_text("Digital Mailroom")
        dialog.locator(".gallery-nav a").click()
        charts = page.locator(".reader figure.chart .chart-body")
        expect(charts.first).to_be_visible()
        fits = charts.evaluate_all("all => all.map(c => [c.scrollWidth - c.clientWidth, c.querySelectorAll('svg').length, c.getAttribute('aria-label')])")
        assert fits
        for over, drawings, label in fits:
            assert over <= 1 and drawings == 1, fits
            assert width > 600 or not label.endswith("scrollable")
        # Turning the phone, or narrowing the window, changes the drawings with it, and back. A reader on a bar stays on it.
        first = charts.first
        first.locator(".mark").nth(2).focus()
        bar = page.evaluate("document.activeElement.getAttribute('aria-label')")
        drawn = first.locator("svg").get_attribute("viewBox")
        page.set_viewport_size({"width": 1280 if width == 375 else 375, "height": 800})
        expect(first.locator("svg")).not_to_have_attribute("viewBox", drawn)
        assert page.evaluate("document.activeElement.getAttribute('aria-label')") == bar
        page.set_viewport_size({"width": width, "height": 800})
        expect(first.locator("svg")).to_have_attribute("viewBox", drawn)
        assert page.evaluate("document.activeElement.getAttribute('aria-label')") == bar
    finally:
        page.close()


def test_the_fold_s_notes_describe_the_view_they_show(site):
    """The panel has no tilt to turn: it draws one tilted view, says so, and leaves the page's own figure alone."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        for _ in range(7):
            if dialog.locator("strong").text_content() == "A fold in time":
                break
            dialog.locator(".gallery-nav > button").last.click()
        dialog.locator(".observe").click()
        reader = page.locator(".reader")
        expect(reader.locator("figcaption")).to_contain_text("tilted by 60°")
        expect(reader).not_to_contain_text("Tilt changes the view")
        def drawn():
            return reader.locator("canvas").evaluate("c => c.toDataURL()")
        first = drawn()
        reader.get_by_role("button", name="See it in the sky").click()
        expect(page.locator(".emergence-title")).to_have_text("A fold in time")
        page.locator(".emergence canvas").scroll_into_view_if_needed()
        expect(page.locator(".emergence canvas")).to_be_visible()
        page.locator("#emergence-tilt").fill("10")
        page.wait_for_timeout(200)
        figure = page.locator(".emergence canvas").evaluate("c => c.toDataURL()")
        page.locator(".museum-entry").scroll_into_view_if_needed()
        _into_the_hall(page)
        dialog.locator(".observe").click()
        expect(reader.locator("figcaption")).to_contain_text("tilted by 60°")
        assert drawn() == first, "the page's tilt changed the notes' picture"
        page.keyboard.press("Escape")
        dialog.locator(".leave").click()
        page.locator(".emergence canvas").scroll_into_view_if_needed()
        page.wait_for_timeout(200)
        assert page.locator(".emergence canvas").evaluate("c => c.toDataURL()") == figure, "the notes changed the page's picture"
    finally:
        page.close()


def test_the_terminal_prints_dark_on_paper_when_logged_in(site):
    """With background graphics on, the logged-in theme once printed a black heading on its own night sky."""
    browser, base = site
    page = browser.new_page(reduced_motion="reduce")
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        expect(page.locator(".museum-entry")).to_be_visible()
        page.emulate_media(media="print")
        assert page.locator(".scope-screen").evaluate("n => { const s = getComputedStyle(n); return [s.backgroundImage, s.backgroundColor]; }") == ["none", "rgba(0, 0, 0, 0)"]
    finally:
        page.close()


def test_the_guest_book_lies_open_on_its_lectern(site):
    """A tap on the lectern opens the book, from the guided hall and on foot, where it is walked up to first. The room
    waits meanwhile. With nowhere to keep signatures the lectern is only furniture."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_BRISK + _UNDRAWN)
    try:
        dialog, book, _ = _guest_book(page, base, _visitors(2))
        page.mouse.click(400, 468)
        expect(book).to_be_visible()
        # A press beside the book closes it, and only that.
        page.mouse.click(40, 400)
        expect(book).to_be_hidden()
        expect(dialog.locator("strong")).to_have_text("The Eternal Return")
        _enter(page, dialog, -1)
        page.wait_for_function("frames3d > 3")
        page.mouse.click(365, 500)
        expect(book).to_be_visible(timeout=15000)
        x, y, heading, _lift = page.evaluate("pose()")
        assert math.hypot(x + 1.64, y - 2.84) < .3 and abs(heading + math.pi / 6) < .1, (x, y, heading)
        page.wait_for_timeout(200)
        still = page.evaluate("[frames3d, ...pose()]")
        page.keyboard.press("w")
        page.wait_for_timeout(400)
        assert page.evaluate("[frames3d, ...pose()]") == still
        book.get_by_role("button", name="Close").click()
        # Beside the lectern the museum offers the book by name, and it cannot be walked through.
        expect(dialog.locator("strong")).to_have_text("Guest book")
        page.keyboard.down("w")
        page.wait_for_timeout(1500)
        page.keyboard.up("w")
        assert math.hypot(*page.evaluate("pose()")[:2]) < 3.4
        dialog.get_by_role("button", name="Open the book").click()
        expect(book).to_be_visible()
        page.keyboard.press("Escape")
        dialog.locator(".walk").click()
        expect(dialog.locator(".enter-room")).to_have_text("Enter room")
        assert not errors, errors
    finally:
        page.close()
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        expect(dialog.locator(".guest-book")).to_be_hidden()
        page.mouse.click(400, 468)
        expect(dialog.locator(".approach")).to_have_text("Step back")
        assert page.locator(".book").count() == 0
    finally:
        page.close()


@pytest.mark.parametrize("pace", ["let n = 0; window.pace = () => n++ < 9 ? 160 : 1000/60", "window.pace = () => 1000/30",
                                  "let n = 0; window.pace = () => n++ < 9 ? 160 : 1000/30"],
                         ids=["a stall at the door", "held to 30 frames a second", "both"])
def test_the_wave_room_stays_sharp_on_a_phone(site, pace):
    """The owner's iPhone showed the wave room in blocks some seven pixels wide. A second of stalls at the door, or a phone
    that holds the page to 30 frames a second, used to bring the picture down to 352 pixels for good."""
    browser, base = site
    page = browser.new_page(viewport={"width": 430, "height": 775}, device_scale_factor=3, reduced_motion="no-preference")
    page.add_init_script(_UNDRAWN)
    page.add_init_script(_PACED)
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 9)
        expect(dialog).to_have_attribute("data-space", "9", timeout=ROOM_OPENS)
        page.evaluate(f"() => {{ {pace}; window.sizes = []; window.until = performance.now()+12000; }}")
        page.wait_for_function("""() => {
          const tall = document.querySelector('.walk-view').height;
          if (tall !== sizes.at(-1)) sizes.push(tall);
          return performance.now() > until;
        }""", polling=20, timeout=60000)
        tall = page.locator(".walk-view").bounding_box()["height"]
        sizes = page.evaluate("sizes")
        assert len(sizes) > 1, f"nothing tried the picture's size: {sizes}"
        assert sizes[-1] >= 2*tall-2, f"{sizes} pixels on a view {tall} points tall"
    finally:
        page.close()


@pytest.mark.parametrize("space", list(_ROUTES), ids=lambda s: _SPACES[s].replace(" ", "-").lower())
def test_a_visitor_can_walk_all_of_every_space(site, space):
    """By dragging to turn and walking with the keys, a visitor reaches every corner, gallery, passage, bridge and
    path, never steps outside the floor, and can turn right round on the way. The door then leads back."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_BRISK + _UNDRAWN)
    page.add_init_script("""window.steps = []; const mark = () => { const [x, y] = pose(), last = steps.at(-1);
      if (!last || Math.hypot(x-last[0], y-last[1]) > .1) steps.push([x, y]); requestAnimationFrame(mark); }; requestAnimationFrame(mark);""")
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, space)
        page.wait_for_function("pose()[1] > %s" % (-5.4 if space == 6 else -4.5), timeout=15000)
        page.wait_for_timeout(400)
        page.evaluate("steps.length = 0")
        for spot in _ROUTES[space]:
            _walk_to(page, *spot)
        steps = page.evaluate("steps")
        assert all(museum_chaos.walkable(space, x, y) for x, y in steps)
        for left, right, south, north in {6: museum_chaos.AQUARIUM, 7: museum_chaos.GARDEN, 9: museum_chaos.WAVES + museum_chaos.NOOKS}.get(space, []):
            assert any(left < x < right and south < y < north for x, y in steps), (left, right, south, north)
        # Right round, on the turning key alone: each quarter of the horizon comes past.
        page.keyboard.down("ArrowRight")
        for quarter in range(4):
            page.wait_for_function("q => Math.floor(((pose()[2] + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 2)) === q", arg=quarter, timeout=15000, polling="raf")
        page.keyboard.up("ArrowRight")
        dialog.locator(".walk").click()
        expect(dialog.locator(".walk")).to_have_text("← Hall" if space in (11, 12) else "Free walk")
        assert not errors, errors
    finally:
        page.close()


@pytest.mark.parametrize("space,start,solid", [
    (4, (1.55, -2.8), (1.55, -4.76)), (5, (0, 2.4), (2.1, 2.4)), (7, (6, 19.1), (4.9, 19.1)), (8, (2.8, -3), (2.8, -.93)),
    (9, (-5.2, -1.75), (-2.55, -1.75)), (9, (-5.8, 3.4), (-3.66, 3.4)), (3, (-1.12, 1.2), (-1.12, 4.05)),
    (5, (0, -4.3), (1.88, -4.3)), (8, (-3.75, -4), (-3.75, -1.55)),
], ids=["column", "ant-step", "cascade", "chair", "computer", "pier", "helm", "ant-computer", "reading-case"])
def test_a_visitor_walking_at_something_solid_stops_before_it(site, space, start, solid):
    """Walked straight at, a column, the ant's step, the cascade's stone and the desk chair each stop the visitor."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="no-preference")
    page.add_init_script(_BRISK + _UNDRAWN)
    page.add_init_script("""window.steps = []; const mark = () => { const [x, y] = pose(), last = steps.at(-1);
      if (!last || Math.hypot(x-last[0], y-last[1]) > .02) steps.push([x, y]); requestAnimationFrame(mark); }; requestAnimationFrame(mark);""")
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, space)
        page.wait_for_function("pose()[1] > -4.5", timeout=15000)
        page.wait_for_timeout(400)
        page.evaluate("steps.length = 0")
        for spot in _ON_THE_WAY.get(space, []):
            _walk_to(page, *spot)
        _walk_to(page, *start, near=.3)
        _walk_to(page, *solid, near=.95)
        assert all(museum_chaos.walkable(space, x, y) for x, y in page.evaluate("steps"))
    finally:
        page.close()


def test_a_visitor_can_walk_up_to_all_seven_exhibits(site):
    """On foot in the hall, standing before each exhibit names it and offers its room and its reading. Walking off
    takes the offer back."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_BRISK + _UNDRAWN)
    titles = ["The Eternal Return", "AeroGlobe", "Between bursts", "Wave Laboratory", "A fold in time", "Langton’s Ant", "Digital Mailroom"]
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, -1)
        enter, reading = dialog.locator(".enter-room"), dialog.locator(".gallery-nav :is(a, .observe):visible")
        for (x, y), title in zip(museum_chaos.STOPS, titles):
            _walk_to(page, x, y)
            expect(dialog.locator("strong")).to_have_text(title)
            expect(enter).to_be_visible()
            reading.click()
            expect(page.locator(".reader h1")).to_have_text(title)
            page.keyboard.press("Escape")
            _walk_to(page, 0, 0)
            expect(dialog.locator("strong")).to_have_text("Free walk")
            expect(enter).to_be_hidden()
            expect(reading).to_have_count(0)
        assert not errors, errors
    finally:
        page.close()


def test_museum_map_visitor_tap_selects_the_room_beneath(site):
    """A tap on the visitor's head inside the inner ring picks the room in that direction, as a tap
    beside the figure would, instead of stepping back to the centre."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        dialog.get_by_role("button", name="Next exhibit").click()
        expect(dialog.locator(".ordinal")).to_have_text("2 of 7")
        dialog.locator(".plan").click()
        # The visitor's head at bay 1, from rotunda.js floorPlan, in CSS pixels.
        hit = dialog.locator(_DIAL).evaluate("""c => {
          const w = c.width, h = c.height, size = Math.min(w*.88, h*.57), r = size*.38;
          const cx = w/2, cy = h*.43, turn = Math.PI/3, scale = Math.max(1, Math.round(size/105));
          const vx = Math.round(cx - r*.48*Math.sin(turn)), vy = Math.round(cy + r*.48*Math.cos(turn));
          const x = vx + .5*scale, y = vy - 6*scale, d = Math.hypot(x-cx, y-cy)/r;
          const room = ((Math.round(Math.atan2(x-cx, cy-y)/turn) % 6) + 6) % 6;
          const k = c.clientWidth/w, b = c.getBoundingClientRect();
          return { x: b.left + x*k, y: b.top + y*k, d, room };
        }""")
        assert .27 < hit["d"] < .45, hit
        page.mouse.click(hit["x"], hit["y"])
        expect(dialog.locator(".ordinal")).to_have_text(f"{hit['room'] + 1} of 7")
        assert hit["room"] != 1
    finally:
        page.close()


def test_aquarium_idle_fade_resumes_after_blur_drops_a_held_key(site):
    """Holding W, then losing window focus, drops the key without a release; the controls must still fade."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    try:
        page.clock.install()
        dialog = _open_museum(page, base)
        dialog.locator(".aquarium").click()
        expect(dialog).to_have_attribute("data-space", "6", timeout=ROOM_OPENS)
        page.locator(".walk-view").hover()
        page.keyboard.down("w")
        page.clock.fast_forward(6500)
        assert "observing" not in (dialog.get_attribute("class") or "")
        page.evaluate("window.dispatchEvent(new Event('blur'))")
        page.clock.fast_forward(5100)
        expect(dialog).to_have_class(re.compile(r"\bobserving\b"), timeout=8000)
    finally:
        page.keyboard.up("w")
        page.close()


def test_controls_fade_after_a_walk_on_the_keys_but_stay_for_the_tab_key(site):
    """A browser marks the focused button after any key, a walking key too. That used to keep the bars up for good
    for anyone who walked by keyboard. The bar someone is tabbing through stays."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    try:
        page.clock.install()
        # Not drawn: software takes seconds over each resting picture, and none of this is about the picture.
        page.add_init_script(_UNDRAWN)
        dialog = _open_museum(page, base)
        dialog.locator(".aquarium").click()
        expect(dialog).to_have_attribute("data-space", "6", timeout=ROOM_OPENS)
        bars = [dialog.locator(".gallery-top"), dialog.locator(".gallery-base")]
        page.keyboard.press("w")
        # The browser does mark the button, so this is the case that used to fail. Its ring says nothing about walking.
        marked = dialog.locator(".gallery-top :focus-visible")
        expect(marked).to_have_text("← Hall")
        expect(marked).to_have_css("outline-color", "rgba(0, 0, 0, 0)")
        page.clock.fast_forward(5100)
        expect(dialog).to_have_class(re.compile(r"\bobserving\b"), timeout=12000)
        for bar in bars:
            expect(bar).to_have_css("opacity", "0")
        page.keyboard.press("Tab")
        expect(dialog).not_to_have_class(re.compile(r"\bobserving\b"))
        page.clock.fast_forward(5100)
        expect(dialog).to_have_class(re.compile(r"\bobserving\b"), timeout=12000)
        page.clock.fast_forward(1100)
        expect(bars[0]).to_have_css("opacity", "1")
        expect(dialog.locator(":focus-visible")).to_have_css("outline-color", "rgb(169, 250, 255)")
        # On the quality menu an arrow belongs to the menu, so the bar stays and nobody walks. On the button after it, an arrow walks.
        expect(dialog.locator(".quality")).to_be_focused()
        stood = page.evaluate("pose()")
        page.keyboard.press("ArrowUp")
        expect(dialog).not_to_have_class(re.compile(r"\bobserving\b"))
        page.clock.fast_forward(5100)
        expect(dialog).to_have_class(re.compile(r"\bobserving\b"), timeout=12000)
        page.clock.fast_forward(1100)
        expect(bars[0]).to_have_css("opacity", "1")
        assert page.evaluate("pose()") == stood
        page.keyboard.press("Tab")
        expect(dialog.locator(".sound")).to_be_focused()
        page.keyboard.press("ArrowUp")
        page.wait_for_function("was => pose()[1] > was[1]", arg=stood)
        page.clock.fast_forward(5100)
        expect(dialog).to_have_class(re.compile(r"\bobserving\b"), timeout=12000)
        for bar in bars:
            expect(bar).to_have_css("opacity", "0")
    finally:
        page.close()


def test_controls_fade_on_time_however_slowly_the_device_draws(site):
    """A tapped key counted as held until a frame had moved the visitor. When that frame came later than the fade was
    due, the fade was skipped and never tried again. A key that is really held down still keeps the controls."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    try:
        page.clock.install()
        page.add_init_script(_UNDRAWN)
        dialog = _open_museum(page, base)
        dialog.locator(".aquarium").click()
        expect(dialog).to_have_attribute("data-space", "6", timeout=ROOM_OPENS)
        # No frame is drawn from here on.
        page.evaluate("window.requestAnimationFrame = () => 0")
        page.keyboard.down("w")
        page.clock.fast_forward(6500)
        expect(dialog).not_to_have_class(re.compile(r"\bobserving\b"))
        page.keyboard.up("w")
        page.clock.fast_forward(3000)
        expect(dialog).not_to_have_class(re.compile(r"\bobserving\b"))
        page.clock.fast_forward(2100)
        expect(dialog).to_have_class(re.compile(r"\bobserving\b"), timeout=5000)
    finally:
        page.close()


def test_aquarium_drag_release_keys_and_failed_target(site):
    """A drag out and back is not a tap; a key released on Render quality stops the walk; a render
    target that fails after entry returns the visitor to the guide."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".aquarium").click()
        expect(dialog).to_have_attribute("data-space", "6", timeout=ROOM_OPENS)
        expect(dialog.locator(".pause-reef")).to_have_text("Play")
        page.evaluate("""() => {
          const gl = document.querySelector('.walk-view').getContext('webgl2');
          const program = gl.getParameter(gl.CURRENT_PROGRAM);
          window.camera = () => Array.from(gl.getUniform(program, gl.getUniformLocation(program, 'eye')));
        }""")
        # The nearest animal near the middle of the paused opening pose.
        spot = min((a for a in page.evaluate(_SEEN_IN_TANK, 0) if max(abs(a["nx"]), abs(a["ny"])) < .6),
                   key=lambda a: a["z"], default=None)
        assert spot, "an animal is in view at the opening pose"
        page.mouse.move(spot["x"], spot["y"])
        page.mouse.down()
        page.mouse.move(spot["x"] + 100, spot["y"], steps=5)
        page.mouse.move(spot["x"], spot["y"], steps=5)
        page.mouse.up()
        expect(dialog.locator(".collection")).not_to_have_text("Species guide")
        # Out and back leaves the heading where it was, so a plain tap on the same spot names the animal.
        assert abs(page.evaluate("camera()[2]")) < 1e-6
        page.mouse.click(spot["x"], spot["y"])
        expect(dialog.locator(".collection")).to_have_text("Species guide")
        # Hold W, move focus to Render quality, release: the camera must stop.
        page.keyboard.down("w")
        page.wait_for_function("camera()[1] > -5.2")
        dialog.locator(".quality").focus()
        page.keyboard.up("w")
        page.wait_for_timeout(100)
        held = page.evaluate("camera()[1]")
        page.wait_for_timeout(400)
        assert page.evaluate("camera()[1]") == held < -1, "the walk stops when W is released on the select"
        # An incomplete UHD target after a good entry falls back to the guide, returns quality to Auto
        # and leaves 3D available: the next room opens in a fresh view.
        page.evaluate("""() => {
          const gl = document.querySelector('.walk-view').getContext('webgl2');
          gl.checkFramebufferStatus = () => 0;
        }""")
        dialog.locator(".quality").select_option("uhd")
        expect(dialog.locator(".caption")).to_have_text("UHD is too large for this device. Quality is back on Auto; choose a room to reopen it.")
        expect(dialog.locator(".walk")).to_have_text("Free walk")
        expect(dialog.locator(".quality")).to_have_value("auto")
        assert page.locator(".walk-view").count() == 0
        dialog.locator(".aquarium").click()
        expect(dialog).to_have_attribute("data-space", "6", timeout=ROOM_OPENS)
        expect(dialog.locator(".walk-view")).to_be_visible(timeout=ROOM_OPENS)
        assert not errors
    finally:
        page.close()


@pytest.mark.parametrize("engine", ["chromium", "webkit"])
def test_a_resize_that_cannot_be_drawn_returns_to_the_guide_without_an_error(site, engines, engine):
    """A redraw that fails while the window is resized gives way to the guide on the next frame. Swapping the two
    canvases inside the resize observer's callback made the browser report "ResizeObserver loop completed with
    undelivered notifications", the uncaught error a seeded chaos run (webkit-4) once stopped on."""
    _, base = site
    page = engines(engine).new_page(viewport={"width": 1024, "height": 640}, reduced_motion="reduce")
    try:
        # Chromium hands this error to the page's own listeners only, so listen there in both engines.
        page.add_init_script("window.uncaught = []; addEventListener('error', e => uncaught.push(e.message));")
        dialog = _open_museum(page, base)
        dialog.locator(".walk").click()
        expect(dialog.locator(".walk-view")).to_be_visible(timeout=ROOM_OPENS)
        page.evaluate("document.querySelector('.walk-view').getContext('webgl2').checkFramebufferStatus = () => 0")
        page.set_viewport_size({"width": 900, "height": 600})
        expect(dialog.locator(".caption")).to_have_text("The 3D view was interrupted. Choose a room to reopen it.")
        expect(dialog.locator(":scope > canvas:not(.walk-view)")).to_be_visible()
        assert page.locator(".walk-view").count() == 0
        page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
        assert page.evaluate("uncaught") == []
        # The next visit opens a fresh view.
        dialog.locator(".walk").click()
        expect(dialog.locator(".walk-view")).to_be_visible(timeout=ROOM_OPENS)
        assert page.evaluate("uncaught") == []
    finally:
        page.close()


def test_a_resize_that_cannot_be_drawn_in_the_planetarium_returns_to_the_guide_without_an_error(site):
    """A page that hangs there is set again and drawn a second time for the new shape. That must not bring the error back."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1024, "height": 640}, reduced_motion="reduce")
    try:
        page.add_init_script("window.uncaught = []; addEventListener('error', e => uncaught.push(e.message));")
        dialog = _in_the_planetarium(page, base)
        page.mouse.move(400, 300)
        dialog.locator(".begin").click()
        expect(dialog.locator(".caption .spoken")).to_contain_text("The AI goes on")
        page.evaluate("document.querySelector('.walk-view').getContext('webgl2').checkFramebufferStatus = () => 0")
        page.set_viewport_size({"width": 900, "height": 600})
        expect(dialog.locator(".caption")).to_have_text("The 3D view was interrupted. Choose a room to reopen it.")
        page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
        assert page.evaluate("uncaught") == []
    finally:
        page.close()


@pytest.mark.parametrize("route", ["out and back in", "straight to a room"])
def test_a_failed_resize_does_not_close_the_view_opened_after_it(site, route):
    """Leaving the walk or entering a room calls off the return to the guide that a failed resize left waiting
    for the next frame, so the visitor keeps the view opened since."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1024, "height": 640}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".walk").click()
        expect(dialog.locator(".walk-view")).to_be_visible(timeout=ROOM_OPENS)
        # Hold every frame asked for from here on, so the visitor can act before the next one.
        page.evaluate("""() => {
          const gl = document.querySelector('.walk-view').getContext('webgl2');
          const later = window.requestAnimationFrame.bind(window), forget = window.cancelAnimationFrame.bind(window);
          const held = window.held = new Map();
          let id = 1e9;
          window.requestAnimationFrame = f => { held.set(++id, f); return id; };
          window.cancelAnimationFrame = i => { held.delete(i) || forget(i); };
          window.release = () => {
            window.requestAnimationFrame = later;
            for (const [i, f] of [...held]) if (held.delete(i)) f(performance.now());
          };
          gl.checkFramebufferStatus = () => { window.failed = true; return 0; };
        }""")
        view = page.evaluate_handle("document.querySelector('.walk-view')")
        page.set_viewport_size({"width": 900, "height": 600})
        page.wait_for_function("window.failed", polling=50)
        expect(dialog).to_have_class(re.compile(r"\bwalking\b"))
        page.evaluate("""() => {
          delete document.querySelector('.walk-view').getContext('webgl2').checkFramebufferStatus;
        }""")
        if route == "straight to a room":
            page.evaluate("document.querySelector('.rotunda .aquarium').click()")
            expect(dialog).to_have_attribute("data-space", "6", timeout=ROOM_OPENS)
        else:
            page.evaluate("document.querySelector('.rotunda .walk').click()")
            expect(dialog).not_to_have_class(re.compile(r"\bwalking\b"))
            # The waiting frame comes while the visitor is out, so only leaving can have called it off.
            page.evaluate("release()")
            page.evaluate("document.querySelector('.rotunda .walk').click()")
            expect(dialog).to_have_class(re.compile(r"\bwalking\b"), timeout=ROOM_OPENS)
        page.evaluate("release()")
        page.wait_for_timeout(300)
        expect(dialog).to_have_class(re.compile(r"\bwalking\b"))
        expect(dialog.locator(".walk-view")).to_be_visible()
        assert view.evaluate("view => view.isConnected"), "the view was kept, not retired and built again"
    finally:
        page.close()


def test_uhd_steps_down_when_the_device_needs_seconds_for_a_frame(site):
    """UHD never adapts. Where each frame takes over a second the museum goes back to Auto and says so; one long
    pause, as when a laptop sleeps, changes nothing."""
    browser, base = site
    page = browser.new_page(viewport={"width": 640, "height": 400}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".walk").click()
        expect(dialog.locator(".walk-view")).to_be_visible(timeout=ROOM_OPENS)
        # Drawing costs nothing here and each frame reports the time the test gives it, so only the clock is slow.
        page.evaluate("""() => {
          const gl = document.querySelector('.walk-view').getContext('webgl2');
          gl.drawElements = gl.drawArrays = gl.drawElementsInstanced = gl.clear = gl.blitFramebuffer = () => {};
          const later = window.requestAnimationFrame.bind(window);
          window.gap = 0; window.shift = 0;
          window.requestAnimationFrame = f => later(now => { shift += gap; f(now+shift); });
        }""")
        quality = dialog.locator(".quality")
        quality.select_option("uhd")
        page.keyboard.down("ArrowLeft")
        page.wait_for_timeout(300)
        page.evaluate("shift += 5000")
        page.wait_for_timeout(300)
        expect(quality).to_have_value("uhd")
        page.evaluate("gap = 1500")
        expect(quality).to_have_value("auto", timeout=WALK_WAIT)
        expect(dialog.locator(".caption")).to_have_text("UHD is too slow on this device. Quality is back on Auto.")
    finally:
        page.close()


def test_museum_sound_marker_and_short_caption(site):
    """Sound shows its pressed state without colour, and a short landscape screen keeps the caption."""
    browser, base = site
    page = browser.new_page(viewport={"width": 820, "height": 420}, reduced_motion="reduce")
    try:
        page.emulate_media(forced_colors="active")
        dialog = _open_museum(page, base)
        caption = dialog.locator(".caption")
        expect(caption).to_be_visible()
        expect(caption).to_be_in_viewport(ratio=.9)
        box = caption.bounding_box()
        assert box["y"] >= 0 and box["y"] + box["height"] <= 420, box
        sound = dialog.locator(".sound")
        assert "underline" not in sound.evaluate("b => getComputedStyle(b).textDecorationLine")
        sound.click()
        expect(sound).to_have_attribute("aria-pressed", "true")
        assert "underline" in sound.evaluate("b => getComputedStyle(b).textDecorationLine")
        sound.click()
    finally:
        page.close()


def test_museum_close_up_clears_while_loading(site):
    """Moving to an uncached close-up clears the previous exhibit and its tap target."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    held = []
    try:
        page.route("**/plinth1.webp", lambda route: held.append(route))
        dialog = _open_museum(page, base)
        dialog.locator(".approach").click()
        expect(dialog.locator(".caption")).to_contain_text("Lorenz")
        page.wait_for_function(f"document.querySelector('.rotunda {_DIAL}').getContext('2d').getImageData(640,300,1,1).data[0] !== 9")
        dialog.locator(".gallery-nav button").last.click()
        expect(dialog.locator(".caption")).to_have_text("Lighting the gallery…")
        pixel = dialog.locator(_DIAL).evaluate("c => Array.from(c.getContext('2d').getImageData(c.width/2,c.height*.4,1,1).data)")
        assert pixel == [9, 14, 33, 255], pixel
        assert held, "the next close-up was requested"
        held[0].continue_()
    finally:
        page.close()


@pytest.mark.parametrize("path", ["index.html", "projects/index.html", "about.html", "research.html", "search.html", "emergence.html",
                                  "projects/neuron-atlas.html", "projects/rvl-cdip-classifier/report.html"])
def test_a_page_first_loads_little_and_no_script_holds_up_its_first_paint(site, path):
    """The first load target is 150 KB, compressed as GitHub Pages does it. Scripts wait until the page is on screen."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 740})
    try:
        got = []
        page.on("requestfinished", lambda request: got.append(request))
        page.goto(base + path, wait_until="load")
        page.wait_for_timeout(500)
        sizes = {}
        for request in got:
            response = request.response()
            body = response.body()
            text = re.search(r"text|json|svg|javascript", response.headers.get("content-type", ""))
            sizes[request.url.removeprefix(base)] = len(gzip.compress(body, 9)) if text else len(body)
        assert "styles.css" in " ".join(sizes) and sum(sizes.values()) <= 150 * 1024, sorted(sizes.items(), key=lambda item: -item[1])
        blocking = page.evaluate("""() => performance.getEntriesByType('resource')
            .filter(entry => entry.initiatorType === 'script' && entry.renderBlockingStatus === 'blocking').map(entry => entry.name)""")
        assert blocking == []
    finally:
        page.close()


@pytest.mark.parametrize("engine", ["chromium", "firefox", "webkit"])
def test_the_copy_button_works_with_its_library_deferred(site, engines, engine):
    _, base = site
    page = engines(engine).new_page(viewport={"width": 1280, "height": 800})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.add_init_script("document.addEventListener('copy', () => { window.copied = String(getSelection()) || document.activeElement.value; }, true)")
        page.goto(base + "projects/aeroglobe/appendix.html")
        button = page.locator(".code-copy-button").first
        code = button.evaluate("b => b.parentElement.querySelector('code').innerText")
        button.click()
        expect(button).to_have_class(re.compile("code-copy-button-checked"))
        assert page.evaluate("window.copied").split() == code.split() != []
        assert errors == []
    finally:
        page.close()


def test_the_museum_page_rests_when_nothing_needs_drawing(site):
    """Before the login nothing restyles the page each frame. The logged-in sky draws at most 31 frames a second, since its
    lights take 48 seconds to go round, and still answers its slider at once."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 740})
    try:
        page.add_init_script("""window.drawn = 0; const clear = CanvasRenderingContext2D.prototype.clearRect;
            CanvasRenderingContext2D.prototype.clearRect = function(...a) { if (this.canvas.isConnected) drawn++; return clear.apply(this, a); };""")
        cdp = page.context.new_cdp_session(page)
        cdp.send("Performance.enable")
        styles = lambda: next(m["value"] for m in cdp.send("Performance.getMetrics")["metrics"] if m["name"] == "RecalcStyleCount")
        page.goto(base + "emergence.html")
        page.wait_for_timeout(1000)
        before = styles()
        page.wait_for_timeout(2000)
        assert styles() - before < 30, "an animation restyles the page every frame"
        page.locator(".login").click()
        expect(page.get_by_role("button", name="Pause motion")).to_be_visible(timeout=20000)
        page.wait_for_timeout(4000)      # the orbit has arrived
        drawn, seconds = page.evaluate("""async () => { const from = drawn, t = performance.now();
            await new Promise(done => setTimeout(done, 2000)); return [drawn - from, (performance.now() - t) / 1000]; }""")
        assert 4 < drawn / seconds <= 31
        slow = page.evaluate("""() => { const slider = document.querySelector('.field-controls input[type=range]'); let late = 0;
            for (let i = 1; i <= 5; i++) { const from = drawn; slider.value = i * 10; slider.dispatchEvent(new Event('input', { bubbles: true })); if (drawn === from) late++; }
            return late; }""")
        assert slow == 0, "turning the sky waits for the next slow frame"
    finally:
        page.close()


@pytest.mark.parametrize("rate", [36, 60, 90])
def test_the_settled_sky_keeps_its_speed_at_every_refresh_rate(site, rate):
    """Drawn at some 30 frames a second, the lights still take 48 seconds to go round on a screen of any refresh rate, while
    a long stall moves them on by no more than a moment. The frames come from a clock the test turns itself."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 740})
    try:
        page.add_init_script("""(() => { let queue = new Map(), id = 0, now = 1000;
            window.requestAnimationFrame = f => (queue.set(++id, f), id);
            window.cancelAnimationFrame = n => queue.delete(n);
            window.turn = ms => { now += ms; const due = queue; queue = new Map(); for (const f of due.values()) f(now); };
            window.lights = [];
            const glow = CanvasRenderingContext2D.prototype.createRadialGradient;
            CanvasRenderingContext2D.prototype.createRadialGradient = function (...a) { if (this.canvas.isConnected) lights.push([a[0], a[1]]); return glow.apply(this, a); };
        })()""")
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        page.wait_for_function("() => { turn(16); return document.querySelector('.motion')?.checkVisibility() && !document.querySelector('.departure'); }", timeout=20000, polling=20)
        seen = page.evaluate("""rate => {
            const at = () => lights.slice(-8), apart = (a, b) => Math.max(...a.map(([x, y], i) => Math.hypot(x-b[i][0], y-b[i][1])));
            const run = seconds => { for (let i = 0; i < seconds*rate; i++) turn(1000/rate); };
            run(20);
            const from = at(), drawn = lights.length;
            run(24);
            const half = at(), frames = (lights.length-drawn)/8/24;
            run(24);
            const round = at();
            turn(60000);
            // Where the lights are after a minute's stall, found again among the places they pass on the next round.
            const after = at(), first = lights.length;
            run(48);
            const passed = Array.from({ length: (lights.length-first)/8 }, (_, i) => lights.slice(first+8*i, first+8*i+8));
            const start = passed.map(place => apart(place, round)), stop = passed.map(place => apart(place, after));
            const when = list => list.indexOf(Math.min(...list))*48/passed.length, jump = (when(stop)-when(start)+48)%48;
            return { frames, half: apart(from, half), round: apart(from, round), stall: Math.min(jump, 48-jump) };
        }""", rate)
        assert seen["frames"] <= 31, seen
        assert seen["half"] > 20 and seen["round"] < 8, seen
        assert seen["stall"] < .2, seen
    finally:
        page.close()


def test_sky_rotation_keeps_its_first_pointer(site):
    """A second finger neither turns the sky nor ends the first finger's drag."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        slider = page.get_by_role("slider", name="Rotate trajectory")
        expect(slider).to_be_visible()
        box = page.locator(".field canvas, canvas.field, .scope canvas").first.bounding_box()
        x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 3
        page.mouse.move(x, y)
        page.mouse.down()
        page.locator(".field canvas, canvas.field, .scope canvas").first.evaluate("""c => {
          for (const [type, clientX] of [['pointerdown', 40], ['pointermove', 900], ['lostpointercapture', 900]])
            c.dispatchEvent(new PointerEvent(type, {pointerId: 99, clientX, isPrimary: false, bubbles: true}));
        }""")
        assert slider.input_value() == "0"
        page.mouse.move(x + 120, y, steps=4)
        page.mouse.up()
        assert int(float(slider.input_value())) != 0, "the first pointer still turns the sky"
    finally:
        page.close()


def test_translated_mailroom_table_fits_print(site):
    browser, base = site
    page = browser.new_page(viewport={"width": 1024, "height": 960})
    try:
        page.goto(base + "projects/mailroom-ml/report.html")
        wrapper = page.locator(".table-scroll").first
        wrapper.locator("th").first.evaluate("e => e.textContent = 'Dokumentenkategorie'.repeat(8)")
        page.emulate_media(media="print")
        expect(wrapper).to_have_css("overflow-x", "visible")
        assert wrapper.evaluate("e => e.scrollWidth <= e.clientWidth + 1")
    finally:
        page.close()


def test_current_writing_link_survives_forced_colors(site):
    browser, base = site
    page = browser.new_page(forced_colors="active")
    try:
        page.goto(base + "writing/index.html")
        current = page.locator('.site-footer a[aria-current="page"]')
        expect(current).to_have_css("text-decoration-line", "underline")
        expect(current).to_have_css("text-decoration-style", "double")
    finally:
        page.close()


# Walking distances on a loaded machine: each frame advances at most 0.15 s of walking, so slow frames
# stretch every distance. The waits check direction and continuation, not speed.
WALK_WAIT = 20000


@pytest.mark.parametrize("return_to_start", [False, True])
def test_rotunda_mouse_drag_release(site, return_to_start):
    """Diagonal mouse drags turn. Returning before the next paint picks the original dial."""
    browser, base = site
    page = browser.new_page(viewport={"width": 800, "height": 800}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        page.mouse.move(400, 360)
        page.mouse.down()
        if return_to_start:
            page.mouse.move(1, 360)
            # Paint the next bay, then move back and release in the same task.
            dialog.locator(_DIAL).evaluate("""async canvas => {
                await new Promise(requestAnimationFrame);
                for (const type of ["pointermove", "pointerup"])
                    canvas.dispatchEvent(new PointerEvent(type, {pointerId:1, pointerType:"mouse",
                        isPrimary:true, clientX:400, clientY:360, bubbles:true}));
            }""")
            page.mouse.up()
            expect(dialog.locator(".approach")).to_have_text("Step back")
            expect(dialog.locator("strong")).to_have_text("The Eternal Return", timeout=1500)
        else:
            page.mouse.move(300, 510)
            page.mouse.up()
            expect(dialog.locator(".approach")).to_have_text("Step closer", timeout=1500)
            expect(dialog.locator("strong")).to_have_text("AeroGlobe")
    finally:
        page.close()


def test_museum_touch_swipes_and_sliding_direction(site):
    """A vertical swipe is not a visit. A thumb can slide between arrows without lifting."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, has_touch=True, is_mobile=True,
                            reduced_motion="reduce")
    page.add_init_script(_SIGHT)
    session = page.context.new_cdp_session(page)

    def touch(kind, x=0, y=0):
        points = [] if kind in ("End", "Cancel") else [{"x": x, "y": y}]
        session.send("Input.dispatchTouchEvent", {"type": "touch" + kind, "touchPoints": points})

    def center(direction):
        box = dialog.locator(f'[data-walk="{direction}"]').bounding_box()
        return box["x"] + box["width"]/2, box["y"] + box["height"]/2

    try:
        dialog = _open_museum(page, base)
        touch("Start", 170, 280)
        touch("Move", 178, 450)
        touch("End")
        expect(dialog.locator(".approach")).to_have_text("Step closer")
        touch("Start", 280, 390)
        touch("Move", 100, 390)
        touch("End")
        expect(dialog.locator("strong")).to_have_text("AeroGlobe")
        # Chromium on Linux makes no click of the first simulated tap after a swipe, on any page.
        dialog.locator(".walk").click()
        expect(dialog.locator(".walk-view")).to_be_visible(timeout=ROOM_OPENS)
        touch("Start", *center("up"))
        page.wait_for_function("pose()[1] > .1")
        touch("Move", *center("right"))
        page.wait_for_function("pose()[2] > .15", timeout=5000)
        touch("Cancel")
        page.wait_for_timeout(200)
        stopped = page.evaluate("pose()")
        page.wait_for_timeout(300)
        assert page.evaluate("pose()") == stopped
        assert not dialog.locator(".touch-held").count()
    finally:
        page.close()


@pytest.mark.parametrize("touch", [True, False])
def test_walk_short_steps_and_independent_controls(site, touch):
    browser, base = site
    page = browser.new_page(viewport={"width": 375 if touch else 1280, "height": 812},
                            has_touch=touch, is_mobile=touch, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".walk").click()
        expect(dialog.locator(".walk-view")).to_be_visible(timeout=ROOM_OPENS)
        page.evaluate("""() => {
          const gl=document.querySelector('.walk-view').getContext('webgl2');
          // Each room draws with programs of its own, so ask for the one in use every time.
          window.pose=()=>{ const program=gl.getParameter(gl.CURRENT_PROGRAM); return Array.from(gl.getUniform(program,gl.getUniformLocation(program,'eye'))); };
        }""")
        if touch:
            for room in ("hall", "aquarium", "garden"):
                if room != "hall":
                    dialog.locator("." + room).tap()
                    expect(dialog).to_have_attribute("data-space", "6" if room == "aquarium" else "7", timeout=ROOM_OPENS)
                    expect(dialog).to_have_class(re.compile(r"\bobserving\b"), timeout=12000)
                    expect(dialog.locator('[data-walk="up"]')).to_have_css("pointer-events", "auto")
                    switch = ".garden" if room == "aquarium" else ".aquarium"
                    expect(dialog.locator(switch)).to_have_css("pointer-events", "auto")
                    expect(dialog.locator(".walk")).to_have_css("pointer-events", "auto")
                for action, axis, sign in [("up", 1, 1), ("down", 1, -1), ("left", 2, -1), ("right", 2, 1)]:
                    button = dialog.locator(f'[data-walk="{action}"]')
                    start = page.evaluate("pose()")[axis]
                    button.tap()
                    page.wait_for_function("([i,s,v]) => (pose()[i]-v)*s > .06", arg=[axis, sign, start], timeout=WALK_WAIT)
                    page.wait_for_timeout(170)
        else:
            page.keyboard.down("w")
            page.keyboard.down("ArrowUp")
            page.wait_for_function("pose()[1] > .35")
            page.keyboard.up("w")
            start = page.evaluate("pose()[1]")
            page.wait_for_function("v => pose()[1] > v+.15", arg=start, timeout=WALK_WAIT)
            page.keyboard.up("ArrowUp")
            # The newest key released first: W still walks, and letting go of it stops the walk. Back up first,
            # so the walk forward stays clear of the exhibit ahead however far a slow frame carries each step.
            page.wait_for_timeout(200)
            start = page.evaluate("pose()[1]")
            page.keyboard.down("s")
            # Behind the centre too: on a slow machine each wait overshoots, and the exhibit ahead (y = 3.58)
            # would stop the walk forward before it covers the distances below.
            page.wait_for_function("v => pose()[1] < Math.min(v-1.2, -1)", arg=start, timeout=WALK_WAIT)
            page.keyboard.up("s")
            page.wait_for_timeout(200)
            page.keyboard.down("w")
            page.keyboard.down("ArrowUp")
            start = page.evaluate("pose()[1]")
            page.wait_for_function("v => pose()[1] > v+.1", arg=start, timeout=WALK_WAIT)
            page.keyboard.up("ArrowUp")
            start = page.evaluate("pose()[1]")
            page.wait_for_function("v => pose()[1] > v+.15", arg=start, timeout=WALK_WAIT)
            page.keyboard.up("w")
            page.wait_for_timeout(200)
            still = page.evaluate("pose()")
            page.wait_for_timeout(300)
            assert page.evaluate("pose()") == still
            for key, axis, sign in [("s", 1, -1), ("a", 0, -1), ("d", 0, 1),
                                    ("ArrowDown", 1, -1), ("ArrowLeft", 2, -1), ("ArrowRight", 2, 1)]:
                start = page.evaluate("pose()")[axis]
                page.keyboard.press(key)
                page.wait_for_function("([i,s,v]) => (pose()[i]-v)*s > .06", arg=[axis, sign, start], timeout=WALK_WAIT)
                page.wait_for_timeout(170)
        stopped = page.evaluate("pose()")
        page.wait_for_timeout(300)
        assert page.evaluate("pose()") == stopped
    finally:
        page.close()


# Counts the WebGL 2 contexts the page makes and the ones it gives back.
# Each canvas is held: one the page has let go of can be freed before its "lost" event is due, and then none comes.
GL_CONTEXTS = """(() => {
  // alive() counts the views that still hold anything: neither lost nor emptied. gone has the time of every deletion.
  // full has how many things each lost view still held at that moment: 0 when it was emptied first.
  const gl = window.__gl = { made: 0, lost: 0, full: [], held: [], gone: [], things: new Map(),
    alive: () => [...gl.things].filter(([ctx, own]) => !ctx.isContextLost() && own.size).length };
  const view = WebGL2RenderingContext.prototype;
  for (const kind of ["Texture", "Buffer", "Framebuffer", "Renderbuffer", "VertexArray", "Program", "Shader"]) {
    const make = view["create" + kind], drop = view["delete" + kind];
    view["create" + kind] = function(...how) { const thing = make.apply(this, how); if (thing) gl.things.get(this)?.add(thing); return thing; };
    view["delete" + kind] = function(thing) { if (gl.things.get(this)?.delete(thing)) gl.gone.push(performance.now()); return drop.call(this, thing); };
  }
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(kind, options) {
    const fresh = !this.__counted, ctx = get.call(this, kind, options);
    if (ctx && kind === "webgl2" && fresh) {
      this.__counted = true;
      gl.made++;
      gl.things.set(ctx, new Set());
      gl.held.push(this);
      this.addEventListener("webglcontextlost", () => { gl.lost++; gl.full.push(gl.things.get(ctx).size); });
    }
    return ctx;
  };
})()"""


@pytest.mark.parametrize("failure", ["closed mid-download", "missing mesh"])
def test_an_abandoned_or_failed_3d_start_gives_back_its_gpu_context(site, failure):
    """A walk that never starts hands back all it made on the GPU and then its emptied context, so retries cannot pile up."""
    browser, base = site
    page = browser.new_page(reduced_motion="reduce")
    held = []
    try:
        page.add_init_script(GL_CONTEXTS)
        page.add_init_script(_SAVING)
        page.route("**/rotunda.bin*", (lambda route: held.append(route)) if failure == "closed mid-download"
                   else lambda route: route.abort())
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        _into_the_hall(page)
        page.locator(".walk").click()
        page.wait_for_function("window.__gl.made === 1")
        if failure == "closed mid-download":
            while not held:
                page.wait_for_timeout(20)
            page.keyboard.press("Escape")
            expect(page.locator(".rotunda")).to_be_hidden()
        else:
            expect(page.locator(".caption")).to_contain_text("did not load")
        page.wait_for_function("window.__gl.alive() === 0 && window.__gl.gone.length > 0 && window.__gl.lost === 1")
        assert page.evaluate("window.__gl.full") == [0]  # emptied before it went
        if failure == "closed mid-download":
            page.unroute("**/rotunda.bin*")
            for route in held:
                with suppress(PlaywrightError):     # the page already cancelled it
                    route.abort()
            _into_the_hall(page)
            page.locator(".walk").click()
            expect(page.locator(".walk-view")).to_be_visible(timeout=ROOM_OPENS)
            assert page.evaluate("[window.__gl.made, window.__gl.alive(), window.__gl.lost]") == [2, 1, 1]
    finally:
        page.close()


@pytest.mark.parametrize("engine", ["chromium", "firefox", "webkit"])
@pytest.mark.parametrize("how", ["Leave", "Escape", "command"])
def test_closing_the_museum_hands_focus_back(site, engines, engine, how):
    """Focus never stays on a button inside the closed museum (Safari leaves it there by itself)."""
    _, base = site
    page = engines(engine).new_page(reduced_motion="reduce")
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        expect(page.locator(".museum-entry")).to_be_visible()
        if how == "command":
            page.locator("#command").fill("museum")
            page.locator("#command").press("Enter")
        else:
            _into_the_hall(page)
        expect(page.locator(".rotunda")).to_be_visible()
        page.locator(".plan").focus()
        if how == "Leave":
            page.locator(".leave").click()
        else:
            page.keyboard.press("Escape")
        expect(page.locator(".rotunda")).to_be_hidden()
        assert not page.evaluate("document.querySelector('.rotunda').contains(document.activeElement)")
        expect(page.locator("#command" if how == "command" else ".museum-entry")).to_be_focused()
    finally:
        page.close()


@pytest.mark.parametrize("engine", ["chromium", "firefox", "webkit"])
def test_focus_returns_when_the_page_renders_before_the_close_event(site, engines, engine):
    """The dialog's close event is queued. When a rendering update runs first, as on a busy device,
    WebKit has already moved focus from the hidden button to the body; it must still come back."""
    _, base = site
    page = engines(engine).new_page(reduced_motion="reduce")
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        _into_the_hall(page)
        expect(page.locator(".rotunda")).to_be_visible()
        page.locator(".plan").focus()
        page.evaluate("requestAnimationFrame(() => document.querySelector('.rotunda').close())")
        expect(page.locator(".rotunda")).to_be_hidden()
        expect(page.locator(".museum-entry")).to_be_focused()
    finally:
        page.close()


def test_museum_modules_load_by_their_versioned_addresses(site):
    """Every museum module and data file is requested by its content-hashed address, so a visitor
    returning just after a deploy cannot pair a new module with a cached old one."""
    browser, base = site
    page = browser.new_page(reduced_motion="reduce")
    requests = []
    page.on("request", lambda request: requests.append(request.url))
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        _into_the_hall(page)
        page.locator(".walk").click()
        expect(page.locator(".walk-view")).to_be_visible(timeout=ROOM_OPENS)
        museum = [url for url in requests if "/assets/emergence/" in url and url.split("?")[0].endswith((".js", ".bin"))]
        names = {url.split("?")[0].rsplit("/", 1)[1] for url in museum}
        assert {"scope.js", "rotunda.js", "rooms.js", "walk.js", "reef.js", "render-passes.js", "rotunda.bin"} <= names
        unstamped = [url for url in museum if not re.search(r"\?v=[0-9a-f]{10}$", url)]
        assert not unstamped, unstamped
        # One address per module: every importer names a module the same way, so it loads once.
        assert len(museum) == len(set(museum)) == len(names), museum
    finally:
        page.close()


CHAOS = [  # (engine, seed, options): seeds that, between them, catch every bug planted in .10x/reviews/museum/chaos.md
    ("chromium", 1, {}),
    ("chromium", 2, {"touch": True}),
    ("chromium", 3, {"faults": True}),
    ("webkit", 4, {}),
]


@pytest.mark.parametrize("engine,seed,options", CHAOS, ids=[f"{e}-{s}{'-' + '-'.join(o) if o else ''}" for e, s, o in CHAOS])
def test_museum_survives_a_seeded_chaos_run(site, engines, engine, seed, options):
    """Random visitor input, faults, context loss, resizes and hidden tabs never break the museum's
    invariants (tests/browser/museum_chaos.py). A failure names its seed and last actions to replay."""
    from museum_chaos import MuseumChaos
    _, base = site
    touch = options.get("touch", False)
    # Keep the desktop viewport affordable on software renderers. The soak
    # (tests/browser/museum_soak.py) covers 1280 px on the GPU.
    context = engines(engine).new_context(viewport={"width": 375, "height": 760} if touch else {"width": 1024, "height": 640},
                                          has_touch=touch, is_mobile=touch, reduced_motion="reduce")
    try:
        result = MuseumChaos(context.new_page(), base, seed, touch=touch, faults=options.get("faults", False)).run(100)
        assert result["frames_checked"] > 20, "the run must spend time walking, or it proves little"
    finally:
        context.close()


def test_the_random_visitor_puts_a_late_book_away_before_waiting_for_a_room(site, monkeypatch):
    """A room waits for as long as a book is open. On a slow network the guest book can open while a room is on its way,
    and the run then has to put it away as a visitor would, or it waits for ever."""
    import museum_chaos
    monkeypatch.setattr(museum_chaos, "ROOM_OPENS", 20000)
    browser, base = site
    page = browser.new_page(viewport={"width": 1024, "height": 640}, reduced_motion="reduce")
    page.add_init_script(_SAVING)   # else the entrance asks for the room's files by itself
    # The room's files come once the book is open, so the book is always first.
    room = []
    page.route("**/walk.js*", lambda route: room.append(route))
    try:
        visitor = museum_chaos.MuseumChaos(page, base, 3)
        visitor.install()
        visitor.start()
        _into_the_hall(page)
        with page.expect_request("**/walk.js*"):
            page.evaluate("""() => { const press = name => document.querySelector('.rotunda '+name).click(); press('.guest-book'); press('.garden'); }""")
        expect(page.locator("dialog.book")).to_have_attribute("open", "", timeout=ROOM_OPENS)
        assert page.locator(".rotunda .walk").text_content() == "Loading…"
        room.pop().continue_()
        visitor.settle()
        expect(page.locator(".rotunda")).to_have_attribute("data-space", "7")
    finally:
        page.close()


@pytest.mark.parametrize("beneath", [False, True], ids=["alone", "over-a-case-study"])
def test_the_random_visitor_puts_away_a_book_that_opens_while_it_waits_for_a_room(site, monkeypatch, beneath):
    """The book can also open after the run has looked for one and begun to wait, so the run has to go on looking. And it
    can open over a case study before the run first looks, so the run has to put both away."""
    import museum_chaos
    monkeypatch.setattr(museum_chaos, "ROOM_OPENS", 20000)
    browser, base = site
    page = browser.new_page(viewport={"width": 1024, "height": 640}, reduced_motion="reduce")
    page.add_init_script(_SAVING)   # else the entrance asks for the room's files by itself
    book, room, said = [], [], []
    # The book's files come a while after the run has begun to wait, and the room's only once the book is open.
    page.route("**/guestbook.js*", lambda route: book.append(route))
    page.route("**/walk.js*", lambda route: room.append(route))

    def release(message):
        if message.text in ("the run is waiting", "the book is open"):
            said.append(message.text)
            (book if message.text == "the run is waiting" else room).pop().continue_()
    page.on("console", release)
    try:
        visitor = museum_chaos.MuseumChaos(page, base, 3)
        visitor.install()
        visitor.start()
        _into_the_hall(page)
        with page.expect_request("**/guestbook.js*"), page.expect_request("**/walk.js*"):
            page.evaluate("""() => { const press = name => document.querySelector('.rotunda '+name).click(); press('.guest-book'); press('.garden'); }""")
        if beneath:
            page.locator(".rotunda .observe").click()
            expect(page.locator("dialog.reader[open]")).to_have_count(1)
        assert page.locator(".rotunda .walk").text_content() == "Loading…"
        expect(page.locator("dialog.book[open]")).to_have_count(0)
        page.evaluate("""() => { setTimeout(() => console.log('the run is waiting'),1500);
            const look = new MutationObserver(() => { if (document.querySelector('dialog.book[open]')) { look.disconnect(); console.log('the book is open'); } });
            look.observe(document,{ subtree:true, childList:true, attributeFilter:['open'] }); }""")
        if beneath:
            expect(page.locator("dialog.book[open]")).to_have_count(1)
            expect(page.locator("dialog.reader[open]")).to_have_count(1)
        visitor.settle()
        assert said == ["the run is waiting", "the book is open"]
        expect(page.locator(".rotunda")).to_have_attribute("data-space", "7")
    finally:
        page.close()


def test_the_soak_does_not_pass_where_nothing_was_drawn_in_3d(site):
    """The soak tool (tests/browser/museum_soak.py), run as its own command in a browser without WebGL 2, sees only the
    guide. That is reported as a failure, not as a clean run."""
    blind = """import runpy, sys
from playwright.sync_api import Browser
opened = Browser.new_context
def new_context(self, **options):
    context = opened(self, **options)
    context.add_init_script("const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(kind, ...rest) { return kind === 'webgl2' ? null : get.call(this, kind, ...rest); };")
    return context
Browser.new_context = new_context
del sys.argv[0]
runpy.run_path(sys.argv[0], run_name="__main__")"""
    run = subprocess.run([sys.executable, "-c", blind, str(ROOT / "tests/browser/museum_soak.py"), "--swiftshader", "--seeds", "1", "--steps", "8"],
                         capture_output=True, text=True, timeout=180)
    assert run.returncode == 1 and run.stdout, run.stderr
    result = json.loads(run.stdout.splitlines()[0])
    assert result["ok"] is False and result["frames_checked"] == 0 and result["why"] == "no 3D frame was drawn"


@pytest.mark.parametrize("away", ["blur", "hidden"])
def test_a_key_let_go_elsewhere_does_not_keep_walking(site, away):
    """A key released while the window is blurred or the tab hidden never reaches the page; the walk must
    still stop instead of carrying the visitor on when they come back."""
    from museum_chaos import INSTRUMENT
    browser, base = site
    page = browser.new_page(viewport={"width": 1024, "height": 640}, reduced_motion="reduce")
    try:
        page.add_init_script(INSTRUMENT)
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        _into_the_hall(page)
        page.locator(".walk").click()
        expect(page.locator(".walk-view")).to_be_visible(timeout=ROOM_OPENS)
        page.keyboard.down("w")
        page.wait_for_function("window.__chaos.eyes.length > 3 && window.__chaos.eyes.at(-1)[3] > .3")
        leave = "window.dispatchEvent(new Event('blur'))" if away == "blur" else "window.__chaos.hide(true)"
        back = "window.dispatchEvent(new Event('focus'))" if away == "blur" else "window.__chaos.hide(false)"
        page.evaluate(f"() => {{ {leave}; window.__swallow = e => e.stopImmediatePropagation();"
                      " window.addEventListener('keyup', window.__swallow, true); }")
        page.keyboard.up("w")
        page.evaluate(f"() => {{ window.removeEventListener('keyup', window.__swallow, true); {back}; }}")
        # A stuck key shows on the next input, which restarts the walk: tap another key and let go.
        page.keyboard.press("d", delay=50)
        page.wait_for_timeout(300)
        rest = page.evaluate("window.__chaos.eyes.at(-1).slice(2, 4)")
        page.wait_for_timeout(600)
        assert page.evaluate("window.__chaos.eyes.at(-1).slice(2, 4)") == rest
    finally:
        page.close()


@pytest.mark.parametrize("order", ["before the close event", "after the close event"])
def test_leaving_and_reopening_at_once_keeps_the_museum_open(site, order):
    """Leaving goes Back one history step, asynchronously. Reopening before that Back lands must keep the
    new visit open, and Back must still close it afterwards."""
    browser, base = site
    page = browser.new_page(reduced_motion="reduce")
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        dialog = page.locator(".rotunda")
        for _ in range(3):
            _into_the_hall(page)
            expect(dialog).to_be_visible()
            if order == "before the close event":
                page.evaluate("""() => { document.querySelector('.rotunda .leave').click();
                                         document.querySelector('.museum-entry').click(); }""")
            else:   # after the page's own close handler has asked to go Back
                page.evaluate("""() => {
                  const d = document.querySelector('.rotunda');
                  d.addEventListener('close', () => document.querySelector('.museum-entry').click(), { once: true });
                  d.querySelector('.leave').click();
                }""")
            page.wait_for_timeout(500)
            assert page.evaluate("document.querySelector('.rotunda').open"), "the reopened museum closed itself"
            page.keyboard.press("Escape")
            expect(dialog).to_be_hidden()
            page.wait_for_timeout(200)
        # Back from the page now leaves the museum's history entries behind: none are left over.
        assert page.evaluate("history.state") is None
        _into_the_hall(page)
        page.go_back()
        expect(dialog).to_be_hidden()
        expect(page).to_have_url(re.compile(r"emergence\.html$"))
    finally:
        page.close()


def test_a_visitor_back_before_the_close_event_starts_at_the_entrance(site):
    """Leaving on foot and coming back in one task: the new visit puts the last one's walk away itself, for the close
    event finds the museum open and leaves it alone."""
    browser, base = site
    page = browser.new_page(viewport={"width": 640, "height": 420}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        for _ in range(2):
            dialog.locator(".walk").press("Enter")
            expect(page.locator(".rotunda.walking .walk-view")).to_be_visible(timeout=ROOM_OPENS)
            page.evaluate("""() => { document.querySelector('.rotunda').close();
                                     document.querySelector('.museum-entry').click(); }""")
            page.wait_for_timeout(500)
            expect(dialog).to_be_visible()
            expect(dialog).to_have_class(re.compile(r"\boutside\b"))
            expect(dialog.locator("strong")).to_have_text("Museum of Emergence")
            _through_the_doors(page)
            expect(dialog).not_to_have_class(re.compile("walking"))
            expect(dialog.locator(".walk-view")).to_be_hidden()
            page.wait_for_function("document.querySelector('.rotunda canvas:not(.walk-view)').width > 1", timeout=ROOM_OPENS)
            assert page.evaluate("document.querySelector('.rotunda').contains(document.activeElement)")
    finally:
        page.close()


def test_a_late_close_event_leaves_the_next_visit_alone(site):
    """The browser sends the close event a task after the museum closes. One that arrives after the visitor is back
    must not end their walk, wipe the view or start the minute after which everything is given back."""
    browser, base = site
    page = browser.new_page(viewport={"width": 640, "height": 420}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        late = "() => document.querySelector('.rotunda').dispatchEvent(new Event('close'))"
        size = "document.querySelector('.rotunda canvas:not(.walk-view)').width"
        assert page.evaluate(size) > 1
        page.evaluate(late)
        assert page.evaluate(size) > 1, "the view was wiped"
        dialog.locator(".walk").click()
        expect(page.locator(".rotunda.walking .walk-view")).to_be_visible(timeout=ROOM_OPENS)
        page.evaluate(late)
        expect(dialog).to_have_class(re.compile("walking"))
        # A real close still ends the walk and gives the picture's memory back.
        page.keyboard.press("Escape")
        expect(dialog).to_be_hidden()
        page.wait_for_function(size + " === 1")
        assert "walking" not in dialog.get_attribute("class")
        expect(page.locator(".museum-entry")).to_be_focused()
    finally:
        page.close()


def test_forward_goes_back_into_the_museum_and_adds_no_history(site):
    """Back closes the museum and Forward opens it again on the same history entry. However often a visitor comes and
    goes, one Back closes it and the next leaves the page. A page reloaded inside the museum's entry uses it too."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    try:
        page.goto(base + "about.html")
        dialog = _open_museum(page, base)
        length = page.evaluate("history.length")
        page.go_back()
        expect(dialog).to_be_hidden()
        page.go_forward()
        expect(dialog).to_be_visible()
        page.keyboard.press("Escape")
        expect(dialog).to_be_hidden()
        page.wait_for_function("history.state === null")
        page.go_forward()
        expect(dialog).to_be_visible()
        assert page.evaluate("history.length") == length
        page.reload()
        assert page.evaluate("history.state.museum")
        page.locator(".login").click()
        _into_the_hall(page)
        expect(dialog).to_be_visible()
        assert page.evaluate("history.length") == length
        page.keyboard.press("Escape")
        expect(dialog).to_be_hidden()
        page.wait_for_function("history.state === null")
        # Back from a link on a page reloaded inside the museum comes to that entry again, and that is not a way in.
        _into_the_hall(page)
        page.reload()
        page.locator(".login").click()
        page.evaluate("location.hash = 'quarto-document-content'")
        page.go_back()
        page.wait_for_function("history.state?.museum")
        page.wait_for_timeout(300)
        expect(dialog).to_be_hidden()
        _into_the_hall(page)
        expect(dialog).to_be_visible()
        page.keyboard.press("Escape")
        expect(dialog).to_be_hidden()
        page.wait_for_function("history.state === null")
        # Logged out there is no museum to go forward into.
        page.locator(".scope-exit").click()
        expect(page.locator(".login")).to_be_visible()
        page.go_forward()
        page.wait_for_timeout(300)
        expect(dialog).to_be_hidden()
        # Nor does the entry of the session before the logout open it after the next login.
        page.locator(".login").click()
        page.evaluate("location.hash = 'quarto-document-content'")
        page.go_back()
        page.wait_for_function("history.state?.museum")
        page.wait_for_timeout(300)
        expect(dialog).to_be_hidden()
        page.go_back()
        page.go_back()
        expect(page).to_have_url(re.compile(r"about\.html$"))
    finally:
        page.close()


CONTROL_FAULTS = """d => {
  const seen = [...d.querySelectorAll('button,a,select')].filter(e => e.checkVisibility()).map(e => [e.className || e.textContent, e.getBoundingClientRect()]);
  const faults = [];
  seen.forEach(([name, a], i) => {
    if (a.left < 0 || a.top < 0 || a.right > innerWidth + .5 || a.bottom > innerHeight + .5) faults.push('off screen: ' + name);
    if (a.width < 43.5 || a.height < 43.5) faults.push('small: ' + name);
    for (const [other, b] of seen.slice(i + 1))
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1)
        faults.push('overlap: ' + name + ' and ' + other);
  });
  for (const e of d.querySelectorAll('.tools > *,.gallery-nav > *,.steering > *'))
    if (e.checkVisibility() && e.scrollWidth > e.clientWidth + 1) faults.push('clipped: ' + e.className);
  return faults;
}"""


@pytest.mark.parametrize("width,height", [(320, 640), (375, 812), (667, 375), (844, 390), (820, 1180), (1280, 800)])
def test_the_steering_is_one_instrument_in_every_room(site, width, height):
    """The arrows and Look up stand in one outline without gaps, on one line, and in the same place whatever a room shows beside
    them: with the clock running, and next to a seat."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
    page.add_init_script(_UNDRAWN)
    try:
        dialog = _open_museum(page, base)
        for space in _SPACES:
            dialog.evaluate("(d, room) => d.dispatchEvent(new CustomEvent('through', { detail: room }))", space)
            expect(dialog).to_have_attribute("data-space", str(space), timeout=ROOM_OPENS)
            expect(dialog.locator(".walk")).to_be_enabled(timeout=ROOM_OPENS)
            place = dialog.locator(".steering").bounding_box()
            if space >= 0:
                # Some of a room's buttons wait for its clock.
                dialog.locator(".pause-reef").dispatch_event("click")
                if dialog.locator(".pause-reef").inner_text() == "Play":
                    place = dialog.locator(".steering").bounding_box()
                    dialog.locator(".pause-reef").dispatch_event("click")
            # Beside a seat there is one button more. It is shown and measured in one go, before the room can take it back.
            beside = dialog.evaluate("""d => { const b = d.querySelector('.rest'), s = d.querySelector('.steering'), was = [b.hidden, b.textContent];
              b.hidden = false; b.textContent = 'Stand up';
              const r = s.getBoundingClientRect(), e = b.getBoundingClientRect(), wide = b.scrollWidth <= b.clientWidth + 1;
              const rows = [...d.querySelectorAll('.gallery-nav > :not(.steering)')].filter(o => o.checkVisibility()).map(o => o.getBoundingClientRect());
              [b.hidden, b.textContent] = was; return { x: r.x, y: r.y, width: r.width, height: r.height, whole: wide && e.left >= 0 && e.right <= innerWidth,
                tallest: Math.max(...rows.map(o => o.height)), rows: new Set(rows.map(o => Math.round(o.top))).size }; }""") if space in (6, 9, 10, 11, 12) else None
            assert dialog.locator(".steering").bounding_box() == pytest.approx(place, abs=.6), (space, "the steering moves")
            if beside:
                assert beside.pop("whole"), (space, "the seat's button is cut")
                assert beside.pop("tallest") < 47, (space, "a word is broken to fit")
                assert beside.pop("rows") == 1 or width > 700, (space, "a row more for the seat")
                assert beside == pytest.approx(place, abs=.6), (space, "the steering moves for a seat")
            steering = dialog.get_by_role("group", name="Movement")
            expect(steering.get_by_role("button")).to_have_count(5)
            keys, outline, others = dialog.evaluate("""d => { const box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, bar = d.querySelector('.steering');
              return [[...bar.children].map(box), box(bar), [...d.querySelectorAll('.gallery-nav > *')].filter(e => e !== bar && e.checkVisibility()).map(box)]; }""")
            assert all(abs(a[2] - b[0]) < .1 and abs(a[1] - b[1]) < .1 and abs(a[3] - b[3]) < .1 for a, b in itertools.pairwise(keys)), (space, keys)
            assert outline[3] - outline[1] < 48.5, (space, "a label breaks into two lines and makes it taller", outline)
            # On a phone and a tablet it has a row to itself, below everything the room offers.
            assert width > 600 and width != 820 or all(other[3] <= outline[1] for other in others), (space, outline, others)
            small = dialog.evaluate("d => [...d.querySelectorAll('.gallery-nav button, .gallery-nav a')].filter(b => b.checkVisibility() && b.textContent.trim() && parseFloat(getComputedStyle(b).fontSize) < 14).map(b => b.textContent)")
            assert not small, (space, "words under 14 px", small)
            # Its own buttons share one row there, so the view stays open.
            assert width > 600 or len({round(other[1]) for other in others}) < 2, (space, others)
            assert dialog.evaluate(CONTROL_FAULTS) == [], space
    finally:
        page.close()


def _look_round_for(page, button):
    """Turn on the spot, a little at a time, until what one stands before offers a button."""
    for _ in range(60):
        if button.is_visible():
            return
        page.keyboard.press("ArrowLeft", delay=90)
        page.wait_for_timeout(60)
    raise AssertionError("turned right round, and nothing offers it")


@pytest.mark.parametrize("width,height", [(320, 640), (375, 812), (568, 320), (640, 360), (812, 375), (1280, 800)])
def test_museum_controls_fit_every_screen(site, width, height):
    """The hall, a close-up, the garden with its two extra buttons and the aquarium keep every control on
    screen, thumb-sized, unclipped and clear of its neighbours."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        assert dialog.evaluate(CONTROL_FAULTS) == []
        page.keyboard.press("ArrowRight")
        page.keyboard.press("ArrowUp")
        expect(dialog.locator("a")).to_be_visible()
        assert dialog.evaluate(CONTROL_FAULTS) == []
        for room, space in ((".below", "13"), (".upstairs", "10"), (".garden", "7"), (".aquarium", "6"), (".waves", "9")):
            expect(dialog.locator(room)).to_be_enabled(timeout=ROOM_OPENS)
            dialog.locator(room).click()
            expect(dialog).to_have_attribute("data-space", space, timeout=ROOM_OPENS)
            page.mouse.move(width / 2, height / 2)
            assert dialog.evaluate(CONTROL_FAULTS) == [], room
            if room == ".below":
                # Before the lift there, and back in the hall, where two buttons stand side by side.
                _look_round_for(page, dialog.locator(".enter-room"))
                assert dialog.evaluate(CONTROL_FAULTS) == [], "before the lift"
                dialog.locator(".enter-room").click()
                expect(dialog).to_have_attribute("data-space", "-1", timeout=ROOM_OPENS)
                _look_round_for(page, dialog.locator(".descend"))
                assert dialog.evaluate(CONTROL_FAULTS) == [], "before the lift in the hall"
            if room == ".upstairs":
                for beyond, called in ((11, "planetarium"), (12, "hall of mirrors")):
                    dialog.evaluate("(d, room) => d.dispatchEvent(new CustomEvent('through', { detail: room }))", beyond)
                    expect(dialog).to_have_attribute("data-space", str(beyond), timeout=ROOM_OPENS)
                    assert dialog.evaluate(CONTROL_FAULTS) == [], called
                    if beyond == 12:
                        # With the longest words, and beside a bench, which asks for one button more.
                        for button in (".sail", ".begin"):
                            dialog.locator(button).click()
                            dialog.locator(".rest").evaluate("(b, on) => { b.hidden = !on; b.textContent = 'Sit down'; }", button == ".begin")
                            page.mouse.move(width / 2, height / 2)
                            assert dialog.evaluate(CONTROL_FAULTS) == [], called + button
                    dialog.locator(".walk").click()
                    expect(dialog).to_have_attribute("data-space", "10")
        # The wave room's computer keeps everything on its glass, with room left to read.
        dialog.locator(".begin").click()
        computer = page.locator(".terminal")
        expect(computer).to_be_visible(timeout=20000)
        assert computer.evaluate(CONTROL_FAULTS) == []
        assert computer.evaluate("""c => { const glass = c.getBoundingClientRect(), screen = c.querySelector('.terminal-screen');
          return [...c.querySelectorAll('.terminal-bar *')].every(e => !e.checkVisibility() || e.getBoundingClientRect().right <= glass.right) && screen.clientHeight > innerHeight * .4; }""")
        page.keyboard.press("Escape")
        expect(computer).to_be_hidden()
        # A study room, with its exhibit's button. The controls fade while nobody moves, and a busy computer can take that
        # long to put the old one away: move first, as a visitor would.
        page.mouse.move(width / 2, height / 2 + 9)
        page.mouse.move(width / 2, height / 2)
        dialog.locator(".walk").click()
        dialog.locator(".enter-room").click()
        expect(dialog).to_have_attribute("data-space", "1", timeout=ROOM_OPENS)
        page.mouse.move(width / 2, height / 2)
        dialog.locator(".pause-reef").click()
        expect(dialog.locator(".begin")).to_be_visible()
        assert dialog.evaluate(CONTROL_FAULTS) == [], "study room"
    finally:
        page.close()


def test_the_page_says_a_visitor_sits_before_the_seat_is_drawn(site):
    """Asked for less motion, sitting down is one step. The first picture from the seat already counts as seated, and the
    first from the floor again does not."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1024, "height": 640}, reduced_motion="reduce")
    page.add_init_script(_UNDRAWN.replace("return one.call(this, at, v);", """if (at && ours(this) && name.get(at) === 'stature')
      (window.told ??= []).push([v < 1.8, document.querySelector('.rotunda').classList.contains('seated')]); return one.call(this, at, v);"""))
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 6)
        rest = dialog.locator(".rest")
        for word in ("Sit down", "Stand up"):
            expect(rest).to_have_text(word)
            page.evaluate("() => { window.told = []; }")
            rest.click()
            page.wait_for_function("told.length")
            low = word == "Sit down"
            assert set(map(tuple, page.evaluate("told"))) == {(low, low)}, word
    finally:
        page.close()


# The share of a picture's upper part that is gold, and the share that is bright and has hardly any colour.
_METALS = """async picture => {
  const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + picture)).blob());
  const page = new OffscreenCanvas(image.width, image.height).getContext('2d');
  page.drawImage(image, 0, 0);
  const { data } = page.getImageData(0, 0, image.width, Math.round(image.height * .55));
  let gold = 0, silver = 0;
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = data.subarray(i, i + 3), most = Math.max(r, g, b), least = Math.min(r, g, b);
    if (r > 70 && r > b * 1.3 && g > b) gold++;
    if (least > 105 && most - least < 45) silver++;
  }
  return [gold, silver].map(count => 400 * count / data.length);
}"""

# How bright the two metal lines along the tunnel's floor are, from 0 to 255, in a picture taken from the middle of the
# tunnel while looking level. They lie .64 of a visitor's eye height to either side, which is where they are looked for.
_FLOOR_LINES = """async picture => {
  const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + picture)).blob());
  const { width, height } = image, page = new OffscreenCanvas(width, height).getContext('2d');
  page.drawImage(image, 0, 0);
  const found = [];
  for (let row = Math.round(height * .76); row < height * .85; row++) {
    for (const side of [-1, 1]) {
      const { data } = page.getImageData(Math.round(width / 2 + side * (row - height / 2) * .64) - 2, row, 5, 1);
      found.push(Math.max(...[0, 4, 8, 12, 16].map(i => Math.min(data[i], data[i + 1], data[i + 2]))));
    }
  }
  return found.sort((a, b) => a - b)[found.length >> 1];
}"""


@pytest.mark.parametrize("width,height", [(375, 812), (1280, 800)])
def test_the_aquarium_s_dome_has_a_crystal_chandelier_and_a_frame_that_does_not_shine(site, width, height):
    """Looking up in the dome, a visitor sees the water and the chandelier. The frame used to be polished gold, the
    warmest and brightest thing in a blue room, and an orange lamp hung where the chandelier is now."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 6)
        _walk_pose(page)
        photograph = lambda: base64.b64encode(dialog.locator(".walk-view").screenshot()).decode()
        _walk_to(page, 0, -4.4)
        _walk_to(page, 0, 1.5)
        dialog.locator(".hud").click()
        page.wait_for_timeout(1200)
        # Two pale lines ran along the tunnel's floor beside its lit edges. They are the frame's dark steel: seen, but not bright.
        lines = page.evaluate(_FLOOR_LINES, photograph())
        assert 30 < lines < 110, f"the lines along the tunnel's floor are {lines} of 255 bright"
        _walk_to(page, 0, 5.2)
        # Pull the picture down to look up.
        page.mouse.move(width / 2, height * .4)
        page.mouse.down()
        page.mouse.move(width / 2, height * .4 + 90, steps=4)
        page.wait_for_timeout(90)
        page.mouse.up()
        page.wait_for_timeout(1200)
        gold, silver = page.evaluate(_METALS, photograph())
        assert gold < .5, f"{gold:.2f}% of the view overhead is gold"
        assert silver > .8, f"only {silver:.2f}% of the view overhead is silver and crystal"
        assert not errors, errors
    finally:
        page.close()


@pytest.mark.parametrize("motion", ["no-preference", "reduce"])
def test_a_visitor_sits_down_in_the_aquarium_and_gets_up_again(site, motion):
    """By the great window and in the dome, a button offers the nearest seat. The visitor's eyes come down to it, they
    can look round but not slide off, and a step or the same button puts them back on the floor where they stood."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion=motion)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_UNDRAWN.replace(
        "return one.call(this, at, v);", "if (at && ours(this) && name.get(at) === 'stature') window.stature = v; return one.call(this, at, v);"))
    where = lambda: [round(v, 2) for v in page.evaluate("[...pose().slice(0, 2), stature]")]
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 6)
        page.wait_for_function("pose()[1] > -5.4")
        # From the door the seats are in plain view, so the offer is there without looking for it.
        rest = dialog.locator(".rest")
        expect(rest).to_have_text("Sit down")
        # The upper row from the door's side, the lower one from the window's, and the bench inside the dome.
        for spot, eyes, seat in (((3, -3.6), 1.59, (2.26, 5.0, -3.06, -2.5)), ((3, -1.3), 1.17, (2.26, 5.0, -2.5, -1.94)), ((1.6, 8), 1.17, (2.2, 2.75, 7, 9))):
            if spot[1] > -2:
                _walk_to(page, 0, -4.4)
                _walk_to(page, 0, -1.3)
            if spot[1] > 0:
                _walk_to(page, 0, 2.5)
                expect(rest).to_be_hidden()
            _walk_to(page, *spot, near=.6)
            expect(rest).to_have_text("Sit down")
            stood = where()
            rest.click()
            expect(rest).to_have_text("Stand up")
            page.wait_for_function("eyes => Math.abs(stature - eyes) < .001", arg=eyes)
            page.wait_for_timeout(200)
            x, y, _ = where()
            left, right, south, north = seat
            assert left <= x <= right and south <= y <= north, (x, y)
            assert dialog.evaluate(CONTROL_FAULTS) == []
            heading = page.evaluate("pose()[2]")
            page.keyboard.down("ArrowRight")
            page.wait_for_function("was => Math.abs(pose()[2] - was) > .1", arg=heading)
            page.keyboard.up("ArrowRight")
            page.wait_for_timeout(200)
            assert where() == [x, y, eyes], "turning the head moved the visitor off the seat"
            heading = page.evaluate("pose()[2]")
            page.wait_for_timeout(300)
            assert abs(page.evaluate("pose()[2]") - heading) < .01, "the view went back to the glass after the visitor turned away"
            if spot[1] > 0:
                page.keyboard.press("w")
            else:
                rest.click()
            page.wait_for_function("stature === 1.8")
            expect(rest).not_to_have_text("Stand up")
            page.wait_for_timeout(200)
            assert math.dist(where()[:2], stood[:2]) < .4, (where(), stood)
        assert not errors, errors
    finally:
        page.close()


def test_a_visitor_who_sits_back_down_on_the_way_up_still_gets_up_on_to_the_floor(site):
    """A tap on the row in front while getting up sits the visitor down again. The place they stand up to stays the one
    on the floor they first sat down from, not the point over the seats where the tap caught them."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="no-preference")
    page.add_init_script(_UNDRAWN.replace(
        "return one.call(this, at, v);", "if (at && ours(this) && name.get(at) === 'stature') window.stature = v; return one.call(this, at, v);"))
    where = lambda: page.evaluate("[...pose().slice(0, 2), stature]")
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 6)
        page.wait_for_function("pose()[1] > -5.4")
        _walk_to(page, 3, -3.7, near=.6)
        stood = where()
        rest = dialog.locator(".rest")
        rest.click()
        page.wait_for_function("Math.abs(stature - 1.59) < .001")
        page.keyboard.down("PageDown")
        page.wait_for_timeout(900)
        page.keyboard.up("PageDown")
        rest.click()
        page.wait_for_function("stature > 1.62", polling="raf")
        page.mouse.click(187, 420)
        expect(rest).to_have_text("Stand up")
        page.wait_for_function("Math.abs(stature - 1.59) < .001 || Math.abs(stature - 1.17) < .001")
        page.wait_for_timeout(1200)
        rest.click()
        page.wait_for_function("stature === 1.8")
        assert math.dist(where()[:2], stood[:2]) < .05, (where(), stood)
    finally:
        page.close()


def test_the_ways_out_that_stay_on_a_phone_stand_in_one_row(site):
    """When the bar of the aquarium or the garden fades on a phone, the ways to another space stay. They are the bar's whole first row, side by side,
    and not pieces left where the bar had been."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce", has_touch=True, is_mobile=True)
    page.add_init_script(_UNDRAWN)
    rows = """d => { const all = [...d.querySelectorAll('.tools > *')].filter(e => e.checkVisibility()), bar = d.querySelector('.tools').getBoundingClientRect();
      const stay = all.filter(e => e.matches('.aquarium, .garden, .waves, .walk')).map(e => e.getBoundingClientRect());
      return { count: stay.length, tops: new Set(stay.map(r => r.top)).size, first: Math.min(...all.map(e => e.getBoundingClientRect().top)) === stay[0].top,
        gaps: stay.slice(1).map((r, i) => Math.round(r.left - stay[i].right)), wide: stay.at(-1).right - stay[0].left > bar.width - 4,
        away: all.filter(e => !e.matches('.aquarium, .garden, .waves, .walk')).map(e => getComputedStyle(e).opacity) }; }"""
    try:
        dialog = _open_museum(page, base)
        for space in (10, 6, 7, 9):
            _enter(page, dialog, space)
            expect(dialog).to_have_class(re.compile(r"\bobserving\b"), timeout=12000)
            page.wait_for_function("getComputedStyle(document.querySelector('.tools .sound')).opacity === '0'")
            seen = dialog.evaluate(rows)
            assert seen == {"count": 3, "tops": 1, "first": True, "gaps": [0, 0], "wide": True, "away": ["0"] * 3}, (space, seen)
        # The steering arrows are drawn, not letters of whichever font the phone has.
        assert dialog.evaluate("d => [...d.querySelectorAll('[data-walk]')].map(b => [b.textContent.trim(), b.querySelector('svg path').getTotalLength() > 20])") == [["", True]] * 4
    finally:
        page.close()


def test_the_museum_controls_can_be_put_away(site):
    """One button, and the H key, clear the picture of everything else and bring it back from the same place. Walking
    still works meanwhile, and leaving the museum brings the controls back for the next visit."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
    page.add_init_script(_UNDRAWN)
    shown = """d => [...d.querySelectorAll('button,a,select,.placard,.compass')].filter(e => e.checkVisibility({ visibilityProperty: true }))
      .map(e => e.className || e.getAttribute('aria-label'))"""
    try:
        dialog = _open_museum(page, base)
        hud = dialog.locator(".hud")
        for space in (None, 7):
            if space:
                _enter(page, dialog, space)
            before, place = dialog.evaluate(shown), hud.bounding_box()
            assert len(before) > 6
            expect(hud).to_have_accessible_name("Hide the controls")
            hud.click()
            expect(hud).to_have_accessible_name("Show the controls")
            assert dialog.evaluate(shown) == ["hud"]
            assert hud.bounding_box() == place and place["width"] >= 44
            if space:
                was = page.evaluate("pose()")
                page.keyboard.down("w")
                page.wait_for_function("was => pose()[1] - was[1] > .3", arg=was)
                page.keyboard.up("w")
            page.keyboard.press("h")
            assert dialog.evaluate(shown) == before
        page.keyboard.press("h")
        page.keyboard.press("Escape")
        _into_the_hall(page)
        expect(dialog.locator(".leave")).to_be_visible()
        expect(hud).to_have_accessible_name("Hide the controls")
    finally:
        page.close()


def test_museum_gives_everything_back(site):
    """A lost graphics context leaves one compass behind, not one per loss; closing the museum shrinks
    the 3D buffer at once; and a minute later the context, its canvas and the decoder are all gone."""
    browser, base = site
    page = browser.new_page(viewport={"width": 800, "height": 600}, reduced_motion="reduce")
    page.add_init_script("""window.workers = 0; const W = Worker;
      window.Worker = class extends W { constructor(...a) { super(...a); workers++; } terminate() { workers--; super.terminate(); } };""")
    page.add_init_script(GL_CONTEXTS)
    try:
        page.clock.install()
        dialog = _open_museum(page, base)
        for loss in range(3):
            expect(dialog.locator(".aquarium")).to_be_enabled(timeout=ROOM_OPENS)
            dialog.locator(".aquarium").click()
            expect(dialog).to_have_attribute("data-space", "6", timeout=ROOM_OPENS)
            assert page.evaluate("[document.querySelectorAll('.compass').length, document.querySelectorAll('.walk-view').length]") == [1, 1]
            if loss < 2:
                page.evaluate("document.querySelector('.walk-view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
                expect(dialog).not_to_have_attribute("data-space", "6", timeout=5000)
        page.mouse.move(400, 300)
        dialog.locator(".leave").click()
        expect(dialog).to_be_hidden()
        # The browser sends the dialog's close event a moment after hiding it.
        page.wait_for_function("(c => c.width === 1 && c.height === 1)(document.querySelector('.walk-view'))", timeout=5000)
        page.wait_for_timeout(200)
        assert page.evaluate("(c => [c.width, c.height])(document.querySelector('.walk-view'))") == [1, 1]
        page.clock.run_for(61000)
        assert page.evaluate("[document.querySelectorAll('.walk-view').length, document.querySelectorAll('.compass').length, workers]") == [0, 0, 0]
        # Two contexts were taken away above, still full. The last one went only once it was empty.
        page.wait_for_function("__gl.lost === 3", timeout=5000)
        assert page.evaluate("[__gl.made, __gl.full.length, __gl.full[2], __gl.alive()]") == [3, 3, 0, 0]
        # And it all comes back.
        _into_the_hall(page)
        expect(dialog.locator(".aquarium")).to_be_enabled(timeout=ROOM_OPENS)
        dialog.locator(".aquarium").click()
        expect(dialog).to_have_attribute("data-space", "6", timeout=ROOM_OPENS)
    finally:
        page.close()


@pytest.mark.parametrize("engine", ["chromium", "webkit"])
def test_leaving_the_museum_never_shocks_the_graphics_driver(site, engines, engine):
    """A minute after a guest left, the 3D view went in one instant by a forced context loss, and a phone restarted at that
    moment. Now it is deleted a few objects a frame, and only the emptied context is given up."""
    _, base = site
    page = engines(engine).new_page(viewport={"width": 393, "height": 760}, reduced_motion="reduce")
    page.add_init_script(_SAVING)
    page.add_init_script(GL_CONTEXTS)
    try:
        page.clock.install()
        dialog = _open_museum(page, base)
        dialog.locator(".walk").click()
        expect(page.locator(".rotunda.walking .walk-view")).to_be_visible(timeout=ROOM_OPENS)
        dialog.locator(".leave").click()
        expect(dialog).to_be_hidden()
        page.wait_for_function("document.querySelector('.walk-view').width === 1", timeout=5000)
        # For a minute it waits for the visitor to come back.
        page.clock.run_for(55000)
        held = page.evaluate("[...__gl.things.values()][0].size")
        assert held > 50 and page.evaluate("__gl.alive()") == 1
        page.evaluate("__gl.gone.length = 0")
        page.clock.run_for(10000)
        page.wait_for_function("__gl.lost === 1", timeout=5000)
        after = page.evaluate("""() => { const frames = {}; for (const t of __gl.gone) frames[t] = (frames[t] || 0) + 1;
            return { alive: __gl.alive(), full: __gl.full, gone: __gl.gone.length, most: Math.max(0, ...Object.values(frames)) }; }""")
        assert after["alive"] == 0 and after["full"] == [0] and after["gone"] == held, (held, after)
        assert after["most"] <= 4, after
        # The museum's buttons outlive the view. One that still answered to it would keep all of it in memory.
        assert page.evaluate("""() => [...document.querySelectorAll('.pause-reef, .feed, .begin, .sail, .gaze, .rest, .species, [data-walk]')]
            .filter(b => ['onclick', 'onpointerdown', 'onpointermove', 'onpointerup', 'onpointercancel', 'onlostpointercapture'].some(on => b[on]))
            .map(b => b.className || b.dataset.walk)""") == []
    finally:
        page.close()


def test_a_view_that_is_filled_again_as_it_empties_is_emptied_again_before_it_goes(site):
    """A room still downloading when the guest leaves builds its things whenever it lands, even just after the last deletion."""
    browser, base = site
    page = browser.new_page()
    try:
        page.add_init_script(GL_CONTEXTS)
        page.goto(base + "emergence.html")
        page.evaluate("""async () => {
            const { returnable } = await import(new URL("assets/emergence/render-passes.js", document.baseURI));
            const gl = document.createElement("canvas").getContext("webgl2"), giveBack = returnable(gl), flush = gl.flush;
            for (let i = 0; i < 6; i++) gl.createBuffer();
            window.late = 0;
            gl.flush = () => {
                flush.call(gl);
                if (__gl.alive() || late) return;
                for (; late < 9; late++) gl.createTexture();
            };
            giveBack();
        }""")
        page.wait_for_function("__gl.lost === 1", timeout=5000)
        assert page.evaluate("[late, __gl.gone.length, __gl.full]") == [9, 15, [0]]
    finally:
        page.close()


def test_museum_lets_go_of_pictures_that_arrive_after_it_closes(site):
    """A close-up that lands after closing is not kept, and a hall whose decoder was put away while it
    was still loading is asked for again, rather than waited for without end."""
    browser, base = site
    page = browser.new_page(viewport={"width": 800, "height": 600}, reduced_motion="reduce")
    held, asked, hold = [], [], ["plinth"]

    def gate(route):
        name = route.request.url.split("/")[-1].split(".webp")[0]
        asked.append(name)
        if name in hold:
            held.append(route)
        else:
            route.continue_()

    def until(check):
        for _ in range(100):
            if check():
                return
            page.wait_for_timeout(50)
        raise AssertionError(f"asked for {asked}")

    page.add_init_script(_SAVING)
    page.context.route("**/assets/emergence/*.webp*", gate)
    try:
        page.clock.install()
        dialog = _open_museum(page, base)
        dialog.locator(".approach").click(timeout=5000)
        until(lambda: held)
        dialog.locator(".leave").click()
        expect(dialog).to_be_hidden()
        hold.clear()
        held.pop().continue_()
        page.wait_for_timeout(1500)
        _into_the_hall(page)
        dialog.locator(".approach").click(timeout=5000)
        until(lambda: asked.count("plinth") == 2)
        expect(dialog.locator(".caption")).not_to_contain_text("Lighting", timeout=10000)
        dialog.locator(".leave").click()
        expect(dialog).to_be_hidden()
        page.clock.run_for(61000)
        # Now the same with the decoder stopped in the middle of its work.
        hold.append("plinth")
        _into_the_hall(page)
        dialog.locator(".approach").click(timeout=5000)
        until(lambda: held)
        dialog.locator(".leave").click()
        expect(dialog).to_be_hidden()
        page.clock.run_for(61000)
        hold.clear()
        _into_the_hall(page)
        dialog.locator(".approach").click(timeout=5000)
        until(lambda: asked.count("plinth") == 4)
        expect(dialog.locator(".caption")).not_to_contain_text("Lighting", timeout=10000)
    finally:
        page.context.close()


@pytest.mark.parametrize("scroll", [0, 120])
def test_the_page_docks_into_the_monitor_without_a_jump(site, playwright, scroll):
    """The boot scene takes the page's own shell behind the monitor's glass. A page with a scrollbar
    loses it at that moment, and the shell must not move; skipping the scene hands it back unchanged."""
    _, base = site
    browser = playwright.chromium.launch(ignore_default_args=["--hide-scrollbars"])
    try:
        page = browser.new_page(viewport={"width": 1280, "height": 640})
        page.goto(base + "emergence.html")
        page.evaluate("y => scrollTo(0, y)", scroll)
        # The shell rises into place as the page loads.
        page.wait_for_function("document.getAnimations().every(a => a.playState !== 'running' || a.effect.getTiming().iterations === Infinity)")
        page.evaluate("""() => {
          const login = document.querySelector('.login'), open = HTMLDialogElement.prototype.showModal;
          const place = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width]; };
          const bar = () => innerWidth - document.documentElement.clientWidth;
          window.seen = {};
          HTMLDialogElement.prototype.showModal = function() {
            open.call(this);
            if (!this.matches('.departure') || seen.docked) return;
            const root = this.parentElement;
            // As soon as the scene has drawn its beginning: its camera pulls back by the clock, however late the next frame is.
            queueMicrotask(() => {
              seen.barAfter = bar(); seen.classes = root.className; seen.docked = place(root);
            });
          };
          const shell = login.closest('.scope');
          seen.before = place(shell); seen.bar = bar(); seen.scroll = scrollY;
          login.click();
        }""")
        page.wait_for_function("seen.docked", timeout=15000)
        seen = page.evaluate("seen")
        assert seen["bar"] > 0 and seen["barAfter"] == 0, seen
        assert seen["scroll"] == scroll and "docked" in seen["classes"], seen
        assert all(abs(a - b) < 1.5 for a, b in zip(seen["before"], seen["docked"])), seen
        page.locator(".departure button").click()
        expect(page.locator(".departure")).to_have_count(0)
        shell = page.evaluate("(e => [e.classList.contains('docked'), e.style.transform, e.style.width, document.querySelectorAll('.dock-veil').length])(document.querySelector('.scope'))")
        assert shell == [False, "", "", 0]
    finally:
        browser.close()


def _published_with(name, old, new):
    """A published museum module with one change made in its source, then minified and stamped as the build does it. It is
    made before any page asks for it: a failure inside a route would leave the request, and the test, waiting for good."""
    rel = f"assets/emergence/{name}"
    source = (ROOT / rel).read_text(encoding="utf-8")
    assert source.count(old) == 1, f"{old!r} is in {rel} {source.count(old)} times"
    stamps = dict(re.findall(r'"(\./[\w-]+\.js)(\?v=[0-9a-f]+)"', (ROOT / "docs" / rel).read_text(encoding="utf-8")))
    minify = runpy.run_path(str(ROOT / "scripts/build/post-render.py"))["minify"]
    assert stamps
    return re.sub(r'"(\./[\w-]+\.js)"', lambda found: f'"{found[1]}{stamps.get(found[1], "")}"', minify(source.replace(old, new), rel))


def test_museum_floors_reflect_the_room_and_nothing_else_changes(site):
    """The finishing pass mirrors the room in its floor and shades its corners. No pixel of the sky moves
    by more than 3 levels of 255, and a device that gives the pass up still gets the plain picture."""
    browser, base = site
    render = """async room => {
      document.body.innerHTML = '<div class="rotunda"><select class="quality"><option value="auto"></select><canvas style="display:block;width:480px;height:300px"></canvas></div>';
      const { renderer } = await import(new URL('assets/emergence/walk.js', document.baseURI));
      const canvas = document.querySelector('canvas'), clear = Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
      const draw = await renderer(canvas, Array(6).fill(clear), () => [], new AbortController().signal);
      draw(0, room < 0 ? -1 : -3, 0, room, 2, false, 0, false);
      const gl = canvas.getContext('webgl2'), w = canvas.width, h = canvas.height, pixels = new Uint8Array(w*h*4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      const band = (x0, x1, y0, y1) => { const out = []; for (let y = Math.floor(y0*h); y < y1*h; y++) for (let x = Math.floor(x0*w); x < x1*w; x++) out.push(pixels[4*(y*w+x)], pixels[4*(y*w+x)+1], pixels[4*(y*w+x)+2]); return out; };
      return { error: gl.getError(), size: [w, h], floor: band(.35, .65, .02, .22), sky: band(.47, .53, .75, .85) };
    }"""
    seen = {}
    for deep in (True, False):
        page = browser.new_page(viewport={"width": 480, "height": 300})
        try:
            if not deep:
                plain = _published_with("walk.js", "deep: true", "deep: false")
                page.route("**/assets/emergence/walk.js*", lambda route: route.fulfill(body=plain, content_type="text/javascript"))
            page.goto(base + "404.html")
            seen[deep] = page.evaluate(render, -1)
            assert seen[deep]["error"] == 0
        finally:
            page.close()

    def changes(part):
        return [abs(a - b) for a, b in zip(seen[True][part], seen[False][part])]

    assert seen[True]["size"] == seen[False]["size"] == [480, 300]
    floor = changes("floor")
    assert sum(floor) / len(floor) > 4, sum(floor) / len(floor)
    assert max(changes("sky")) <= 3, max(changes("sky"))


def test_the_hall_medallion_is_drawn_without_lines(site):
    """One pale tile in the middle of the hall's floor, seen close. The finishing pass works at half size and used to take
    its depth from the wrong row now and then, which drew dark bands across the floor; and the sides of the old tiles
    under the medallion showed through it as hairlines. Neither a row nor a column stands out from those beside it."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=2)
    try:
        page.goto(base + "404.html")
        seen = page.evaluate("""async () => {
          document.body.innerHTML = '<div class="rotunda"><select class="quality"><option value="auto"></select><canvas style="display:block;width:1280px;height:800px"></canvas></div>';
          const { renderer } = await import(new URL('assets/emergence/walk.js', document.baseURI));
          const canvas = document.querySelector('canvas'), clear = Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
          const draw = await renderer(canvas, Array(6).fill(clear), () => [], new AbortController().signal);
          draw(0, -1.9, 0, -1, 1, false, 0, false, .75);
          const gl = canvas.getContext('webgl2'), x = 1250, top = 1115, w = 60, h = 80, pixels = new Uint8Array(w*h*4);
          gl.readPixels(x, canvas.height-top-h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          const light = (c, r) => (pixels[4*(r*w+c)]+pixels[4*(r*w+c)+1]+pixels[4*(r*w+c)+2])/3;
          const range = n => Array.from({ length: n }, (_, i) => i), mean = values => values.reduce((a, b) => a+b)/values.length;
          const rows = range(h).map(r => mean(range(w).map(c => light(c, r))));
          // Hairlines come and go along their length, so columns are taken twenty rows at a time.
          const columns = range(4).map(k => range(w).map(c => mean(range(20).map(r => light(c, 20*k+r)))));
          const dip = (line, by) => Math.max(...line.slice(by, -by).map((v, i) => (line[i]+line[i+2*by])/2-v));
          return { size: [canvas.width, canvas.height], error: gl.getError(), pale: mean(rows), row: dip(rows, 10), column: Math.max(...columns.map(line => dip(line, 3))) };
        }""")
        assert seen["size"] == [2560, 1600] and seen["error"] == 0, seen
        assert seen["pale"] > 110, f"the tile is in view: {seen}"
        assert seen["row"] < 4, f"a band across the floor: {seen}"
        assert seen["column"] < 4, f"a hairline down the tile: {seen}"
    finally:
        page.close()


def test_the_hall_s_piers_are_built_of_blocks_of_stone(site):
    """A pier of the hall, seen from three metres before it. Its shaft is laid up of drums of the entrance's travertine:
    a fine dark joint runs across it where one lies on the next, and above and below the joint the stone is whole."""
    browser, base = site
    page = browser.new_page(viewport={"width": 640, "height": 400}, device_scale_factor=2)
    try:
        page.goto(base + "404.html")
        seen = page.evaluate("""async () => {
          document.body.innerHTML = '<div class="rotunda"><select class="quality"><option value="auto"></select><canvas style="display:block;width:640px;height:400px"></canvas></div>';
          const { renderer } = await import(new URL('assets/emergence/walk.js', document.baseURI));
          const canvas = document.querySelector('canvas'), clear = Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
          const draw = await renderer(canvas, Array(6).fill(clear), () => [], new AbortController().signal);
          draw(3, 0, Math.PI/2, -1, 1, false, 0, false, 0);
          const gl = canvas.getContext('webgl2'), x = 560, top = 240, w = 30, h = 200, pixels = new Uint8Array(w*h*4);
          gl.readPixels(x, canvas.height-top-h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          const range = n => Array.from({ length: n }, (_, i) => i), mean = values => values.reduce((a, b) => a+b)/values.length;
          // From the top down, how bright each row is, and how much darker than the rows six above and below it.
          const rows = range(h).map(r => mean(range(3*w).map(i => pixels[4*((h-1-r)*w+Math.floor(i/3))+i%3])));
          const dips = rows.slice(6, -6).map((v, i) => (rows[i]+rows[i+12])/2-v), joint = dips.indexOf(Math.max(...dips));
          return { size: [canvas.width, canvas.height], error: gl.getError(), pale: mean(rows), joint: dips[joint], at: top+6+joint,
            elsewhere: Math.max(...dips.filter((_, i) => Math.abs(i-joint) > 8)) };
        }""")
        assert seen["size"] == [1280, 800] and seen["error"] == 0, seen
        assert seen["pale"] > 70, f"the shaft is in view: {seen}"
        assert seen["joint"] > 15, f"no joint between the blocks: {seen}"
        assert seen["elsewhere"] < 8, f"lines where the stone should be whole: {seen}"
    finally:
        page.close()


LIVE_ROOM = """
      document.body.innerHTML = '<div class="rotunda"><select class="quality"><option value="auto"></select><canvas style="display:block;width:480px;height:300px"></canvas></div>';
      const { renderer } = await import(new URL('assets/emergence/walk.js', document.baseURI));
      const canvas = document.querySelector('canvas'), clear = Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
      const draw = await renderer(canvas, Array(6).fill(clear), () => [], new AbortController().signal);
      const read = image => { const w = image.width, h = image.height, c = new OffscreenCanvas(w, h).getContext('2d'); c.drawImage(image, 0, 0); return { w, h, data: c.getImageData(0, 0, w, h).data }; };
"""


# The doorway between the hall and a world (assets/emergence/threshold.js), and the rooms that have it: where a visitor
# first stands in each, where the walk in ends, and where the door's face is. The wave room's door is only a hand and a
# half deep, and what there is of it is drawn by the room itself.
_DOORS = {**{space: (-8.5, -4.4, -7.05) for space in (0, 1, 2, 3, 4, 5, 7, 8)}, 6: (-7.81, -5.3, -6.36), 9: (-7.2, -4.4, -7.02), 11: (-8.5, -4, -7.05), 12: (-8.43, -2.7, -6.98)}
_DOORWAYS = [space for space in _DOORS if space != 9]


@pytest.mark.parametrize("space,name,old,new", [
    (9, "waveroom.js", "if (w==3 && near==", "if (w==9 && near=="),
    (11, "dome.js", "if (stoned(p)) {", "if (false) {"),
    (10, "walk.js", "if (arc.y>0. && ", "if (arc.y>99. && "),
], ids=["wave-room-rim", "planetarium-opening", "gallery-arch"])
def test_the_stone_round_three_doors_is_drawn_as_it_is_built(site, space, name, old, new):
    """What a picture's own program draws at three doors: ivory round the one in the wave room's tiles, the lit passage and not
    the planetarium's wall in its opening, and joints over the gallery's two doors that point to the middle of the arch.
    Each is measured a second time with the line that draws it put out of action."""
    browser, base = site
    told = {}
    for drawn in (True, False):
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        try:
            if not drawn:
                bare = _published_with(name, old, new)
                page.route(f"**/assets/emergence/{name}*", lambda route: route.fulfill(body=bare, content_type="text/javascript"))
            page.goto(base + "404.html")
            told[drawn] = page.evaluate("""async space => {""" + LIVE_ROOM.replace("width:480px;height:300px", "width:1280px;height:800px") + """
              const from = async name => import(new URL(`assets/emergence/${name}.js`, document.baseURI)), { nightOver } = await from('firmament');
              if (nightOver(space) !== undefined) await draw.sky.prepare(nightOver(space));
              const none = () => {};
              if (space === 11) {
                document.body.id = 'museum';
                const visitor = { time: () => 0, here: () => true, horizon: 0, space: () => ({ y: 0, w: 1, h: 1, width: 1, height: 1 }), calm: matchMedia('(min-width:1px)'), say: none, sing: none, paint: none, lookUp: none, rename: none, go: none };
                (await (await from('starroom')).starroom(draw, visitor)).enter(true);
              }
              // How far before the door the visitor stands, and the door: half its breadth, and where its arch begins.
              let far = space === 10 ? 1.5 : 2.6, half, spring;
              if (space === 10) {
                const upper = await from('upper'), [{ r, turn }] = upper.portals;
                ({ half, spring } = upper.portals[0]); draw.raise(upper);
                draw(r-.22-far, 0, turn, space, 1, false, 0, false, 0, 1.8+(await from('lift')).lift.up);
              } else {
                const { door } = await from('landmarks'), { doorway } = await from('poolroom'), face = space === 9 ? -7.05 : door.at(space);
                ({ half, spring } = space === 9 ? doorway : door);
                draw(0, face+far, Math.PI, space, 1, false, 0, false, 0);
              }
              const { w, h, data } = read(canvas), zoom = Math.min(w*1.24, h*1.16)/2;
              // The colour of the picture at a place on the door's face: u to the right, z up from the floor.
              const at = (u, z) => { const i = Math.round(w/2+u*zoom/far), j = Math.round(h/2-.035*h-(z-1.8)*zoom/far); return i >= 0 && i < w && j >= 0 && j < h ? [...data.slice(4*(j*w+i), 4*(j*w+i)+3)] : undefined; };
              const mean = list => { const seen = list.filter(Boolean); return [seen.length, ...[0, 1, 2].map(k => seen.reduce((sum, c) => sum+c[k], 0)/seen.length)]; };
              // Along the arch, so far outside the opening, the darkest of a few points side by side: through the middle of each of its nine stones, and on the joints between them.
              const dark = list => list.filter(Boolean).sort((p, q) => p[0]+p[1]+p[2]-q[0]-q[1]-q[2])[0];
              const arch = (turns, out) => turns.flatMap(t => out.map(o => dark([-.03, -.02, -.01, 0, .01, .02, .03].map(a => at((half+o)*Math.cos(t*Math.PI/9+a), spring+(half+o)*Math.sin(t*Math.PI/9+a))))));
              return { stones: mean(arch([1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5], [.08, .10, .12])), joints: mean(arch([2, 3, 4, 5, 6, 7], [.08, .10, .12])),
                opening: mean([1, 1.2, 1.4, 1.6].flatMap(z => [-.24, -.16, .16, .24].map(u => at(u, z)))) };
            }""", space)
        finally:
            page.close()
    light = {drawn: {part: sum(rgb) / 3 for part, (_, *rgb) in seen.items()} for drawn, seen in told.items()}
    if space == 11:
        assert light[True]["opening"] > 90 > 20 > light[False]["opening"], light      # the lit doors at the passage's end, 119 against 7
    else:
        depth = {drawn: seen["joints"] / seen["stones"] for drawn, seen in light.items()}
        assert depth[True] < .8 and depth[False] > .9, (depth, light)                 # .56 and .72 against 1.01 and .96


@pytest.mark.parametrize("width,height", [(375, 812), (1280, 800)])
@pytest.mark.parametrize("space", _DOORWAYS)
def test_a_doorways_passage_is_dimmer_than_the_world_beyond_it(site, space, width, height):
    """What a visitor sees first. A pixel is stone when its line of sight misses the opening at the wall's face. Hardly
    any of the stone is burnt out, and the world past it is the brighter of the two."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height})
    try:
        page.goto(base + "404.html")
        seen = page.evaluate("""async ([width, height, space]) => {""" + LIVE_ROOM.replace("width:480px;height:300px", "width:${width}px;height:${height}px").replace("'<div", "`<div").replace("</div>'", "</div>`") + """
          const { door } = await import(new URL('assets/emergence/landmarks.js', document.baseURI)), { passageOf } = await import(new URL('assets/emergence/threshold.js', document.baseURI));
          const { nightOver } = await import(new URL('assets/emergence/firmament.js', document.baseURI));
          if (nightOver(space) !== undefined) await draw.sky.prepare(nightOver(space));
          // The two rooms with a page of their own are entered with their lights already down.
          const own = { 11: 'starroom', 12: 'mirrorroom' }[space], none = () => {};
          if (own) {
            document.body.id = 'museum';
            const visitor = { time: () => 0, here: () => true, horizon: 0, space: () => ({ y: 0, w: 1, h: 1, width: 1, height: 1 }), calm: matchMedia('(min-width:1px)'), say: none, sing: none, paint: none, lookUp: none, rename: none, go: none };
            (await (await import(new URL(`assets/emergence/${own}.js`, document.baseURI)))[own](draw, visitor)).enter(true);
          }
          draw(0, passageOf(space).start, 0, space, 1, false, 0, false, 0);
          const { w, h, data } = read(canvas), zoom = Math.min(w*1.24, h*1.16)/2, far = door.at(space)-passageOf(space).start;
          const sum = { stone: [0, 0, 0], world: [0, 0, 0] };
          for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) {
            // The same picture plane as the walk's: the horizon lies .035 of the height over the middle.
            const u = (i+.5-w/2)*far/zoom, z = 1.8+((h/2-j-.5)-.035*h)*far/zoom, k = 4*(j*w+i);
            const edge = z < 0 ? 1e3-z : (z < door.spring ? Math.abs(u) : Math.hypot(u, z-door.spring))-door.half;
            if (Math.abs(edge) < .04) continue;
            const on = sum[edge > 0 ? 'stone' : 'world'], rgb = [data[k], data[k+1], data[k+2]];
            on[0]++; on[1] += (rgb[0]+rgb[1]+rgb[2])/3; on[2] += Math.max(...rgb) >= 250;
          }
          const told = ([n, light, burnt]) => ({ share: n/(w*h/4), light: light/n, burnt: burnt/n });
          return { stone: told(sum.stone), world: told(sum.world) };
        }""", [width, height, space])
        assert seen["stone"]["share"] > .15 and seen["world"]["share"] > .25, seen
        assert seen["stone"]["burnt"] <= .01, seen
        assert seen["stone"]["light"] < seen["world"]["light"], seen
        # Under the planetarium's night less light is enough to see by.
        assert seen["stone"]["light"] > min(25, .45 * seen["world"]["light"]), f"the stone can be made out: {seen}"
    finally:
        page.close()


def test_the_aquariums_wall_keeps_its_light_beside_the_doorway(site):
    """The wall stands a little behind the doorway's face, where the passage begins. The dark of the passage once lay over all of it."""
    browser, base = site
    page = browser.new_page(viewport={"width": 480, "height": 300})
    try:
        page.goto(base + "404.html")
        light = page.evaluate("""async () => {""" + LIVE_ROOM + """
          draw(0, -2.6, Math.PI, 6, 1, false, 0, false, 0);
          const { w, h, data } = read(canvas), mean = (l, r, t, b) => {
            let n = 0, sum = 0;
            for (let j = Math.floor(t*h); j < b*h; j++) for (let i = Math.floor(l*w); i < r*w; i++) { const k = 4*(j*w+i); sum += (data[k]+data[k+1]+data[k+2])/3; n++; }
            return sum/n;
          };
          return [[.02, .2], [.8, .98]].map(([l, r]) => ({ boards: mean(l, r, .1, .45), tiles: mean(l, r, .53, .68) }));
        }""")
        for side in light:
            assert side["boards"] > 9 and side["tiles"] > 6, light
    finally:
        page.close()


def _into_a_doorway(browser, base, motion="no-preference", pace=1000 / 60, space=3):
    """Opens a room, the Tide hall if none is asked for, on a clock that each frame moves on by as much as pace says, with
    every place the visitor is drawn at kept in window.way as [milliseconds since the first, x, y, heading]. Gives the page and the museum."""
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion=motion)
    page.add_init_script(_PACED.replace("1000/60", str(pace)) + ";" + _UNDRAWN + """;(() => {
      const P = WebGL2RenderingContext.prototype, vector = P.uniform4f; let first;
      window.way = []; window.tideHall = false;
      P.uniform4f = function(at, ...v) { const was = window.frames3d, out = vector.call(this, at, ...v);
        if (window.frames3d > was && document.querySelector('.rotunda')?.dataset.space === '""" + str(space) + """') { const [x, y, h] = pose(); way.push([performance.now()-(first ??= performance.now()), x, y, h]); }
        return out; };
    })();""")
    dialog = _open_museum(page, base)
    _enter(page, dialog, space)
    expect(dialog).to_have_attribute("data-space", str(space), timeout=ROOM_OPENS)
    page.wait_for_function("way.length > 0")
    return page, dialog


@pytest.mark.parametrize("space,pace", [(space, 1000 / 60) for space in _DOORS] + [(3, 250)])
def test_a_visitor_arrives_inside_a_rooms_doorway_and_walks_out_of_it(site, space, pace):
    """The first picture is from inside the passage. Within two and a half seconds of it, by the clock and not by the
    number of frames, the visitor stands where the room begins."""
    browser, base = site
    page, _ = _into_a_doorway(browser, base, pace=pace, space=space)
    start, stop, _ = _DOORS[space]
    try:
        page.wait_for_function(f"way.at(-1)[2] > {stop - .03}", timeout=30000)
        # While a room upstairs loads, the gallery is still drawn.
        way = page.evaluate("way.slice(way.findIndex(([, x, y]) => x === 0 && y < 0))")
        assert way[0][2] == pytest.approx(start, abs=.06 if pace < 100 else .6) and way[0][1] == 0, way[:3]
        took = next(t for t, x, y, h in way if y > stop - .03)
        assert .8e3 < took <= 2.5e3 + pace, f"{took} ms"
        assert all(a[2] <= b[2] + 1e-6 for a, b in zip(way, way[1:])), "never back"
        assert all(abs(x) < .01 and abs(h) < .01 for _, x, _, h in way)
    finally:
        page.close()


@pytest.mark.parametrize("late", [1, 3])
def test_a_long_early_frame_does_not_skip_the_walk_out_of_the_doorway(site, late):
    """A device that takes three seconds over one of the room's first pictures still shows the visitor the passage."""
    browser, base = site
    page, _ = _into_a_doorway(browser, base, pace=f"window.way?.length && new Set(way.map(p => p[0])).size === {late} ? 3000 : 1000/60")
    try:
        page.wait_for_function("way.at(-1)[2] > -4.43", timeout=30000)
        way = page.evaluate("way")
        pairs = list(zip(way, way[1:]))
        assert max(b[0] - a[0] for a, b in pairs) > 2500, "one frame was long"
        assert max(b[2] - a[2] for a, b in pairs) < 1.5, max((b[2] - a[2], a, b) for a, b in pairs)
    finally:
        page.close()


def test_a_visitor_who_looks_away_while_arriving_comes_back_to_the_stopping_place(site):
    """Another window or tab ends the walk out. It leaves nobody in the dark of the passage."""
    browser, base = site
    page, _ = _into_a_doorway(browser, base)
    try:
        page.wait_for_function("way.at(-1)[2] > -8.2")
        page.evaluate("window.dispatchEvent(new Event('blur'))")
        page.wait_for_timeout(200)
        page.evaluate("window.dispatchEvent(new Event('focus'))")
        page.wait_for_timeout(300)
        assert page.evaluate("pose()[1]") == pytest.approx(-4.4, abs=.01)
    finally:
        page.close()


@pytest.mark.parametrize("how", ["key", "tap", "sky", "drag"])
def test_any_input_ends_the_walk_out_of_the_doorway(site, how):
    """A key, a tap or a drag takes over at once, and from where it leaves the visitor they can walk either way."""
    browser, base = site
    page, dialog = _into_a_doorway(browser, base)
    try:
        page.wait_for_function("way.at(-1)[2] > -8.2")
        if how == "key":
            page.keyboard.press("ArrowLeft")
        elif how == "drag":
            page.mouse.move(640, 330)
            page.mouse.down()
            page.mouse.move(600, 330, steps=4)
            page.wait_for_timeout(90)
            page.mouse.up()
        else:
            page.mouse.click(640, 200 if how == "sky" else 700)         # the moon, or the floor a few steps ahead
        # By the page's clock, which a slow machine moves more slowly. The whole walk takes little more than two seconds.
        rested = []
        for _ in range(2):
            page.wait_for_function("t => performance.now() > t+2500", arg=page.evaluate("performance.now()"), timeout=90000)
            rested.append(page.evaluate("way.at(-1)[2]"))
        assert rested[0] < -4.9 and abs(rested[1] - rested[0]) < .01, f"the walk went on to {rested}"
        here = page.evaluate("pose()")
        page.keyboard.down("s")
        page.wait_for_function("y => pose()[1] < y-.25 || pose()[1] < -8.5", arg=here[1], timeout=10000)
        page.keyboard.up("s")
        page.keyboard.down("w")
        page.wait_for_function("pose()[1] > -5.5", timeout=20000)
        page.keyboard.up("w")
    finally:
        page.close()


def test_with_less_motion_a_visitor_is_at_the_tide_halls_stopping_place_at_once(site):
    browser, base = site
    page, _ = _into_a_doorway(browser, base, motion="reduce")
    try:
        page.wait_for_timeout(300)
        assert {(x, round(y, 3)) for _, x, y, _ in page.evaluate("way")} == {(0, -4.4)}
    finally:
        page.close()


@pytest.mark.parametrize("space,words", [(0, "then part"), (1, "shortest ways"), (2, "thin out"), (3, "twice its speed"), (4, "folded back"),
                                         (5, "grid the ant walks on"), (7, "the same angle"), (8, "three questions")])
def test_the_small_plan_follows_a_visitor_into_the_doorway(site, space, words):
    """Its words say where they are and what the floor shows, and its drawing keeps the visitor's mark on the paper."""
    browser, base = site
    page, dialog = _into_a_doorway(browser, base, space=space)
    try:
        page.wait_for_function("way.at(-1)[2] > -8.3")
        page.keyboard.press("ArrowLeft")
        page.wait_for_timeout(400)
        said = dialog.locator(".compass").get_attribute("aria-description")
        assert "in the doorway" in said and not re.search(r"-\d", said), said
        assert words in said, said
        for way in ("north", "south"):
            if way == "south":
                page.keyboard.down("ArrowLeft")
                page.wait_for_function("Math.cos(pose()[2]) < -.97", timeout=20000)
                page.keyboard.up("ArrowLeft")
                page.wait_for_timeout(600)
            marked = page.evaluate("""() => { const c = document.querySelector('.compass canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, rows = new Set();
              for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && d[i+1] === 241 && d[i+2] === 189) rows.add(Math.floor(i/4/c.width)); return [Math.min(...rows), Math.max(...rows), c.height]; }""")
            assert marked[0] > 0 and marked[1] < marked[2] - 2 and marked[1] > marked[0] + 8, (way, marked)
    finally:
        page.close()


def test_the_museums_camera_waits_for_a_rooms_night(site, tmp_path):
    """A photograph of the sky over Twin orbits has its stars, which are fetched after the room itself."""
    subprocess.run(["node", str(ROOT / "scripts/hillclimb/museum-views.cjs"), "--size", "480x300", "--quality", "auto", "--out", str(tmp_path), "sky:0,0,0,0,-.5"],
                   check=True, cwd=ROOT, timeout=120)
    page = site[0].new_page()
    try:
        bright = page.evaluate("""async png => { const c = document.createElement('canvas'), g = c.getContext('2d'), p = new Image(); p.src = 'data:image/png;base64,'+png; await p.decode();
          c.width = p.width; c.height = p.height; g.drawImage(p, 0, 0); const d = g.getImageData(0, 0, 480, 60).data; let n = 0;
          for (let i = 0; i < d.length; i += 4) if (d[i]+d[i+1]+d[i+2] > 180) n++; return n; }""", base64.b64encode((tmp_path / "sky.png").read_bytes()).decode())
    finally:
        page.close()
    # Without the stars and the Milky Way there are under a thousand.
    assert bright > 3000, bright


@pytest.mark.parametrize("view,rises", [("lower", 0), ("entrance", 0), ("entrance-doors", 14 * .15), ("planetarium:0,-5.2,0,11,.15", 0), ("mirrors:0,-5.2,0,12,.15", 0)])
def test_the_museums_camera_photographs_the_rooms_that_are_fetched_apart(site, tmp_path, view, rises):
    """The lower level, the entrance, the planetarium and the hall of mirrors. The eye stands 1.8 m over the floor, which at the doors is the head of the
    fourteen steps, and the picture shows more than an empty night."""
    run = subprocess.run(["node", str(ROOT / "scripts/hillclimb/museum-views.cjs"), "--size", "480x300", "--quality", "auto", "--out", str(tmp_path), view],
                         check=True, cwd=ROOT, timeout=240, capture_output=True, text=True)
    told, view = json.loads(run.stdout), view.split(":")[0]
    assert told["view"] == view and told["error"] == 0, told
    assert abs(told["eye"] - 1.8 - rises) < .02, told
    page = site[0].new_page()
    try:
        tones, lit = page.evaluate("""async png => { const c = document.createElement('canvas'), g = c.getContext('2d'), p = new Image(); p.src = 'data:image/png;base64,'+png; await p.decode();
          c.width = p.width; c.height = p.height; g.drawImage(p, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, tones = new Set(); let lit = 0;
          for (let i = 0; i < d.length; i += 4) { tones.add(d[i]>>3<<10 | d[i+1]>>3<<5 | d[i+2]>>3); lit += d[i]+d[i+1]+d[i+2] > 150; } return [tones.size, lit/(d.length/4)]; }""", base64.b64encode((tmp_path / (view + ".png")).read_bytes()).decode())
    finally:
        page.close()
    # The planetarium is a dark room.
    assert tones > 300 and lit > (.05 if view == "planetarium" else .1), (view, tones, lit)


_SPOT = """([u, v, w]) => { const c = document.querySelector('.walk-view').getBoundingClientRect(), [x, y, h] = pose(), sin = Math.sin(h), cos = Math.cos(h);
  const f = Math.min(c.width*1.24, c.height*1.16), dx = u-x, dy = v-y, far = dx*sin+dy*cos;
  return [c.left+(1+(dx*cos-dy*sin)*f/c.width/far)/2*c.width, c.top+(1-((w-1.8)*f/c.height/far+.07))/2*c.height]; }"""


@pytest.mark.parametrize("space,start", [(3, (1.1, -5)), (3, (0, 3))] + [(space, None) for space in _DOORS])
def test_leaving_a_room_goes_through_its_passage(site, space, start):
    """A tap on the door walks the visitor into the passage, from the side of the pier round the shaft that stands there,
    and the hall comes back."""
    browser, base = site
    page, dialog = _into_a_doorway(browser, base, space=space)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    first, stop, door = _DOORS[space]
    try:
        page.wait_for_function(f"way.at(-1)[2] > {stop - .03}", timeout=30000)
        if start:
            _walk_to(page, *start, near=.35)
        page.keyboard.down("ArrowLeft")
        page.wait_for_function("Math.cos(pose()[2]) < -.97", timeout=20000)
        page.keyboard.up("ArrowLeft")
        page.wait_for_timeout(500)
        page.mouse.click(*page.evaluate(_SPOT, [0, door, 1.4]))
        expect(dialog).not_to_have_attribute("data-space", str(space), timeout=ROOM_OPENS)
        south = page.evaluate("Math.min(...way.slice(-60).map(p => p[2]))")
        assert south < first + .5, f"the visitor turned back at {south}"
        assert not errors, errors
    finally:
        page.close()


def test_asking_for_less_motion_on_the_way_out_still_leaves_the_tide_hall(site):
    browser, base = site
    page, dialog = _into_a_doorway(browser, base)
    try:
        page.wait_for_function("way.at(-1)[2] > -4.43", timeout=30000)
        page.keyboard.down("ArrowLeft")
        page.wait_for_function("Math.cos(pose()[2]) < -.97", timeout=20000)
        page.keyboard.up("ArrowLeft")
        page.wait_for_timeout(500)
        page.mouse.click(*page.evaluate(_SPOT, [0, -7.05, 1.4]))
        page.wait_for_function("way.at(-1)[2] < -4.6")
        page.emulate_media(reduced_motion="reduce")
        expect(dialog).not_to_have_attribute("data-space", "3", timeout=ROOM_OPENS)
    finally:
        page.close()


def test_the_lit_doors_can_be_tapped_from_inside_the_passage(site):
    browser, base = site
    page, dialog = _into_a_doorway(browser, base)
    try:
        page.wait_for_function("way.at(-1)[2] > -8.3")
        page.keyboard.down("ArrowLeft")
        page.wait_for_function("Math.cos(pose()[2]) < -.97", timeout=20000)
        page.keyboard.up("ArrowLeft")
        page.wait_for_timeout(500)
        assert page.evaluate("pose()[1]") < -7.1
        page.mouse.click(*page.evaluate(_SPOT, [0, -9.05, 1.4]))
        expect(dialog).not_to_have_attribute("data-space", "3", timeout=ROOM_OPENS)
    finally:
        page.close()


def test_the_boat_stays_dry_on_every_wave(site):
    """The wave a visitor sends is steeper than the boat can lean. The museum's own movement code says where the rail,
    the keel and the water beside them are, ten times a second through two passing groups and a minute of plain swell:
    no crest stands above the rail, and no trough leaves the keel in the air."""
    browser, base = site
    page = browser.new_page(viewport={"width": 480, "height": 300})
    try:
        page.goto(base + "404.html")
        seen = page.evaluate("""async () => {
          const from = name => import(new URL('assets/emergence/'+name, document.baseURI));
          const { movement } = await from('render-passes.js'), { interior } = await from('rooms.js'), { acts } = await from('exhibits.js');
          const gl = document.createElement('canvas').getContext('webgl2'), program = gl.createProgram();
          for (const [kind, text] of [[gl.VERTEX_SHADER, `#version 300 es
            layout(location=0) in vec4 point; uniform highp int hall; out vec3 at; ${movement}
            void main() { at = moved(point.xyz*.001,point.w); gl_Position = vec4(0.); gl_PointSize = 1.; }`],
            [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float; out vec4 c; void main() { c = vec4(1.); }`]]) {
            const shader = gl.createShader(kind); gl.shaderSource(shader, text); gl.compileShader(shader); gl.attachShader(program, shader);
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
          }
          gl.transformFeedbackVaryings(program, ['at'], gl.SEPARATE_ATTRIBS); gl.linkProgram(program); gl.useProgram(program);
          const set = name => gl.getUniformLocation(program, name), input = gl.createBuffer(), output = gl.createBuffer();
          gl.uniform1i(set('hall'), 3); gl.enable(gl.RASTERIZER_DISCARD); gl.enableVertexAttribArray(0);
          const move = (points, clock, since) => {
            const n = points.length/4, out = new Float32Array(n*3);
            gl.uniform1f(set('clockTime'), clock); gl.uniform1f(set('since'), since);
            gl.bindBuffer(gl.ARRAY_BUFFER, input); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
            gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, output); gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, out.byteLength, gl.DYNAMIC_READ); gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, null);
            gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, output); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, n); gl.endTransformFeedback();
            gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, out); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); return out; };
          // The rail is the widest part of the boat and the keel the lowest, hand's breadth by hand's breadth along it.
          const mesh = interior(3), rail = {}, keel = {};
          for (let i = 0; i < mesh.length; i += 4) {
            const v = [mesh[i], mesh[i+1], mesh[i+2], mesh[i+3]], k = Math.round(v[0]/200), side = Math.sign(v[1]-5000)+':'+k;
            if (Math.abs(v[3]%1-.5) > 1e-6 || Math.abs(k) > 5) continue;
            if (!rail[side] || Math.abs(v[1]-5000) > Math.abs(rail[side][1]-5000)) rail[side] = v;
            if (!keel[k] || v[2] < keel[k][2]) keel[k] = v;
          }
          const rails = Object.values(rail).filter(v => Math.abs(v[1]-5000) > 200), keels = Object.values(keel), boat = [...rails, ...keels].flat();
          const lowest = { rail:9, keel:9 }, moments = [];
          for (let t = 0; t < 60; t += .1) moments.push([t, -1]);
          for (const start of [20, 47]) for (let t = 0; t < acts[3].lasts; t += .1) moments.push([start+t, t]);
          for (const [clock, since] of moments) {
            const at = move(boat, clock, since), beside = [];
            for (let i = 0; i < at.length; i += 3) beside.push(at[i]*1000, at[i+1]*1000, 0, 11);
            const water = move(beside, clock, since);
            for (let i = 0; i < at.length/3; i++) { const above = at[3*i+2]-water[3*i+2]; if (i < rails.length) lowest.rail = Math.min(lowest.rail, above); else lowest.keel = Math.min(lowest.keel, -above); }
          }
          return { ...lowest, rails:rails.length, keels:keels.length, moments:moments.length, error:gl.getError() };
        }""")
        assert seen["error"] == 0 and seen["rails"] >= 20 and seen["keels"] == 11 and seen["moments"] > 700, seen
        assert seen["rail"] > .1, seen
        assert seen["keel"] > .05, seen
    finally:
        page.close()


def test_the_guided_hall_is_a_picture_of_the_live_one_without_a_seam(site):
    """The guided hall shows stored pictures and Free walk draws the same hall live, so the two must agree
    direction by direction. A change to the renderer without make-hall.cjs fails here. The picture wraps
    round the visitor, so its two ends must also meet as smoothly as any two neighbouring columns."""
    browser, base = site
    page = browser.new_page(viewport={"width": 480, "height": 300})
    try:
        page.goto(base + "404.html")
        seen = page.evaluate("""async () => {""" + LIVE_ROOM + """
          draw(0, 0, 0, -1, 0, false, 0, false);
          const live = read(canvas), f = live.w/2*draw.view.sx;
          const stored = read(await createImageBitmap(await (await fetch(new URL('assets/emergence/atrium.webp', document.baseURI))).blob()));
          const scale = stored.w/(2*Math.PI);
          let total = 0, count = 0;
          for (let v = 30; v < live.h-30; v++) for (let u = 48; u < live.w-48; u++) {
            const turn = Math.atan((u+.5-live.w/2)/f), rise = Math.atan((v+.5-live.h*.465)*Math.cos(turn)/f);
            const x = Math.floor((turn+Math.PI)*scale), y = Math.floor((rise+Math.PI/2)*scale);
            for (let c = 0; c < 3; c++) total += Math.abs(live.data[4*(v*live.w+u)+c]-stored.data[4*(y*stored.w+x)+c]), count++;
          }
          const step = (a, b) => { let sum = 0; for (let y = 0; y < stored.h; y++) for (let c = 0; c < 3; c++) sum += Math.abs(stored.data[4*(y*stored.w+a)+c]-stored.data[4*(y*stored.w+b)+c]); return sum/stored.h/3; };
          const near = Array.from({ length: 24 }, (_, i) => i < 12 ? step(i, i+1) : step(stored.w-i+10, stored.w-i+11));
          return { apart: total/count, seam: step(stored.w-1, 0), near: Math.max(...near) };
        }""")
    finally:
        page.close()
    # 5.7 levels of 255 when baked from this renderer, 10 for the bake before the floors reflected.
    assert seen["apart"] < 8, seen
    assert seen["seam"] <= seen["near"] * 1.5, seen


def test_garden_crowns_carry_clusters_and_their_shadows_sway(site):
    """The crowns are sprays of flowers with shade between them instead of flat blocks, and the shadow map follows the breeze:
    stopping only the shadows' clock changes the shade on the path. Without the blossom the trees are bare."""
    browser, base = site
    seen = {}
    for sway in (True, False):
        page = browser.new_page(viewport={"width": 480, "height": 300})
        try:
            if not sway:
                still = _published_with("walk.js", "!deep ? 0 : time,", "!deep ? 0 : 0,")
                page.route("**/assets/emergence/walk.js*", lambda route: route.fulfill(body=still, content_type="text/javascript"))
            page.goto(base + "404.html")
            seen[sway] = page.evaluate("""async () => {""" + LIVE_ROOM + """
              // How much of the picture is the pink of cherry blossom.
              const pink = () => { draw(0, -3, 20*Math.PI/180, 7, 2, false, 0, false); const { data } = read(canvas); let n = 0; for (let i = 0; i < data.length; i += 4) n += data[i] > 110 && data[i] > 1.12*data[i+1] && data[i+2] > 1.02*data[i+1]; return 4*n/data.length; };
              const bare = pink();
              await draw.orchard();
              const grown = pink();
              draw(0, -3, 20*Math.PI/180, 7, 2, false, 0, false);
              const live = read(canvas), at = (x, y, c) => live.data[4*(Math.floor(y)*live.w+Math.floor(x))+c];
              let rough = 0, count = 0;
              for (let y = .04*live.h; y < .24*live.h; y++) for (let x = .52*live.w; x < .66*live.w; x++) for (let c = 0; c < 3; c++) rough += Math.abs(at(x, y, c)-at(x+1, y, c)), count++;
              const path = [];
              for (let y = .65*live.h; y < .95*live.h; y++) for (let x = .2*live.w; x < .5*live.w; x++) path.push(at(x, y, 0));
              return { rough: rough/count, path, bare, grown };
            }""")
        finally:
            page.close()
    moved = [abs(a - b) for a, b in zip(seen[True]["path"], seen[False]["path"])]
    assert seen[True]["rough"] > 8, seen[True]["rough"]  # 6.4 with flat blocks
    assert seen[True]["grown"] > seen[True]["bare"] + .04, (seen[True]["bare"], seen[True]["grown"])
    assert max(moved) > 20, max(moved)


def _walk_pose(page):
    page.evaluate("""() => {
      const gl = document.querySelector('.walk-view').getContext('webgl2');
      window.pose = () => { const p = gl.getParameter(gl.CURRENT_PROGRAM); return Array.from(gl.getUniform(p, gl.getUniformLocation(p, 'eye'))); };
      window.since = () => { const p = gl.getParameter(gl.CURRENT_PROGRAM); return gl.getUniform(p, gl.getUniformLocation(p, 'since')); };
    }""")


@pytest.mark.parametrize("room", [*range(6), 8])
def test_each_exhibit_performs_and_comes_back_to_rest(site, room):
    """Set going, each study room's exhibit changes what the visitor sees; once it is over the room is, pixel
    for pixel, the one that was never touched. The lattice holds nothing back but the tiles yet to come."""
    browser, base = site
    page = browser.new_page(viewport={"width": 480, "height": 300})
    try:
        page.clock.set_fixed_time("2026-12-30T18:00:00Z")   # two of the rooms have a clock on the wall
        page.goto(base + "404.html")
        live = LIVE_ROOM.replace("() => []", "i => window.portrait(i)")
        page.evaluate("""() => { const run = shift => Array.from({ length: 4700 }, (_, k) => [Math.sin(k*.02+shift*k*1e-4)*.45, Math.cos(k*.026)*.45, Math.sin(k*.011)*.45]);
          window.portrait = i => i === 1 ? [run(0), run(1)] : [run(0)]; }""")
        seen = page.evaluate("async room => {" + live + """
          const { acts } = await import(new URL('assets/emergence/exhibits.js', document.baseURI));
          const at = (time, begun) => { draw.begin(begun); draw(0, -2, 0, room, time, false, 0, false); return read(canvas).data; };
          const apart = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]) > 40) n++; return n; };
          const over = 10+acts[room].lasts+.1;
          return { going: Math.max(...[2.6, 5, 9].map(s => apart(at(10+s, null), at(10+s, 10)))), after: apart(at(over, null), at(over, 10)) };
        }""", room)
    finally:
        page.close()
    assert seen["going"] > 150, seen
    assert seen["after"] == 0, seen


@pytest.mark.parametrize("room", [0, 4])
def test_a_trace_shows_nothing_of_what_it_has_yet_to_draw(site, room):
    """Two paths share their first two thirds and part after that. While that part is being drawn the two rooms are the
    same picture, shadows and reflections included, but for a pixel or two: a path still to come neither shows nor hides."""
    browser, base = site
    seen = []
    for later in (1, -1):
        page = browser.new_page(viewport={"width": 480, "height": 300})
        try:
            page.clock.set_fixed_time("2026-12-30T18:00:00Z")   # the hands of the clock on the wall are in the picture too
            page.goto(base + "404.html")
            live = LIVE_ROOM.replace("() => []", "i => window.portrait(i)")
            page.evaluate("""later => { const run = shift => Array.from({ length: 4700 }, (_, k) => { const s = k < 3200 ? 1 : later;
                return [Math.sin(k*.02+shift*k*1e-4)*.45, Math.cos(k*.026)*.45, s*Math.sin((k-3200)*.011)*.45]; });
              window.portrait = i => i === 1 ? [run(0), run(1)] : [run(0)]; }""", later)
            seen.append(page.evaluate("async room => {" + live + """
              const at = (time, begun) => { draw.begin(begun); draw(0, -2, 0, room, time, false, 0, false); return Array.from(read(canvas).data); };
              return { drawing: at(16, 10), rest: at(16, null) };
            }""", room))
        finally:
            page.close()
    apart = {k: sum(a != b for a, b in zip(seen[0][k], seen[1][k])) for k in ("drawing", "rest")}
    assert apart["rest"] > 1000, apart
    # Of 432,000 colour values. Two edge pixels differ; skipping the undrawn path in the depth pass alone gave 2,945.
    assert apart["drawing"] < 24, apart


def test_an_exhibit_is_set_going_by_button_or_touch_and_says_what_it_shows(site):
    """The room's one brass button and a tap on the exhibit both start it, the caption follows, and pausing the
    room puts the button away because nothing would move."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".enter-room").click()
        expect(dialog).to_have_attribute("data-space", "0", timeout=ROOM_OPENS)
        begin = dialog.locator(".begin")
        expect(begin).to_be_hidden()
        dialog.locator(".pause-reef").click()
        expect(begin).to_have_text("Release two paths")
        _walk_pose(page)
        assert page.evaluate("since()") == -1
        begin.click()
        expect(dialog.locator(".caption")).to_contain_text("a millionth apart")
        page.wait_for_function("since() > .3", timeout=WALK_WAIT)
        before = page.evaluate("since()")
        # The traced shape hangs in the middle of the view, a little above the horizon.
        page.mouse.click(640, 400)
        page.wait_for_function("v => since() >= 0 && since() < v", arg=before, timeout=WALK_WAIT)
        dialog.locator(".pause-reef").click()
        expect(begin).to_be_hidden()
        dialog.locator(".walk").click()
        expect(begin).to_be_hidden()
        assert not errors, errors
    finally:
        page.close()


@pytest.mark.parametrize("motion", ["no-preference", "reduce"])
def test_a_tap_on_the_floor_walks_there(site, motion):
    """The visitor walks to the tapped spot under a ring that marks it, or stands there at once when they ask
    for less motion. A key takes over, and a tap beyond the floor's edge goes as far as the floor does."""
    browser, base = site
    page = browser.new_page(viewport={"width": 960, "height": 600}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        page.emulate_media(reduced_motion=motion)
        dialog.locator(".walk").click()
        expect(dialog.locator(".walk-view")).to_be_visible(timeout=ROOM_OPENS)
        _walk_pose(page)
        assert page.evaluate("pose()[1]") == 0
        ring = dialog.locator(".footing")
        page.mouse.click(480, 420)
        if motion == "reduce":
            page.wait_for_function("pose()[1] > .8", timeout=WALK_WAIT)
            expect(ring).to_be_hidden()
        else:
            # The ring is drawn round a point, so its element has no size of its own.
            expect(ring).not_to_have_attribute("hidden", "")
            page.wait_for_function("pose()[1] > .8", timeout=WALK_WAIT)
            expect(ring).to_be_hidden(timeout=WALK_WAIT)
        x, y = page.evaluate("pose().slice(0, 2)")
        assert abs(x) < .1 and .8 < y < 4, (x, y)
        # The ring goes once the spot is underfoot, a stride before the visitor stops, so watch for the furthest
        # point from before the key goes down.
        page.evaluate("() => { window.peak = -9; const watch = () => { window.peak = Math.max(peak, pose()[1]); requestAnimationFrame(watch); }; watch(); }")
        page.keyboard.press("ArrowDown")
        page.wait_for_function("pose()[1] < peak-.06", timeout=WALK_WAIT)
    finally:
        page.close()


def test_the_last_step_of_a_move_is_told_to_the_sound(site):
    """What a visitor hears follows where they stand, told at most eight times a second. With less motion asked for a
    tap moves them at once, and a second tap within that pause must still be told, with nothing more pressed."""
    browser, base = site
    page = browser.new_page(viewport={"width": 480, "height": 300}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".walk").click()
        expect(dialog.locator(".walk-view")).to_be_visible(timeout=ROOM_OPENS)
        _walk_pose(page)
        page.evaluate("""() => {
          window.stood = [];
          document.querySelector('.rotunda').addEventListener('stand', event => stood.push(event.detail.slice(0, 2)));
          const view = document.querySelector('.walk-view'), box = view.getBoundingClientRect();
          const tap = down => { for (const type of ['pointerdown', 'pointerup']) view.dispatchEvent(new PointerEvent(type,
            { bubbles:true, isPrimary:true, pointerId:1, button:0, clientX:box.left+240, clientY:box.top+down })); };
          view.setPointerCapture = () => {};
          // A quick device draws both taps and the frame after them within the pause. Software takes longer than
          // that for one picture, so the clock stands still until they are drawn.
          const now = performance.now();
          performance.now = () => now;
          tap(285);
          window.between = pose()[1];
          tap(285);
          setTimeout(() => { delete performance.now; }, 1500);
        }""")
        between, last = page.evaluate("[between, pose()[1]]")
        assert .3 < between < last - .3, "both taps moved the visitor"
        page.wait_for_function("performance.now() > 0 && Object.hasOwn(performance, 'now') === false")
        page.wait_for_function("stood.length && Math.abs(stood.at(-1)[1] - pose()[1]) < .01", timeout=8000)
    finally:
        page.close()


def test_stepping_closer_and_back_moves_through_the_hall(site):
    """With motion allowed the view being left is carried toward the dial until the close-up is ready, and
    gives its pixels back afterwards. With less motion asked for, the view simply changes."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    held = []
    try:
        page.route("**/plinth.webp", lambda route: held.append(route))
        dialog = _open_museum(page, base)
        page.emulate_media(reduced_motion="no-preference")
        cover = dialog.locator(".carried")
        expect(cover).to_have_count(0)
        dialog.locator(".approach").click()
        expect(dialog.locator(".caption")).to_have_text("Lighting the gallery…")
        page.wait_for_timeout(700)
        # The close-up is still on its way: the approach has arrived and the hall is still in view.
        near = cover.evaluate("c => ({ zoom: new DOMMatrix(getComputedStyle(c).transform).a, opacity: +getComputedStyle(c).opacity, shown: c.checkVisibility() })")
        assert near["shown"] and near["opacity"] == 1 and near["zoom"] > 2, near
        assert held, "the close-up was requested"
        held[0].continue_()
        expect(cover).to_have_count(0, timeout=10000)
        expect(dialog.locator(".caption")).to_contain_text("Lorenz")
        page.emulate_media(reduced_motion="reduce")
        dialog.locator(".approach").click()
        expect(cover).to_have_count(0)
        expect(dialog.locator(".approach")).to_have_text("Step closer")
    finally:
        page.close()


def test_one_brass_button_leads_every_museum_view(site):
    """The hall, a close-up, the map and a study room each offer a single filled button, the way on."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    filled = """d => [...d.querySelectorAll('button,a,select')].filter(e => e.checkVisibility() && getComputedStyle(e).backgroundColor === 'rgb(242, 210, 157)').map(e => e.textContent.trim())"""
    try:
        dialog = _open_museum(page, base)
        assert dialog.evaluate(filled) == ["Enter room"]
        dialog.locator(".approach").click()
        expect(dialog.locator(".observe")).to_be_visible()
        page.mouse.move(640, 300)
        page.wait_for_timeout(250)
        assert dialog.evaluate(filled) == ["Enter room"]
        dialog.locator(".plan").click()
        # There is nothing to step toward on the map.
        expect(dialog.locator(".approach")).to_be_hidden()
        page.mouse.move(640, 300)
        page.wait_for_timeout(250)
        assert dialog.evaluate(filled) == ["Enter room"]
        dialog.locator(".enter-room").click()
        expect(dialog).to_have_attribute("data-space", "0", timeout=ROOM_OPENS)
        dialog.locator(".pause-reef").click()
        page.mouse.move(640, 300)
        page.wait_for_timeout(250)
        assert dialog.evaluate(filled) == ["Release two paths"]
    finally:
        page.close()


@pytest.mark.parametrize("width,height", [(375, 812), (1280, 800)])
def test_the_map_opens_the_garden_from_its_glasshouse(site, width, height):
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".plan").click()
        # On a wide screen the garden reaches far beyond the wings; its pavilion end opens it too.
        size = min(width * .88, height * .57)
        page.mouse.click(width / 2 + size * (.47 if width < 600 else .95), height * .43)
        expect(dialog).to_have_attribute("data-space", "7", timeout=ROOM_OPENS)
    finally:
        page.close()


def test_garden_guide_names_its_life_and_feeds_the_koi(site):
    """Identify steps through what is in view and pins it, Feed calls the koi, and Pause stops the garden."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 640}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        dialog = _open_museum(page, base)
        expect(dialog.locator(".garden")).to_be_enabled(timeout=ROOM_OPENS)
        dialog.locator(".garden").click()
        expect(dialog).to_have_attribute("data-space", "7", timeout=ROOM_OPENS)
        # A garden that stands still has no koi to call.
        expect(dialog.locator(".feed")).to_be_hidden()
        names = set()
        for _ in range(4):
            page.mouse.move(180, 300)
            dialog.locator(".species").click()
            expect(dialog.locator(".collection")).to_have_text("Garden guide")
            expect(dialog.locator(".pin")).not_to_have_attribute("hidden", "")
            names.add(dialog.locator("strong").inner_text())
        assert len(names) >= 3, names
        dialog.locator(".pause-reef").press("Enter")
        expect(dialog.locator(".pause-reef")).to_have_text("Pause")
        dialog.locator(".feed").press("Enter")
        expect(dialog.locator("strong")).to_have_text("Nishikigoi")
        expect(dialog.locator(".caption")).to_contain_text("The koi are gathering")
        dialog.locator(".pause-reef").press("Enter")
        expect(dialog.locator(".pause-reef")).to_have_text("Play")
        expect(dialog.locator(".feed")).to_be_hidden()
        # Compare the 3D view alone: the browser may smooth the toolbar's round corners differently each time.
        bare = {"timeout": 60000, "style": ".gallery-top, .gallery-base { visibility: hidden !important; }"}
        still = dialog.locator(".walk-view").screenshot(**bare)
        page.wait_for_timeout(400)
        assert dialog.locator(".walk-view").screenshot(**bare) == still
        assert not errors, errors
    finally:
        page.close()


# What the walk tells the sound: each cue by name, the hour with every step, and how high the eyes are.
_CUES = _UNDRAWN.replace("return one.call(this, at, v);", "if (at && ours(this) && name.get(at) === 'stature') window.stature = v; return one.call(this, at, v);") + """
  window.cues = []; window.hour = null;
  for (const [type, take] of [["cue", e => cues.push(e.detail)], ["stand", e => { window.hour = e.detail[6]; window.at = e.detail; }]])
    addEventListener(type, take, true);"""


@pytest.mark.parametrize("width,height", [(375, 812), (1280, 800)])
def test_the_wave_room_answers_touch_and_keeps_four_hours(site, width, height):
    """The water rings a bell where it is touched, low at the steps and high at the far end. The computer on its desk
    changes the hour, for the picture and the sound both. The swell and the drops are heard without being asked for."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_CUES)
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 9)
        page.wait_for_function("window.at && at[3] === 9 && at[1] > -4.5", timeout=20000)
        caption, begin, computer = dialog.locator(".caption"), dialog.locator(".begin"), page.locator(".terminal")
        expect(begin).to_have_text("Use the computer")
        assert page.evaluate("hour") == 1, "a first visit is at dusk"
        begin.click()
        expect(computer).to_be_visible(timeout=20000)
        computer.get_by_role("button", name="Hour").click()
        for number, said in ((2, "Neon"), (3, "Lavender"), (0, "Noon"), (1, "Dusk")):
            computer.get_by_role("button", name=said).click()
            expect(computer.locator(".terminal-log")).to_contain_text(said + ". ")
            expect(caption).to_contain_text(said + ".")
            page.wait_for_function("n => hour === n", arg=number)
        computer.get_by_role("button", name="Log out").click()
        expect(computer).to_be_hidden()
        page.wait_for_function("cues.includes('lap')", timeout=20000)
        page.wait_for_function("cues.some(cue => cue.startsWith('drip'))", timeout=30000)
        # From the edge of the pool, a tap low in the picture is water near by, and one near the horizon is far off.
        _walk_to(page, 1.8, -4)
        _walk_to(page, 1.8, -1)
        rung = []
        for down in (.80, .62 if width > 600 else .56):
            page.evaluate("() => { cues.length = 0; }")
            page.mouse.click(width * .5, height * down)
            page.wait_for_function("cues.some(cue => cue.startsWith('bell'))")
            rung.append(int(page.evaluate("cues.find(cue => cue.startsWith('bell'))")[4:]) // 2)
        assert rung[0] < rung[1], rung
        # Walking on at the water stops at its edge. A visitor who faces a little to one side slides along it.
        page.keyboard.down("w")
        page.wait_for_function("at[1] > -.5")
        page.wait_for_timeout(1500)
        page.keyboard.up("w")
        x, y = page.evaluate("at.slice(0, 2)")
        assert museum_chaos.walkable(9, x, y) and y > -.6, (x, y)
        page.evaluate("() => { cues.length = 0; }")
        dialog.locator(".feed").press("Enter")
        page.wait_for_function("cues.some(cue => cue.startsWith('bell'))")
        assert not errors, errors
    finally:
        page.close()


@pytest.mark.parametrize("width,height,motion", [(375, 812, "reduce"), (1280, 800, "no-preference")])
def test_the_old_computer_is_a_guide_to_the_museum(site, width, height, motion):
    """Left alone, the computer in the wave room plays its screen saver. Someone who uses it walks up to it, and
    Morningstar Unlimited opens over the room. It lists every place, tells about each, opens what is written about an
    exhibit and takes the visitor there. Escape and the browser's Back both lead out of it to the pool."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion=motion)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_CUES)
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 9)
        page.wait_for_function("window.at && at[3] === 9 && at[1] > -4.5", timeout=20000)
        begin, computer, reader = dialog.locator(".begin"), page.locator(".terminal"), page.locator(".reader")
        log, command = computer.locator(".terminal-log"), computer.get_by_label("Terminal command")

        def use():
            begin.click()
            expect(computer).to_be_visible(timeout=20000)
            page.wait_for_function("document.querySelector('.terminal').getAnimations().length === 0")

        def ask(words):
            command.fill(words)
            command.press("Enter")

        use()
        # They stand at the desk, on the floor, and look at it. The page is told so a moment after the picture.
        page.wait_for_function("Math.hypot(at[0]+2.55, at[1]+1.75) < 1.5")
        x, y, heading = page.evaluate("at.slice(0, 3)")
        assert museum_chaos.walkable(9, x, y) and math.dist((x, y), (-2.55, -1.75)) < 1.5, (x, y)
        assert math.sin(heading) * (-2.55 - x) + math.cos(heading) * (-1.75 - y) > .9
        box = computer.bounding_box()
        assert box["x"] >= 0 and box["y"] >= 0 and box["x"] + box["width"] <= width and box["y"] + box["height"] <= height, box
        computer.get_by_role("button", name="Map").click()
        places = computer.locator(".place")
        expect(places).to_have_count(len(_SPACES))
        named = places.locator(".name").all_inner_texts()
        assert named[0] == "Rotunda" and set(named[1:]) == {name for space, name in _SPACES.items() if space >= 0}, named
        # Everything to press is large enough, and nothing runs out of the glass.
        for left, top, right, bottom in computer.evaluate("""c => [...c.querySelectorAll('button')].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })"""):
            assert right - left >= 44 and bottom - top >= 43.9 and left >= box["x"] and right <= box["x"] + box["width"], (left, top, right, bottom)
        assert computer.locator(".terminal-screen").evaluate("e => e.scrollWidth <= e.clientWidth")
        places.filter(has_text="Glass garden").click()
        expect(log).to_contain_text("A bridge crosses the koi pond")
        # A name is enough to ask; what is typed is only ever text; what it does not know it says.
        for words, answer in (("reef", "Grand aquarium"), ("<b>x</b>", "<b>x</b>: not a command here"), ("about g", "More than one place"), ("go atlantis", "No place here answers"), ("go 11", "You are here")):
            ask(words)
            expect(log).to_contain_text(answer)
        assert log.locator("b").count() == 0
        command.press("ArrowUp")
        expect(command).to_have_value("go 11")
        # From the keyboard, the arrow keys scroll what has gone off the top of the screen, and the place shows its focus.
        ask("map")
        ask("help")
        command.press("Shift+Tab")
        screen = computer.get_by_role("region", name="Terminal screen")
        while not screen.evaluate("e => e === document.activeElement"):
            assert computer.evaluate("c => c.contains(document.activeElement) && document.activeElement.matches('.place')")
            page.keyboard.press("Shift+Tab")
        assert screen.evaluate("e => getComputedStyle(e).outlineStyle") == "solid"
        top = screen.evaluate("e => (e.scrollTop = e.scrollHeight, e.scrollTop)")
        assert top > 0
        page.keyboard.press("ArrowUp")
        page.wait_for_function("top => document.querySelector('.terminal-screen').scrollTop < top", arg=top)
        command.focus()
        # Nobody walks behind the glass.
        was = page.evaluate("at.slice(0, 2)")
        page.keyboard.press("ArrowUp")
        page.wait_for_timeout(300)
        assert page.evaluate("at.slice(0, 2)") == was
        page.keyboard.press("Escape")
        expect(computer).to_be_hidden()
        expect(begin).to_be_focused()
        expect(dialog).to_be_visible()
        use()
        page.go_back()
        expect(computer).to_be_hidden()
        expect(dialog).to_have_attribute("data-space", "9")
        # An exhibit's own page opens beside the pool, and the visitor is still there after it. What it says to try works.
        use()
        ask("read atlantis")
        hint = log.locator("p").last.locator(".key").first.inner_text()
        assert hint.startswith("read "), hint
        ask(hint)
        expect(reader.locator("h1")).to_be_visible(timeout=20000)
        page.keyboard.press("Escape")
        expect(reader).to_be_hidden()
        use()
        ask("read ant")
        expect(reader.locator("h1")).to_have_text("Langton’s Ant", timeout=20000)
        expect(computer).to_be_hidden()
        page.keyboard.press("Escape")
        expect(reader).to_be_hidden()
        expect(dialog).to_have_attribute("data-space", "9")
        # And the way to a place: a study room comes with its own exhibit, as if entered from the hall.
        use()
        ask("go sorting")
        expect(dialog).to_have_attribute("data-space", "8", timeout=ROOM_OPENS)
        expect(dialog.locator(".gallery-nav a")).to_have_attribute("href", re.compile("digital-mailroom"))
        expect(computer).to_be_hidden()
        assert not errors, errors
    finally:
        page.close()


# Where a point of the wave room lies on the screen, from the scale its shader is given.
_PROJECT = """(() => { const P = WebGL2RenderingContext.prototype, name = new WeakMap(), locate = P.getUniformLocation, pair = P.uniform2f;
  P.getUniformLocation = function(program, n) { const at = locate.call(this, program, n); if (at) name.set(at, n); return at; };
  P.uniform2f = function(at, x, y) { if (at && this.canvas.classList?.contains('walk-view') && name.get(at) === 'scale') window.zoom = [x, y]; return pair.call(this, at, x, y); };
  window.spot = (u, v, high, eye = 1.8) => { const [x, y, h, lift] = pose(), dx = u-x, dy = v-y, z = dx*Math.sin(h)+dy*Math.cos(h);
    return [(1+(dx*Math.cos(h)-dy*Math.sin(h))*zoom[0]/z)/2*innerWidth, (1-(high-eye)*zoom[1]/z-lift)/2*innerHeight, z]; }; })()"""


def test_a_tap_in_the_wave_room_is_for_what_the_visitor_sees(site):
    """A tap used to go through whatever stood in the way. From the west walk the door lies behind the computer, and a tap
    on the computer led out of the room. A seat across the pool put the visitor down on another one, or nowhere."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_BRISK + _UNDRAWN + ";" + _PROJECT)
    try:
        dialog = _open_museum(page, base)
        computer = page.locator(".terminal")
        _enter(page, dialog, 9)
        page.wait_for_function("pose()[1] > -4.5", timeout=20000)
        for place in ((-1, -4.6), (-5.6, -4.6), (-7, 6.2)):
            _walk_to(page, *place)

        def face(u, v):
            """Turn until the place is in the middle third of the view."""
            for _ in range(6):
                x, y, heading, _lift = page.evaluate("pose()")
                turn = math.remainder(math.atan2(u - x, v - y) - heading, 2 * math.pi)
                if abs(turn) < .12:
                    return
                far = max(-900, min(900, turn * 1280 / 3))
                page.mouse.move(640 + far / 2, 330)
                page.mouse.down()
                page.mouse.move(640 - far / 2, 330, steps=4)
                page.wait_for_timeout(90)
                page.mouse.up()
                page.wait_for_timeout(60)
            raise AssertionError("never faced it")

        # The computer, with the door in line behind it.
        face(-2.55, -1.75)
        page.mouse.click(*page.evaluate("spot(-2.55, -1.75, 1.04)")[:2])
        expect(computer).to_be_visible(timeout=20000)
        expect(dialog).to_have_attribute("data-space", "9")
        page.keyboard.press("Escape")
        expect(computer).to_be_hidden()
        # Its desk is as good as the computer, and no tap goes through it: not to the door behind it, seen from between
        # the piers, and not to the water.
        _walk_to(page, -3.4, 6.2)
        face(-1.89, -1.61)
        page.mouse.click(*page.evaluate("spot(-1.89, -1.61, .74)")[:2])
        expect(computer).to_be_visible(timeout=20000)
        expect(dialog).to_have_attribute("data-space", "9")
        page.keyboard.press("Escape")
        expect(computer).to_be_hidden()
        for place in ((-7, 6.2), (-7, 1.2), (-5.6, -4.6), (-3, -4.6)):
            _walk_to(page, *place)
        face(-1.84, -1.6)
        page.evaluate("document.querySelector('.rotunda').addEventListener('cue', e => (window.rung ??= []).push(e.detail))")
        page.mouse.click(*page.evaluate("spot(-1.84, -1.6, .74)")[:2])
        expect(computer).to_be_visible(timeout=20000)
        assert not [cue for cue in page.evaluate("window.rung ?? []") if cue.startswith("bell")]
        page.keyboard.press("Escape")
        expect(computer).to_be_hidden()
        # From the walk beside the pool, the far end of its near edge: round the corner, and down there.
        for place in ((-1, -4.6), (-5.6, -4.6), (-7, 1.2), (-5.6, 8.6)):
            _walk_to(page, *place)
        face(4.5, 0)
        page.mouse.click(*page.evaluate("spot(4.5, -.1, 0)")[:2])
        expect(dialog.locator(".rest")).to_have_text("Stand up", timeout=30000)
        page.wait_for_function("Math.abs(pose()[1]+.02) < .03", timeout=20000)
        x, y = page.evaluate("pose().slice(0, 2)")
        assert abs(x - 4.5) < 1.3, (x, y)
        assert not errors, errors
    finally:
        page.close()


_TANK = "<!doctype html><title>Wave Laboratory</title><h1>Sea state 4</h1><button>Bridge</button>"


@pytest.mark.parametrize("width,height,motion", [(320, 640, "reduce"), (375, 812, "reduce"), (1280, 800, "no-preference")])
def test_the_computer_in_the_tide_hall_runs_the_wave_laboratory(site, width, height, motion):
    """The computer on the pier, beside the boat, opens the same Morningstar terminal as the one in the wave room. Its
    first choice runs the owner's Wave Laboratory, of which nothing loads until then. The laboratory's own button, Escape and the
    browser's Back all lead straight back to the Tide hall, and it stops running behind them."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion=motion)
    errors, asked = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_CUES + ";" + _PROJECT)

    def tank(route):
        asked.append(route.request.resource_type)
        route.fulfill(content_type="text/html", body=_TANK)

    page.route("https://exios66.github.io/wave-laboratory/", tank)
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 3)
        page.wait_for_function("window.at && at[3] === 3 && at[1] > -5.2", timeout=20000)
        sail, terminal, lab = dialog.locator(".sail"), page.locator(".terminal"), page.locator(".lab")
        frame, out = page.frame_locator(".lab iframe"), lab.get_by_role("button", name="Exit to Tide hall")
        command = terminal.get_by_label("Terminal command")
        assert not asked and page.locator("iframe").count() == 0

        def opened():
            expect(terminal).to_be_visible(timeout=20000)
            page.wait_for_function("document.querySelector('.terminal').getAnimations().length === 0")

        def use():
            page.mouse.move(width / 2, height / 2)
            page.mouse.move(width / 2 + 9, height / 2)
            sail.click()
            opened()

        def sails():
            expect(lab).to_be_visible(timeout=20000)
            expect(terminal).to_be_hidden()
            expect(frame.get_by_role("heading", name="Sea state 4")).to_be_visible(timeout=20000)
            expect(lab.locator("iframe")).to_have_css("opacity", "1")

        def home():
            expect(lab).to_be_hidden()
            expect(terminal).to_be_hidden()
            # It is taken away, not left to run.
            expect(page.locator("iframe")).to_have_count(0)
            expect(dialog).to_have_attribute("data-space", "3")
            assert dialog.evaluate("d => d.contains(document.activeElement)")

        use()
        page.wait_for_function("Math.hypot(at[0]+1.12, at[1]-4.05) < 1.5")
        x, y, heading = page.evaluate("at.slice(0, 3)")
        assert museum_chaos.walkable(3, x, y)
        assert abs(math.remainder(math.atan2(-1.12 - x, 4.05 - y) - heading, 2 * math.pi)) < .1, "they face it"
        # It is the museum's guide here too, but the hour belongs to the wave room.
        assert not asked
        names = terminal.locator(".terminal-chips button").all_inner_texts()
        assert names == ["Run Wave Lab", "Map", "Help"], names
        command.fill("hour noon")
        command.press("Enter")
        expect(terminal.locator(".terminal-log")).to_contain_text("hour: not a command here")
        for chip in terminal.locator(".terminal-chips button").all():
            assert chip.bounding_box()["height"] >= 43.9
        terminal.get_by_role("button", name="Run Wave Lab").click()
        sails()
        # It fills the glass, inside the window, and its controls can be used and are large enough for a finger.
        box, glass = lab.bounding_box(), lab.locator("iframe").bounding_box()
        assert box["x"] >= 0 and box["y"] >= 0 and box["x"] + box["width"] <= width and box["y"] + box["height"] <= height, box
        assert glass["width"] > box["width"] - 30 and glass["height"] > box["height"] - 100, (box, glass)
        for control in lab.locator(".lab-bar :is(a,button)").all():
            assert control.bounding_box()["height"] >= 44
        assert lab.locator("h2").evaluate("h => h.scrollWidth <= h.clientWidth")
        frame.get_by_role("button", name="Bridge").click()
        expect(lab.locator("a")).to_have_attribute("href", "https://exios66.github.io/wave-laboratory/")
        out.click()
        home()
        # A tap on the machine itself, which the visitor now stands before, and its name typed as anyone would.
        page.mouse.click(*page.evaluate("spot(-1.12, 4.05, 1.17)")[:2])
        opened()
        command.fill("wave lab")
        page.keyboard.press("Enter")
        sails()
        page.go_back()
        home()
        use()
        command.fill("lab")
        page.keyboard.press("Enter")
        sails()
        out.focus()
        page.keyboard.press("Escape")
        home()
        # Without a connection the glass says so, and the next try works.
        page.unroute("https://exios66.github.io/wave-laboratory/")
        page.route("https://exios66.github.io/wave-laboratory/", lambda route: route.abort())
        use()
        terminal.get_by_role("button", name="Run Wave Lab").click()
        expect(lab.locator(".lab-word")).to_contain_text("could not be reached", timeout=20000)
        out.click()
        home()
        page.unroute("https://exios66.github.io/wave-laboratory/")
        page.route("https://exios66.github.io/wave-laboratory/", tank)
        use()
        terminal.get_by_role("button", name="Run Wave Lab").click()
        sails()
        # Leaving the museum takes it along.
        page.evaluate("document.querySelector('.rotunda').close()")
        expect(lab).to_be_hidden()
        expect(page.locator("iframe")).to_have_count(0)
        assert not errors, errors
    finally:
        page.close()


_COLONY = "<!doctype html><title>Langton's Ant</title><h1>Turmites</h1><button>Colony</button>"


@pytest.mark.parametrize("width,height,motion", [(375, 812, "reduce"), (1280, 800, "no-preference")])
def test_the_computer_in_the_lattice_runs_langtons_ant(site, width, height, motion):
    """The machine beside the lattice's door is out of the picture a visitor walks in on. It is Morningstar's, like the
    others, and runs the live simulator behind its own glass. Leaving that leads back to the lattice."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion=motion)
    errors, asked = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_CUES)
    page.add_init_script(_PROJECT)

    def colony(route):
        asked.append(route.request.url)
        route.fulfill(content_type="text/html", body=_COLONY)
    page.route("https://exios66.github.io/langtons-ant/", colony)
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 5)
        page.wait_for_function("window.at && at[3] === 5 && at[1] > -4.5", timeout=20000)
        # Nothing of it stands before the ant's highway as they come in.
        x = page.evaluate("(() => { const [x, , z] = spot(1.55, -4.05, 1.2); return z > .1 ? x : innerWidth * 2; })()")
        assert x > width, x
        sail, terminal, lab = dialog.locator(".sail"), page.locator(".terminal"), page.locator(".lab")
        frame, out = page.frame_locator(".lab iframe"), lab.get_by_role("button", name="Exit to the lattice")
        command = terminal.get_by_label("Terminal command")
        expect(sail).to_have_text("Use the computer")
        assert not asked and page.locator("iframe").count() == 0

        def use():
            sail.click()
            expect(terminal).to_be_visible(timeout=20000)

        def runs():
            expect(lab).to_be_visible(timeout=20000)
            expect(terminal).to_be_hidden()
            expect(frame.get_by_role("heading", name="Turmites")).to_be_visible(timeout=20000)

        def home():
            expect(lab).to_be_hidden()
            expect(page.locator("iframe")).to_have_count(0)
            expect(dialog).to_have_attribute("data-space", "5")
            assert dialog.evaluate("d => d.contains(document.activeElement)")

        use()
        page.wait_for_function("Math.hypot(at[0]-1.88, at[1]+4.30) < 1.5")
        x, y, heading = page.evaluate("at.slice(0, 3)")
        assert museum_chaos.walkable(5, x, y)
        assert abs(math.remainder(math.atan2(1.88 - x, -4.30 - y) - heading, 2 * math.pi)) < .1, "they face it"
        expect(terminal.locator(".host")).to_have_text("morningstar@unlimited")
        expect(terminal.locator(".terminal-card svg .banner")).to_be_visible()
        assert "mail" not in terminal.get_attribute("class").split()
        assert terminal.locator(".terminal-chips button").all_inner_texts() == ["Run the ant", "Map", "Help"]
        terminal.get_by_role("button", name="Run the ant").click()
        runs()
        # It grows into place where motion is welcome, and is measured once it is there.
        lab.evaluate("d => Promise.all(d.getAnimations().map(a => a.finished))")
        box = lab.bounding_box()
        assert box["x"] >= 0 and box["y"] >= 0 and box["x"] + box["width"] <= width and box["y"] + box["height"] <= height, box
        assert lab.locator("h2").evaluate("h => h.scrollWidth <= h.clientWidth")
        for control in lab.locator(".lab-bar :is(a,button)").all():
            assert control.bounding_box()["height"] >= 44
        frame.get_by_role("button", name="Colony").click()
        expect(lab.locator("a")).to_have_attribute("href", "https://exios66.github.io/langtons-ant/")
        out.click()
        home()
        for words in ("ant", "langton's ant", "run"):
            use()
            command.fill(words)
            command.press("Enter")
            runs()
            page.keyboard.press("Escape") if words == "run" else out.click()
            home()
        # "about ant" still tells of the exhibit.
        use()
        command.fill("about ant")
        command.press("Enter")
        expect(terminal.locator(".terminal-log")).to_contain_text("Two rules move an ant")
        # A tap on the machine itself opens it too.
        page.keyboard.press("Escape")
        expect(terminal).to_be_hidden()
        page.wait_for_timeout(600)
        page.mouse.click(*page.evaluate("spot(1.88, -4.30, 1.17)")[:2])
        expect(terminal).to_be_visible(timeout=20000)
        assert not errors, errors
    finally:
        page.close()


@pytest.mark.parametrize("width,height,motion", [(320, 640, "reduce"), (375, 812, "reduce"), (1280, 800, "no-preference")])
def test_the_monitor_on_the_review_desk_runs_the_mailroom_s_own_terminal(site, width, height, motion):
    """The visitor takes the desk's chair, and the monitor before them runs Mailroom Reloaded's terminal: its banner, its
    prompt and its colours. It tells of the mailroom in the case study's numbers, and is the museum's guide as well."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion=motion)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_CUES)
    study = (ROOT / "projects/digital-mailroom.qmd").read_text(encoding="utf-8")
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 8)
        page.wait_for_function("window.at && at[3] === 8 && at[1] > -4.5", timeout=20000)
        feed, terminal, reader = dialog.locator(".feed"), page.locator(".terminal"), page.locator(".reader")
        log, command = terminal.locator(".terminal-log"), terminal.get_by_label("Terminal command")
        expect(feed).to_have_text("Use the computer")

        def use():
            feed.click()
            expect(terminal).to_be_visible(timeout=30000)
            page.wait_for_function("document.querySelector('.terminal').getAnimations().length === 0")

        def ask(words):
            command.fill(words)
            command.press("Enter")

        use()
        expect(dialog.locator(".rest")).to_have_text("Stand up")
        page.wait_for_function("at => Math.hypot(window.at[0]-at[0], window.at[1]-at[1]) < .05", arg=list(museum_chaos.DESK_CHAIR))
        assert terminal.evaluate("t => t.classList.contains('mail') && getComputedStyle(t).getPropertyValue('--tube').trim()") == "#ffb86c"
        expect(terminal.locator(".host")).to_have_text("mailroom@floor")
        expect(terminal.locator("form label")).to_have_text("mailroom@floor:~ $")
        expect(log).to_contain_text("[ ok ] pigeonholes · 3,302 documents")
        expect(log).to_contain_text("[ ok ] review desk · 6 papers waiting")
        expect(log).not_to_contain_text("Morningstar")
        banner, glass = terminal.locator(".terminal-card svg").bounding_box(), terminal.locator(".terminal-screen").bounding_box()
        assert banner["width"] > min(560, glass["width"] - 60) and banner["x"] + banner["width"] <= glass["x"] + glass["width"], (banner, glass)
        # What it knows by itself. Everything fits the glass, and every figure is the case study's.
        for words, answer in (("help", "station by station"), ("route", "0.95"), ("kinds", "Merger agreements"), ("sorters", "qwen3.7-flash"), ("hall", "pigeonhole"), ("neofetch", "LangGraph"), ("theme", "amber"), ("crt off", "crt: off")):
            ask(words)
            expect(log).to_contain_text(answer)
            assert terminal.locator(".terminal-screen").evaluate("e => e.scrollWidth <= e.clientWidth"), words
            assert log.locator(".wide").evaluate_all("all => all.every(e => e.scrollWidth <= e.clientWidth)"), words
        rows = log.locator("table").last.locator("tr").all_inner_texts()[1:]
        table = re.findall(r"^\| ([^|]+?)(?: \([^|]*\))? \| ([\d.]+) \| ([\d.]+)% \| (\d+) \| (\d+) \|", study, re.M)
        assert len(rows) == len(table) == 4
        for name, dollars, _, sent, wrong in table:
            assert any(re.fullmatch(rf"{re.escape(name)}(?: ◂ in use)?\s+\${re.escape(dollars)}\s+{sent}\s+{wrong}", row.strip()) for row in rows), (name, rows)
        ask("theme cyan")
        assert terminal.evaluate("t => getComputedStyle(t).getPropertyValue('--tube').trim()") == "#67e8f9"
        ask("theme amber")
        for button in terminal.locator("button").all():
            assert button.bounding_box()["height"] >= 43.9, button.inner_text()
        # The museum's guide, as on the others.
        for words, answer in (("search koi", "A bridge crosses the koi pond"), ("map", "of 16 seen"), ("go atlantis", "No place here answers"), ("hour noon", "not a command here"), ("lab", "runs the Wave Laboratory"), ("crt on", "crt: on")):
            ask(words)
            expect(log).to_contain_text(answer)
        expect(terminal.locator(".place", has_text="Glass garden")).to_be_visible()
        # The papers on the desk, dealt from here, and back.
        terminal.get_by_role("button", name="Review papers").click()
        review = page.get_by_role("dialog", name="The review desk", exact=True)
        expect(review).to_be_visible(timeout=20000)
        expect(terminal).to_be_hidden()
        page.keyboard.press("Escape")
        expect(review).to_be_hidden()
        use()
        ask("studies")
        log.get_by_role("button", name=re.compile("Mailroom Reloaded")).click()
        expect(reader.locator("h1")).to_have_text("Mailroom Reloaded", timeout=20000)
        page.keyboard.press("Escape")
        expect(reader).to_be_hidden()
        expect(dialog).to_have_attribute("data-space", "8")
        # The next computer is Morningstar's again.
        use()
        ask("go tide")
        expect(dialog).to_have_attribute("data-space", "3", timeout=ROOM_OPENS)
        dialog.locator(".sail").click()
        expect(terminal).to_be_visible(timeout=30000)
        expect(terminal.locator(".host")).to_have_text("morningstar@unlimited")
        assert not terminal.evaluate("t => t.classList.contains('mail')")
        expect(terminal.locator(".terminal-card .star")).to_have_count(1)
        assert not errors, errors
    finally:
        page.close()


@pytest.mark.parametrize("stays", [True, False], ids=["stays", "leaves"])
def test_papers_that_do_not_come_are_missed_only_at_the_desk(site, stays):
    """The review desk's papers fail to load. A visitor still at the desk is told; one who has gone to the garden is not."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    held = []
    page.route("**/review.js*", lambda route: held.append(route))
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 8)
        caption = dialog.locator(".caption")
        with page.expect_request("**/review.js*"):
            dialog.locator(".sail").click()
        if not stays:
            _enter(page, dialog, 7)
            said = caption.inner_text()
        with page.expect_event("requestfailed"):
            held.pop().abort()
        page.wait_for_timeout(300)
        if stays:
            expect(caption).to_contain_text("The papers did not come")
        else:
            assert caption.inner_text() == said
    finally:
        page.close()


@pytest.mark.parametrize("width,height,motion", [(320, 640, "reduce"), (375, 812, "reduce"), (1280, 800, "no-preference")])
def test_a_visitor_decides_the_papers_on_the_review_desk(site, width, height, motion):
    """Seated at the desk, the visitor reads six papers, each written for the museum and saying so, and stamps a kind on
    each. The desk says what the museum files it as and why, and can be started again."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion=motion)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_CUES)
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 8)
        page.wait_for_function("window.at && at[3] === 8 && at[1] > -4.5", timeout=20000)
        sail, review = dialog.locator(".sail"), page.get_by_role("dialog", name="The review desk", exact=True)
        expect(sail).to_have_text("Review desk")
        sail.click()
        expect(review).to_be_visible(timeout=30000)
        expect(dialog.locator(".rest")).to_have_text("Stand up")
        box, seen = review.bounding_box(), []
        assert box["x"] >= 0 and box["y"] >= 0 and box["x"] + box["width"] <= width and box["y"] + box["height"] <= height, box
        said, kinds = review.locator(".review-said"), review.get_by_role("group", name="What is it?").get_by_role("button")
        expect(kinds).to_have_count(5)
        for k in range(6):
            expect(review.locator(".count")).to_have_text(f"Paper {k + 1} of 6")
            expect(review.locator(".made")).to_contain_text("Not a real record")
            wide = review.evaluate("r => [...r.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => [e.tagName, e.className, e.scrollWidth, e.clientWidth])")
            assert not wide, (k, wide)
            for button in review.locator("button:visible").all():
                assert button.bounding_box()["height"] >= 43.9, button.inner_text()
            seen.append(review.locator("pre").inner_text())
            kinds.nth(k % 5).click()
            expect(kinds.nth(k % 5)).to_have_attribute("aria-pressed", "true")
            expect(said).to_contain_text(re.compile("^(Yes, |The museum files it as )"))
            expect(review.locator(".stamp")).to_have_text(kinds.nth(k % 5).inner_text())
            review.locator(".next").click()
        assert len(set(seen)) == 6
        # Started again: the first paper is back, without its stamp.
        expect(review.locator(".count")).to_have_text("Paper 1 of 6")
        expect(review.locator(".stamp")).to_be_hidden()
        kinds.nth(0).click()
        page.keyboard.press("Escape")
        expect(review).to_be_hidden()
        # They are still in the chair, and what they stamped is still stamped.
        expect(dialog.locator(".rest")).to_have_text("Stand up")
        sail.click()
        expect(review.locator(".stamp")).to_be_visible()
        review.get_by_role("button", name="Put away").click()
        dialog.locator(".rest").click()
        expect(dialog.locator(".rest")).to_have_text("Sit down", timeout=20000)
        page.wait_for_timeout(1500)
        x, y = page.evaluate("at.slice(0, 2)")
        assert museum_chaos.walkable(8, x, y), (x, y)
        assert not errors, errors
    finally:
        page.close()


@pytest.mark.parametrize("engine", ["chromium", "firefox", "webkit"])
def test_the_wave_laboratory_is_always_the_one_that_is_live(playwright, engine):
    """GitHub Pages lets a browser keep a page for ten minutes, so the computer in the Tide hall could run the laboratory
    as it was before an update. Each time it is opened it has to be the one that is published at that moment."""
    published, let_go = {"version": 1}, Event()

    class Pages(SimpleHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def end_headers(self):
            self.send_header("Cache-Control", "max-age=600")
            super().end_headers()

        def do_GET(self):
            pages = {"/wave-laboratory/": f"<h1>Laboratory {published['version']}</h1>", "/museum/": "<dialog class=rotunda><button class=sail>Use</button></dialog>"}
            if self.path not in pages:
                return super().do_GET()
            if "laboratory" in self.path:
                let_go.wait(20)
            body = ("<!doctype html><title>Page</title>" + pages[self.path]).encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Pages, directory=ROOT))
    Thread(target=server.serve_forever, daemon=True).start()
    browser = getattr(playwright, engine).launch()
    try:
        base = f"http://127.0.0.1:{server.server_port}"
        context = browser.new_context()
        page = context.new_page()
        page.goto(base + "/museum/")
        page.evaluate("""async () => {
          const { createLab } = await import("/docs/assets/emergence/wavelab.js"), gallery = document.querySelector(".rotunda");
          gallery.showModal();
          window.openLab = createLab(gallery, "/wave-laboratory/");
        }""")
        for version in (1, 2, 3):
            published["version"] = version
            let_go.clear()
            page.evaluate("openLab(undefined, () => {})")
            # Until the new one has come, the link would lead to the one that is kept, so it waits for it as well.
            expect(page.get_by_role("button", name="Exit to Tide hall")).to_be_visible()
            page.wait_for_timeout(300)
            expect(page.locator(".lab a")).to_be_hidden()
            let_go.set()
            expect(page.frame_locator(".lab iframe").get_by_role("heading")).to_have_text(f"Laboratory {version}")
            # The link to it is the plain address, and it finds the same one.
            expect(page.locator(".lab a")).to_be_visible()
            expect(page.locator(".lab a")).to_have_attribute("href", "/wave-laboratory/")
            tab = context.new_page()
            tab.goto(base + "/museum/")
            tab.evaluate("document.body.innerHTML = '<a href=/wave-laboratory/>Own tab</a>'")
            tab.get_by_role("link").click()
            expect(tab.get_by_role("heading")).to_have_text(f"Laboratory {version}")
            tab.close()
            page.get_by_role("button", name="Exit to Tide hall").click()
            expect(page.locator("iframe")).to_have_count(0)
    finally:
        let_go.set()
        browser.close()
        server.shutdown()
        server.server_close()


def test_a_wave_laboratory_that_never_answers_is_given_up(site):
    """A server that takes the request and then says nothing left the glass at "Filling the tank" for good, with no link
    beside it. After twelve seconds the visitor is told, and can try its own tab. Leaving sooner drops the request."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812})
    asked, dropped = [], []
    page.route("**/silent-laboratory/", lambda route: asked.append(route))
    page.on("requestfailed", lambda request: dropped.append(request.url))
    page.clock.install()
    try:
        page.goto(base + "404.html")
        page.evaluate("""async () => {
          document.body.innerHTML = "<dialog class=rotunda><button class=sail>Use</button></dialog>";
          const { createLab } = await import(new URL("assets/emergence/wavelab.js", document.baseURI)), gallery = document.querySelector(".rotunda");
          gallery.showModal();
          window.openLab = createLab(gallery, "/silent-laboratory/");
        }""")
        word, link = page.locator(".lab-word"), page.locator(".lab a")
        for visit in (1, 2):
            page.evaluate("openLab(undefined, () => {})")
            expect(word).to_have_text("Filling the tank…")
            page.clock.run_for(11_000)
            expect(word).to_have_text("Filling the tank…")
            expect(link).to_be_hidden()
            if visit == 1:
                page.get_by_role("button", name="Exit to Tide hall").click()
                page.wait_for_timeout(200)
                assert len(dropped) == 1, "the request outlived the visit"
        page.clock.run_for(2_000)
        expect(word).to_contain_text("could not be reached")
        expect(link).to_be_visible()
        expect(page.locator(".lab iframe")).to_have_count(0)
        assert len(asked) == 2 and len(dropped) == 2
    finally:
        page.close()


def test_the_wave_laboratory_opens_once_and_the_room_holds_still_behind_it(site):
    """Asked for twice while its code was on the way, the laboratory opened, and the second request set the room going
    again behind it: two seas for one device to draw. Someone who has left the terminal meanwhile is not taken to it."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1024, "height": 640}, reduced_motion="no-preference")
    page.add_init_script(_UNDRAWN + """;window.drawn = 0;
      { const draw = WebGL2RenderingContext.prototype.drawElements;
        WebGL2RenderingContext.prototype.drawElements = function(...a) { window.drawn++; return draw.apply(this, a); }; }""")
    page.route("https://exios66.github.io/wave-laboratory/", lambda route: route.fulfill(content_type="text/html", body=_TANK))
    held = []
    page.route(re.compile(r"/wavelab\.js"), lambda route: held.append(route))
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 3)
        terminal, lab = page.locator(".terminal"), page.locator(".lab")
        command = terminal.get_by_label("Terminal command")

        def use():
            page.mouse.move(500, 300)
            page.mouse.move(520, 300)
            dialog.locator(".sail").press("Enter")
            expect(terminal).to_be_visible(timeout=20000)

        def lab_please():
            command.fill("lab")
            command.press("Enter")

        use()
        lab_please()
        expect(terminal.locator(".terminal-log")).to_contain_text("Filling the tank")
        page.keyboard.press("Escape")
        expect(terminal).to_be_hidden()
        use()
        page.wait_for_timeout(200)
        held[0].continue_()
        page.wait_for_timeout(600)
        expect(terminal).to_be_visible()
        assert lab.count() == 0 or not lab.is_visible()
        lab_please()
        lab_please()
        expect(lab.locator("iframe")).to_have_class("ready", timeout=20000)
        page.wait_for_timeout(500)
        drawn = page.evaluate("drawn")
        page.wait_for_timeout(1200)
        assert page.evaluate("drawn") == drawn, "the room stands still behind the laboratory"
        page.locator(".lab-close").click()
        page.wait_for_function("n => drawn > n + 3", arg=drawn, timeout=20000)
        expect(terminal).to_be_hidden()
    finally:
        page.close()


def test_leaving_the_wave_room_takes_its_buttons_and_its_computer_along(site):
    """Back in the guided hall, a glance at another window brought the room's buttons up there. Going to the hall from
    the computer lost the keyboard's place. A lost graphics context left the terminal open over the hall."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_UNDRAWN)

    def use():
        # The controls fade while nobody moves; a hand on the mouse brings them back.
        page.mouse.move(600, 400)
        page.mouse.move(620, 400)
        dialog.locator(".begin").click()
        expect(computer).to_be_visible(timeout=20000)

    try:
        dialog = _open_museum(page, base)
        computer, title = page.locator(".terminal"), dialog.locator(".placard strong")
        _enter(page, dialog, 9)
        use()
        computer.get_by_label("Terminal command").fill("go hall")
        page.keyboard.press("Enter")
        expect(dialog).not_to_have_attribute("data-space", re.compile("."), timeout=ROOM_OPENS)
        expect(dialog.locator(".walk")).to_be_focused()
        before = title.inner_text()
        page.keyboard.press("ArrowRight")
        expect(title).not_to_have_text(before)
        page.evaluate("dispatchEvent(new Event('focus'))")
        for button in (".begin", ".sail", ".feed", ".rest", ".pause-reef"):
            expect(dialog.locator(button)).to_be_hidden()
        _enter(page, dialog, 9)
        use()
        page.evaluate("document.querySelector('.walk-view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
        expect(computer).to_be_hidden()
        expect(dialog.locator(".caption")).to_contain_text("The 3D view was interrupted")
        assert dialog.evaluate("d => d.contains(document.activeElement)")
        assert not errors, errors
    finally:
        page.close()


def test_a_computer_slow_to_load_does_not_call_a_later_visit(site):
    """Asked for in one visit, the terminal must not open over the next one because its code came late."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1024, "height": 640}, reduced_motion="reduce")
    page.add_init_script(_UNDRAWN)
    held = []
    page.route(re.compile(r"/terminal\.js"), lambda route: held.append(route))
    try:
        dialog = _open_museum(page, base)
        computer = page.locator(".terminal")

        def press(button):
            page.mouse.move(500, 300)
            page.mouse.move(520, 300)
            dialog.locator(button).click()

        _enter(page, dialog, 9)
        press(".begin")
        while not held:
            page.wait_for_timeout(50)
        press(".walk")
        expect(dialog).not_to_have_attribute("data-space", re.compile("."))
        _enter(page, dialog, 9)
        with page.expect_response(re.compile(r"/terminal\.js")):
            held[0].continue_()
        page.wait_for_timeout(700)
        assert computer.count() == 0 or not computer.is_visible()
        press(".begin")
        expect(computer).to_be_visible(timeout=20000)
    finally:
        page.close()


def test_the_wave_room_leaves_the_graphics_as_it_found_them(site):
    """With effects off, the texture unit the room drew with stayed chosen, and the hall's seven medallions then showed one
    wrong picture. A device without the memory for the room's picture gets the fallback and not a black room."""
    browser, base = site
    page = browser.new_page(viewport={"width": 480, "height": 300})
    try:
        page.goto(base + "404.html")
        seen = page.evaluate("""async () => {
          const { wavePass } = await import(new URL('assets/emergence/waveroom.js', document.baseURI));
          const gl = document.createElement('canvas').getContext('webgl2'), scene = null;
          const shot = { time:0, camera:[0,-4.4,0,1,1.8], zoom:[1,1], lift:0, w:64, h:48 }, room = wavePass(gl, scene);
          gl.canvas.width = 64; gl.canvas.height = 48;
          room.draw(shot, null);
          const unit = gl.getParameter(gl.ACTIVE_TEXTURE)-gl.TEXTURE0, target = gl.getParameter(gl.FRAMEBUFFER_BINDING), wrong = gl.getError();
          gl.checkFramebufferStatus = () => gl.FRAMEBUFFER_UNSUPPORTED;
          let said = '';
          try { room.draw({ ...shot, w:80 }, null); } catch (error) { said = error.message; }
          return { unit, target, wrong, said };
        }""")
        assert seen == {"unit": 0, "target": None, "wrong": 0, "said": "Incomplete render target"}
    finally:
        page.close()


@pytest.mark.parametrize("motion", ["no-preference", "reduce"])
def test_a_visitor_sits_by_the_pool_and_in_an_alcove(site, motion):
    """On the pool's edge the visitor sits low with the water ahead. On an alcove's bench they look out over the pool.
    A step or the button puts them back on the floor."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion=motion)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_CUES)
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 9)
        page.wait_for_function("window.at && at[3] === 9 && at[1] > -4.5", timeout=20000)
        # From the door one press walks to the edge of the pool and sits down there.
        rest = dialog.locator(".rest")
        for way, eyes, seat in (([], .83, (-.5, .5, -.05, .02)), ([(1.8, -1)], .83, (1.2, 2.4, -.05, .02)), ([(-1, -4.6), (-5.6, -4.6), (-5.9, 1.2), (-8, 1.2)], 1.2, (-9.4, -9.3, .1, 2.3))):
            for spot in way:
                _walk_to(page, *spot)
            expect(rest).to_have_text("Sit down")
            stood = page.evaluate("at.slice(0, 2)")
            rest.click()
            expect(rest).to_have_text("Stand up")
            page.wait_for_function("eyes => Math.abs(stature - eyes) < .001", arg=eyes)
            page.wait_for_timeout(200)
            x, y = page.evaluate("at.slice(0, 2)")
            left, right, south, north = seat
            assert left <= x <= right and south <= y <= north, (x, y)
            assert dialog.evaluate(CONTROL_FAULTS) == []
            rest.click()
            page.wait_for_function("stature === 1.8")
            page.wait_for_timeout(200)
            if way:
                assert math.dist(page.evaluate("at.slice(0, 2)"), stood) < .4
        assert not errors, errors
    finally:
        page.close()


@pytest.mark.parametrize("space, title, ask, named, near, on", [
    (7, "Glass garden", ".feed", "Nishikigoi", (0, 10.6), [(0, 14.4), (0, 19.6), (0, 23.0)]),
    (6, "Grand aquarium", ".species", None, (0, -2.6), [(0, 2.5), (0, 6.5)]),
])
def test_a_name_leaves_the_placard_once_the_visitor_has_walked_on(site, space, title, ask, named, near, on):
    """What Identify or Feed names stays on the placard while the visitor is near it or can see it. Once they have
    walked on and it is out of sight, the room's own title and hint return, and Identify still works."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_BRISK + _UNDRAWN)
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, space)
        page.wait_for_function("pose()[1] > %s" % (-5.4 if space == 6 else -4.5), timeout=15000)
        name, hint = dialog.locator(".placard strong"), dialog.locator(".placard .caption")
        expect(name).to_have_text(title)
        own = hint.inner_text()
        _walk_to(page, *near)
        dialog.locator(ask).click()
        expect(name).not_to_have_text(title)
        if named:
            expect(name).to_have_text(named)
        # A step or two aside changes nothing.
        page.keyboard.press("ArrowUp")
        page.wait_for_timeout(250)
        expect(name).not_to_have_text(title)
        for spot in on:
            _walk_to(page, *spot)
        # Turning right round, there comes a moment when it cannot be seen.
        page.keyboard.down("ArrowRight")
        expect(name).to_have_text(title, timeout=15000)
        page.keyboard.up("ArrowRight")
        expect(hint).to_have_text(own)
        expect(dialog.locator(".field-art")).to_be_hidden()
        expect(dialog.locator(".pin")).to_be_hidden()
        assert not errors, errors
    finally:
        page.close()


def test_each_sky_has_one_moon_where_it_says(site):
    """Four rooms have a moon. It used to be part of a painting that hung on all four walls, so a visitor who turned round
    found three more. It is drawn in the sky now: bright where the room says it hangs, and in no other quarter."""
    browser, base = site
    page = browser.new_page(viewport={"width": 640, "height": 400})
    try:
        page.goto(base + "404.html")
        # The pixels as bright as the moon's face in a small square round its place, and in the same square a quarter-turn on each time.
        moons = page.evaluate("""async () => {
          document.body.innerHTML = '<div class="rotunda"><select class="quality"><option value="auto"></select><canvas style="display:block;width:640px;height:400px"></canvas></div>';
          const { renderer } = await import(new URL('assets/emergence/walk.js', document.baseURI)), { places } = await import(new URL('assets/emergence/firmament.js', document.baseURI));
          const canvas = document.querySelector('canvas'), clear = Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
          const draw = await renderer(canvas, Array(6).fill(clear), () => [], new AbortController().signal);
          const gl = canvas.getContext('webgl2'), found = {}, turn = Math.PI/180;
          for (const room of Object.keys(places).map(Number).filter(room => places[room]?.moon)) found[room] = [0, 1, 2, 3].map(quarter => {
            const { bearing, high } = places[room].moon, [x, y] = { 4: [0, -4.4], 7: [0, 7.4] }[room] ?? [0, -2];
            let up;
            for (const look of [-.2, -.6, -1, -1.4, -1.8]) {
              draw(x, y, bearing*turn+quarter*Math.PI/2, room, 4, false, 0, false, look);
              up = Math.round(canvas.height/2*(1+Math.tan(high*turn)*draw.view.sy+draw.view.lift));
              if (up < canvas.height-30) break;
            }
            const size = 28, pixels = new Uint8Array(size*size*4);
            gl.readPixels(canvas.width/2-size/2, up-size/2, size, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
            let count = 0;
            for (let i = 0; i < pixels.length; i += 4) count += pixels[i] > 185 && pixels[i+1] > 170 && pixels[i+2] > 140;
            return count;
          });
          return found;
        }""")
        assert set(moons) == {"1", "3", "4", "7"}
        for room, (there, *others) in moons.items():
            assert there > 12 and max(others) < there / 4, moons
    finally:
        page.close()


_SKY_RIG = """
  const at = name => new URL('assets/emergence/'+name, document.baseURI);
  // The walk's own copy of the sky: the page's files carry a version, and another address would be another copy.
  const walk = await (await fetch(at('walk.js'))).text(), { renderer } = await import(at('walk.js'));
  const firmament = await import(at(walk.match(/firmament\\.js(?:\\?v=\\w+)?/)[0]));
  const { places, nightOver } = firmament, rad = Math.PI/180;
  async function rig() {
    const box = document.createElement('div');
    box.className = 'rotunda';
    box.innerHTML = '<select class="quality"><option value="auto"></select><canvas style="display:block;width:640px;height:400px"></canvas>';
    document.body.append(box);
    const canvas = box.querySelector('canvas'), clear = Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
    const draw = await renderer(canvas, Array(6).fill(clear), () => [], new AbortController().signal), gl = canvas.getContext('webgl2');
    return { canvas, draw, look(room, x, y, turn, up) { draw(x, y, turn, room, 4, false, 0, false, up); },
      read(left, low, wide, high) { const pixels = new Uint8Array(4*wide*high); gl.readPixels(left, low, wide, high, gl.RGBA, gl.UNSIGNED_BYTE, pixels); return pixels; } };
  }
"""


def _sky(browser, base, script):
    page = browser.new_page(viewport={"width": 640, "height": 400})
    try:
        page.goto(base + "404.html")
        return page.evaluate("async () => {" + _SKY_RIG + script + "}")
    finally:
        page.close()


def test_the_milky_way_crosses_the_whole_ceiling_of_twin_orbits(site):
    """The galaxy's own plane, found from its pole and its centre in the star atlases, is the bright band overhead: from one
    side of the sky to the other, and well above the sky far from it."""
    browser, base = site
    found = _sky(browser, base, """
      const { canvas, draw, look, read } = await rig();
      await draw.sky.prepare(nightOver(0));
      const sphere = (a, b) => [Math.cos(b*rad)*Math.cos(a*rad), Math.cos(b*rad)*Math.sin(a*rad), Math.sin(b*rad)];
      // J2000: the pole at 192.859, 27.128 and the centre at 266.405, -28.936 degrees.
      const pole = sphere(192.859, 27.128), centre = sphere(266.405, -28.936);
      const side = [pole[1]*centre[2]-pole[2]*centre[1], pole[2]*centre[0]-pole[0]*centre[2], pole[0]*centre[1]-pole[1]*centre[0]];
      const sky = firmament.skyOver(0), out = { on: [], off: [] };
      const bright = (l, b) => {
        const [p, q, r] = sphere(l, b), d = firmament.apply(sky, [0,1,2].map(i => centre[i]*p+side[i]*q+pole[i]*r));
        const high = Math.asin(d[2]);
        if (high < 25*rad || high > 80*rad) return;
        for (const up of [-.2, -.6, -1, -1.4, -1.8]) {
          look(0, 0, -2, Math.atan2(d[0], d[1]), up);
          const row = Math.round(canvas.height/2*(1+Math.tan(high)*draw.view.sy+draw.view.lift));
          if (row < 20 || row > canvas.height-20) continue;
          const pixels = read(canvas.width/2-8, row-8, 16, 16), light = [];
          for (let i = 0; i < pixels.length; i += 4) light.push(pixels[i]+pixels[i+1]+pixels[i+2]);
          return light.sort((m, n) => m-n)[light.length >> 1];
        }
      };
      for (let l = -180; l < 180; l += 6) { const light = bright(l, 0); if (light !== undefined) out.on.push([l, light]); }
      for (const b of [-60, -45, 45, 60]) for (let l = -180; l < 180; l += 15) { const light = bright(l, b); if (light !== undefined) out.off.push(light); }
      return out;
    """)
    band, rest = sorted(light for _, light in found["on"]), sorted(found["off"])
    dark = rest[len(rest) // 2]
    along = [place for place, _ in found["on"]]
    assert len(rest) > 15 and max(along) - min(along) >= 96, found
    assert band[len(band) // 2] > 1.8 * dark, found
    assert sum(light > 1.2 * dark for light in band) > .8 * len(band), found


@pytest.mark.parametrize("width, height", [(375, 812), (1280, 800)])
def test_the_entrance_s_words_stand_clear_of_its_pale_paving(site, width, height):
    """What is behind the placard is the court's paving, floodlit. Nineteen twentieths of it must leave the words AAA contrast,
    and the ways out above keep 14 px on a phone without leaving the screen."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        page.locator(".museum-entry").click()
        expect(page.locator(".rotunda")).to_have_attribute("data-space", "14", timeout=60000)
        page.wait_for_timeout(500)
        ways = page.locator(".ways button:visible, .tools > :visible").evaluate_all(
            "all => all.map(el => { const r = el.getBoundingClientRect(); return [parseFloat(getComputedStyle(el).fontSize), r.left, r.right, el.scrollWidth-el.clientWidth]; })")
        assert len(ways) > 3 and all(size >= 14 and left >= 0 and right <= width and over <= 1 for size, left, right, over in ways), ways
        page.add_style_tag(content="#museum * { -webkit-text-fill-color: transparent !important; }")
        behind = page.evaluate("""async png => {
          const picture = await createImageBitmap(await (await fetch('data:image/png;base64,'+png)).blob());
          const pen = new OffscreenCanvas(picture.width, picture.height).getContext('2d');
          pen.drawImage(picture, 0, 0);
          const light = ([r, g, b]) => [r, g, b].map(v => v/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4).reduce((sum, v, k) => sum+v*[.2126, .7152, .0722][k], 0);
          return ['.collection', '.placard strong', '.placard .caption'].map(name => {
            const el = document.querySelector('#museum '+name), range = document.createRange(), s = getComputedStyle(el), ratios = [];
            range.selectNodeContents(el);
            const r = range.getBoundingClientRect(), ink = light(s.color.match(/[\\d.]+/g).map(Number));
            const { data } = pen.getImageData(Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height));
            for (let i = 0; i < data.length; i += 4) { const back = light(data.subarray(i, i+3)); ratios.push((Math.max(ink, back)+.05)/(Math.min(ink, back)+.05)); }
            return { name, reached: ratios.sort((a, b) => a-b)[Math.floor(ratios.length/20)], asked: parseFloat(s.fontSize) >= 24 ? 4.5 : 7 };
          });
        }""", base64.b64encode(page.screenshot(scale="css")).decode())
        assert all(words["reached"] >= words["asked"] for words in behind), behind
    finally:
        page.close()


def test_opening_the_museum_fetches_no_picture_twice(site):
    """The build writes a version after the names it can see in a module. A picture asked for with it in one place and without
    it in another is two addresses to a browser, and was 393 KB downloaded again on the way in."""
    browser, base = site
    page = browser.new_page(viewport={"width": 640, "height": 400}, reduced_motion="reduce")
    fetched = {}
    page.on("request", lambda request: fetched.setdefault(request.url.split("?")[0], set()).add(request.url))
    try:
        page.goto(base + "emergence.html")
        page.locator(".login").click()
        page.locator(".museum-entry").click()
        expect(page.locator(".rotunda")).to_have_attribute("data-space", "14", timeout=60000)
        _through_the_doors(page)
        page.wait_for_timeout(1500)
        assert any(url.endswith("atrium.webp") for url in fetched), fetched
        assert not {url: every for url, every in fetched.items() if len(every) > 1}
    finally:
        page.close()


def test_the_names_of_the_constellations_are_whole_on_every_wall_of_the_sky(site):
    """A name lies flat on the box its sky is painted on, and a wall that slants away used to cut off an end of it ("gnus" for
    Cygnus). Drawn with and without regard to what stands in front, most of their ink must be the same: a fifth of it is
    behind the rooms' own beams and blocks, and with the walls in the way it was over a third."""
    browser, base = site
    found = _sky(browser, base, """
      const { canvas, draw, look, read } = await rig(), gl = canvas.getContext('webgl2'), out = {};
      const { length } = (await (await fetch(at('firmament/figures.json'))).json()), asked = gl.drawArraysInstanced.bind(gl);
      let through = false, names = 0;
      // With motion off the names stand at once at their full strength.
      draw.still = true;
      gl.drawArraysInstanced = (kind, first, count, copies) => {
        const named = gl.getUniformLocation(gl.getParameter(gl.CURRENT_PROGRAM), 'tall');
        if (named) { names++; if (through === null) return; if (through) gl.disable(gl.DEPTH_TEST); }
        asked(kind, first, count, copies);
        if (named && through) gl.enable(gl.DEPTH_TEST);
      };
      for (const room of [1, 3]) {
        await draw.sky.prepare(nightOver(room));
        draw.sky.look(-1, 1);
        let whole = 0, lost = 0;
        for (const turn of [0, 1, 2, 3, 4, 5]) {
          const shot = mode => { through = mode; look(room, 0, -4, turn, -1.1); return read(0, 0, canvas.width, canvas.height); };
          const none = shot(null), seen = shot(false), all = shot(true);
          for (let i = 1; i < all.length; i += 4) if (all[i]-none[i] > 12) { whole++; if (seen[i]-none[i] < (all[i]-none[i])/3) lost++; }
        }
        out[room] = { whole, lost: lost/whole };
      }
      return { out, names };
    """)
    assert found["names"] > 0, found
    for room, ink in found["out"].items():
        assert ink["whole"] > 300 and ink["lost"] < .28, found


def test_the_sky_shows_through_the_glass_of_the_indoor_rooms(site):
    """The sorting hall and the wave room have a real sky over their glass: looking up, part of the view is different once
    it has arrived, where two pictures without it are the same to the last pixel."""
    browser, base = site
    changed = _sky(browser, base, """
      const out = {};
      for (const [room, x, y, up] of [[8, 0, -3, -1.1], [9, 0, -4.4, -.9]]) {
        const { canvas, draw, look, read } = await rig();
        const all = () => read(0, 0, canvas.width, canvas.height);
        look(room, x, y, 0, up); look(room, x, y, 0, up);
        const before = all();
        look(room, x, y, 0, up);
        const again = all();
        await draw.sky.prepare(nightOver(room));
        look(room, x, y, 0, up);
        const after = all(), share = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) n += Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]) > 9; return 4*n/a.length; };
        out[room] = [share(before, again), share(before, after)];
      }
      return out;
    """)
    for still, sky in changed.values():
        assert still == 0 and sky > .02, changed


def test_each_of_the_hall_s_windows_looks_out_on_its_own_room_s_night(site):
    """The picture behind each bay has the colours of that room's sky, and not those of another's."""
    browser, base = site
    off = _sky(browser, base, """
      const image = new Image();
      image.src = at('murals.webp');
      await image.decode();
      const { rooms, pixels } = firmament.windows, canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(image, 0, 0);
      const across = Math.round(image.width/pixels), hue = ([r, g, b]) => { const sum = r+g+b; return [r/sum, g/sum, b/sum]; };
      const seen = rooms.map((_, i) => {
        const data = ctx.getImageData(i%across*pixels+pixels*.1, Math.floor(i/across)*pixels+pixels*.05, pixels*.8, pixels*.4).data, sum = [0, 0, 0];
        for (let k = 0; k < data.length; k += 4) for (let c = 0; c < 3; c++) sum[c] += (data[k+c]/255)**2.2;
        return hue(sum);
      });
      return { size: [image.width, image.height, pixels], seen };
    """)
    seen = off["seen"]
    assert len(seen) == 6
    for a, b in itertools.combinations(seen, 2):
        assert math.dist(a, b) > .02, off
    # The aurora's green, the grove's magenta and the evening's orange stand out in their own windows.
    assert max(range(6), key=lambda i: seen[i][1] - seen[i][0]) in (3, 5), off
    assert max(range(6), key=lambda i: seen[i][0]) == 4, off


def test_a_horizon_that_comes_late_leaves_the_next_room_s_alone(site):
    """A room opens without waiting for ever for its sky. Gone on from there, its horizon came after the next room's and took its place."""
    browser, base = site
    ready = _sky(browser, base, """
      const { draw } = await rig(), ask = window.fetch;
      let release;
      const held = new Promise(go => { release = go; });
      window.fetch = async (what, ...rest) => { if (String(what).includes('airfield')) await held; return ask(what, ...rest); };
      const first = draw.sky.prepare(nightOver(1)), stands = () => [1, 2].map(room => draw.sky.ready(nightOver(room))), out = [];
      await draw.sky.prepare(nightOver(2));
      out.push(stands());
      release();
      await first;
      out.push(stands());
      await draw.sky.prepare(nightOver(1));
      out.push(stands());
      return out;
    """)
    assert ready == [[False, True], [False, True], [True, False]]


def test_each_of_the_hall_s_windows_has_its_own_room_s_stars(site):
    """Where the brightest stars of a room's sky fall in a window, the picture has a point of light. Of the six skies only the
    window's own fits it, so no two can have changed places."""
    browser, base = site
    found = _sky(browser, base, """
      const image = new Image();
      image.src = at('murals.webp');
      await image.decode();
      const { rooms, pixels, behind, size, low, horizon } = firmament.windows, across = Math.round(image.width/pixels);
      const ctx = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }).getContext('2d', { willReadFrequently: true });
      ctx.drawImage(image, 0, 0);
      const { n, at: star } = firmament.unpacked(await (await fetch(at('firmament/stars.bin'))).arrayBuffer());
      // The view through each window as scripts/build/make-murals.cjs takes it.
      const closer = [1.1, 1.75, 1, 1, 1, 1.1], far = 7.58+behind, lift = 2*(horizon-low)/size-1;
      return rooms.map((_, i) => {
        const { data } = ctx.getImageData(i%across*pixels, Math.floor(i/across)*pixels, pixels, pixels), light = (x, y) => { const k = 4*(y*pixels+x); return data[k]+data[k+1]+data[k+2]; };
        const fits = room => {
          const sky = firmament.skyOver(room, 40), zoom = 2*closer[i]*far/size, peaks = [];
          for (let k = 0; k < n && peaks.length < 25; k++) {
            const [x, y, z] = firmament.apply(sky, [star[3*k], star[3*k+1], star[3*k+2]]);
            if (y < .1 || z/y < .25) continue;
            const u = Math.round((zoom*x/y+1)/2*pixels), v = Math.round((1-zoom*z/y-lift)/2*pixels);
            if (u < 12 || v < 12 || u > pixels-13 || v > pixels-13) continue;
            let peak = 0, sum = 0;
            for (let dx = -10; dx <= 10; dx++) for (let dy = -10; dy <= 10; dy++) { const l = light(u+dx, v+dy); sum += l/441; if (Math.abs(dx) < 3 && Math.abs(dy) < 3) peak = Math.max(peak, l); }
            peaks.push(peak-sum);
          }
          return [peaks.length, peaks.sort((a, b) => a-b)[peaks.length >> 1] ?? 0];
        };
        return rooms.map(fits);
      });
    """)
    for window, fits in enumerate(found):
        assert all(stars >= 10 for stars, _ in fits), (window, found)
        own, others = fits[window][1], [peak for room, (_, peak) in enumerate(fits) if room != window]
        assert own > 60 and own > 2 * max(others), (window, found)


def test_the_court_s_lamp_posts_and_columns_are_where_the_chaos_run_has_them(site):
    """The chaos run checks each step against a plan of its own. Both plans say the same of every spot before the museum."""
    browser, base = site
    spots = [(x / 4 + .04, y / 4 + .04) for x in range(-50, 51) for y in range(-176, 54)]
    spots += [(side * x, y) for side in (-1, 1) for x, y in ((4.55, -26.6), (4.55, -3), (4.1, -26.6), (3.9, -26.6))]
    walks = _sky(browser, base, "const { entrancePath } = await import(at('portico.js')); return " + json.dumps(spots) + ".map(([x, y]) => entrancePath(x, y));")
    assert not [spot for spot, walk in zip(spots, walks) if walk != museum_chaos.before_the_doors(abs(spot[0]), spot[1])]
    assert [museum_chaos.before_the_doors(x, y) for x, y in ((4.55, -26.6), (4.55, -3), (3.9, -26.6))] == [False, False, True]


@pytest.mark.parametrize("lost", ["atrium.webp", "entrance.png"])
def test_a_chaos_run_settles_before_an_entrance_that_did_not_load(site, lost):
    """The picture of the front stays up and says so. Nothing is still loading then, and the run goes on from there."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
    try:
        chaos = museum_chaos.MuseumChaos(page, base, 1)
        chaos.install()
        # The browser's own report of the lost file is no fault of the museum's.
        chaos.faults = True
        page.route(f"**/{lost}*", lambda route: route.abort())
        chaos.start()
        page.locator(".museum-entry").click()
        expect(page.locator(".rotunda").get_by_role("button", name="Try again")).to_be_visible(timeout=ROOM_OPENS)
        began = time.monotonic()
        chaos.settle()
        assert time.monotonic() - began < 20
    finally:
        page.close()


def test_the_tide_hall_s_water_mirrors_its_aurora(site):
    """The same waves at the same moment, under the same sky with its aurora and without: the water near the pier turns
    greener under it, so it is that sky it gives back."""
    browser, base = site
    water = _sky(browser, base, """
      const out = {};
      for (const lit of [true, false]) {
        places[3].aurora = lit;
        const { canvas, draw, look, read } = await rig();
        await draw.sky.prepare(nightOver(3));
        look(3, 0, -2, .9, 0);
        const pixels = read(0, 0, canvas.width, Math.round(canvas.height*.35)), sum = [0, 0, 0];
        for (let i = 0; i < pixels.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += pixels[i+c];
        out[lit] = sum.map(v => 4*v/pixels.length);
      }
      return out;
    """)
    lit, dark = water["true"], water["false"]
    gain = [a - b for a, b in zip(lit, dark)]
    # Nothing else differs between the two pictures, so any gain at all is the aurora's.
    assert gain[1] > .2 and gain[1] > gain[0] and gain[1] > gain[2], water


_COURT = """
      document.body.innerHTML = '<div class="rotunda"><select class="quality"><option value="auto"></select><canvas style="display:block;width:640px;height:400px"></canvas></div>';
      const { forecourt } = await import(at('forecourt.js')), { mirroredUnit } = await import(at('facade.js'));
      const canvas = document.querySelector('canvas'), clear = Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
      const draw = await renderer(canvas, Array(6).fill(clear), () => [], new AbortController().signal), gl = canvas.getContext('webgl2');
      await forecourt(draw, { go() {}, ride() {}, time: () => 1, still: () => true, here: () => true, sing() {}, paint() {} });
      // Unless told otherwise, before the south end of the left pool, looking along it at the steps.
      const shot = (time, x = -7, y = -27.6, heading = .05) => { draw(x, y, heading, 14, time, false, 0, false, .1); const w = canvas.width, h = canvas.height, all = new Uint8Array(4*w*h); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, all); return { w, h, all }; };
"""


def test_the_trees_outside_stand_whichever_way_a_visitor_looks(site):
    """Trees behind the visitor are not drawn. Those on both sides are, looking up to the museum and back down the court."""
    browser, base = site
    seen = _sky(browser, base, _COURT + """
      const out = {};
      for (const [name, x, y, heading] of [['towards', 0, -34, 0], ['back', 0, -8, Math.PI], ['left', 0, -16, -Math.PI/2], ['right', 0, -16, Math.PI/2]]) {
        const { w, h, all } = shot(1, x, y, heading), green = [0, 0];
        for (let r = Math.floor(h*.42); r < h; r++) for (let c = 0; c < w; c++) { const i = 4*(r*w+c); if (all[i+1] > 24 && all[i+1] > 1.15*all[i] && all[i+1] > 1.25*all[i+2]) green[c < w/2 ? 0 : 1]++; }
        out[name] = green.map(n => 100*n/(w*h));
      }
      return { error: gl.getError(), out };
    """)
    assert seen["error"] == 0, seen
    assert all(min(sides) > .4 for sides in seen["out"].values()), f"leaves, in percent of the picture, left and right: {seen}"


def test_the_leaves_outside_give_off_no_light(site):
    """Each point of a picture keeps how much light it gives off, and the glow is made from that. Before it is made, the leaves
    are looked up there: they give off none, and the lamps do."""
    browser, base = site
    seen = _sky(browser, base, _COURT + """
      document.querySelector('.quality').options[0].value = 'uhd';
      shot(1, 0, -34, 0);
      const own = gl.drawArrays; let scene = null;
      // The first pass over the finished picture works the glow out from it.
      gl.drawArrays = (...a) => {
        const program = gl.getParameter(gl.CURRENT_PROGRAM), image = gl.getUniformLocation(program, 'image');
        if (!scene && image && gl.getAttachedShaders(program).some(shader => gl.getShaderSource(shader).includes('max(c.a'))) {
          gl.activeTexture(gl.TEXTURE0+gl.getUniform(program, image));
          const picture = gl.getParameter(gl.TEXTURE_BINDING_2D), was = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), to = gl.createFramebuffer(), w = canvas.width, h = canvas.height;
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, to); gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
          const real = gl.getFramebufferAttachmentParameter(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE) === gl.FLOAT;
          const all = real ? new Float32Array(4*w*h) : new Uint8Array(4*w*h);
          gl.readPixels(0, 0, w, h, gl.RGBA, real ? gl.FLOAT : gl.UNSIGNED_BYTE, all);
          scene = { w, h, all: real ? all : Float32Array.from(all, v => v/255) };
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, was); gl.deleteFramebuffer(to);
        }
        return own.apply(gl, a);
      };
      shot(1, 0, -34, 0);
      gl.drawArrays = own;
      if (!scene) return { scene };
      let leaves = 0, shining = 0, lamps = 0;
      for (let i = 0; i < scene.all.length; i += 4) {
        const [r, g, b, light] = scene.all.subarray(i, i+4);
        if (g > .09 && g > 1.15*r && g > 1.25*b) { leaves++; shining += light > .25; } else if (r > .7 && r > 1.15*b) lamps += light > .5;
      }
      return { error: gl.getError(), leaves, shining, lamps };
    """)
    assert seen["error"] == 0 and seen["leaves"] > 1500 and seen["lamps"] > 50, seen
    assert seen["shining"] < .02 * seen["leaves"], f"leaves that shine: {seen}"


@pytest.mark.parametrize("plan,picture", [("grove", "foliage"), ("orchard", "blossom")])
def test_no_leaf_is_cut_off_by_its_card(site, plan, picture):
    """Every spray is drawn on a four-sided card that leaves out what is empty of its picture, and nothing else."""
    browser, base = site
    lost = _sky(browser, base, """
      const { outlines } = await import(at('PLAN.js')), sheet = await createImageBitmap(await (await fetch(at('firmament/PICTURE.webp'))).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      const canvas = new OffscreenCanvas(sheet.width, sheet.height), paper = canvas.getContext('2d'), side = sheet.width;
      paper.drawImage(sheet, 0, 0);
      // The garden's cards are upright: their sides stand as far out at the foot as at the top.
      return outlines.map(row => row.length === 3 ? [row[0], row[0], row[1], row[1], row[2]] : row).map(([a, b, c, d, top], k) => {
        const { data } = paper.getImageData(0, k*side, side, side);
        let leaf = 0, out = 0;
        for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
          if (data[4*(y*side+x)+3] < 80) continue;
          const v = (1-(y+.5)/side)/top, u = (x+.5)/side-.5;
          leaf++; out += v > 1 || u < a+(b-a)*v || u > c+(d-c)*v;
        }
        return [leaf, out];
      });
    """.replace("PLAN", plan).replace("PICTURE", picture))
    assert len(lost) == 6 and all(leaf > 5000 and not out for leaf, out in lost), lost


def test_the_pools_outside_mirror_the_lit_building(site):
    """The same water at the same moment, with the picture of what stands round it and with that picture wiped. What the
    water then loses is the building's warm light, and nothing beside the water changes. A second later its waves have moved:
    only points that mirror the building are counted, because leaves, flames and the fountains' spray move too."""
    browser, base = site
    seen = _sky(browser, base, _COURT + """
      shot(1);
      const first = shot(1), later = shot(2);
      gl.activeTexture(gl.TEXTURE0+mirroredUnit);
      for (let level = 0; level < 5; level++) gl.texSubImage2D(gl.TEXTURE_2D, level, 0, 0, 1024 >> level, 1024 >> level, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4*(1024 >> level)**2));
      gl.activeTexture(gl.TEXTURE0);
      const wiped = shot(1);
      const change = (a, b) => {
        const lost = [0, 0, 0]; let count = 0, low = a.h, high = 0;
        for (let i = 0; i < a.all.length; i += 4) {
          const by = [0, 1, 2].map(c => a.all[i+c]-b.all[i+c]);
          if (Math.max(...by.map(Math.abs)) < 6) continue;
          const row = Math.floor(i/4/a.w); count++; low = Math.min(low, row); high = Math.max(high, row);
          by.forEach((v, c) => lost[c] += v);
        }
        return { share: count/(a.w*a.h), lost: lost.map(v => v/Math.max(1, count)), rows: [low/a.h, high/a.h] };
      };
      // Of the points whose light came from the picture, those that are another shade a second later.
      let water = 0, moved = 0;
      const apart = (a, b, i) => Math.max(...[0, 1, 2].map(c => Math.abs(a.all[i+c]-b.all[i+c]))) >= 6;
      for (let i = 0; i < first.all.length; i += 4) if (apart(first, wiped, i)) { water++; moved += apart(first, later, i); }
      return { error: gl.getError(), mirror: change(first, wiped), moved: moved/Math.max(1, water) };
    """)
    mirror = seen["mirror"]
    assert seen["error"] == 0 and mirror["share"] > .02, seen
    assert mirror["lost"][0] > mirror["lost"][2] and mirror["lost"][0] > 3, f"the light it gives back is warm: {seen}"
    assert mirror["rows"][1] < .5, f"only the water changes, below the horizon: {seen}"
    assert seen["moved"] > .5, f"the water stands still: {seen}"


@pytest.mark.parametrize("name,motion", [("about", "reduce"), ("research", "no-preference")])
def test_the_museum_button_leads_from_the_page_into_the_museum(site, name, motion):
    """About and Research end in a door to the museum. Its button plays the terminal's login and opens the museum
    without another press; Back returns to the sky, and Back again to the page the visitor came from."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion=motion)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(base + name + ".html")
        door = page.locator(".museum-door")
        door.scroll_into_view_if_needed()
        for width in (1280, 641, 375):
            page.set_viewport_size({"width": width, "height": 800})
            door.locator(".arcade").scroll_into_view_if_needed()
            card, button = door.bounding_box(), door.get_by_role("link", name="Enter the museum").bounding_box()
            shown = door.locator(".arcade figure:visible")
            assert shown.count() == 3, width
            # Of the plan of the floors, a phone keeps only the names of the rooms to rest in, to keep the card short.
            plan = door.locator(".museum-door-plan")
            assert [plan.locator("dt").nth(i).is_visible() for i in range(3)] == [width != 375, width != 375, True], width
            assert plan.locator("dd:visible").count() == (3 if width == 375 else 6), width
            assert plan.locator(".museum-door-detail:visible").count() == (0 if width == 375 else 5), width
            assert plan.locator("strong:visible").all_inner_texts() == [
                *([] if width == 375 else ["Planetarium", "Hall of Mirrors"]), "Grand Aquarium", "Glass Garden", "Wave Room"], width
            windows = [shown.nth(i).locator("img").bounding_box() for i in range(shown.count())]
            floors = [shown.nth(i).locator("figcaption").bounding_box() for i in range(shown.count())]
            # The windows stand side by side on one floor, and nothing spills out of the card.
            for box in [*windows, *floors, button]:
                assert box["x"] >= card["x"] and box["x"] + box["width"] <= card["x"] + card["width"] + .5, (width, box, card)
            assert all(abs(w["y"] + w["height"] - floors[0]["y"]) < 1.5 for w in windows), (width, windows, floors)
            # The floor is one line: rounding once set a stretch of it a pixel lower.
            assert len({floor["y"] for floor in floors}) == 1, (width, floors)
            assert all(a["x"] + a["width"] < b["x"] for a, b in zip(windows, windows[1:])), windows
            assert all(a["x"] + a["width"] >= b["x"] - .1 for a, b in zip(floors, floors[1:])), ("a gap in the floor", floors)
            # Research is a wider page. Its windows stand beside the words there, so that they do not grow past the screen.
            if name == "research" and width == 1280:
                assert card["height"] <= 640 and windows[0]["x"] > button["x"] + button["width"], (card, windows, button)
            # On About the button stands beside the words, so that the windows start high.
            if name == "about" and width == 1280:
                assert card["height"] <= 840 and windows[0]["y"] > button["y"] + button["height"], (card, windows, button)
            # The whole card is the way in, and stays so while the pointer is on it.
            for window in (windows[0], windows[-1]):
                x, y = window["x"] + window["width"]/2, window["y"] + window["height"]/2
                page.mouse.move(x, y)
                page.wait_for_timeout(350)
                assert page.evaluate("([x, y]) => document.elementFromPoint(x, y)?.matches('.museum-door .btn')", [x, y]), (width, window)
            assert button["height"] >= 44 or width > 400, button
            # The heading keeps to one line: it once left a single word on a second.
            assert door.evaluate("card => { const h = card.querySelector('h2'), words = document.createRange(); words.selectNodeContents(h); return words.getClientRects().length === 1 && h.scrollWidth <= h.parentElement.clientWidth; }"), width
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.set_viewport_size({"width": 1280, "height": 800})
        page.wait_for_function("[...document.querySelectorAll('.arcade img')].every(image => image.complete && image.naturalWidth > 0 && image.currentSrc.includes('door-'))")
        door.get_by_role("link", name="Enter the museum").click()
        museum = page.get_by_role("dialog", name="Museum of Emergence")
        if motion != "reduce":
            # The boot plays, and can be skipped as ever.
            page.get_by_role("button", name="Skip intro").click(timeout=20000)
        expect(museum).to_be_visible(timeout=20000)
        expect(museum.locator(".gallery-nav")).to_be_visible(timeout=20000)
        page.go_back()
        expect(museum).to_be_hidden()
        expect(page.get_by_role("button", name="Museum", exact=True)).to_be_visible()
        # It opens by itself only once: logging out and in again leaves the choice to the visitor.
        page.get_by_role("button", name="← Log out").click()
        if motion != "reduce":
            page.get_by_role("button", name="Skip", exact=True).click(timeout=20000)
        expect(page.locator(".scope .login")).to_be_visible(timeout=20000)
        page.locator(".scope .login").click()
        if motion != "reduce":
            page.get_by_role("button", name="Skip intro").click(timeout=20000)
        expect(page.locator(".museum-entry")).to_be_visible(timeout=20000)
        page.wait_for_timeout(600)
        expect(museum).to_be_hidden()
        page.go_back()
        expect(page.locator("h1")).to_have_text(name.title())
        assert not errors, errors
    finally:
        page.close()


@pytest.fixture(params=["shell", "metal"] if CHROMIUM_CHANNEL else ["shell"])
def flight_site(request, site, playwright):
    # Keep the original byte-for-byte software check as well as the Mac GPU run.
    if request.param == "shell" and CHROMIUM_CHANNEL:
        with playwright.chromium.launch() as shell:
            yield shell, site[1], True
    else:
        yield site[0], site[1], request.param == "shell"


def test_airliners_come_and_go_over_the_flight_deck(flight_site):
    """The AeroGlobe room is an airport at night. From where a visitor comes in, a departing airliner's red tail light
    can be followed from the runway into the stars, an arrival's landing lights come down to the other runway, and one
    that only passes is dark against the moon. The same moment always looks the same."""
    browser, base, exact = flight_site
    page = browser.new_page(viewport={"width": 480, "height": 300})
    try:
        page.goto(base + "404.html")
        seen = page.evaluate("async () => {" + LIVE_ROOM + """
          const { fleet, clocks, turnaround, liftoff, touchdown } = await import(new URL('assets/emergence/airport.js', document.baseURI));
          const from = [0, -4.4], at = time => { draw(...from, 0, 1, time, false, 0, false); return read(canvas); };
          // Where a point of an aircraft lands in the picture, and the colour a few pixels round it.
          const spot = (time, k, [x, y, z]) => {
            const [u, v, w, size, yaw, climb] = fleet(time).slice(8*k), a = y*Math.cos(climb)-z*Math.sin(climb), up = z*Math.cos(climb)+y*Math.sin(climb);
            const px = u+size*(x*Math.cos(yaw)+a*Math.sin(yaw))-from[0], py = v+size*(a*Math.cos(yaw)-x*Math.sin(yaw))-from[1], pz = w+size*up-1.8, image = at(time);
            const i = Math.round(image.w/2*(1+px/py*draw.view.sx)), j = Math.round(image.h/2*(1-pz/py*draw.view.sy-draw.view.lift));
            const best = [0, 0, 0], all = [];
            for (let q = j-3; q <= j+3; q++) for (let p = i-3; p <= i+3; p++) all.push([...image.data.slice(4*(q*image.w+p), 4*(q*image.w+p)+3)]);
            return { i, j, all, inside: i > 4 && j > 4 && i < image.w-4 && j < image.h-4 };
          };
          const red = ({ all }) => Math.max(...all.map(([r, g, b]) => r-Math.max(g, b))), bright = ({ all }) => Math.max(...all.map(c => Math.min(...c)));
          const dark = ({ all }) => all.filter(c => Math.max(...c) < 120).length;
          const start = turnaround-clocks(0)[0], coming = turnaround-clocks(0)[1];
          const tail = [1, 4, 9, 16, 24, 32].map(s => { const p = spot(start+liftoff+s, 0, [0, -2.6, 1.67]); return { s, i: p.i, j: p.j, red: red(p), inside: p.inside }; });
          const landing = [-14, -10, -7, -4].map(s => { const p = spot(coming+touchdown+s, 1, [0, .92, .42]); return { s, i: p.i, j: p.j, bright: bright(p), inside: p.inside }; });
          // The pass over the moon: the dark pixels where its body is, and at the same place when it has gone.
          const over = Array.from({ length: 1024 }, (_, i) => i*.1).find(t => Math.abs(clocks(t)[2]-51) < .06), body = spot(over, 2, [0, 0, .58]), later = at(over+15);
          const difference = (a, b) => {
            let changed = 0, largest = 0;
            a.data.forEach((v, i) => {
              const delta = Math.abs(v - b.data[i]);
              if (delta) changed++;
              largest = Math.max(largest, delta);
            });
            return { changed, largest };
          };
          const gone = later.data.slice(4*(body.j*later.w+body.i), 4*(body.j*later.w+body.i)+3);
          return { tail, landing, moon: { dark: dark(body), gone: [...gone] }, repeat: difference(at(12), at(12)), motion: difference(at(12), at(12.5)) };
        }""")
        for light in seen["tail"]:
            assert light["inside"] and light["red"] > 60, seen["tail"]
        # It climbs the picture as it goes, and keeps clear of the globe.
        assert [light["j"] for light in seen["tail"]] == sorted((light["j"] for light in seen["tail"]), reverse=True), seen["tail"]
        assert max(light["i"] for light in seen["tail"]) < 195, seen["tail"]
        assert all(light["inside"] and light["bright"] > 150 for light in seen["landing"]), seen["landing"]
        assert seen["moon"]["dark"] >= 6 and min(seen["moon"]["gone"]) > 150, seen["moon"]
        # Metal can round one channel differently by two levels in an otherwise identical frame.
        repeat = seen["repeat"]
        assert repeat["changed"] <= (0 if exact else 4) and repeat["largest"] <= (0 if exact else 3), repeat
        assert seen["motion"]["changed"] > 100 and seen["motion"]["largest"] > 10, seen
    finally:
        page.close()


def test_a_phone_sees_one_moon(site):
    """A tall screen looks above the painted sky. That night used to be the painting upside down, with a
    second moon in it."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        page.keyboard.press("ArrowRight")
        expect(dialog.locator(".enter-room")).to_be_enabled(timeout=ROOM_OPENS)
        dialog.locator(".enter-room").click()
        expect(dialog).to_have_attribute("data-space", "1", timeout=ROOM_OPENS)
        bright = page.evaluate("""() => new Promise(done => requestAnimationFrame(() => {
          const c = document.querySelector('.walk-view'), k = document.createElement('canvas');
          dispatchEvent(new Event('resize'));  // draw in this task, so the buffer can be read
          requestAnimationFrame(() => { k.width = 94; k.height = 203; const x = k.getContext('2d'); x.drawImage(c, 0, 0, 94, 203);
            const d = x.getImageData(0, 0, 94, 30).data; let n = 0;
            for (let i = 0; i < d.length; i += 4) if (d[i] + d[i+1] + d[i+2] > 420) n++; done([n, d[3]]); }); }))""")
        assert bright[1] == 255 and bright[0] <= 12, bright
    finally:
        page.close()


# --- The second floor ---
# Beside pose(): how high the eyes are over the hall's floor, and where a place of the museum is on the screen.
_SIGHT = _UNDRAWN + """;(() => {
  const P = WebGL2RenderingContext.prototype, name = new WeakMap(), ours = gl => gl.canvas.classList?.contains('walk-view');
  const locate = P.getUniformLocation, one = P.uniform1f, two = P.uniform2f, seen = { stature: 0, scale: [1, 1] };
  P.getUniformLocation = function(program, n) { const at = locate.call(this, program, n); if (at) name.set(at, n); return at; };
  P.uniform1f = function(at, v) { if (at && ours(this) && name.get(at) === 'stature') seen.stature = v; return one.call(this, at, v); };
  P.uniform2f = function(at, u, v) { if (at && ours(this) && name.get(at) === 'scale') seen.scale = [u, v]; return two.call(this, at, u, v); };
  window.height = () => seen.stature;
  window.onScreen = ([u, v, w]) => {
    const [x, y, turn, lift] = pose(), box = document.querySelector('.walk-view').getBoundingClientRect(), s = Math.sin(turn), c = Math.cos(turn);
    const z = (u-x)*s+(v-y)*c, across = ((u-x)*c-(v-y)*s)*seen.scale[0]/z, up = (w-seen.stature)*seen.scale[1]/z+lift;
    return z > .2 && Math.abs(across) < 1 && Math.abs(up) < 1 ? [box.left+(across+1)/2*box.width, box.top+(1-up)/2*box.height] : null;
  };
})()"""
_LIFT, _DOOR_UPSTAIRS = museum_chaos.LIFT, (10.4, 0)


def _tap(page, *place):
    """Tap a place of the museum, with the controls put away so that none of them is in between."""
    at = page.evaluate("place => onScreen(place)", list(place))
    assert at, (place, page.evaluate("[pose(), height()]"))
    page.keyboard.press("h")
    page.mouse.click(*at)
    page.keyboard.press("h")


def _turn_to(page, x, y):
    """Turn with the arrow keys until a place is straight ahead."""
    ahead = "([u, v]) => { const [x, y, a] = pose(); return Math.atan2(Math.sin(Math.atan2(u-x, v-y)-a), Math.cos(Math.atan2(u-x, v-y)-a)); }"
    key = "ArrowRight" if page.evaluate(ahead, [x, y]) > 0 else "ArrowLeft"
    page.keyboard.down(key)
    page.wait_for_function(f"place => Math.abs(({ahead})(place)) < .16", arg=[x, y], polling="raf", timeout=15000)
    page.keyboard.up(key)


@pytest.mark.parametrize("width,height", [(375, 812), (1280, 800)])
def test_museum_label_reader(site, width, height):
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
    page.add_init_script(_SIGHT)
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 8)
        reader = page.locator(".label-reader")
        dialog.locator(".labels").click()
        expect(reader.locator("h2")).to_have_text("Digital Mailroom")
        expect(reader.locator("a")).to_have_attribute("href", "projects/digital-mailroom.html")
        assert reader.evaluate("d => d.scrollWidth <= d.clientWidth")
        reader.get_by_role("button", name="Next label").click()
        expect(reader.locator("h2")).to_have_text("Who decides?")
        page.keyboard.press("Escape")
        expect(reader).to_have_count(0)
        _turn_to(page, 4.60, -6.965)
        point = page.evaluate("onScreen([4.60,-6.965,2.09])")
        assert point
        page.mouse.click(*point)
        expect(reader.locator("h2")).to_have_text("The cost of fewer reviews")
        expect(reader).to_contain_text("483")
        reader.get_by_role("button", name="Zoom").click()
        assert reader.locator(".label-paper").evaluate("d => d.scrollWidth > d.clientWidth")
        reader.get_by_role("button", name="Previous label").click()
        expect(reader.locator(".enlarged")).to_have_count(0)
        reader.get_by_role("button", name="Close").click()
        expect(reader).to_have_count(0)
        expect(dialog).to_be_visible()
    finally:
        page.close()


def test_the_entrance_s_plaque_opens_large_from_its_button_and_from_the_wall(site):
    """The plaque by the bronze doors is a label like those in the rooms: Labels opens it from the far end of the court, and a
    tap opens it from under the portico, without opening the doors' way in. Its words are text, equations included."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="no-preference")
    page.add_init_script(_BRISK + _SIGHT)
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 14)
        reader = page.locator(".label-reader")
        dialog.locator(".labels").click()
        expect(reader.locator("h2")).to_have_text("The rules behind the front")
        for words in ("dy/dt = x (28 − z) − y", "Two rhombs", "holds back those a little farther off"):
            expect(reader.locator(".label-text")).to_contain_text(words)
        assert reader.evaluate("d => d.scrollWidth <= d.clientWidth")
        page.keyboard.press("Escape")
        expect(reader).to_have_count(0)
        expect(dialog.locator(".labels")).to_be_focused()
        _walk_to(page, 0, 2)
        _walk_to(page, 0, 6)
        _turn_to(page, 2.76, 10.2)
        # It hangs at the height of the eyes. The court's own ground is not in height(), so the tap is aimed level.
        _tap(page, 2.76, 10.15, page.evaluate("height()"))
        expect(reader.locator("h2")).to_have_text("The rules behind the front")
        reader.get_by_role("button", name="Close").click()
        expect(dialog).to_have_attribute("data-space", "14")
    finally:
        page.close()


def test_a_visitor_can_take_the_lift_and_find_the_planetarium(site):
    """The whole trip from the keyboard: to the lift, up, round the gallery to the planetarium's door, in, out again by its
    door, and down. The floor under the visitor rises and sinks without a jump, and a tap makes the ride quicker."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1000, "height": 700}, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_BRISK + _SIGHT)
    try:
        dialog = _open_museum(page, base)
        enter, name = dialog.locator(".enter-room"), dialog.locator("strong")
        _enter(page, dialog, -1)
        page.wait_for_function("height() === 1.8")
        page.evaluate("""() => { window.heights = []; const note = () => { const h = height(), t = performance.now(); if (h !== heights.at(-1)?.[0]) heights.push([h, t]); requestAnimationFrame(note); }; note(); }""")
        _walk_to(page, 1.35, 2.35)
        _turn_to(page, *_LIFT)
        expect(name).to_have_text("Up or down")
        expect(dialog.locator(".descend")).to_have_text("Go down")
        expect(enter).to_have_text("Go up")
        enter.focus()
        page.keyboard.press("Enter")
        expect(name).to_have_text("Going up", timeout=ROOM_OPENS)
        expect(enter).to_be_hidden()
        expect(dialog.locator(".walk")).to_be_focused()
        page.mouse.click(500, 300)      # faster
        page.wait_for_function("height() === 10.4", timeout=30000)
        expect(name).to_have_text("The gallery")
        expect(dialog).to_have_attribute("data-space", "10")
        page.wait_for_function("Math.hypot(pose()[0], pose()[1]) > 8.1", timeout=15000)
        for spot in ((7.1, 4.6), (8.4, 1.6), (8.8, .3)):
            _walk_to(page, *spot)
        _turn_to(page, *_DOOR_UPSTAIRS)
        expect(name).to_have_text("Planetarium")
        expect(enter).to_have_text("Enter room")
        enter.focus()
        page.keyboard.press("Enter")
        expect(dialog).to_have_attribute("data-space", "11", timeout=ROOM_OPENS)
        page.wait_for_function("height() === 1.8 && pose()[1] > -4.1", timeout=15000)
        _turn_to(page, 0, -7)
        _tap(page, 0, -7, 1.3)
        expect(dialog).to_have_attribute("data-space", "10", timeout=15000)
        page.wait_for_function("height() === 10.4")
        assert math.dist(page.evaluate("pose().slice(0, 2)"), (8.9, 0)) < .2
        # From well to the side, the way to its door leads the eyes off the lift, and the button goes.
        for spot in ((8.4, 1.6), (6.5, 4.1)):
            _walk_to(page, *spot, near=.3)
        _turn_to(page, *_LIFT)
        expect(enter).to_have_text("Go down")
        enter.focus()
        page.keyboard.press("Enter")
        expect(name).to_have_text("Going down", timeout=20000)
        # Not a touch of the mouse on the way down, and the keys still work below.
        page.wait_for_function("height() === 1.8", timeout=45000)
        expect(dialog).to_have_attribute("data-space", "-1")
        expect(dialog.locator(".walk")).to_have_text("End walk")
        page.wait_for_function("Math.hypot(pose()[0], pose()[1]) < 3.1", timeout=15000)
        expect(dialog.locator(".walk")).to_be_focused()
        _turn_to(page, 0, 0)
        # Nowhere on a ride does the floor jump: 1.7 m/s is its fastest, four times that after a tap, and the page's clock is brisk.
        heights = [h for h in page.evaluate("heights") if h[0] != 1.8 and h[0] != 10.4]
        assert len(heights) > 20, heights
        for (a, t), (b, u) in itertools.pairwise(heights):
            assert abs(b - a) <= 7.2 * (max(0, u - t) / 1000 + .1), (a, b, u - t)
        assert not errors, errors
    finally:
        page.close()


def test_a_visitor_can_take_the_lift_down_and_look_over_the_four_barriers(site):
    """The trip to the lower level from the keyboard: down through the hall's floor without a jump, to each of the four
    halls being built, whose placard says so and leads to its case study, and up again to the hall."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1000, "height": 700}, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_BRISK + _SIGHT)
    note = """() => { window.heights = []; const note = () => { const h = height(), t = performance.now(); if (h !== heights.at(-1)?.[0]) heights.push([h, t]); requestAnimationFrame(note); }; note(); }"""

    def smooth():
        """Below the hall's floor the height is told from the lower one, so the two parts of a ride are told apart by the step between them."""
        heights = page.evaluate("heights")
        jumps = [(a, b) for (a, t), (b, u) in itertools.pairwise(heights) if abs(b - a) > 7.2 * (max(0, u - t) / 1000 + .1)]
        assert len(heights) > 20 and len(jumps) <= 1 and all(abs(abs(a - b) - 5.7) < 1.2 for a, b in jumps), jumps

    try:
        dialog = _open_museum(page, base)
        enter, down, name, link = dialog.locator(".enter-room"), dialog.locator(".descend"), dialog.locator("strong"), dialog.locator(".gallery-nav a")
        _enter(page, dialog, -1)
        page.wait_for_function("height() === 1.8")
        page.evaluate(note)
        _walk_to(page, 1.35, 2.35)
        _turn_to(page, *_LIFT)
        down.focus()
        page.keyboard.press("Enter")
        expect(name).to_have_text("Going down", timeout=ROOM_OPENS)
        expect(down).to_be_hidden()
        expect(dialog).to_have_attribute("data-space", "13")
        page.wait_for_function("height() === 1.8 && Math.abs(pose()[1] - 2.05) < .05", timeout=45000)
        expect(name).to_have_text("The lower level")
        smooth()
        places = [("loss-ledger", "Loss Ledger"), ("telematics-risk", "Telematics Risk Model"), ("llm-island", "LLM Island"), ("degen-llms", "The Mandalay Bay")]
        for k, (slug, title) in enumerate(places):
            turn = math.radians(-67.5 + 45 * k)
            _walk_to(page, 4.6 * math.sin(turn), 4.6 * math.cos(turn))
            _turn_to(page, 7 * math.sin(turn), 7 * math.cos(turn))
            expect(name).to_have_text(title)
            expect(dialog.locator(".collection")).to_have_text("Being built: " + title)
            expect(link).to_be_visible()
            assert link.get_attribute("href").endswith(f"projects/{slug}.html")
            expect(enter).to_be_hidden()                # not open yet
        # The reading behind the last one opens over the room and gives it back.
        link.click()
        expect(page.locator(".reader h1")).to_contain_text("Mandalay Bay")
        page.keyboard.press("Escape")
        expect(page.locator(".reader")).to_be_hidden()
        # A tap on the bare floor walks there. There is nothing to sit on here, and the tap does not look for it.
        _turn_to(page, 0, 4.4)
        was = page.evaluate("pose().slice(0, 2)")
        _tap(page, .6, 4.2, 0)
        page.wait_for_function("([u, v]) => Math.hypot(pose()[0]-u, pose()[1]-v) > .4", arg=was, timeout=15000)
        page.wait_for_timeout(1200)
        # A tap on the barrier across the room walks there, round the lift.
        _turn_to(page, -6.1, 2.5)
        _tap(page, -6.1, 2.5, 1.3)
        page.wait_for_function("Math.hypot(pose()[0] + 4.48, pose()[1] - 1.86) < .1", timeout=30000)
        expect(name).to_have_text("Loss Ledger")
        _walk_to(page, -1, 3)
        _turn_to(page, 0, 0)
        expect(name).to_have_text("Up to the hall")
        expect(enter).to_have_text("Go up")
        expect(down).to_be_hidden()
        page.evaluate("heights.length = 0")
        enter.focus()
        page.keyboard.press("Enter")
        expect(name).to_have_text("Going up", timeout=20000)
        page.mouse.click(500, 300)      # faster
        expect(dialog).to_have_attribute("data-space", "-1", timeout=45000)
        page.wait_for_function("height() === 1.8 && Math.hypot(pose()[0], pose()[1]) < 3.1", timeout=15000)
        expect(dialog.locator(".walk")).to_have_text("End walk")
        smooth()
        assert not errors, errors
    finally:
        page.close()


def test_with_less_motion_the_lower_level_is_there_at_once(site):
    """Someone who asked for less motion is downstairs without the ride, and up again without it. The museum has been
    to its fifteenth place, and the guest book's stamp has a mark for it."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
    page.add_init_script(_SIGHT)
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".below").click()
        expect(dialog).to_have_attribute("data-space", "13", timeout=ROOM_OPENS)
        page.wait_for_function("height() === 1.8 && pose()[1] === 2.05", timeout=5000)
        expect(dialog.locator("strong")).to_have_text("The lower level")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.mouse.click(180, 260)
        page.wait_for_timeout(100)
        assert not errors, errors
        page.mouse.move(180, 300)
        _turn_to(page, 0, 0)
        dialog.locator(".enter-room").click()
        expect(dialog).to_have_attribute("data-space", "-1")
        assert page.evaluate("height()") == 1.8 and math.hypot(*page.evaluate("pose().slice(0, 2)")) < 3.4
    finally:
        page.close()


def test_a_lower_level_that_does_not_load_is_told(site):
    """If its files do not come, the visitor is told so where they are, and it works the next time."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1000, "height": 700}, reduced_motion="reduce")
    page.add_init_script(_SIGHT)
    lost = [True]
    try:
        page.route("**/cellar.js*", lambda route: route.abort() if lost else route.continue_())
        dialog = _open_museum(page, base)
        dialog.locator(".below").click()
        expect(dialog.locator(".caption")).to_have_text("The lower level did not load. Check the connection, then try again.", timeout=ROOM_OPENS)
        expect(dialog.locator(".below")).to_be_enabled()
    finally:
        page.close()


@pytest.mark.parametrize("ride, press, space", [("up", ".garden", "7"), ("down", ".garden", "7"), ("down", ".walk", None)])
def test_a_ride_can_be_left_for_another_room(site, ride, press, space):
    """A room chosen in the lift opens as it does from anywhere else, under its own name."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1000, "height": 700}, reduced_motion="no-preference")
    page.add_init_script(_SIGHT)
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".upstairs").click()
        expect(dialog.locator("strong")).to_have_text("Going up", timeout=ROOM_OPENS)
        if ride == "down":
            page.mouse.click(500, 300)
            page.wait_for_function("height() === 10.4 && Math.hypot(pose()[0], pose()[1]) > 8.15", timeout=30000)
            _turn_to(page, *_LIFT)
            dialog.locator(".enter-room").click()
            expect(dialog.locator("strong")).to_have_text("Going down", timeout=20000)
        page.mouse.move(400, 300)
        dialog.locator(press).click()
        if space:
            expect(dialog).to_have_attribute("data-space", space, timeout=ROOM_OPENS)
            page.wait_for_function("height() === 1.8 && pose()[1] > -4.6", timeout=15000)
            expect(dialog).to_have_attribute("data-space", space)
            expect(dialog.locator("strong")).to_have_text("Glass garden")
            expect(dialog.locator(".walk")).to_have_text("← Hall")
        else:
            expect(dialog.locator(".walk")).to_have_text("Free walk")
            expect(dialog.locator("strong")).to_have_text("The Eternal Return")
            assert dialog.get_attribute("data-space") is None
    finally:
        page.close()


def test_with_less_motion_the_lift_simply_arrives(site):
    """Someone who asked for less motion is upstairs at once, sees the sky change at once, and is down again at once."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 812}, reduced_motion="reduce")
    page.add_init_script(_SIGHT)
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".upstairs").click()
        expect(dialog).to_have_attribute("data-space", "10", timeout=ROOM_OPENS)
        expect(dialog.locator("strong")).to_have_text("The gallery")
        page.wait_for_function("height() === 10.4 && Math.hypot(pose()[0], pose()[1]) > 8.15", timeout=5000)
        dialog.evaluate("d => d.dispatchEvent(new CustomEvent('through', { detail: 11 }))")
        expect(dialog).to_have_attribute("data-space", "11", timeout=ROOM_OPENS)
        # The lever, tapped on the console itself.
        page.wait_for_function("height() === 1.8 && pose()[1] === -4")
        page.evaluate("window.drawn = frames3d")
        _tap(page, -.14, -2.42, 1.06)
        expect(dialog.locator("strong")).to_have_text("Run and hide")
        expect(dialog.locator(".caption")).to_contain_text("88% on new stories")
        expect(dialog.locator(".caption .spoken")).to_contain_text("He hid under his bed")
        # Letting go of the button draws one last picture. After that the sky stands still.
        frames, stood = page.evaluate("frames3d"), False
        for _ in range(6):
            page.wait_for_timeout(500)
            before, frames = frames, page.evaluate("frames3d")
            stood = before == frames
            if stood:
                break
        assert stood, "the sky is still moving"
        page.mouse.move(180, 300)
        dialog.locator(".walk").click()
        expect(dialog.locator("strong")).to_have_text("The gallery")
        _turn_to(page, *_LIFT)
        _tap(page, *_LIFT, 10)
        expect(dialog).to_have_attribute("data-space", "-1")
        assert page.evaluate("height()") == 1.8 and math.hypot(*page.evaluate("pose().slice(0, 2)")) < 3.4
    finally:
        page.close()


# The page that hangs in the planetarium: its letters, its corners on the screen, and how clearly it is shown.
_LEAF = """;(() => {
      const P = WebGL2RenderingContext.prototype, name = new WeakMap(), locate = P.getUniformLocation, two = P.uniform2f, three = P.uniform3f, four = P.uniform4f, C = CanvasRenderingContext2D.prototype, fill = C.fillText;
      window.leaf = { letters: [] };
      P.getUniformLocation = function(program, n) { const at = locate.call(this, program, n); if (at) name.set(at, n); return at; };
      P.uniform3f = function(at, ...v) { if (name.get(at) === 'middle') leaf.middle = v; return three.call(this, at, ...v); };
      P.uniform2f = function(at, ...v) { if (name.get(at) === 'shown') leaf.shown = v[0]; return two.call(this, at, ...v); };
      P.uniform4f = function(at, ...v) { if (name.get(at) === 'way') leaf.way = v; return four.call(this, at, ...v); };
      C.fillText = function(text, ...at) { if (this.font.includes('Newsreader')) leaf.letters.push([text, parseFloat(this.font.match(/([\\d.]+)px/)[1])]); return fill.call(this, text, ...at); };
      window.corners = () => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([u, v]) => { const { middle: m, way: w } = leaf; return onScreen([m[0]+u*w[0]*w[2], m[1]+u*w[1]*w[2], m[2]+v*w[3]]); });
    })()"""


def _in_the_planetarium(page, base):
    """Upstairs and through the door at once, for a page that asked for less motion."""
    dialog = _open_museum(page, base)
    dialog.locator(".upstairs").click()
    expect(dialog).to_have_attribute("data-space", "10", timeout=ROOM_OPENS)
    dialog.evaluate("d => d.dispatchEvent(new CustomEvent('through', { detail: 11 }))")
    expect(dialog).to_have_attribute("data-space", "11", timeout=ROOM_OPENS)
    return dialog


@pytest.mark.parametrize("width,height", [(375, 812), (1280, 800)])
def test_planetarium_steering_replays_selected_neuron(site, width, height):
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
    atlas = ROOT / "assets/emergence/atlas"
    stories = json.loads((atlas / "stories.json").read_text())
    prompt = stories["openings"][stories["opening"]]
    try:
        dialog = _in_the_planetarium(page, base)
        expect(dialog.locator(".caption")).to_contain_text("steering")
        for card in stories["curated"][:2]:
            dialog.locator(".species").click()
            layer, neuron = card["layer"], card["neuron"]
            ring = json.loads((atlas / f"ring-{layer}.json").read_text())
            link = dialog.locator(".gallery-nav a")
            expect(link).to_be_visible()
            place = dialog.locator(".gallery-nav .steering").bounding_box()
            link.focus()
            page.keyboard.press("Enter")
            panel = page.locator(".reader .sweep")
            expect(panel.locator("header")).to_contain_text(f"Layer {layer} · Neuron {neuron}")
            expect(panel.locator("svg text")).to_have_count(8)
            # Only the diagram needs its own backdrop. Keep the controls in system colors.
            page.emulate_media(forced_colors="active", color_scheme="light")
            expect(panel.locator("svg")).to_have_css("background-color", "rgb(9, 24, 44)", timeout=1500)
            expect(panel.locator(".modes button").first).to_have_css("forced-color-adjust", "auto")
            page.emulate_media(forced_colors="none")
            # The diagram has styles of its own, which leave the museum's controls alone.
            assert dialog.locator(".gallery-nav .steering").bounding_box() == place
            for mode, ending in [("Steer", ring["neurons"][neuron][1]), ("Random", ring["random"][0][2]),
                                 ("No push", prompt["plain"])]:
                button = panel.get_by_role("button", name=mode, exact=True)
                button.click()
                expect(button).to_have_attribute("aria-pressed", "true")
                expect(panel.locator(".output bdi")).to_have_text(prompt["text"])
                expect(panel.locator(".output span")).to_have_text(ending)
                assert panel.evaluate("el => el.scrollWidth <= el.clientWidth + 1")
            page.keyboard.press("Escape")
            expect(dialog).to_have_attribute("data-space", "11")
            expect(link).to_be_focused()
    finally:
        page.close()


def test_planetarium_diagram_is_optional(site):
    browser, base = site
    page = browser.new_page(reduced_motion="reduce")
    requests = []

    def drop(route):
        requests.append(route.request.url)
        route.abort()

    try:
        page.route("**/steering.js*", drop)
        dialog = _in_the_planetarium(page, base)
        assert not requests
        dialog.locator(".gallery-nav a").click()
        expect(page.locator(".reader h1")).to_have_text("Neuron Atlas")
        expect(page.locator(".reader-body")).to_contain_text("The diagram could not load")
        expect(page.locator(".reader-body")).to_contain_text("What the controls changed")
        assert requests
        page.keyboard.press("Escape")
        dialog.locator(".begin").click()
        expect(dialog.locator(".caption .spoken")).to_contain_text("He hid under his bed")
    finally:
        page.close()


@pytest.mark.parametrize("width, height, least", [(320, 568, 14), (375, 812, 20), (568, 320, 14), (640, 360, 15), (812, 375, 17), (1280, 800, 28)])
def test_the_story_in_the_planetarium_is_level_large_and_clear_of_the_controls(site, width, height, least):
    """What the AI wrote hangs upright in the sky: its page is a level rectangle on the screen, between the controls and
    the placard, in letters large enough to read. Turning the phone sets it again to fit."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
    page.add_init_script(_SIGHT + _LEAF)

    def held(least):
        corners = page.evaluate("corners()")
        assert all(corners), corners
        (a, b), (c, d), (e, f), (g, h) = corners
        assert abs(b - d) < 1 and abs(f - h) < 1 and abs(a - e) < 1 and abs(c - g) < 1, corners
        assert a >= 0 and c <= page.viewport_size["width"], corners
        parts = page.evaluate("""() => [...document.querySelectorAll('#museum :is(.tools,.ways,.compass,.hud,.placard,.gallery-nav)')].map(part => {
          const { left, right, top, bottom, width } = part.getBoundingClientRect(); return width ? [part.className, left, right, top, bottom] : null; }).filter(Boolean)""")
        for what, left, right, top, bottom in parts:
            assert right <= a or left >= c or bottom <= b or top >= f, (what, left, right, top, bottom, corners)
        letters = page.evaluate("leaf.letters")
        assert "hid under his bed" in " ".join(text for text, _ in letters), letters
        assert min(size for _, size in letters) >= least, letters

    try:
        dialog = _in_the_planetarium(page, base)
        page.mouse.move(width / 2, height / 2)
        dialog.locator(".begin").click()
        expect(dialog.locator(".caption .spoken")).to_contain_text("The AI goes on, this star pushed: saw a big dog")
        held(least)
        if width == 568:
            page.mouse.move(width / 2, height / 2)
            dialog.locator(".compass").click()
            chart = dialog.locator(".compass").bounding_box()
            assert chart["y"] >= 0 and chart["y"] + chart["height"] <= height and chart["width"] > 150, chart
            letters = dialog.locator(".tools > :visible").evaluate_all("all => all.map(one => parseFloat(getComputedStyle(one).fontSize))")
            assert min(letters) >= 14, letters
        if width == 375:
            page.evaluate("leaf.letters = []")
            page.set_viewport_size({"width": height, "height": width})
            page.wait_for_function("leaf.letters.length > 0")
            page.wait_for_timeout(500)
            held(17)
            # Turned back after the controls have faded: they are there again, and still clear of the page.
            expect(dialog).to_have_class(re.compile("observing"), timeout=15000)
            page.evaluate("leaf.letters = []")
            page.set_viewport_size({"width": width, "height": height})
            page.wait_for_function("leaf.letters.length > 0")
            expect(dialog.locator(".compass")).to_be_visible()
            page.wait_for_timeout(500)
            held(least)
            # An enlarged map makes room for the next page.
            page.mouse.move(width / 2, height / 2)
            dialog.locator(".compass").click()
            expect(dialog.locator(".compass")).to_have_attribute("aria-expanded", "true")
            page.evaluate("leaf.letters = []")
            dialog.locator(".begin").click()
            page.wait_for_function("leaf.letters.length > 0")
            expect(dialog.locator(".compass")).to_have_attribute("aria-expanded", "false")
            held(least)
    finally:
        page.close()


def test_a_story_can_be_read_from_a_bench_beside_the_wall(site):
    """Whoever sits by the wall and looks at it has little room for a page. It hangs nearer to them, and is no fainter."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1000, "height": 700}, reduced_motion="reduce")
    page.add_init_script(_SIGHT + _LEAF)
    try:
        dialog = _in_the_planetarium(page, base)
        page.wait_for_function("height() === 1.8 && pose()[1] === -4")
        _walk_to(page, 5.2, -1.2)
        page.mouse.move(400, 300)
        dialog.locator(".rest").click()
        expect(dialog.locator(".rest")).to_have_text("Stand up")
        x, y = page.evaluate("pose().slice(0, 2)")
        assert math.hypot(x, y) > 6.4
        _turn_to(page, 2 * x, 2 * y)
        page.mouse.move(400, 300)
        dialog.locator(".begin").click()
        expect(dialog.locator(".caption .spoken")).to_contain_text("The AI goes on")
        page.wait_for_function("leaf.shown > .95")
        assert math.dist(page.evaluate("leaf.middle.slice(0, 2)"), (x, y)) < 1
    finally:
        page.close()


def test_a_visitor_called_away_on_the_way_into_the_lift_can_walk_on(site):
    """Another window, or a tap beside it, while one steps into the cab: the ride comes, or one is back on the floor."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1000, "height": 700}, reduced_motion="no-preference")
    page.add_init_script(_SIGHT)
    aboard = f"Math.hypot(pose()[0] - {_LIFT[0]}, pose()[1] - {_LIFT[1]}) < %s"
    try:
        dialog = _open_museum(page, base)
        name = dialog.locator("strong")
        dialog.evaluate("d => { window.landings = 0; d.addEventListener('landed', () => landings++); }")
        _enter(page, dialog, -1)
        _turn_to(page, *_LIFT)
        _tap(page, *_LIFT, 2)
        page.wait_for_function(aboard % .75, polling="raf", timeout=ROOM_OPENS)
        page.evaluate("window.dispatchEvent(new Event('blur'))")
        waiting = page.evaluate("pose()")
        assert math.dist(waiting[:2], _LIFT[:2]) > .8, "left standing in the lift's doorway"
        page.keyboard.down("s")
        page.wait_for_function("([x, y]) => Math.hypot(pose()[0] - x, pose()[1] - y) > .5", arg=waiting[:2], timeout=15000)
        page.keyboard.up("s")
        expect(name).not_to_have_text("Going up")
        _turn_to(page, *_LIFT)
        _tap(page, *_LIFT, 2)
        page.wait_for_function(aboard % .75, polling="raf", timeout=20000)
        page.mouse.click(300, 560)
        expect(name).to_have_text("Going up", timeout=15000)
        # The gallery's mark in the guest book is for those who got there.
        assert page.evaluate("landings") == 0
        page.mouse.click(500, 300)
        page.wait_for_function("height() === 10.4", timeout=30000)
        page.wait_for_function("landings === 1", timeout=15000)
    finally:
        page.close()


@pytest.mark.parametrize("away", ["walks off", "calls it twice and walks off", "turns away and walks off", "leaves and comes back"])
def test_a_lift_that_is_slow_to_come_does_not_fetch_a_visitor_back(site, away):
    """The gallery is slow to load, and the visitor has walked off, or ended the walk and begun another, before it is there."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1000, "height": 700}, reduced_motion="reduce")
    page.add_init_script(_SIGHT)
    held = []
    try:
        page.route("**/upper.js*", lambda route: held.append(route))
        dialog = _open_museum(page, base)
        _enter(page, dialog, -1)
        if away.startswith("turns away"):
            _walk_to(page, 1.5, 2.6, near=.25)      # to the lift's gate, where the placard is about the lift
        _turn_to(page, *_LIFT)
        _tap(page, *_LIFT, 2)
        for _ in range(100):
            if held:
                break
            page.wait_for_timeout(50)
        assert held, "the lift was not called"
        name = dialog.locator("strong")
        expect(name).to_have_text("On its way")
        page.keyboard.press("ArrowRight", delay=100)
        expect(name).to_have_text("On its way")
        if away == "calls it twice and walks off":
            _turn_to(page, *_LIFT)
            _tap(page, *_LIFT, 2)
            expect(name).to_have_text("On its way")
        if away == "turns away and walks off":
            _turn_to(page, -_LIFT[0], -_LIFT[1])
            faced = [name.text_content(), dialog.locator(".caption").text_content()]
            assert faced[0] not in ("On its way", "Upstairs"), faced
            page.keyboard.press("s", delay=60)
            page.wait_for_timeout(300)
            assert [name.text_content(), dialog.locator(".caption").text_content()] == faced
        elif "walks off" in away:
            page.keyboard.press("s", delay=300)
            expect(name).to_have_text("Free walk")
        else:
            page.mouse.move(400, 300)
            dialog.locator(".walk").click()
            expect(dialog.locator(".walk")).to_have_text("Free walk")
            dialog.locator(".walk").click()
            expect(dialog.locator(".walk")).to_have_text("End walk")
        with page.expect_response("**/upper.js*"):
            held[0].continue_()
        page.wait_for_timeout(1000)
        expect(dialog).to_have_attribute("data-space", "-1")
        assert page.evaluate("height()") == 1.8
        # Called again, it comes, and takes down again someone who sat on a bench upstairs, on their feet.
        _turn_to(page, *_LIFT)
        _tap(page, *_LIFT, 2)
        expect(dialog).to_have_attribute("data-space", "10", timeout=ROOM_OPENS)
        _walk_to(page, 7.1, 4.6)
        _walk_to(page, 7.6, 4.4, near=.2)      # before the bench
        page.mouse.move(400, 300)
        dialog.locator(".rest").click()
        expect(dialog.locator(".rest")).to_have_text("Stand up")
        _turn_to(page, *_LIFT)
        _tap(page, *_LIFT, 10)
        expect(dialog).to_have_attribute("data-space", "-1")
        expect(dialog.locator(".rest")).to_be_hidden()
        assert page.evaluate("height()") == 1.8
    finally:
        page.close()


def test_the_random_visitors_let_a_ride_pass(site):
    """The checks that the random visitors make of every picture hold on the way into the cab, on the ride and out of it."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1000, "height": 700}, reduced_motion="no-preference")
    page.add_init_script(_SIGHT)
    try:
        watch = museum_chaos.MuseumChaos(page, base, 0)
        watch.install()
        dialog = _open_museum(page, base)
        _enter(page, dialog, -1)
        for height, space, slab in ((10.4, "10", 2), (1.8, "-1", 10)):
            _turn_to(page, *_LIFT)
            _tap(page, *_LIFT, slab)
            for _ in range(400):
                page.wait_for_timeout(100)
                watch.check()
                if page.evaluate("height()") == height and dialog.get_attribute("data-space") == space and dialog.get_attribute("class").count("seated") == 0:
                    break
            else:
                raise AssertionError("the ride did not end")
            watch._come_to_rest()
            watch.check()
    finally:
        page.close()


def test_a_gallery_that_never_comes_is_given_up(site):
    """A download that neither ends nor fails is given up, from the toolbar and on foot, and the museum goes on working."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1000, "height": 700}, reduced_motion="reduce")
    page.add_init_script(_SIGHT + ";{ const wait = setTimeout; window.setTimeout = (then, ms, ...rest) => wait(then, ms === 30000 ? 1500 : ms, ...rest); }")
    held = []
    try:
        page.route("**/upper.js*", lambda route: held.append(route))
        dialog = _open_museum(page, base)
        up, name = dialog.locator(".upstairs"), dialog.locator("strong")
        up.click()
        expect(dialog.locator(".caption")).to_have_text("Upstairs did not load. Check the connection, then try again.", timeout=ROOM_OPENS)
        expect(up).to_be_enabled()
        dialog.locator(".walk").click()
        expect(dialog.locator(".walk")).to_have_text("End walk", timeout=ROOM_OPENS)
        page.wait_for_function("height() === 1.8")
        _turn_to(page, *_LIFT)
        _tap(page, *_LIFT, 2)
        expect(name).to_have_text("On its way")
        expect(name).to_have_text("It is not running", timeout=10000)
        assert len(held) == 1
        # Whoever walks away from it reads what they stand before, which is nothing here.
        page.keyboard.down("s")
        expect(name).to_have_text("Free walk", timeout=15000)
        page.keyboard.up("s")
        # It comes after all: the next call is answered, and what was said of the last one is gone at once.
        _turn_to(page, *_LIFT)
        _tap(page, *_LIFT, 2)
        expect(name).to_have_text("It is not running", timeout=10000)
        with page.expect_response("**/upper.js*"):
            held[0].continue_()
        page.wait_for_timeout(500)
        page.emulate_media(reduced_motion="no-preference")
        _tap(page, *_LIFT, 2)
        expect(name).to_have_text(re.compile("Free walk|Upstairs"))
        expect(dialog).to_have_attribute("data-space", "10", timeout=ROOM_OPENS)
    finally:
        page.close()


def test_the_arrow_keys_work_on_when_the_map_makes_way_for_a_story(site):
    """On a short phone the map is hidden while a story is up. The keyboard moves on from it."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 700}, reduced_motion="reduce")
    page.add_init_script(_SIGHT)
    held = []
    try:
        page.route("**/ring-*.json*", lambda route: held.append(route) if held is not None else route.continue_())
        dialog = _in_the_planetarium(page, base)
        page.mouse.move(180, 300)
        dialog.locator(".begin").click()
        dialog.locator(".compass").focus()
        expect(dialog.locator("strong")).to_have_text("One moment")
        waiting, held = held, None
        for route in waiting:
            route.continue_()
        expect(dialog.locator(".caption .spoken")).to_contain_text("The AI goes on")
        expect(dialog.locator(".compass")).to_be_hidden()
        expect(dialog.locator(".walk")).to_be_focused()
        before = page.evaluate("pose()[2]")
        page.keyboard.press("ArrowRight", delay=200)
        page.wait_for_function("a => Math.abs(pose()[2] - a) > .05", arg=before)
    finally:
        page.close()


def test_the_hall_of_mirrors_is_entered_by_its_own_door_and_has_benches(site):
    """The door at nine o'clock names its room and leads into it, a bench there can be sat on, and the way out ends before
    that door, not the planetarium's. A download that fails on the way in is told, and works the next time."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1000, "height": 700}, reduced_motion="reduce")
    errors, lost = [], [True]
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(_SIGHT)
    try:
        page.route("**/glasshouse.js*", lambda route: route.abort() if lost else route.continue_())
        dialog = _open_museum(page, base)
        name, rest, door = dialog.locator("strong"), dialog.locator(".rest"), dialog.locator(".enter-room")
        _enter(page, dialog, 10)
        page.wait_for_function("height() === 10.4")
        through = lambda: dialog.evaluate("d => d.dispatchEvent(new CustomEvent('through', { detail: 12 }))")
        through()
        expect(dialog.locator(".caption")).to_contain_text("did not load", timeout=ROOM_OPENS)
        expect(dialog).to_have_attribute("data-space", "10")
        lost.clear()
        through()
        expect(dialog).to_have_attribute("data-space", "12", timeout=ROOM_OPENS)
        expect(name).to_have_text("Hall of mirrors")
        dialog.locator(".walk").click()
        expect(dialog).to_have_attribute("data-space", "10")
        assert math.dist(page.evaluate("pose().slice(0, 2)"), (-8.9, 0)) < .2
        _turn_to(page, -10.4, 0)
        expect(name).to_have_text("Hall of mirrors")
        expect(dialog.get_by_role("link", name="Case study")).to_have_attribute("href", re.compile("psychometric-digital-twin"))
        door.focus()
        page.keyboard.press("Enter")
        expect(dialog).to_have_attribute("data-space", "12", timeout=ROOM_OPENS)
        _walk_to(page, -1.4, -2.6)
        expect(rest).to_have_text("Sit down")
        rest.click()
        expect(rest).to_have_text("Stand up")
        assert museum_chaos.seated_at(12, *page.evaluate("pose().slice(0, 2)"))
        rest.click()
        expect(rest).not_to_have_text("Stand up")
        assert museum_chaos.walkable(12, *page.evaluate("pose().slice(0, 2)"))
        assert not errors, errors
    finally:
        page.close()


@pytest.mark.parametrize("size", [(375, 740), (667, 375), (1280, 800)])
def test_the_mirrors_are_told_more_and_show_the_crowd(site, size):
    """The room's own button takes the visitor to where both mirrors are seen, then tells the machines more, step by step; the
    other shows the crowd. Every step is said in full on the placard, changes what the glass shows, and is forgotten on the way out."""
    browser, base = site
    page = browser.new_page(viewport={"width": size[0], "height": size[1]}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    # This one looks at the picture, so it is drawn, and kept until it is read.
    drawn = _SIGHT.replace("if (!ours(this)) return real", "return real")
    assert drawn != _SIGHT
    page.add_init_script(drawn + """;(() => { const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(kind, how) { return real.call(this, kind, kind === 'webgl2' ? { ...how, preserveDrawingBuffer: true } : how); }; })()""")
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 12)
        name, caption, more, crowd = (dialog.locator(part) for part in ("strong", ".caption", ".begin", ".sail"))
        pictures = []

        def shown(button, title, *numbers):
            button.click()
            expect(name).to_have_text(re.compile(title))
            for number in numbers:
                expect(caption).to_contain_text(number)
            assert caption.evaluate("c => c.scrollHeight <= c.clientHeight"), "the words are cut: " + caption.inner_text()
            pictures.append(page.evaluate("""() => { const c = document.querySelector(".walk-view"), s = new OffscreenCanvas(160, 120), g = s.getContext("2d");
              return new Promise(done => requestAnimationFrame(() => { g.drawImage(c, c.width*.3, c.height*.25, c.width*.4, c.height*.4, 0, 0, 160, 120); done([...g.getImageData(0, 0, 160, 120).data].filter((_, k) => k%4 === 2)); })); }"""))

        expect(more).to_have_text("Look closer")
        shown(more, "1 of 4", "5.72", "5.05", "4.93")
        assert math.dist(page.evaluate("pose().slice(0, 2)"), (0, .9)) < .1
        # Both end mirrors are wholly on the screen from there.
        assert page.evaluate("[-2.54, -.34, .34, 2.54].every(x => onScreen([x, 7.2, 1.6]))")
        expect(more).to_have_text("Tell it more")
        shown(more, "2 of 4", "5.59", "5.15")
        shown(more, "3 of 4", "5.05", "4.89")
        shown(more, "4 of 4", "4.68", "4.97", "5.07")
        expect(more).to_have_text("Start again")
        shown(crowd, "no one nervous", "96, 133 and 12", "78, 162 and 0", "130, 61 and 50")
        expect(crowd).to_have_text("See the pairs")
        shown(crowd, "4 of 4", "4.68")
        expect(crowd).to_have_text("See the crowd")
        assert all(max(picture) > 60 for picture in pictures), "nothing was drawn"

        def apart(a, b):
            return sum(abs(p - q) for p, q in zip(a, b, strict=True)) / len(a)

        assert apart(pictures[3], pictures[4]) > 3 * max(.2, apart(pictures[3], pictures[5])), "the crowd is not seen in the glass"
        shown(more, "1 of 4", "5.72")
        # A tap on the figure does what the button does, and one on the floor walks.
        page.mouse.click(size[0] / 2, size[1] * .47)
        expect(name).to_have_text(re.compile("2 of 4"))
        dialog.locator(".walk").click()
        expect(dialog).to_have_attribute("data-space", "10")
        dialog.evaluate("d => d.dispatchEvent(new CustomEvent('through', { detail: 12 }))")
        expect(dialog).to_have_attribute("data-space", "12", timeout=ROOM_OPENS)
        expect(more).to_have_text("Look closer")
        expect(name).to_have_text("Hall of mirrors")
        assert not errors, errors
    finally:
        page.close()


def test_the_crowd_is_there_at_once_when_the_clock_stops(site):
    """Pausing, or asking for less motion, while the columns still rise shows them whole: the words already tell of them."""
    browser, base = site
    page = browser.new_page(viewport={"width": 700, "height": 500})
    page.add_init_script(_SIGHT + """;(() => { const P = WebGL2RenderingContext.prototype, name = new WeakMap(), locate = P.getUniformLocation, one = P.uniform1f;
      P.getUniformLocation = function(program, n) { const at = locate.call(this, program, n); if (at) name.set(at, n); return at; };
      P.uniform1f = function(at, v) { if (at && name.get(at) === 'strength') window.risen = v; return one.call(this, at, v); }; })()""")
    try:
        dialog = _open_museum(page, base)
        for stop in ("pause", "less motion"):
            _enter(page, dialog, 12)
            page.evaluate("window.risen = 0")
            dialog.locator(".sail").click()
            page.wait_for_function("window.risen > 0")
            assert page.evaluate("window.risen") < 1, "the columns do not rise"
            if stop == "pause":
                dialog.locator(".pause-reef").click()
            else:
                page.emulate_media(reduced_motion="reduce")
            page.wait_for_function("window.risen === 1", timeout=5000)
            if stop == "pause":
                dialog.locator(".pause-reef").click()
                dialog.locator(".walk").click()
                expect(dialog).to_have_attribute("data-space", "10")
                dialog.locator(".walk").click()
                expect(dialog).not_to_have_attribute("data-space", "10")
    finally:
        page.close()


def test_asking_for_less_motion_ends_a_walk_where_it_was_going(site):
    """On the way in from the door, and on the way to the mirrors, the visitor is there at once and stays, looking straight ahead."""
    browser, base = site
    page = browser.new_page(viewport={"width": 700, "height": 500})
    page.add_init_script(_SIGHT)
    near = lambda x, y: page.wait_for_function(f"Math.hypot(pose()[0]-({x}), pose()[1]-({y})) < .02", timeout=700)
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 12)
        # The walk in from the door ends at -2.7.
        page.wait_for_function("document.querySelector('#museum').dataset.space === '12' && pose()[1] < -3.2 && !document.querySelector('#museum .begin').hidden", timeout=ROOM_OPENS)
        level = page.evaluate("pose()[3]")
        page.emulate_media(reduced_motion="reduce")
        near(0, -2.7)
        dialog.locator(".gaze").click()
        page.wait_for_function("Math.abs(pose()[3]) > .4")
        dialog.locator(".begin").click()
        near(0, .9)
        assert page.evaluate("pose()[3]") == pytest.approx(level, abs=.01), "the view is still tilted"
        page.emulate_media(reduced_motion="no-preference")
        # From behind the figure the way has a turning point, and the visitor has only set out.
        for spot in ((1.45, 2.9), (1.45, 5.6), (.2, 6)):
            _walk_to(page, *spot)
        start = page.evaluate("pose().slice(0, 2)")
        dialog.locator(".begin").click()
        page.wait_for_function("([x, y]) => Math.hypot(pose()[0]-x, pose()[1]-y) > .3", arg=start, timeout=ROOM_OPENS)
        page.emulate_media(reduced_motion="reduce")
        near(0, .9)
        page.wait_for_timeout(600)
        near(0, .9)
    finally:
        page.close()


def test_asking_for_less_motion_ends_a_ride_in_the_lift(site):
    """The visitor is upstairs at once, beside the lift, with the gallery's name on the placard."""
    browser, base = site
    page = browser.new_page(viewport={"width": 700, "height": 500})
    page.add_init_script(_SIGHT)
    try:
        dialog = _open_museum(page, base)
        dialog.locator(".upstairs").click()
        page.wait_for_function("height() > 2.5 && height() < 8", timeout=ROOM_OPENS)
        page.emulate_media(reduced_motion="reduce")
        page.wait_for_function("height() === 10.4", timeout=700)
        expect(dialog).to_have_attribute("data-space", "10")
        expect(dialog.locator("strong")).to_have_text("The gallery")
    finally:
        page.close()


def test_a_visitor_is_walked_to_the_mirrors_with_the_words(site):
    """With motion on, the visitor goes there on foot, round the figure if they stand behind it, and what was said goes with them.
    Somebody on a bench keeps their seat."""
    browser, base = site
    page = browser.new_page(viewport={"width": 700, "height": 500})
    page.add_init_script(_SIGHT)
    try:
        dialog = _open_museum(page, base)
        _enter(page, dialog, 12)
        name, more, rest = (dialog.locator(part) for part in ("strong", ".begin", ".rest"))
        # Round the figure, to stand behind it.
        for spot in ((1.45, 2.9), (1.45, 5.6), (.2, 6)):
            _walk_to(page, *spot)
        more.click()
        expect(name).to_have_text(re.compile("1 of 4"))
        page.wait_for_function("Math.hypot(pose()[0], pose()[1]-.9) < .15", timeout=ROOM_OPENS)
        expect(name).to_have_text(re.compile("1 of 4"))
        _walk_to(page, -1.5, -2.7)
        rest.click()
        expect(rest).to_have_text("Stand up")
        page.wait_for_function("height() < 1.202 && pose()[0] < -2.39", timeout=ROOM_OPENS)
        seat = page.evaluate("pose().slice(0, 2)")
        more.click()
        expect(name).to_have_text(re.compile("2 of 4"))
        page.wait_for_timeout(600)
        assert math.dist(page.evaluate("pose().slice(0, 2)"), seat) < .05
    finally:
        page.close()


@pytest.mark.parametrize("dropped", ["upper.js", "sky.bin", "ring-4.json"])
def test_the_second_floor_survives_a_dropped_download(site, dropped):
    """A download that fails leaves the visitor where they are, says so, and works the next time."""
    browser, base = site
    page = browser.new_page(viewport={"width": 1000, "height": 700}, reduced_motion="reduce")
    page.add_init_script(_SIGHT)
    lost = [True]
    try:
        page.route(f"**/{dropped}*", lambda route: route.abort() if lost else route.continue_())
        dialog = _open_museum(page, base)
        caption, up = dialog.locator(".caption"), dialog.locator(".upstairs")
        through = lambda: dialog.evaluate("d => d.dispatchEvent(new CustomEvent('through', { detail: 11 }))")
        up.click()
        if dropped == "upper.js":
            expect(caption).to_contain_text("did not load", timeout=ROOM_OPENS)
            expect(dialog.locator(".walk")).to_have_text("Free walk")
            expect(up).to_be_enabled()
            lost.clear()
            up.click()
        expect(dialog).to_have_attribute("data-space", "10", timeout=ROOM_OPENS)
        page.wait_for_function("height() === 10.4")
        through()
        if dropped == "sky.bin":
            expect(caption).to_contain_text("did not load", timeout=ROOM_OPENS)
            expect(dialog).to_have_attribute("data-space", "10")
            expect(dialog.locator(".walk")).to_have_text("← Hall")
            lost.clear()
            through()
        expect(dialog).to_have_attribute("data-space", "11", timeout=ROOM_OPENS)
        push = dialog.locator(".begin")
        push.click()
        if dropped == "ring-4.json":
            expect(caption).to_contain_text("Check the connection")
            lost.clear()
            push.click()
        expect(dialog.locator("strong")).to_have_text("Run and hide")
    finally:
        page.close()


def test_the_hall_s_tools_fit_side_by_side_on_every_phone(site):
    """With Upstairs and Downstairs among them, the hall's tools stand in two rows on a phone and a small tablet, and in one row from there on. No word runs into the next or off its button, on either side."""
    browser, base = site
    page = browser.new_page(viewport={"width": 320, "height": 700}, reduced_motion="reduce")
    try:
        dialog = _open_museum(page, base)
        for map_open, book in ((False, False), (False, True), (True, False)):
            # The guest book is there only once its own service answers, and takes room from the tools.
            dialog.locator(".guest-book").evaluate("(button, shown) => { button.hidden = !shown; }", book)
            if map_open:
                dialog.locator(".plan").click()
            for width in (320, 344, 360, 375, 389, 390, 412, 430, 600, 601, 700, 760, 761, 820, 940, 941, 1020, 1021, 1179, 1180, 1280):
                page.set_viewport_size({"width": width, "height": 700})
                tools = dialog.evaluate("""d => [...d.querySelectorAll('.tools > *')].filter(e => e.checkVisibility()).map(e => {
                  // Downstairs is only "Down" to the eye where there is little room, and the rest of it is no wider than a pixel.
                  const words = document.createRange(), rest = e.querySelector('span'); words.selectNodeContents(e); if (rest && rest.offsetWidth < 2) words.setEndBefore(rest); const box = e.getBoundingClientRect(), text = words.getBoundingClientRect();
                  return { name: e.textContent.trim().slice(0, 9), size: parseFloat(getComputedStyle(e).fontSize), row: box.top, spare: e.matches('select') ? 1 : Math.min(text.left-box.left, box.right-text.right), high: box.height, right: box.right }; })""")
                assert len(tools) == 9 and len({tool["row"] for tool in tools}) == (2 if width <= 760 else 1), (width, tools)
                assert all(tool["size"] >= 14 and tool["spare"] >= 1 and tool["high"] >= (44 if width <= 600 else 36) and tool["right"] <= width for tool in tools), (width, tools)
                ways = dialog.locator(".ways button:visible").evaluate_all("""all => all.map(e => {
                  const words = document.createRange(), box = e.getBoundingClientRect(); words.selectNodeContents(e); const text = words.getBoundingClientRect();
                  return [parseFloat(getComputedStyle(e).fontSize), Math.min(text.left-box.left, box.right-text.right)]; })""")
                assert ways and all(size >= 14 and spare >= 0 for size, spare in ways), (width, ways)
    finally:
        page.close()


@pytest.mark.parametrize("room,width", [(0, 1280), (8, 375)])
def test_museum_clocks_follow_central_time_while_paused(site, room, width):
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 800}, timezone_id="Asia/Tokyo", reduced_motion="reduce")
    try:
        # Across the fall DST transition, Chicago jumps from 01:59 CDT back to 01:00 CST.
        page.clock.set_fixed_time("2026-11-01T06:59:30Z")
        page.add_init_script("""(() => {
          const gl = WebGL2RenderingContext.prototype, names = new WeakMap();
          const locate = gl.getUniformLocation, send = gl.uniform2f;
          gl.getUniformLocation = function(program, name) {
            const location = locate.call(this, program, name);
            if (location) names.set(location, name);
            return location;
          };
          gl.uniform2f = function(location, ...args) {
            if (names.get(location) === "wallClock") window.wallHands = args;
            return send.call(this, location, ...args);
          };
        })()""")
        dialog = _open_museum(page, base)
        clock = page.locator(".scope-bar .clock")
        expect(clock).to_have_text("01:59:30 CT")
        dialog.evaluate("(d, room) => d.dispatchEvent(new CustomEvent('through', {detail: room}))", room)
        expect(dialog).to_have_attribute("data-space", str(room), timeout=ROOM_OPENS)
        expect(dialog.locator(".walk-view")).to_be_visible()
        expect(dialog.get_by_role("button", name="Play room")).to_be_attached()
        page.wait_for_function("window.wallHands?.[1] > 6")
        assert page.evaluate("wallHands[0]") == pytest.approx((1 + 59/60)*math.tau/12)
        if room == 8:
            # The Sorting Hall clock is over the entrance. Turn back and look up.
            reach = math.pi*width/12
            for _ in range(2):
                page.mouse.move(width/2+reach, 330)
                page.mouse.down()
                page.mouse.move(width/2-reach, 330)
                page.mouse.up()
            dialog.locator(".gaze").click()
            expect(dialog.locator(".gaze")).to_have_text("Look ahead")
        before = dialog.locator(".walk-view").screenshot()
        page.clock.set_fixed_time("2026-11-01T07:00:30Z")
        expect(clock).to_have_text("01:00:30 CT")
        page.wait_for_function("window.wallHands?.[1] === 0")
        assert page.evaluate("wallHands[0]") == pytest.approx(math.tau/12)
        assert dialog.locator(".walk-view").screenshot() != before
    finally:
        page.close()


@pytest.mark.parametrize("width,height", [(375, 812), (1280, 800)])
def test_museum_displays_every_space(site, width, height):
    """Complement the instrumented input tests with real composited frames, including the upstairs rooms."""
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    seen = {}
    # A number that is missing reaches a shader as NaN, without an error: what it drives is then left out of the picture.
    page.add_init_script("""window.missing = new Set();
        for (const name of ['uniform1f', 'uniform2f', 'uniform3f', 'uniform4f', 'uniform1i']) {
            const real = WebGL2RenderingContext.prototype[name];
            WebGL2RenderingContext.prototype[name] = function (at, ...values) {
                if (at && values.some(value => !Number.isFinite(Number(value)))) missing.add(name + '(' + values + ') ' + new Error().stack.split('\\n')[2].trim());
                return real.call(this, at, ...values);
            };
        }""")
    try:
        dialog = _open_museum(page, base)
        for space, name in _SPACES.items():
            dialog.evaluate("(d, room) => d.dispatchEvent(new CustomEvent('through', {detail: room}))", space)
            expect(dialog).to_have_attribute("data-space", str(space), timeout=ROOM_OPENS)
            expect(dialog.locator(".walk-view")).to_be_visible()
            expect(dialog.locator("strong")).to_have_text(name, timeout=ROOM_OPENS)
            # Inspect the composited centre, away from the HUD. A WebGL drawing buffer may
            # already have been discarded when a screenshot is taken.
            frame = page.screenshot()
            sample = page.evaluate("""async png => {
                const image = new Image();
                image.src = 'data:image/png;base64,' + png;
                await image.decode();
                const ctx = document.createElement('canvas').getContext('2d');
                ctx.drawImage(image, image.width*.2, image.height*.25, image.width*.6, image.height*.5, 0, 0, 32, 24);
                const pixels = ctx.getImageData(0, 0, 32, 24).data;
                return Array.from(new Uint32Array(pixels.buffer));
            }""", base64.b64encode(frame).decode())
            assert len(set(sample)) > 32, f"{name} has a blank or nearly flat view"
            assert tuple(sample) not in seen, f"{name} still shows {seen[tuple(sample)]}"
            seen[tuple(sample)] = name
            assert not errors, (name, errors)
            assert not page.evaluate("[...missing]"), name
    finally:
        page.close()


@pytest.mark.parametrize("engine,width", [("chromium", 375), ("firefox", 1280), ("webkit", 375), ("chromium", 1280)])
def test_projects_owlcot_pauses_and_respects_motion_preferences(site, engines, engine, width):
    _, base = site
    page = engines(engine).new_page(viewport={"width": width, "height": 800}, color_scheme="light")
    try:
        page.goto(base + "projects/index.html")
        scene = page.locator(".projects-owlcot")
        # The film is drawn on two canvases: the wall of dots, and the glass over it with the fine print.
        canvas, glass = scene.locator("canvas:not(.owlcot-glass)"), scene.locator(".owlcot-glass")
        button = scene.locator("button")
        expect(canvas).to_be_visible()
        caption = scene.locator("figcaption")
        assert caption.evaluate("el => parseFloat(getComputedStyle(el).fontSize)") >= 18
        snapshot = "el => el.toDataURL()"
        changed = "(before) => document.querySelector('.projects-owlcot canvas').toDataURL() !== before"
        initial = canvas.evaluate(snapshot)
        page.wait_for_timeout(250)
        assert canvas.evaluate(snapshot) == initial
        scene.scroll_into_view_if_needed()
        page.wait_for_function(changed, arg=initial)
        dots = caption.locator(".brew-dots")
        expect(dots).to_have_text(".")
        left = dots.bounding_box()["x"]
        expect(dots).to_have_text("..")
        expect(dots).to_have_text("...")
        assert dots.bounding_box()["x"] == left
        button.click()
        expect(button).to_have_accessible_name("Play Owlcot animation")
        paused, print_paused = canvas.evaluate(snapshot), glass.evaluate(snapshot)
        frozen = dots.text_content()
        page.wait_for_timeout(600)
        assert dots.text_content() == frozen
        assert canvas.evaluate(snapshot) == paused
        assert glass.evaluate(snapshot) == print_paused
        button.press("Enter")
        expect(button).to_have_accessible_name("Pause Owlcot animation")
        page.wait_for_function(changed, arg=paused)
        # The neon skyline can already contain pink dots. Wait for the browser
        # to deliver the preference change to the player before sampling its poster.
        page.evaluate("""() => {
          const motion = matchMedia('(prefers-reduced-motion: reduce)');
          window.posterReady = new Promise(resolve => {
            motion.addEventListener('change', () => requestAnimationFrame(() => resolve(true)), {once:true});
          });
        }""")
        page.emulate_media(reduced_motion="reduce")
        page.wait_for_function("() => window.posterReady", timeout=3000)
        expect(button).to_be_hidden()
        expect(dots).to_have_text("...")
        page.wait_for_function(changed, arg=paused)
        # Wait for the reduced-motion frame to show the signature pink hearts.
        page.wait_for_function("""() => {
          const c = document.querySelector('.projects-owlcot canvas');
          const pixels = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          const pink = new Set();
          for (let i=0; i<pixels.length; i+=4) {
            // Dots glow by night, so allow for the light that they add to each other.
            if (pixels[i]>=240 && pixels[i+1]<=60 && pixels[i+2]>=150)
              pink.add(Math.floor((i/4%c.width)/5));
          }
          return pink.size >= 10;
        }""")
        still, print_still = canvas.evaluate(snapshot), glass.evaluate(snapshot)
        page.wait_for_timeout(350)
        assert canvas.evaluate(snapshot) == still
        assert glass.evaluate(snapshot) == print_still
        page.locator("html").evaluate("el => el.dataset.theme = 'dark'")
        page.wait_for_function(changed, arg=still)
        assert scene.bounding_box()["width"] <= width
    finally:
        page.close()


@pytest.mark.parametrize("width,scheme", [(375, "light"), (1280, "dark")])
def test_projects_owlcot_forced_colors(site, width, scheme):
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 800}, color_scheme=scheme,
                            forced_colors="active", reduced_motion="reduce")
    try:
        page.goto(base + "projects/index.html")
        scene = page.locator(".projects-owlcot")
        scene.scroll_into_view_if_needed()
        canvas = scene.locator("canvas:not(.owlcot-glass)")
        expect(scene.locator("button")).to_be_hidden()
        # The corner stays bare, and the hearts take the link colour.
        system_pixels = """() => {
          const c = document.querySelector('.projects-owlcot canvas');
          const probe = document.createElement('span');
          probe.style.cssText = 'forced-color-adjust:none;background:Canvas;color:LinkText';
          c.parentElement.append(probe);
          const style = getComputedStyle(probe);
          const expected = [style.backgroundColor, style.color];
          probe.remove();
          const {data} = c.getContext('2d').getImageData(0,0,c.width,c.height);
          const pixel = (x,y) => {
            const i = ((y*5+2)*c.width+x*5+2)*4;
            return `rgb(${data[i]}, ${data[i+1]}, ${data[i+2]})`;
          };
          let hearts = 0;
          for (let y=0; y<c.height/5; y++) for (let x=0; x<c.width/5; x++) hearts += pixel(x,y) === expected[1];
          return pixel(0,0) === expected[0] && hearts >= 60;
        }"""
        page.wait_for_function(system_pixels, timeout=3000)
        original = canvas.evaluate("c => c.toDataURL()")
        page.emulate_media(forced_colors="none")
        page.wait_for_function("() => !(" + system_pixels + ")()", timeout=3000)
        page.emulate_media(forced_colors="active")
        page.wait_for_function(system_pixels, timeout=3000)
        assert canvas.evaluate("c => c.toDataURL()") == original
    finally:
        page.close()


def test_projects_owlcot_slow_frame_resume(site):
    """A costly first draw must not strand the frame limiter after a pause."""
    browser, base = site
    page = browser.new_page(viewport={"width": 375, "height": 800})
    try:
        page.goto(base + "projects/index.html")
        scene = page.locator(".projects-owlcot")
        # Simulate 100 ms of drawing cost without sleeping or changing rAF timestamps.
        page.evaluate("""() => {
          const now = performance.now.bind(performance);
          const put = CanvasRenderingContext2D.prototype.putImageData;
          window.framesPainted = 0;
          performance.now = () => now() + window.framesPainted * 100;
          CanvasRenderingContext2D.prototype.putImageData = function(...args) {
            if (this.canvas.matches('.projects-owlcot canvas')) window.framesPainted++;
            return put.apply(this, args);
          };
        }""")
        scene.scroll_into_view_if_needed()
        page.wait_for_function("window.framesPainted >= 5", timeout=4000)
        button = scene.locator("button")
        button.click()
        before = page.evaluate("window.framesPainted")
        button.press("Enter")
        page.wait_for_function("n => window.framesPainted >= n + 3", arg=before, timeout=3000)
    finally:
        page.close()


@pytest.mark.parametrize("width,scheme", [(375, "light"), (1280, "dark")])
def test_resume_owlcot_is_screen_only(site, width, scheme):
    browser, base = site
    page = browser.new_page(viewport={"width": width, "height": 850}, color_scheme=scheme)
    try:
        page.goto(base + "resume.html")
        scene = page.locator(".resume-page .projects-owlcot")
        scene.scroll_into_view_if_needed()
        expect(scene.locator(".brew-dots")).to_have_text("..")
        rect = scene.bounding_box()
        assert rect["x"] >= 0 and rect["x"] + rect["width"] <= width
        assert rect["y"] >= page.locator(".resume-page .footer").bounding_box()["y"]
        button = scene.locator("button")
        button.press("Space")
        expect(button).to_have_accessible_name("Play Owlcot animation")
        page.emulate_media(media="print")
        expect(scene).to_be_hidden()
        page.emulate_media(media="screen", reduced_motion="reduce")
        expect(scene).to_be_visible()
        expect(button).to_be_hidden()
        expect(scene.locator(".brew-dots")).to_have_text("...")
    finally:
        page.close()
