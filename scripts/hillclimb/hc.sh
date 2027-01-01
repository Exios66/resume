#!/usr/bin/env bash
# Polish hill-climb helper. Run from anywhere inside the repository. Full procedure:
# .claude/skills/portfolio-hillclimb/SKILL.md
#
#   hc.sh doctor                              check every tool the loop needs, and say how to get what is missing
#   hc.sh status                              where the session stands and what to do next
#   hc.sh baseline                            render + audit the unchanged tree (then: hc.sh checks; hc.sh log keep "baseline")
#   hc.sh experiment "<what>" <paths...>      render + audit, then commit <paths> and docs/ as "experiment: <what>"
#   hc.sh shot <page> <width> <light|dark> <name> [--at css] [--text words] [--height px] [--full]
#                                             screenshot; name it run-<N>-... so evidence picks it up
#   hc.sh verify <name> [verify.cjs options]  real-browser measurements, interactions and expectations; writes a
#                                             hashed record .hillclimb-evidence/verify/<name>.json (name it run-<N>-...)
#   hc.sh compare <name> [--rev R] [options]  the same on the docs/ committed at R (default HEAD~1) and on docs/, and
#                                             fails unless an expectation fails before and all pass after
#   hc.sh serve [--host 0.0.0.0] [--port P] [--rev R]   serve a build for a phone or another computer to open
#   hc.sh preview [. | <branch> | <commit> | #<pr> ...] [--prs] [--host 0.0.0.0] [--port P] [--no-fetch] [--exact]
#                                             preview builds before they reach main: each at /resume/ on its own
#                                             port, a dashboard to compare them side by side, Refresh to re-fetch
#   hc.sh attest <file> "<device>" "<what you saw>"     add a capture from a real device to run <N>, with its hash
#   hc.sh quick [pytest args]                 fast inner loop: Lua, Node and Python suites in parallel, no browsers;
#                                             never stamps checks.ok (pass pytest args to pick tests instead)
#   hc.sh checks                              correctness gate; on success stamps the commit in checks.ok
#   hc.sh evidence ["<visual review notes>"]  write .hillclimb-evidence/run-<N>.md for the current experiment
#   hc.sh log <status> "<what>" ['<asi>']     append the run to autoresearch.jsonl (keep is refused without evidence)
#   hc.sh discard                             revert the last experiment commit (log it first)
#   hc.sh findings [file]                     list every scored finding on the current docs/ (no render)
#   hc.sh segment "<name>" [--metric name --gate name=limit]
#                                             start a new segment; --metric scores that metric, --gate refuses
#                                             keeps that exceed the limit (for example polish_defects=0)
#   hc.sh museum [museum.cjs options]         measure the opened museum on the current docs/ (no render); --root <checkout>
#                                             measures another build, --spaces tide,hall a few rooms, --shots <folder> keeps
#                                             the pictures a person judges
#   hc.sh probe [--pages a,b]                 discovery probes beyond the audit; appends to autoresearch.probes.jsonl
#   hc.sh next [--json]                       rank improvement areas from outcomes, probes and weight (Bayesian)
#   hc.sh verify-evidence [N|all] [--strict]  re-check evidence: commits, check stamps, hashes, verify records
#   hc.sh snapshot                            copy session files and evidence records into .autoresearch/, to publish
#                                             with python3 scripts/evidence/notes.py push .autoresearch -m "<what it adds>"
#   hc.sh restore                             fetch .autoresearch/ from the evidence branch and copy it back to the living
#                                             files (fresh clone)
#
# Environment: QUARTO (path to quarto), PLAYWRIGHT_BROWSERS_PATH (preinstalled browsers).
# Commit messages are plain: no session links, co-author trailers or tool footers (the script refuses them).
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"
HERE="scripts/hillclimb"
SNAP=.autoresearch   # gitignored working copy; it lives on the evidence branch (scripts/evidence/notes.py)
EVID=.hillclimb-evidence
SHOTS=.hillclimb-shots
LIVING="autoresearch.md:session-notes.md autoresearch.ideas.md:ideas-backlog.md autoresearch.jsonl:session-log.jsonl autoresearch.probes.jsonl:probe-log.jsonl"   # living file:its name in the snapshot
QUARTO_BIN="${QUARTO:-$(command -v quarto || echo /opt/quarto/quarto-1.10.19/bin/quarto)}"
# Use the same explicit override or Playwright default cache as setup-agent.sh.

ledger() { python3 "$HERE/ledger.py" "$@"; }

metrics() {
  grep '^METRIC ' run.log | tr '\n' ' '; echo
  python3 -c 'import json;d=json.load(open("audit.details.json"))["details"];print("non-zero:",{k:v for k,v in d.items() if v} or "none")'
}

# Copy run N's screenshots to the snapshot's archive and point its evidence at the copies. Uses a temporary
# file: in-place sed takes different arguments in GNU and BSD sed (macOS read the script as a suffix).
archive_shots() {
  local run=$1 f
  ls "$SHOTS"/run-"$run"-* >/dev/null 2>&1 || return 0
  mkdir -p "$SNAP/screenshots"; cp "$SHOTS"/run-"$run"-* "$SNAP/screenshots/"
  for f in "$EVID/run-$run.md" "$EVID/run-$run.attest.jsonl"; do
    [ -f "$f" ] || continue
    if ! sed "s#$SHOTS/run-$run-#$SNAP/screenshots/run-$run-#g" "$f" > "$f.tmp" || ! mv "$f.tmp" "$f"; then
      rm -f "$f.tmp"; echo "FAILED: could not point $f at the archived screenshots; it still cites $SHOTS/"; return 1
    fi
  done
  echo "archived $(ls "$SHOTS"/run-"$run"-* | wc -l | tr -d ' ') screenshot(s) to $SNAP/screenshots/ (publish them after hc.sh snapshot)"
}

# Copy the living files into the snapshot. $EVID/restored/ keeps what each one was last in step with: when the
# snapshot has moved on since (another checkout published), its news is merged in first instead of overwritten.
living_to_snapshot() {
  local pair living snap origin
  mkdir -p "$SNAP" "$EVID/restored"
  for pair in $LIVING; do
    living=${pair%%:*}; snap="$SNAP/${pair##*:}"; origin="$EVID/restored/${pair##*:}"
    [ -f "$living" ] || continue
    if grep -qE '^(<{7}|>{7}) ' "$living"; then
      echo "REFUSED: $living still has conflict markers. Settle the marked lines, then run hc.sh snapshot again."
      return 1
    fi
    if [ -f "$origin" ] && [ -f "$snap" ] && ! cmp -s "$origin" "$snap"; then
      if ! git merge-file -L yours -L "last in step" -L evidence "$living" "$origin" "$snap"; then
        cp "$snap" "$origin"
        echo "REFUSED: $living clashes with what another checkout published. Settle the marked lines, then run hc.sh snapshot again."
        case "$living" in *.jsonl) echo "Both logged runs since: give yours the next free numbers, here and in the names of their evidence and screenshots." ;; esac
        return 1
      fi
    elif [ ! -f "$origin" ] && [ -f "$snap" ] && ! cmp -s "$living" "$snap"; then
      echo "NOTE: $living did not come from the snapshot and replaces the published $snap (the evidence branch keeps the old one)."
    fi
    cp "$living" "$snap"; cp "$living" "$origin"
  done
}

# Quarto rewrites every <lastmod> on each render. Keep docs/sitemap.xml unless its pages changed.
settle_sitemap() {
  if [ "$(git show HEAD:docs/sitemap.xml 2>/dev/null | grep -o '<loc>[^<]*' | sort)" = \
       "$(grep -o '<loc>[^<]*' docs/sitemap.xml | sort)" ]; then
    git checkout -- docs/sitemap.xml
  fi
}

# Every benchmark also lists its findings, so each experiment can be compared with the best kept state.
bench() {
  AUDIT_LIST="$ROOT/findings.tsv" bash autoresearch.sh > run.log 2>&1 || {
    tail -40 run.log; echo "BENCHMARK FAILED (see run.log)"; exit 1; }
}

head_short() { git rev-parse --short=7 HEAD; }

# Session links and tool footers must never reach commits, PRs or issues.
no_links() {
  if printf '%s' "$*" | grep -qiE 'claude\.ai/code|session_[0-9a-z]{6,}|Claude-Session:|Co-Authored-By:|Generated (with|by) \[?Claude'; then
    echo "REFUSED: text contains a session link, co-author trailer or tool footer. Remove it."; exit 1
  fi
}

case "${1:-}" in
  doctor)
    ok=1
    check() { if eval "$2" >/dev/null 2>&1; then echo "ok    $1"; else echo "MISSING $1 -> $3"; ok=0; fi; }
    check "git" "command -v git" "install git"
    pinned_quarto() { [ "$("$QUARTO_BIN" --version)" = "1.10.19" ]; }
    check "quarto 1.10.19 ($QUARTO_BIN)" "pinned_quarto" "run bash scripts/setup-agent.sh or set QUARTO to Quarto 1.10.19"
    check "pandoc lua (bundled with Quarto)" "ls '$(dirname "$(readlink -f "$QUARTO_BIN" 2>/dev/null || echo "$QUARTO_BIN")")'/tools/*/pandoc || command -v lua" "comes with Quarto; or install lua 5.4"
    check "node 20.19+ or 22.7+" "node -e 'const [a,b]=process.versions.node.split(\".\").map(Number); process.exit(a>=23||(a===22&&b>=7)||(a===20&&b>=19) ? 0 : 1)'" "install Node.js 22.7 or newer (or 20.19+)"
    check "npm (axe-core install)" "command -v npm" "comes with Node.js"
    check "python3" "command -v python3" "install Python 3.10+"
    check ".venv with pytest + xdist + playwright + pypdf" ".venv/bin/python -c 'import pytest, xdist, playwright, pypdf'" "python3 -m venv .venv && .venv/bin/pip install -r requirements-test.txt (see .github/BUILDING.md)"
    check "evidence and accessibility tools" "node -e 'require(\"./.autoresearch-tools/node_modules/pngjs\"); require(\"./.autoresearch-tools/node_modules/axe-core\")'" "run bash scripts/setup-agent.sh"
    check "node playwright" "node -e 'require(\"playwright\")'" "npm install --no-save playwright (match the Python playwright version)"
    for engine in chromium firefox webkit; do
      check "node $engine" "node -e 'require(\"playwright\").$engine.launch().then(b=>b.close())'" "npx playwright install $engine, or set PLAYWRIGHT_BROWSERS_PATH to preinstalled browsers"
    done
    matching_playwright() {
      local node_version python_version
      node_version="$(node -p 'require("playwright/package.json").version')" || return 1
      python_version="$(.venv/bin/python -c 'from importlib.metadata import version; print(version("playwright"))')" || return 1
      [ "$node_version" = "$python_version" ]
    }
    check "matching Python/Node Playwright versions" "matching_playwright" "run bash scripts/setup-agent.sh"
    for engine in chromium firefox webkit; do
      check "Python $engine" ".venv/bin/python -c 'from playwright.sync_api import sync_playwright; p = sync_playwright().start(); b = p.$engine.launch(); b.close(); p.stop()'" ".venv/bin/python -m playwright install $engine"
    done
    if [[ "$OSTYPE" == darwin* && -z "${PORTFOLIO_HEADLESS_SHELL:-}" ]]; then
      check "Python full Chromium" ".venv/bin/python -c 'from playwright.sync_api import sync_playwright; p = sync_playwright().start(); b = p.chromium.launch(channel=\"chromium\"); b.close(); p.stop()'" "run bash scripts/setup-agent.sh"
    fi
    check "built site in docs/" "[ -f docs/index.html ]" "run: hc.sh baseline"
    check "browser verification runner (verify.cjs)" "node --check $HERE/verify.cjs && python3 -c 'import ast, sys; ast.parse(open(sys.argv[1]).read())' $HERE/evidence_check.py" "restore scripts/hillclimb/verify.cjs and evidence_check.py"
    # Optional real-browser and real-device routes: reported, never required.
    info() { if eval "$2" >/dev/null 2>&1; then echo "info  $1: yes"; else echo "info  $1: no ($3)"; fi; }
    info "Google Chrome for --channel chrome" "node -e 'require(\"playwright\").chromium.launch({channel:\"chrome\"}).then(b=>b.close())'" "install Chrome to verify in the branded browser"
    info "adb for an Android phone over USB (--cdp)" "command -v adb" "see 'Real browsers and devices' in scripts/hillclimb/README.md"
    [ $ok = 1 ] && echo "All tools present." || { echo "Fix the MISSING items before running the loop."; exit 1; } ;;
  status) ledger status ;;
  baseline) bench; settle_sitemap; metrics ;;
  experiment)
    [ $# -ge 3 ] || { echo 'usage: hc.sh experiment "<what>" <source paths...>'; exit 2; }
    what=$2; shift 2
    [ -n "$(git status --porcelain -- "$@")" ] || { echo "no changes in: $*"; exit 2; }
    bench; settle_sitemap
    no_links "$what"
    git add -- "$@" docs
    git commit -q -m "experiment: $what"
    echo "run $(ledger next) committed as $(git log --oneline -1)"
    metrics
    echo "Next: screenshots named run-$(ledger next)-<page>-<width>-<theme>, then hc.sh checks, then hc.sh evidence" ;;
  shot) shift; node "$HERE/shot.cjs" "$@" ;;
  verify)
    [ $# -ge 2 ] || { echo 'usage: hc.sh verify <name> [verify.cjs options]   (see scripts/hillclimb/verify.cjs)'; exit 2; }
    name=$2; shift 2; node "$HERE/verify.cjs" --name "$name" "$@" ;;
  compare)
    [ $# -ge 2 ] || { echo 'usage: hc.sh compare <name> [--rev R] [verify.cjs options]'; exit 2; }
    name=$2; shift 2; rev=HEAD~1
    if [ "${1:-}" = --rev ]; then rev=$2; shift 2; fi
    node "$HERE/verify.cjs" --name "$name" --compare "$rev" --expect-fail-before "$@" ;;
  serve) shift; node "$HERE/verify.cjs" --serve "$@" ;;
  preview) shift; exec node "$HERE/preview.cjs" "$@" ;;   # exec: a stop signal reaches the server itself
  attest)
    [ $# -ge 4 ] && [ -f "$2" ] || { echo 'usage: hc.sh attest <file> "<device, OS, browser>" "<what you saw>"'; exit 2; }
    no_links "$3" "$4"
    run=$(ledger next); mkdir -p "$SHOTS" "$EVID"
    file=$(basename "$2" | tr -c 'A-Za-z0-9._\n-' '_'); stem=${file%.*}; ext=${file#"$stem"}
    dest="$SHOTS/run-$run-attest-$file"; n=1   # a second capture with the same name gets its own copy, never replaces one
    while [ -e "$dest" ]; do n=$((n + 1)); dest="$SHOTS/run-$run-attest-$stem-$n$ext"; done
    cp "$2" "$dest"
    python3 - "$dest" "$3" "$4" "$(head_short)" >> "$EVID/run-$run.attest.jsonl" <<'PY'
import hashlib, json, os, sys, time
path, device, note, commit = sys.argv[1:5]
print(json.dumps({"file": path, "sha256": hashlib.sha256(open(path, "rb").read()).hexdigest(),
                  "bytes": os.path.getsize(path), "device": device, "observed": note, "commit": commit,
                  "source": "physical device (attested by the agent or owner who captured it)",
                  "recorded": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}))
PY
    echo "attested $dest for run $run" ;;
  verify-evidence) shift; python3 "$HERE/evidence_check.py" "$@" ;;
  quick) shift; bash "$HERE/quick-checks.sh" "$@" ;;
  checks)
    rm -f checks.ok
    if bash autoresearch.checks.sh > checks.log 2>&1; then
      tail -2 checks.log; head_short > checks.ok
    else
      grep -E "FAILED|Error|assert" checks.log | head -20; tail -3 checks.log; echo "CHECKS FAILED (see checks.log)"; settle_sitemap; exit 1
    fi
    settle_sitemap ;;
  evidence)
    run=$(ledger next); mkdir -p "$EVID"; out="$EVID/run-$run.md"
    review=${2:-}
    base=$(git log -1 --format=%h HEAD~1)
    shots=$(ls "$SHOTS"/run-"$run"-*.png 2>/dev/null || true)
    {
      echo "# Evidence for run $run"
      echo
      echo "- Commit: \`$(git log --oneline -1)\` (parent \`$base\`)"
      echo "- Branch: \`$(git rev-parse --abbrev-ref HEAD)\`"
      echo "- Date: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
      echo
      echo "## Source change (docs/ excluded)"
      echo '```'
      git diff --stat HEAD~1 HEAD -- . ':(exclude)docs' | tail -20
      echo '```'
      echo
      echo "## Measurement"
      echo "- Command: \`scripts/hillclimb/hc.sh experiment\` (runs \`AUDIT_LIST=findings.tsv bash autoresearch.sh\`)"
      echo "- Best kept before this run: $(ledger best)"
      echo "- This run:"
      echo '```'
      metrics
      echo '```'
      echo
      echo "## Findings delta against the best kept state"
      if [ -f findings.best.tsv ] && [ -f findings.tsv ]; then
        echo "Removed ($(comm -23 <(sort findings.best.tsv) <(sort findings.tsv) | wc -l)):"
        echo '```'; comm -23 <(sort findings.best.tsv) <(sort findings.tsv) | head -40; echo '```'
        echo "Added ($(comm -13 <(sort findings.best.tsv) <(sort findings.tsv) | wc -l)):"
        echo '```'; comm -13 <(sort findings.best.tsv) <(sort findings.tsv) | head -40; echo '```'
      else
        echo "No findings.best.tsv yet (first kept run of this clone); full list in findings.tsv."
      fi
      echo
      echo "## Correctness checks"
      if [ -f checks.ok ] && [ "$(cat checks.ok)" = "$(head_short)" ]; then
        echo "- Command: \`bash autoresearch.checks.sh\` on \`$(head_short)\`"
        echo '```'; grep -E "passed|failed|deselected" checks.log | tail -3; echo '```'
      else
        echo "- NOT RUN on this commit."
      fi
      echo
      echo "## Visual evidence"
      if [ -n "$shots" ]; then for s in $shots; do echo "- \`$s\` sha256 $(sha256sum "$s" | cut -d' ' -f1)"; done; else echo "- none"; fi
      echo
      echo "## Browser verification records"
      records=$(ls "$EVID"/verify/run-"$run"-*.json 2>/dev/null || true)
      if [ -n "$records" ]; then
        for r in $records; do
          echo "- \`$r\` sha256 $(sha256sum "$r" | cut -d' ' -f1)"
          python3 -c 'import json,sys
r=json.load(open(sys.argv[1])); s=r["summary"]; o=r["options"]
eng=sorted({c["engine"]+" "+c["browserVersion"] for c in r["cases"]})
print("  - "+("passed" if s["ok"] else "FAILED")+": %d case(s), %d expectation(s), %d failed%s; %s; %s; pages %s" % (s["cases"], s["expectations"], s["failed"],
  ("; before the change %d failed" % s["before_failed"]) if "before_failed" in s else "", ", ".join(eng),
  ", ".join(o["devices"]) or "widths "+",".join(map(str,o["widths"])), ", ".join(o["pages"])))' "$r"
        done
      else
        echo "- none (hc.sh verify / hc.sh compare record measured, asserted claims)"
      fi
      if [ -f "$EVID/run-$run.attest.jsonl" ]; then
        echo
        echo "## Real-device captures (attested)"
        python3 -c 'import json,sys
for line in open(sys.argv[1]):
    a=json.loads(line); print("- `%s` sha256 %s: %s. %s" % (a["file"], a["sha256"], a["device"], a["observed"]))' "$EVID/run-$run.attest.jsonl"
      fi
      echo
      echo "## Environment"
      echo "- $(node "$HERE/verify.cjs" --versions 2>/dev/null || echo 'versions unavailable')"
      echo
      echo "Reviewer notes: ${review:-none given}"
      echo
      echo "## Not checked"
      echo "- Engines and devices absent from the verification records above; real phones and tablets unless attested;"
      echo "  screen readers (VoiceOver, NVDA, TalkBack); external links and live GitHub Pages deployment."
    } > "$out"
    echo "$out" ;;
  log)
    status=${2:-}; what=${3:-}
    [ -n "$status" ] && [ -n "$what" ] || { echo 'usage: hc.sh log <keep|discard|crash|checks_failed> "<what>" [asi]'; exit 2; }
    no_links "$what" "${4:-}"
    # The first run of a segment is its baseline; every later keep needs the full evidence contract.
    run=$(ledger next)
    if [ "$status" = keep ] && [ "$(ledger status | sed -n 's/^SEGMENT_RUNS=//p')" != 0 ]; then
      [ -f checks.ok ] && [ "$(cat checks.ok)" = "$(head_short)" ] || {
        echo "REFUSED: checks have not passed on $(head_short). Run hc.sh checks."; exit 1; }
      [ -f "$EVID/run-$run.md" ] || { echo "REFUSED: no evidence record. Run hc.sh evidence \"<review notes>\"."; exit 1; }
      if git diff --name-only HEAD~1 HEAD | grep -qE '\.(css|qmd|lua|js|html)$' && \
         ! ls "$SHOTS"/run-"$run"-*.png >/dev/null 2>&1; then
        echo "REFUSED: a visible change needs screenshots named $SHOTS/run-$run-*.png (hc.sh shot ...), reviewed."; exit 1
      fi
      grep -q "Reviewer notes: none given" "$EVID/run-$run.md" && {
        echo "REFUSED: evidence lacks your visual review notes. Re-run hc.sh evidence \"<what you saw>\"."; exit 1; }
      # A failed browser verification, or an artefact changed since the record was written, blocks the keep.
      # Strict: everything the record cites must be on disk now, so a keep never rests on an unchecked artefact.
      python3 "$HERE/evidence_check.py" "$run" --strict >/dev/null || {
        python3 "$HERE/evidence_check.py" "$run" --strict | grep -E "FAIL" || true  # pipefail must not skip the REFUSED line
        echo "REFUSED: the evidence for run $run does not hold (see FAIL lines). Fix it, or log the run as discard."; exit 1; }
    fi
    if [ "$status" = keep ] && [ -f findings.tsv ]; then cp findings.tsv findings.best.tsv; fi
    shift; ledger log "$@"
    # A kept run's screenshots and device captures are archived in the snapshot, and its
    # record cites those copies (identical bytes, so the recorded hashes still hold).
    if [ "$status" = keep ]; then archive_shots "$run"; fi ;;
  discard)
    git checkout -- docs 2>/dev/null || true
    git revert --no-edit HEAD >/dev/null
    git log --oneline -1 ;;
  findings)
    out=${2:-findings.tsv}; [[ "$out" = /* ]] || out="$ROOT/$out"
    AXE="$ROOT/.autoresearch-tools/node_modules/axe-core/axe.min.js"
    node -e 'process.exit(require("./.autoresearch-tools/node_modules/axe-core/package.json").version === "4.14.1" ? 0 : 1)' 2>/dev/null || npm install --silent --prefix .autoresearch-tools axe-core@4.14.1 >/dev/null
    AXE_PATH="$AXE" AUDIT_LIST="$out" node autoresearch.audit.cjs 2>audit.details.json | grep '^METRIC polish' ||
      { echo "AUDIT FAILED (see audit.details.json)"; exit 1; }
    cut -f4 "$out" | sort | uniq -c | sort -rn
    echo "every finding (width, theme, page, kind, where): $out" ;;
  museum)
    shift; AXE="$ROOT/.autoresearch-tools/node_modules/axe-core/axe.min.js"
    [ -f "$AXE" ] || npm install --silent --prefix .autoresearch-tools axe-core@4.10.2 >/dev/null
    AXE_PATH="$AXE" node "$HERE/museum.cjs" "$@" ;;
  segment) shift; ledger segment "$@" ;;
  probe) shift; node "$HERE/probes.cjs" --append autoresearch.probes.jsonl "$@" ;;
  next) shift; python3 "$HERE/priorities.py" "$@" ;;
  snapshot)
    python3 scripts/evidence/notes.py pull "$SNAP"
    living_to_snapshot
    mkdir -p "$SNAP/evidence"
    cp "$EVID"/*.md "$SNAP/evidence/" 2>/dev/null || true
    cp "$EVID"/*.attest.jsonl "$SNAP/evidence/" 2>/dev/null || true
    # Verify records for logged runs (small JSON) travel with the evidence; ad hoc records stay local.
    ls "$EVID"/verify/run-*.json >/dev/null 2>&1 && { mkdir -p "$SNAP/evidence/verify"; cp "$EVID"/verify/run-*.json "$SNAP/evidence/verify/"; }
    python3 scripts/evidence/notes.py status "$SNAP"
    echo "Read those files, then publish them: python3 scripts/evidence/notes.py push $SNAP -m \"<what this snapshot adds>\"" ;;
  restore)
    python3 scripts/evidence/notes.py pull "$SNAP"
    mkdir -p "$EVID/restored"
    for pair in $LIVING; do
      if [ -f "$SNAP/${pair##*:}" ] && [ ! -f "${pair%%:*}" ]; then
        cp "$SNAP/${pair##*:}" "${pair%%:*}"; cp "$SNAP/${pair##*:}" "$EVID/restored/${pair##*:}"; echo "restored ${pair%%:*}"
      fi
    done ;;
  *) sed -n '2,39p' "$0"; exit 2 ;;
esac
