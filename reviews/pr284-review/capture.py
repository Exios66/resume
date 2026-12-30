import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
root=Path('/Users/morningstar/resume'); target=Path('/tmp/resume-pr-investigation/claims-docs'); out=root/'.10x/evidence/pr284-review'
with sync_playwright() as p:
 b=p.chromium.launch(channel='chromium')
 for width in [375,1280]:
  for theme in ['light','dark']:
   c=b.new_context(viewport={'width':width,'height':900},color_scheme=theme,reduced_motion='no-preference',record_video_dir=str(out/'video'),record_video_size={'width':width,'height':900})
   c.add_init_script('''addEventListener('pagereveal', e => { if(e.viewTransition) e.viewTransition.ready.then(() => {document.getAnimations().forEach(a => {a.pause(); a.currentTime=140}); window.held=true;}); });''')
   page=c.new_page()
   def serve(route):
    path=urlsplit(route.request.url).path
    file=root/'docs'/path.removeprefix('/resume/') if path.startswith('/resume/') else target/path.removeprefix('/claims-desk-mcp/')
    if file.is_dir(): file=file/'index.html'
    if file.is_file(): route.fulfill(path=file)
    else: route.abort()
   page.route('**/*',serve)
   page.goto('https://exios66.github.io/resume/projects/claims-desk-mcp.html')
   page.evaluate('''() => {document.getAnimations().forEach(a=>a.finish()); addEventListener('pageswap',e=>sessionStorage.setItem('names',JSON.stringify([...document.querySelectorAll('h1.page-title,.page-cover')].map(x=>getComputedStyle(x).viewTransitionName))));}''')
   page.get_by_role('link',name='Live site',exact=True).first.click()
   page.wait_for_url('https://exios66.github.io/claims-desk-mcp/')
   page.wait_for_function('window.held === true')
   page.screenshot(path=str(out/f'transition-{width}-{theme}.png'))
   print(width,theme,page.evaluate("sessionStorage.getItem('names')"))
   c.close()
 b.close()
