#!/usr/bin/env python3
"""Every check of the site, or one area of them, with the same command on macOS, Windows and Linux.

    python scripts/checks.py              the gate: everything below, in this order
    python scripts/checks.py museum       one area (several names run in the gate's order)

    lua       the Lua filters, with Quarto's bundled Pandoc where there is no lua
    node      the scripts' unit tests
    versions  project versions against their latest releases (VERSIONS_OFFLINE=1 skips it)
    python    the Python suites, no browser suite
    site, terminal, museum   the browser suite, by the part of the site each test opens
    chaos     the museum's seeded random visits

CHECKS_WORKERS=N sets the number of test processes (one per processor by default, 0 for a single process). Needs the tools that
scripts/setup-agent.sh installs. It stops at the first failure and exits with its status.
"""
from __future__ import annotations

import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NODE_TESTS = ["theme", "icons", "emergence", "guestbook", "preview"]
BROWSER = ["site", "terminal", "museum"]
AREAS = ["lua", "node", "versions", "python", *BROWSER, "chaos"]


def python() -> str:
    """The checkout's own Python; Windows keeps it in another folder."""
    for place in (".venv/bin/python", ".venv/Scripts/python.exe"):
        if (ROOT / place).exists():
            return str(ROOT / place)
    sys.exit("No .venv in this checkout. Run scripts/setup-agent.sh first.")


def lua() -> list[str]:
    if found := shutil.which("lua"):
        return [found]
    quarto = os.environ.get("QUARTO") or shutil.which("quarto") or "/opt/quarto/quarto-1.10.19/bin/quarto"
    # A linked quarto (/usr/local/bin/quarto) leads to its install, where the bundled Pandoc lives.
    tools = Path(quarto).resolve().parent / "tools"
    for pandoc in sorted([*tools.glob("*/pandoc"), *tools.glob("*/pandoc.exe"), *tools.glob("pandoc.exe")]):
        return [str(pandoc), "lua"]
    sys.exit(f"No lua, and no Pandoc beside {quarto}. Set QUARTO to the Quarto that scripts/setup-agent.sh installed.")


def pytest(*arguments: str, workers: str | None = None, browsers: bool = True) -> list[str]:
    count = workers if workers and os.environ.get("CHECKS_WORKERS") != "0" else os.environ.get("CHECKS_WORKERS", "auto")
    # A process that has run out of tests takes some from the others, so the long ones do not pile up at the end.
    shared = ["-p", "no:xdist"] if count == "0" else ["-n", count, "--dist", "worksteal"]
    return [python(), "-m", "pytest", "-q", "-x", *shared, *arguments]


def steps(areas: list[str]):
    if "lua" in areas:
        for name in ("test_site", "test_charts"):
            yield "Lua filter tests", [*lua(), f"tests/lua/{name}.lua"]
    if "node" in areas:
        yield "Node tests", [shutil.which("node") or "node", "--test", *(f"tests/node/{name}.test.cjs" for name in NODE_TESTS)]
    if "versions" in areas:
        yield "Project versions (latest release tags on GitHub; VERSIONS_OFFLINE=1 skips)", [python(), "scripts/build/check_versions.py"]
    browser = [area for area in BROWSER if area in areas]
    if "python" in areas and browser == BROWSER:
        yield "Python and browser tests (Chromium, Firefox and WebKit)", pytest("-m", "not chaos", "tests")
    else:
        if "python" in areas:
            yield "Python tests", pytest("tests/python")
        if browser:
            yield f"Browser tests: {', '.join(browser)}", pytest("-m", " or ".join(browser), "tests/browser")
    if "chaos" in areas:
        # On their own, last: their CPU-drawn 3D would starve the timing-sensitive tests beside them.
        yield "Museum chaos runs (tests/browser/museum_chaos.py)", pytest("-m", "chaos", "tests/browser", workers="4")


def main(areas: list[str]) -> int:
    if unknown := [area for area in areas if area not in AREAS]:
        print(f"No area called {', '.join(unknown)}. Areas: {', '.join(AREAS)}", file=sys.stderr)
        return 2
    environment = {**os.environ, "RUN_BROWSER_TESTS": "1", "PYTHONUTF8": "1"}
    for name, command in steps(areas or AREAS):
        print(name, flush=True)
        began = time.monotonic()
        status = subprocess.run(command, cwd=ROOT, env=environment).returncode
        if status:
            print(f"FAILED: {name} (exit {status})", file=sys.stderr)
            return status
        print(f"  {time.monotonic() - began:.0f} s", flush=True)
    print("All checks passed." if not areas else f"Passed: {', '.join(areas)}. Not the gate: run it with no area before merging.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
