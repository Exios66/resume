#!/usr/bin/env python3
"""Check that hill-climb evidence records still match what they claim.

    python3 scripts/hillclimb/evidence_check.py [N ...|all] [--strict]      (hc.sh verify-evidence wraps this)

For each record .hillclimb-evidence/run-N.md (or its committed copy in .autoresearch/evidence/) it checks that
- the commit it names exists in this repository, and the correctness checks were stamped on that same commit;
- every artefact listed with a SHA-256 (screenshots, verify records, attested device captures) still hashes the same;
- every browser verification record for the run passed, and was taken on the commit the record names.

Screenshots and device captures are not committed, so on another clone they are reported as unavailable; that is a
failure only with --strict. Exit 0 when nothing contradicts a record, 1 when something does, 2 on usage errors.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
LIVE, SNAP = ROOT / ".hillclimb-evidence", ROOT / ".autoresearch" / "evidence"
COMMIT = re.compile(r"^- Commit: `([0-9a-f]{7,40}) ", re.M)
CHECKS = re.compile(r"^- Command: `bash autoresearch\.checks\.sh` on `([0-9a-f]{7,40})`", re.M)
HASHED = re.compile(r"`([^`]+)` sha256 ([0-9a-f]{64})")


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def commit_exists(rev: str) -> bool:
    return subprocess.run(["git", "cat-file", "-e", f"{rev}^{{commit}}"], cwd=ROOT,
                          capture_output=True).returncode == 0


def shallow() -> bool:
    return subprocess.run(["git", "rev-parse", "--is-shallow-repository"], cwd=ROOT,
                          capture_output=True, text=True).stdout.strip() == "true"


def record_path(run: str) -> Path | None:
    for base in (LIVE, SNAP):
        if (base / f"run-{run}.md").is_file():
            return base / f"run-{run}.md"
    return None


def verify_records(run: str) -> list[Path]:
    seen: dict[str, Path] = {}
    for base in (SNAP / "verify", LIVE / "verify"):  # live copies win
        for path in sorted(base.glob(f"run-{run}-*.json")):
            seen[path.name] = path
    return list(seen.values())


def attestations(run: str) -> list[dict]:
    for base in (LIVE, SNAP):
        path = base / f"run-{run}.attest.jsonl"
        if path.is_file():
            return [json.loads(line) for line in path.read_text().splitlines() if line.strip()]
    return []


def check_run(run: str, strict: bool) -> list[tuple[str, str]]:
    """Return (status, message) rows; status is ok, unavailable or FAIL."""
    rows: list[tuple[str, str]] = []
    path = record_path(run)
    if path is None:
        return [("FAIL", f"run {run}: no evidence record")]
    text = path.read_text()
    match = COMMIT.search(text)
    commit = match.group(1) if match else None
    if not commit:
        rows.append(("FAIL", "no commit line"))
    elif commit_exists(commit):
        rows.append(("ok", f"commit {commit} exists"))
    elif shallow():
        rows.append(("FAIL" if strict else "unavailable",
                     f"commit {commit} is older than this shallow clone (git fetch --unshallow to check it)"))
    else:
        rows.append(("FAIL", f"commit {commit} is not in this repository"))
    checks = CHECKS.search(text)
    if checks and commit:
        same = checks.group(1).startswith(commit) or commit.startswith(checks.group(1))
        rows.append(("ok" if same else "FAIL", f"checks stamped on {checks.group(1)}"
                     + ("" if same else f", not on the record's commit {commit}")))
    elif "NOT RUN on this commit" in text:
        rows.append(("ok", "record says checks were not run (no keep can rest on it)"))

    hashed = HASHED.findall(text)
    for att in attestations(run):
        hashed.append((att["file"], att["sha256"]))
    for rel, want in dict.fromkeys(hashed):  # each artefact once, in order
        file = ROOT / rel
        if not file.is_file():
            # A verify record also has a committed copy in the snapshot.
            snap = SNAP / "verify" / Path(rel).name
            file = snap if rel.startswith(".hillclimb-evidence/verify/") and snap.is_file() else file
        if not file.is_file():
            rows.append(("FAIL" if strict else "unavailable", f"{rel} is not on this machine"))
        elif sha256(file) == want:
            rows.append(("ok", f"{rel} sha256 matches"))
        else:
            rows.append(("FAIL", f"{rel} changed since the record was written (sha256 differs)"))

    for rec_path in verify_records(run):
        rec = json.loads(rec_path.read_text())
        summary = rec.get("summary", {})
        name = rec_path.relative_to(ROOT) if rec_path.is_relative_to(ROOT) else rec_path
        if not summary.get("ok"):
            rows.append(("FAIL", f"{name}: verification failed ({summary.get('failed')} expectation(s)"
                         f"{', ' + summary['failed_reason'] if summary.get('failed_reason') else ''})"))
        else:
            rows.append(("ok", f"{name}: {summary.get('cases')} case(s), {summary.get('expectations')} expectation(s) passed"))
        if commit and not str(rec.get("commit", "")).startswith(commit):
            rows.append(("FAIL", f"{name} was taken on {str(rec.get('commit'))[:7]}, not on the record's commit {commit}"))
        for case in rec.get("cases", []):
            for shot in case.get("shots", []):
                file = ROOT / shot["file"]
                if not file.is_file():
                    rows.append(("FAIL" if strict else "unavailable", f"{shot['file']} is not on this machine"))
                elif sha256(file) != shot["sha256"]:
                    rows.append(("FAIL", f"{shot['file']} changed since {name} was written"))
    if not hashed and not verify_records(run):
        rows.append(("ok", "no hashed artefacts (the record predates hashing or names none)"))
    return rows


def main(argv: list[str]) -> int:
    strict = "--strict" in argv
    runs = [a for a in argv if not a.startswith("--")] or ["all"]
    if runs == ["all"]:
        names = {p.name for base in (LIVE, SNAP) for p in base.glob("run-*.md")}
        runs = sorted((re.match(r"run-(\d+)\.md", n).group(1) for n in names if re.match(r"run-(\d+)\.md", n)), key=int)
    if not all(r.isdigit() for r in runs):
        print(__doc__.strip().splitlines()[2].strip())
        return 2
    bad = 0
    for run in runs:
        rows = check_run(run, strict)
        failed = [m for s, m in rows if s == "FAIL"]
        bad += bool(failed)
        print(f"run {run}: {'FAIL' if failed else 'ok'}"
              f" ({sum(s == 'ok' for s, _ in rows)} ok, {sum(s == 'unavailable' for s, _ in rows)} unavailable)")
        for status, message in rows:
            if status != "ok" or len(runs) == 1:
                print(f"  {status:11} {message}")
    print(f"{len(runs) - bad} of {len(runs)} record(s) consistent" + ("" if not bad else "; see FAIL lines above"))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
