#!/usr/bin/env bash
# Correctness checks for the polish loop. Run after autoresearch.sh has rendered docs/.
set -euo pipefail
cd "$(dirname "$0")"

QUARTO_BIN="${QUARTO:-$(command -v quarto || echo /opt/quarto/quarto-1.10.19/bin/quarto)}"
# Resolve a symlinked quarto (e.g. /usr/local/bin/quarto) to its install, where the bundled pandoc lives.
QUARTO_DIR="$(dirname "$(readlink -f "$QUARTO_BIN")")"
PANDOC="$(ls "$QUARTO_DIR"/tools/*/pandoc 2>/dev/null | head -1)"
if command -v lua >/dev/null; then lua_cmd=(lua); else lua_cmd=("$PANDOC" lua); fi

echo "Lua filter tests"
"${lua_cmd[@]}" tests/lua/test_site.lua
"${lua_cmd[@]}" tests/lua/test_charts.lua

echo "Museum architecture tests"
node --test tests/node/architecture.test.cjs tests/node/threshold.test.cjs tests/node/entrance.test.cjs tests/node/lustre.test.cjs tests/node/grove.test.cjs tests/node/basin.test.cjs tests/node/details.test.cjs tests/node/foundations.test.cjs tests/node/inlays.test.cjs tests/node/orchard.test.cjs tests/node/furnishings.test.cjs

echo "Node tests"
node --test tests/node/theme.test.cjs tests/node/icons.test.cjs tests/node/emergence.test.cjs tests/node/waves.test.cjs tests/node/upstairs.test.cjs tests/node/firmament.test.cjs tests/node/guestbook.test.cjs tests/node/preview.test.cjs

echo "Project versions (latest release tags on GitHub; VERSIONS_OFFLINE=1 skips with a SKIPPED line)"
python3 scripts/build/check_versions.py

echo "Python and browser tests (Chromium, Firefox and WebKit)"
# Honor PLAYWRIGHT_BROWSERS_PATH when set; otherwise use the cache setup verified.
# Limit concurrent browser processes on Macs. Let idle workers take pending tests from busy ones.
workers="${CHECKS_WORKERS:-auto}"
if [[ -z "${CHECKS_WORKERS:-}" && "$OSTYPE" == darwin* ]]; then workers=3; fi
if [ "$workers" = "0" ]; then parallel=(-p no:xdist); else parallel=(-n "$workers" --dist=worksteal); fi
RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q -x --durations=10 "${parallel[@]}" -k "not seeded_chaos_run" tests

echo "Museum chaos runs (tests/browser/museum_chaos.py)"
# Run separately to avoid competing with timing-sensitive WebGL tests.
chaos=("${parallel[@]}")
if [[ -z "${CHECKS_WORKERS:-}" || "$workers" == auto ]]; then chaos=(-n 4); fi
RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q -x --durations=10 "${chaos[@]}" -k seeded_chaos_run tests/browser

echo "All checks passed."
