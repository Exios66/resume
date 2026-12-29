"""Soak the museum with seeded chaos runs (tests/browser/museum_chaos.py) in any engine, against any copy.

    # the local build, served the way GitHub Pages serves it
    .venv/bin/python tests/browser/museum_soak.py --engines chromium,firefox,webkit --seeds 10-17
    # phones (touch, 375 px), a flaky network, a software GPU, or the live site after a deploy
    .venv/bin/python tests/browser/museum_soak.py --touch --seeds 20-27
    .venv/bin/python tests/browser/museum_soak.py --faults --seeds 30-37
    .venv/bin/python tests/browser/museum_soak.py --swiftshader --seeds 40-45
    .venv/bin/python tests/browser/museum_soak.py --base https://exios66.github.io/resume/ --seeds 1-4

A failure prints its seed, engine and the last actions; rerun that one seed to replay it. The method,
the invariants and the planted bugs each seed set catches are in .10x/reviews/museum/chaos.md on the evidence branch
(python3 scripts/evidence/notes.py pull).
"""

import argparse
import json
import sys
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

sys.path.insert(0, str(Path(__file__).resolve().parent))  # also when another program runs this file
from museum_chaos import ChaosFailure, MuseumChaos  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]


def seeds(text):
    out = []
    for part in text.split(","):
        a, _, b = part.partition("-")
        out += list(range(int(a), int(b or a) + 1))
    return out


def serve():
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def translate_path(self, path):
            if path.startswith("/resume/"):
                path = "/docs/" + path[len("/resume/"):]
            return super().translate_path(path)

    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=ROOT))
    Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_port}/resume/"


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--engines", default="chromium")
    parser.add_argument("--seeds", type=seeds, default=seeds("1-4"))
    parser.add_argument("--steps", type=int, default=200)
    parser.add_argument("--touch", action="store_true", help="a 375 px touch phone")
    parser.add_argument("--faults", action="store_true", help="delay museum assets and lose some hall pictures")
    parser.add_argument("--swiftshader", action="store_true", help="Chromium's software GPU instead of the real one")
    parser.add_argument("--base", help="site root to test, e.g. the live site (default: serve docs/ locally)")
    args = parser.parse_args()
    server, base = (None, args.base) if args.base else serve()
    failures = 0
    with sync_playwright() as playwright:
        for engine in args.engines.split(","):
            gpu = engine == "chromium" and not args.swiftshader
            browser = getattr(playwright, engine).launch(
                args=["--enable-gpu", "--ignore-gpu-blocklist"] if gpu else [])
            for seed in args.seeds:
                context = browser.new_context(
                    viewport={"width": 375, "height": 760} if args.touch else {"width": 1280, "height": 800},
                    has_touch=args.touch, is_mobile=args.touch and engine != "firefox", reduced_motion="reduce")
                started = time.time()
                try:
                    result = MuseumChaos(context.new_page(), base, seed, touch=args.touch, faults=args.faults).run(args.steps)
                    # A run that never drew a room in 3D tested only the guide, so it is not a pass.
                    walked = result["frames_checked"] > 0
                    failures += not walked
                    print(json.dumps({"engine": engine, "seed": seed, "ok": walked, **({} if walked else {"why": "no 3D frame was drawn"}), "seconds": round(time.time() - started),
                                      "frames_checked": result["frames_checked"], "contexts": result["contexts"],
                                      "lost": result["lost"]}), flush=True)
                except ChaosFailure as failure:
                    failures += 1
                    print(json.dumps({"engine": engine, "seed": seed, "ok": False}), flush=True)
                    print(failure, flush=True)
                finally:
                    context.close()
            browser.close()
    if server:
        server.shutdown()
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
