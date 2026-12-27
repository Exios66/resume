#!/usr/bin/env bash
# Correctness checks for the polish loop. Run after autoresearch.sh has rendered docs/.
set -euo pipefail
cd "$(dirname "$0")"

QUARTO_BIN="${QUARTO:-$(command -v quarto || echo /opt/quarto/quarto-1.10.19/bin/quarto)}"
# Resolve a symlinked quarto (e.g. /usr/local/bin/quarto) to its install, where the bundled pandoc lives.
QUARTO_DIR="$(dirname "$(readlink -f "$QUARTO_BIN")")"
PANDOC="$(ls "$QUARTO_DIR"/tools/*/pandoc 2>/dev/null | head -1)"
LUA="$(command -v lua || echo "$PANDOC lua")"

echo "Lua filter tests"
$LUA tests/lua/test_site.lua
$LUA tests/lua/test_charts.lua

echo "Node tests"
node --test tests/node/theme.test.cjs tests/node/icons.test.cjs tests/node/emergence.test.cjs tests/node/waves.test.cjs tests/node/upstairs.test.cjs tests/node/guestbook.test.cjs tests/node/preview.test.cjs

echo "Project versions (latest release tags on GitHub; VERSIONS_OFFLINE=1 skips with a SKIPPED line)"
python3 scripts/build/check_versions.py

echo "Python and browser tests (Chromium, Firefox and WebKit)"
# Honor PLAYWRIGHT_BROWSERS_PATH when set; otherwise use the cache setup verified.
# One pytest worker per CPU (pytest-xdist); CHECKS_WORKERS=N sets the count, 0 runs in one process.
workers="${CHECKS_WORKERS:-auto}"
if [ "$workers" = "0" ]; then parallel=(-p no:xdist); else parallel=(-n "$workers"); fi
RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q -x "${parallel[@]}" -k "not seeded_chaos_run" tests

echo "Museum chaos runs (tests/browser/museum_chaos.py)"
# On their own afterwards: their CPU-drawn 3D would starve the timing-sensitive WebGL tests beside them.
if [ "$workers" = "0" ]; then chaos=(-p no:xdist); else chaos=(-n 4); fi
RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q -x "${chaos[@]}" -k seeded_chaos_run tests/browser

echo "All checks passed."
