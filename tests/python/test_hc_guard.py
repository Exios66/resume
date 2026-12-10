"""The hc.sh guard that keeps session links, trailers and tool footers out of experiment text."""
from pathlib import Path
import re
import subprocess

import pytest

ROOT = Path(__file__).resolve().parents[2]
HC = (ROOT / 'scripts/hillclimb/hc.sh').read_text()
NO_LINKS = re.search(r'^no_links\(\) \{\n.*?^\}\n', HC, re.M | re.S).group(0)


def guarded(text):
    run = subprocess.run(['bash', '-c', NO_LINKS + 'no_links "$1"; echo passed', 'guard', text],
                         capture_output=True, text=True)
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
