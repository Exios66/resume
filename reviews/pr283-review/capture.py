from pathlib import Path
from playwright.sync_api import sync_playwright, expect
out=Path('/tmp/resume-pr283/.10x/evidence/pr283-review')
with sync_playwright() as p:
 b=p.chromium.launch(channel='chromium')
 for width in [375,1280]:
  for theme in ['light','dark']:
   c=b.new_context(viewport={'width':width,'height':812},color_scheme=theme)
   page=c.new_page();page.goto('http://127.0.0.1:18983/docs/about.html')
   page.keyboard.press('/');page.wait_for_timeout(600)
   page.screenshot(path=str(out/f'search-{width}-{theme}.png'))
   page.keyboard.press('Escape');expect(page.locator('.nav-search')).to_be_hidden()
   c.close()
 b.close()
