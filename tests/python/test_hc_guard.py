"""The hc.sh guard that keeps session links, trailers and tool footers out of experiment text."""
import os
from pathlib import Path
import re
import subprocess

import pytest

ROOT = Path(__file__).resolve().parents[2]
HC = (ROOT / 'scripts/hillclimb/hc.sh').read_text(encoding="utf-8")
NO_LINKS = re.search(r'^no_links\(\) \{\n.*?^\}\n', HC, re.M | re.S).group(0)


def guarded(text):
    run = subprocess.run(['bash', '-c', NO_LINKS + 'no_links "$1"; echo passed', 'guard', text],
                         capture_output=True, text=True, encoding="utf-8")
    return 'REFUSED' in run.stdout and 'passed' not in run.stdout


@pytest.mark.parametrize('text', [
    'see https://claude.ai/code/session_01AbCdEf',
    'Claude-Session: anything',
    'Co-Authored-By: Claude <noreply@anthropic.com>',
    'Co-Authored-By: Jane Doe <jane@example.com>',
    'co-authored-by: someone',
    'Generated with [Claude Code](https://claude.com/claude-code)',
])
def test_guard_refuses_session_links_trailers_and_footers(text):
    assert guarded(text)


@pytest.mark.parametrize('text', [
    'Tighten card spacing at 375 px',
    'Coauthored the motion plan with the owner',
])
def test_guard_passes_plain_descriptions(text):
    assert not guarded(text)


ARCHIVE = re.search(r'^archive_shots\(\) \{\n.*?^\}\n', HC, re.M | re.S)


def test_archive_shots_rewrites_evidence_paths_with_any_sed(tmp_path):
    """log keep archives a run's screenshots; the rewrite must work with BSD sed (macOS) as well as GNU sed."""
    assert ARCHIVE, 'hc.sh defines archive_shots()'
    shots, evid = tmp_path / '.hillclimb-shots', tmp_path / '.hillclimb-evidence'
    shots.mkdir()
    evid.mkdir()
    (shots / 'run-7-index-375-light.png').write_bytes(b'png')
    (shots / 'run-17-index-375-light.png').write_bytes(b'other run')
    (evid / 'run-7.md').write_text('![](.hillclimb-shots/run-7-index-375-light.png)\n.hillclimb-shots/run-17-x.png\n', encoding="utf-8")
    run = subprocess.run(['bash', '-c', 'set -euo pipefail; SNAP=.autoresearch EVID=.hillclimb-evidence '
                          'SHOTS=.hillclimb-shots; ' + ARCHIVE.group(0) + 'archive_shots 7'],
                         cwd=tmp_path, capture_output=True, text=True, encoding="utf-8")
    assert run.returncode == 0, run.stderr
    assert 'archived 1 screenshot(s)' in run.stdout
    assert (tmp_path / '.autoresearch/screenshots/run-7-index-375-light.png').read_bytes() == b'png'
    assert not (tmp_path / '.autoresearch/screenshots/run-17-index-375-light.png').exists()
    assert (evid / 'run-7.md').read_text(encoding="utf-8") == \
        '![](.autoresearch/screenshots/run-7-index-375-light.png)\n.hillclimb-shots/run-17-x.png\n'
    assert not list(evid.glob('*.tmp'))


@pytest.mark.skipif(hasattr(os, 'geteuid') and os.geteuid() == 0,
                    reason='root writes through read-only permissions, so the failure cannot be staged')
@pytest.mark.parametrize('name', ['run-7.md', 'run-7.attest.jsonl'])
def test_archive_shots_fails_loudly_when_evidence_cannot_be_rewritten(tmp_path, name):
    """A rewrite that fails must not report success or leave a temporary file beside the evidence."""
    shots, evid = tmp_path / '.hillclimb-shots', tmp_path / '.hillclimb-evidence'
    shots.mkdir()
    evid.mkdir()
    (shots / 'run-7-index-375-light.png').write_bytes(b'png')
    record = evid / name
    record.write_text('.hillclimb-shots/run-7-index-375-light.png\n', encoding="utf-8")
    record.chmod(0)  # sed cannot read it
    try:
        run = subprocess.run(['bash', '-c', 'set -euo pipefail; SNAP=.autoresearch EVID=.hillclimb-evidence '
                              'SHOTS=.hillclimb-shots; ' + ARCHIVE.group(0) + 'archive_shots 7'],
                             cwd=tmp_path, capture_output=True, text=True, encoding="utf-8")
    finally:
        record.chmod(0o644)
    assert run.returncode != 0
    assert 'FAILED' in run.stdout and 'screenshot(s) to' not in run.stdout
    assert record.read_text(encoding="utf-8") == '.hillclimb-shots/run-7-index-375-light.png\n'
    assert not list(evid.glob('*.tmp'))


def test_hillclimb_shell_avoids_gnu_only_in_place_sed():
    for script in (ROOT / 'scripts').rglob('*.sh'):
        assert not re.search(r'\bsed\s+-i\b', script.read_text(encoding="utf-8")), f'{script}: sed -i differs between GNU and BSD'
