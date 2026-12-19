#!/usr/bin/env bash
# Fast inner-loop checks (hc.sh quick): Lua filters, Node tests and the Python suites on one
# pytest worker per CPU, without the browser suite or the network version check. Extra
# arguments go to pytest; with RUN_BROWSER_TESTS=1 and a path or -k, they can pick browser
# tests too. This is not the gate: it never writes checks.ok; run hc.sh checks before keeping work.
set -euo pipefail
cd "$(dirname "$0")/../.."

QUARTO_BIN="${QUARTO:-$(command -v quarto || echo /opt/quarto/quarto-1.10.19/bin/quarto)}"
QUARTO_DIR="$(dirname "$(readlink -f "$QUARTO_BIN")")"
PANDOC="$(ls "$QUARTO_DIR"/tools/*/pandoc 2>/dev/null | head -1)"
# A function, not a string, so a Quarto path with spaces stays one argument.
run_lua() { if command -v lua >/dev/null; then lua "$@"; else "$PANDOC" lua "$@"; fi; }

run_lua tests/lua/test_site.lua >/dev/null
run_lua tests/lua/test_charts.lua >/dev/null
node --test tests/node/theme.test.cjs tests/node/icons.test.cjs tests/node/preview.test.cjs >/dev/null
echo "Lua and Node tests passed"

workers="${CHECKS_WORKERS:-auto}"
if [ "$#" -gt 0 ]; then
  .venv/bin/python -m pytest -q -x -n "$workers" "$@"
else
  .venv/bin/python -m pytest -q -x -n "$workers" tests --ignore=tests/browser
fi
echo "Quick checks passed. Not the gate: run hc.sh checks before keeping work."
