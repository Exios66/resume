"""The hill-climb's verification tooling: the browser runner proves claims, and the evidence checker catches records
that no longer hold. Browser cases run with RUN_BROWSER_TESTS=1 (the full gate sets it)."""
from __future__ import annotations

import hashlib
import importlib.util
import json
import os
from pathlib import Path
import subprocess

import pytest

ROOT = Path(__file__).resolve().parents[2]
VERIFY = ROOT / "scripts/hillclimb/verify.cjs"
BROWSERS = os.environ.get("RUN_BROWSER_TESTS") == "1"
needs_browser = pytest.mark.skipif(not BROWSERS, reason="Set RUN_BROWSER_TESTS=1 to launch browsers")


def load_checker():
    spec = importlib.util.spec_from_file_location("evidence_check", ROOT / "scripts/hillclimb/evidence_check.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def head() -> str:
    return subprocess.run(["git", "rev-parse", "--short=7", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip()


def write_record(live: Path, run: str, body: str) -> None:
    live.mkdir(parents=True, exist_ok=True)
    (live / f"run-{run}.md").write_text(f"# Evidence for run {run}\n\n- Commit: `{head()} experiment: test` (parent `x`)\n{body}")


def test_evidence_check_accepts_matching_hashes_and_rejects_a_changed_file(tmp_path, monkeypatch):
    checker = load_checker()
    monkeypatch.setattr(checker, "LIVE", tmp_path / "live")
    monkeypatch.setattr(checker, "SNAP", tmp_path / "snap")
    shot = tmp_path / "shot.png"
    shot.write_bytes(b"pixels")
    digest = hashlib.sha256(b"pixels").hexdigest()
    write_record(tmp_path / "live", "7", f"- Command: `bash autoresearch.checks.sh` on `{head()}`\n- `{shot}` sha256 {digest}\n")
    assert all(status == "ok" for status, _ in checker.check_run("7", strict=True))
    shot.write_bytes(b"other pixels")
    assert any(status == "FAIL" and "changed" in message for status, message in checker.check_run("7", strict=False))


def test_evidence_check_flags_checks_stamped_on_another_commit_and_a_failed_verification(tmp_path, monkeypatch):
    checker = load_checker()
    monkeypatch.setattr(checker, "LIVE", tmp_path / "live")
    monkeypatch.setattr(checker, "SNAP", tmp_path / "snap")
    write_record(tmp_path / "live", "8", "- Command: `bash autoresearch.checks.sh` on `0000000`\n")
    (tmp_path / "live/verify").mkdir()
    (tmp_path / "live/verify/run-8-claim.json").write_text(json.dumps(
        {"commit": subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip(),
         "summary": {"ok": False, "failed": 1, "cases": 1, "expectations": 1}, "cases": []}))
    failures = [message for status, message in checker.check_run("8", strict=False) if status == "FAIL"]
    assert any("checks stamped on 0000000" in m for m in failures)
    assert any("verification failed" in m for m in failures)


def test_evidence_check_reports_a_missing_record():
    assert load_checker().check_run("999999", strict=False)[0][0] == "FAIL"


def site(tmp_path: Path, name: str, paragraph: str, extra: str = "") -> Path:
    docs = tmp_path / name
    docs.mkdir()
    (docs / "index.html").write_text(
        "<!doctype html><html><head><meta charset=utf-8><meta name=viewport content=\"width=device-width\"><title>t</title>"
        "<style>body{margin:0;font:16px/24px sans-serif} p{width:300px}</style></head>"
        f"<body><main><p class=note>{paragraph}</p>{extra}</main></body></html>")
    return docs


def run_verify(tmp_path: Path, *args: str) -> subprocess.CompletedProcess:
    env = {**os.environ, "VERIFY_OUT": str(tmp_path / "records"), "SHOT_OUT": str(tmp_path / "shots")}
    return subprocess.run(["node", str(VERIFY), *args], cwd=ROOT, env=env, capture_output=True, text=True, timeout=180)


@needs_browser
def test_verify_proves_a_change_against_the_build_before_it(tmp_path):
    before = site(tmp_path, "before", "word " * 60)
    after = site(tmp_path, "after", "word " * 6)
    result = run_verify(tmp_path, "--name", "claim", "--before-docs", str(before), "--docs", str(after),
                        "--widths", "800", "--themes", "light", "--expect", "lines:p.note max <= 1",
                        "--expect", "errors count == 0", "--expect-fail-before", "--shots")
    assert result.returncode == 0, result.stdout + result.stderr
    record = json.loads((tmp_path / "records/claim.json").read_text())
    assert record["summary"] == {"cases": 1, "expectations": 2, "failed": 0, "before_failed": 1, "before_crashed": 0,
                                 "ok": True}
    after_case = next(c for c in record["cases"] if c["source"] == "after")
    assert after_case["browserVersion"] and after_case["viewport"]["width"] == 800
    shot = after_case["shots"][0]
    assert hashlib.sha256((ROOT / shot["file"]).read_bytes()).hexdigest() == shot["sha256"]
    assert any(path.endswith("index.html") for path in record["sources"][1]["documents"])


@needs_browser
def test_verify_refuses_a_check_that_cannot_tell_the_builds_apart(tmp_path):
    same = site(tmp_path, "same", "word " * 6)
    result = run_verify(tmp_path, "--name", "blunt", "--before-docs", str(same), "--docs", str(same),
                        "--widths", "800", "--themes", "light", "--expect", "lines:p.note max <= 1", "--expect-fail-before")
    assert result.returncode == 1
    assert "does not tell the change apart" in result.stdout


@needs_browser
def test_verify_reports_errors_runs_steps_and_emulates_a_device(tmp_path):
    docs = site(tmp_path, "docs", "hello", "<button id=b onclick=\"this.textContent='done'\">go</button>"
                "<script>console.error('boom')</script>")
    steps = tmp_path / "steps.json"
    steps.write_text(json.dumps([{"action": "click", "selector": "#b"}]))
    result = run_verify(tmp_path, "--name", "steps", "--docs", str(docs), "--devices", "iPhone 15", "--engines", "webkit",
                        "--themes", "dark", "--steps", str(steps), "--expect", "text:#b all == done",
                        "--expect", "errors count == 0")
    assert result.returncode == 1, result.stdout + result.stderr
    case = json.loads((tmp_path / "records/steps.json").read_text())["cases"][0]
    assert case["engine"] == "webkit" and case["viewport"]["width"] == 393
    assert [e["pass"] for e in case["expectations"]] == [True, False]
    assert case["measures"]["errors"]["values"] == ["boom"]


def test_verify_rejects_unsafe_names_and_unreadable_expectations(tmp_path):
    assert run_verify(tmp_path, "--name", "../x").returncode == 2
    assert run_verify(tmp_path, "--name", "ok", "--expect", "lines:p").returncode == 2


def test_evidence_check_finds_a_kept_screenshot_in_the_tracked_archive(tmp_path, monkeypatch):
    checker = load_checker()
    monkeypatch.setattr(checker, "LIVE", tmp_path / "live")
    monkeypatch.setattr(checker, "SNAP", tmp_path / "snap")
    monkeypatch.setattr(checker, "SHOTS_ARCHIVE", tmp_path / "archive")
    (tmp_path / "archive").mkdir()
    (tmp_path / "archive/run-9-zz-not-on-disk.png").write_bytes(b"kept")
    digest = hashlib.sha256(b"kept").hexdigest()
    write_record(tmp_path / "live", "9", f"- `.hillclimb-shots/run-9-zz-not-on-disk.png` sha256 {digest}\n")
    assert ("ok", ".hillclimb-shots/run-9-zz-not-on-disk.png sha256 matches") in checker.check_run("9", strict=True)


def full_head() -> str:
    return subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip()


def committed_index_hash() -> str:
    blob = subprocess.run(["git", "show", "HEAD:docs/index.html"], cwd=ROOT, capture_output=True).stdout
    return hashlib.sha256(blob).hexdigest()


def write_verify_record(tmp_path: Path, run: str, record: dict) -> None:
    write_record(tmp_path / "live", run, f"- Command: `bash autoresearch.checks.sh` on `{head()}`\n")
    (tmp_path / "live/verify").mkdir(exist_ok=True)
    (tmp_path / f"live/verify/run-{run}-claim.json").write_text(json.dumps(
        {"commit": full_head(), "dirty": False, "summary": {"ok": True, "failed": 0, "cases": 1, "expectations": 1},
         "cases": [], **record}))


def test_evidence_check_binds_served_documents_and_the_measured_build_to_the_commit(tmp_path, monkeypatch):
    checker = load_checker()
    monkeypatch.setattr(checker, "LIVE", tmp_path / "live")
    monkeypatch.setattr(checker, "SNAP", tmp_path / "snap")
    after = {"label": "after", "kind": "dir", "path": "docs", "rev": None}
    write_verify_record(tmp_path, "11", {"sources": [{**after, "documents": {"/resume/index.html": committed_index_hash()}}]})
    rows = checker.check_run("11", strict=True)
    assert not [m for s, m in rows if s == "FAIL"] and any("match" in m and "docs/" in m for _, m in rows)
    # A build edited after the commit, or a page the commit never had, does not count as the commit's build.
    write_verify_record(tmp_path, "12", {"sources": [{**after, "documents": {
        "/resume/index.html": "0" * 64, "/resume/not-a-page.html": "0" * 64}}]})
    failures = [m for s, m in checker.check_run("12", strict=False) if s == "FAIL"]
    assert any("2 of 2 document(s)" in m and "not in" in m for m in failures)
    # A record taken on a dirty tree, or one that measured another revision's build, does not prove the commit.
    write_verify_record(tmp_path, "13", {"dirty": True, "sources": [
        {"label": "rev", "kind": "rev", "path": "x", "rev": "0" * 40, "documents": {}}]})
    failures = [m for s, m in checker.check_run("13", strict=False) if s == "FAIL"]
    assert any("uncommitted changes" in m for m in failures)
    assert any("measured the build of 0000000" in m for m in failures)


@needs_browser
def test_verify_refuses_a_before_build_that_crashed_and_keeps_every_measure_and_shot(tmp_path):
    items = "<ul>" + "<li>x</li>" * 450 + "</ul>"
    before = site(tmp_path, "before", "word", "<div id=f>not a field</div>" + items)
    after = site(tmp_path, "after", "word", "<input id=f>" + items)
    steps = tmp_path / "steps.json"
    steps.write_text(json.dumps([{"action": "shot"}, {"action": "fill", "selector": "#f", "text": "hi"},
                                 {"action": "shot"}]))
    result = run_verify(tmp_path, "--name", "crashy", "--before-docs", str(before), "--docs", str(after),
                        "--widths", "800", "--themes", "light", "--steps", str(steps),
                        "--expect", "text:li count == 450", "--expect-fail-before")
    assert result.returncode == 1, result.stdout + result.stderr
    record = json.loads((tmp_path / "records/crashy.json").read_text())
    assert record["summary"]["before_crashed"] == 1 and record["summary"]["before_failed"] == 0
    assert "crashed before the change" in record["summary"]["failed_reason"]
    after_case = next(c for c in record["cases"] if c["source"] == "after")
    measure = after_case["measures"]["text:li"]
    assert len(measure["values"]) == 450 and len(measure["items"]) == 400 and measure["items_truncated"] == 50
    files = [shot["file"] for shot in after_case["shots"]]
    assert len(files) == 2 and len(set(files)) == 2
    assert all((ROOT / f).is_file() for f in files)


def test_keep_is_refused_when_a_listed_capture_is_missing(tmp_path):
    """hc.sh log keep, end to end in a scratch repository: the strict evidence check blocks a keep whose record lists a
    capture that nobody can open, and the same keep goes through once the capture is back."""
    hill = tmp_path / "scripts/hillclimb"
    hill.mkdir(parents=True)
    for name in ("hc.sh", "ledger.py", "evidence_check.py"):
        (hill / name).write_bytes((ROOT / "scripts/hillclimb" / name).read_bytes())
    git = lambda *a: subprocess.run(["git", "-c", "user.email=t@example.com", "-c", "user.name=t", *a], cwd=tmp_path,
                                    capture_output=True, text=True, check=True).stdout.strip()
    git("init", "-q")
    for text in ("one", "two"):
        (tmp_path / "a.txt").write_text(text)
        git("add", "-A")
        git("commit", "-qm", f"experiment: {text}")
    subprocess.run(["python3", str(hill / "ledger.py"), "segment", "test"], cwd=tmp_path, capture_output=True, check=True)
    (tmp_path / "run.log").write_text("METRIC polish_defects=0\nMETRIC experience_gaps=5\n")
    baseline = subprocess.run(["bash", str(hill / "hc.sh"), "log", "keep", "baseline", "{}"], cwd=tmp_path,
                              capture_output=True, text=True)
    assert baseline.returncode == 0, baseline.stdout + baseline.stderr  # a segment's first run needs no evidence
    run = subprocess.run(["python3", str(hill / "ledger.py"), "next"], cwd=tmp_path, capture_output=True, text=True).stdout.strip()
    short = git("rev-parse", "--short=7", "HEAD")
    (tmp_path / "checks.ok").write_text(short + "\n")
    capture = tmp_path / "capture.png"
    capture.write_bytes(b"phone pixels")
    (tmp_path / ".hillclimb-evidence").mkdir()
    (tmp_path / f".hillclimb-evidence/run-{run}.md").write_text(
        f"# Evidence for run {run}\n\n- Commit: `{short} experiment: two` (parent `x`)\n"
        f"- Command: `bash autoresearch.checks.sh` on `{short}`\n- Reviewer notes: looked at it\n"
        f"- `capture.png` sha256 {hashlib.sha256(b'phone pixels').hexdigest()}\n")
    keep = lambda: subprocess.run(["bash", str(hill / "hc.sh"), "log", "keep", "a test keep", '{"hypothesis": "h"}'],
                                  cwd=tmp_path, capture_output=True, text=True)
    capture.unlink()
    refused = keep()
    assert refused.returncode == 1
    assert "capture.png is not on this machine" in refused.stdout and "REFUSED" in refused.stdout
    capture.write_bytes(b"phone pixels")
    kept = keep()
    assert kept.returncode == 0, kept.stdout + kept.stderr


@needs_browser
@pytest.mark.parametrize("mode", ["paired", "missing", "broken"])
def test_verify_keeps_a_record_of_pixel_comparisons(tmp_path, monkeypatch, mode):
    monkeypatch.setenv("VERIFY_DIFF", "1")
    if mode == "broken":
        preload = tmp_path / "broken.cjs"
        preload.write_text("require.cache[require.resolve(" + json.dumps(str(VERIFY.with_name("shot-diff.cjs"))) +
                           ")] = {loaded:true, exports:()=>{throw Error('Unpaired screenshots')}};")
        monkeypatch.setenv("NODE_OPTIONS", f'--require="{preload}"')
    before = site(tmp_path, "before", "first")
    after = site(tmp_path, "after", "second")
    result = run_verify(tmp_path, "--name", "pixels", "--before-docs", str(before), "--docs", str(after),
                        "--widths", "375", "--themes", "light", *(["--shots"] if mode != "missing" else []))
    assert result.returncode == (0 if mode == "paired" else 1), result.stdout + result.stderr
    record = json.loads((tmp_path / "records/pixels.json").read_text())
    assert len(record["cases"]) == 2
    if mode == "paired":
        diff, = record["differences"]
        assert diff["changed"] > 0
        assert hashlib.sha256((ROOT / diff["file"]).read_bytes()).hexdigest() == diff["sha256"]
    else:
        assert not record["summary"]["ok"] and "VERIFY FAILED" in result.stdout
        assert ("No paired screenshots" if mode == "missing" else "Unpaired screenshots") in record["summary"]["failed_reason"]


@needs_browser
@pytest.mark.parametrize("channel", ["", "chrome"])
def test_verify_chromium_selection_and_record(tmp_path, monkeypatch, channel):
    # Check launch options before directing both runs to the available test browser.
    preload = tmp_path / "selection.cjs"
    preload.write_text("""
const engine = require(require('path').resolve('node_modules/playwright')).chromium;
const launch = engine.launch.bind(engine);
engine.launch = options => {
  require('node:assert/strict').deepEqual(options, process.env.TEST_CHANNEL
    ? {channel: process.env.TEST_CHANNEL} : {executablePath: process.env.VERIFY_CHROMIUM});
  return launch({executablePath: process.env.TEST_BROWSER || undefined});
};
""")
    monkeypatch.setenv("NODE_OPTIONS", f'--require="{preload}"')
    monkeypatch.setenv("TEST_CHANNEL", channel)
    monkeypatch.setenv("TEST_BROWSER", os.environ.get("VERIFY_CHROMIUM", ""))
    monkeypatch.setenv("VERIFY_CHROMIUM", str(tmp_path / "selected-browser"))
    result = run_verify(tmp_path, "--name", "selection", "--docs", str(site(tmp_path, "site", "test")),
                        "--widths", "375", "--themes", "light", *(["--channel", channel] if channel else []))
    assert result.returncode == 0, result.stdout + result.stderr
    case, = json.loads((tmp_path / "records/selection.json").read_text())["cases"]
    assert case["engine"] == (channel or "chromium-custom")
    assert case["browserVersion"]


def test_evidence_check_checks_the_difference_image(tmp_path):
    checker = load_checker()
    image = tmp_path / "comparison.png"
    image.write_bytes(b"original")
    record = tmp_path / "record.json"
    record.write_text(json.dumps({"summary": {"ok": True}, "differences": [
        {"file": str(image), "sha256": checker.sha256(image)}]}))
    assert not any(status == "FAIL" for status, _ in checker.verify_rows(record, None, True))
    image.write_bytes(b"changed")
    assert any(status == "FAIL" and "comparison.png" in message
               for status, message in checker.verify_rows(record, None, True))
