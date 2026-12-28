"""Measure sustained aquarium draw cadence and resource use on a local build.

Run .venv/bin/python scripts/hillclimb/museum_performance.py on macOS or Linux.
The phone setting emulates viewport and touch only. CPU time is not energy.
"""
import argparse
import json
import statistics
import subprocess
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


# Count animation callbacks that actually submitted WebGL work on the walk canvas.
# This measures submission cadence, not compositor presentation or GPU time.
PROBE = """() => {
    const request = window.requestAnimationFrame.bind(window);
    const gl = document.querySelector('.walk-view').getContext('webgl2');
    const clear = gl.clear.bind(gl);
    let drew = false;
    window.drawTimes = [];
    gl.clear = (...args) => { drew = true; return clear(...args); };
    window.requestAnimationFrame = callback => request(t => {
        drew = false;
        callback(t);
        if (drew && drawTimes.at(-1) !== t) drawTimes.push(t);
    });
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    return debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
}"""


def sample(browser_cdp, page_cdp):
    processes = browser_cdp.send("SystemInfo.getProcessInfo")["processInfo"]
    pids = ",".join(str(p["id"]) for p in processes if p["id"] > 0)
    rss = subprocess.check_output(["ps", "-o", "rss=", "-p", pids], text=True)
    return dict(cpu={p["id"]: p["cpuTime"] for p in processes},
                rss_mib=round(sum(map(int, rss.split())) / 1024, 1),
                heap_mib=round(page_cdp.send("Runtime.getHeapUsage")["usedSize"] / 2**20, 1))


def measure(page, browser_cdp, page_cdp, seconds):
    page.evaluate("drawTimes.length = 0")
    samples = [sample(browser_cdp, page_cdp)]
    start = time.monotonic()
    for tick in range(5, seconds + 1, 5):
        page.wait_for_timeout(max(0, start + tick - time.monotonic()) * 1000)
        samples.append(sample(browser_cdp, page_cdp))
    times = page.evaluate("drawTimes")
    elapsed = time.monotonic() - start
    gaps = [b-a for a, b in zip(times, times[1:])]
    cpu = sum(value - samples[0]["cpu"][pid] for pid, value in samples[-1]["cpu"].items()
              if pid in samples[0]["cpu"])
    return dict(seconds=round(elapsed, 2), frames=len(times), fps=round(len(times)/elapsed, 2),
                p95_ms=round(statistics.quantiles(gaps, n=100)[94], 1) if len(gaps) >= 2 else None,
                cpu_seconds=round(cpu, 2), rss_mib=[s["rss_mib"] for s in samples],
                heap_mib=[s["heap_mib"] for s in samples],
                buffer=page.locator(".walk-view").evaluate("c => [c.width,c.height]"))


def run(pw, url, mobile, channel):
    with pw.chromium.launch(channel=channel) as browser:
        viewport = dict(width=390, height=844) if mobile else dict(width=1280, height=800)
        page = browser.new_page(viewport=viewport, is_mobile=mobile, has_touch=mobile,
                                device_scale_factor=2 if mobile else 1, reduced_motion="reduce")
        page.goto(url)
        page.locator(".login").click()
        page.locator(".museum-entry").click()
        page.locator(".aquarium").click()
        page.wait_for_selector('.rotunda[data-space="6"] .walk-view', timeout=90000)
        gpu = page.evaluate(PROBE)
        cdp = browser.new_browser_cdp_session()
        session = page.context.new_cdp_session(page)
        page.emulate_media(reduced_motion="no-preference")
        page.wait_for_function("drawTimes.length >= 5", timeout=30000)
        page.wait_for_timeout(5000)
        active = measure(page, cdp, session, 60)
        page.locator(".pause-reef").evaluate("el => el.click()")
        page.wait_for_timeout(1500)
        paused = measure(page, cdp, session, 15)
        print(json.dumps(dict(viewport=viewport, browser=browser.version, gpu=gpu,
                              active=active, paused=paused)), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--channel", choices=["chrome", "chromium"], help="Use an installed browser instead of headless shell")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[2] / "docs"
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=root)) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        for mobile in [True, False]:
            run(pw, f"http://127.0.0.1:{server.server_port}/emergence.html", mobile, args.channel)
        server.shutdown()
