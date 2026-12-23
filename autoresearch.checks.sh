#!/usr/bin/env bash
# Correctness checks for the polish loop. Run after autoresearch.sh has rendered docs/.
# The steps are in scripts/checks.py, which runs the same on macOS, Windows and Linux; its areas can be named here too.
set -euo pipefail
cd "$(dirname "$0")"
exec python3 scripts/checks.py "$@"
