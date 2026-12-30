# LLM Island picture, before and after

Proves that the lead picture on `projects/llm-island.html` shows one readable conversation instead of overlapping labels.

- Before: built `docs/` at `9c53ef8` (`main`). After: built `docs/` at `17380a2`.
- Playwright Chromium, reduced motion, device scale factor 2, at 1280 and 375 px wide, light and dark, scrolled to the picture.
- In all eight captures the picture kept its size (720x405 and 335x188 CSS px), the page did not scroll sideways, and no script error was raised.
- Not checked: real phones, Firefox, Safari.
