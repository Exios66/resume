# About sign-off

Captured on source commit `3142f5b9`. Chromium loaded the rendered About page at 375 and 1280 CSS pixels, with light and dark system preferences and reduced motion enabled. The screenshots show the new sign-off between the museum card and site footer.

After sourcing `.autoresearch-tools/env.sh`, `"$QUARTO" render --quiet` succeeded and `RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q tests/browser/test_browser.py -k about_signoff` passed all four cases. The test checks the sign-off placement, accessible signature, signature width, email link target, keyboard focus, and color changes through the theme toggle. Screenshots were captured using Node Playwright Chromium against `python3 -m http.server 8765 --bind 127.0.0.1 --directory docs`.

No physical devices, mail client launch, or message delivery were checked.
