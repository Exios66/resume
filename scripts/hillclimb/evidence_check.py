#!/usr/bin/env python3
"""Check that hill-climb evidence records still match what they claim.

    python3 scripts/hillclimb/evidence_check.py [N ...|all] [--strict]      (hc.sh verify-evidence wraps this)

For each record .hillclimb-evidence/run-N.md (or its snapshot in .autoresearch/evidence/, which
python3 scripts/evidence/notes.py pull .autoresearch fetches from the evidence branch) it checks that
- the commit it names exists in this repository, and the correctness checks were stamped on that same commit;
- every artefact listed with a SHA-256 (screenshots, verify records, attested device captures) still hashes the same;
- every browser verification record for the run passed, was taken on the commit the record names with no uncommitted
  changes to tracked files, measured that commit's build, and served documents that hash the same as that commit's
  docs/ (for a compared build, as the docs/ of the revision it was built from).

A kept run's screenshots and device captures are archived in .autoresearch/screenshots/ (hc.sh log keep), and a
listed .hillclimb-shots/ file is looked up there too. Anything found nowhere is reported as unavailable, which is a
failure only with --strict. Exit 0 when nothing contradicts a record, 1 when something does, 2 on usage errors.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[2]
LIVE, SNAP = ROOT / ".hillclimb-evidence", ROOT / ".autoresearch" / "evidence"
SHOTS_ARCHIVE = ROOT / ".autoresearch" / "screenshots"  # copies of kept runs' screenshots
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


def locate(rel: str) -> Path | None:
    """The file a record names, or its copy in the snapshot: verify records are snapshotted, kept screenshots archived."""
    candidates = [ROOT / rel]
    if rel.startswith(".hillclimb-evidence/verify/"):
        candidates.append(SNAP / "verify" / Path(rel).name)
    if rel.startswith(".hillclimb-shots/"):
        candidates.append(SHOTS_ARCHIVE / Path(rel).name)
    return next((path for path in candidates if path.is_file()), None)


def hash_row(rel: str, want: str, strict: bool, written_by: str = "the record") -> tuple[str, str]:
    file = locate(rel)
    if file is None:
        return ("FAIL" if strict else "unavailable", f"{rel} is not on this machine")
    if sha256(file) != want:
        return ("FAIL", f"{rel} changed since {written_by} was written (sha256 differs)")
    return ("ok", f"{rel} sha256 matches")


def commit_rows(text: str, commit: str | None, strict: bool) -> list[tuple[str, str]]:
    if not commit:
        return [("FAIL", "no commit line")]
    if commit_exists(commit):
        rows = [("ok", f"commit {commit} exists")]
    elif shallow():
        rows = [("FAIL" if strict else "unavailable",
                 f"commit {commit} is older than this shallow clone (git fetch --unshallow to check it)")]
    else:
        rows = [("FAIL", f"commit {commit} is not in this repository")]
    checks = CHECKS.search(text)
    if checks:
        same = checks.group(1).startswith(commit) or commit.startswith(checks.group(1))
        rows.append(("ok" if same else "FAIL", f"checks stamped on {checks.group(1)}"
                     + ("" if same else f", not on the record's commit {commit}")))
    elif "NOT RUN on this commit" in text:
        rows.append(("ok", "record says checks were not run (no keep can rest on it)"))
    return rows


def same_commit(a: str, b: str) -> bool:
    return bool(a) and bool(b) and (a.startswith(b) or b.startswith(a))


def committed_doc(rev: str, url: str) -> bytes | None:
    """The bytes a /resume/ URL maps to in rev's docs/, or None when rev's docs/ has no such file."""
    rel = unquote(url.split("#")[0].split("?")[0])[len("/resume/"):]
    if rel == "" or rel.endswith("/"):
        rel += "index.html"
    shown = subprocess.run(["git", "show", f"{rev}:docs/{rel}"], cwd=ROOT, capture_output=True)
    return shown.stdout if shown.returncode == 0 else None


def document_rows(rec: dict, name: object, strict: bool) -> list[tuple[str, str]]:
    """Bind each served build to committed docs/: the working tree's docs/ to the record's commit, a compared build
    to the revision it was built from. Builds served from elsewhere (a test fixture, a live URL) are not bound."""
    rows = []
    for src in rec.get("sources", []):
        if src.get("kind") == "rev":
            rev = src.get("rev")
        elif src.get("kind") == "dir" and src.get("path") == "docs":
            rev = rec.get("commit")
        else:
            continue
        docs = {url: want for url, want in (src.get("documents") or {}).items() if url.startswith("/resume/")}
        if not rev or not docs:
            continue
        if not commit_exists(rev):
            rows.append(("FAIL" if strict else "unavailable",
                         f"{name}: {src.get('label')} build's commit {rev[:7]} is not in this clone; documents not compared"))
            continue
        bad = []
        for url, want in docs.items():
            blob = committed_doc(rev, url)
            if blob is None:
                bad.append(f"{url} is not in {rev[:7]}'s docs/")
            elif hashlib.sha256(blob).hexdigest() != want:
                bad.append(f"{url} differs from {rev[:7]}'s docs/")
        if bad:
            rows.append(("FAIL", f"{name}: the {src.get('label')} build served {len(bad)} of {len(docs)} document(s) "
                                 f"that are not the committed ones: {'; '.join(bad[:3])}"))
        else:
            rows.append(("ok", f"{name}: {src.get('label')} build's {len(docs)} document(s) match {rev[:7]}'s docs/"))
    return rows


def verify_rows(rec_path: Path, commit: str | None, strict: bool) -> list[tuple[str, str]]:
    rec = json.loads(rec_path.read_text())
    summary = rec.get("summary", {})
    name = rec_path.relative_to(ROOT) if rec_path.is_relative_to(ROOT) else rec_path
    if summary.get("ok"):
        rows = [("ok", f"{name}: {summary.get('cases')} case(s), {summary.get('expectations')} expectation(s) passed")]
    else:
        reason = f", {summary['failed_reason']}" if summary.get("failed_reason") else ""
        rows = [("FAIL", f"{name}: verification failed ({summary.get('failed')} expectation(s){reason})")]
    if commit and not str(rec.get("commit", "")).startswith(commit):
        rows.append(("FAIL", f"{name} was taken on {str(rec.get('commit'))[:7]}, not on the record's commit {commit}"))
    if rec.get("dirty"):
        rows.append(("FAIL", f"{name} was taken with uncommitted changes to tracked files, so it does not prove the commit"))
    measured = (rec.get("sources") or [{}])[-1]
    if commit and measured.get("kind") == "rev" and not same_commit(str(measured.get("rev") or ""), commit):
        rows.append(("FAIL", f"{name} measured the build of {str(measured.get('rev'))[:7]}, not the record's commit {commit}"))
    rows += document_rows(rec, name, strict)
    shots = [shot for case in rec.get("cases", []) for shot in case.get("shots", [])]
    shots.extend(rec.get("differences", []))
    rows += [row for row in (hash_row(s["file"], s["sha256"], strict, str(name)) for s in shots) if row[0] != "ok"]
    return rows


def check_run(run: str, strict: bool) -> list[tuple[str, str]]:
    """Return (status, message) rows; status is ok, unavailable or FAIL."""
    path = record_path(run)
    if path is None:
        return [("FAIL", f"run {run}: no evidence record (published ones: python3 scripts/evidence/notes.py pull .autoresearch)")]
    text = path.read_text()
    match = COMMIT.search(text)
    commit = match.group(1) if match else None
    rows = commit_rows(text, commit, strict)
    hashed = HASHED.findall(text) + [(a["file"], a["sha256"]) for a in attestations(run)]
    rows += [hash_row(rel, want, strict) for rel, want in dict.fromkeys(hashed)]  # each artefact once, in order
    records = verify_records(run)
    for rec_path in records:
        rows += verify_rows(rec_path, commit, strict)
    if not hashed and not records:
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
