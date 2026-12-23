"""Exercise the real table filter's code fragmentation with Pandoc attributes."""
import os
from pathlib import Path
import re
import subprocess
from html.parser import HTMLParser

ROOT = Path(__file__).resolve().parents[2]


class CodeFragments(HTMLParser):
    """Collect each inline-code fragment and its preserved attributes."""
    def __init__(self, html):
        super().__init__()
        self.fragments = []
        self.current = None
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        if tag == 'code':
            self.current = [dict(attrs), '']
            self.fragments.append(self.current)

    def handle_data(self, text):
        if self.current is not None:
            self.current[1] += text

    def handle_endtag(self, tag):
        if tag == 'code':
            self.current = None


def test_long_code_keeps_one_anchor_and_preserves_classes_and_data():
    """Preserve code text and attributes while assigning its anchor only once."""
    source = '| Item | Value |\n| --- | --- |\n| Key | `long/path/component`{#code-ref .token data-source="sample"} |\n'
    result = subprocess.run([os.environ.get('QUARTO', 'quarto'), 'pandoc',
                             '--from=markdown', '--to=html', '--lua-filter=scripts/filters/tables.lua'],
                            cwd=ROOT, input=source, capture_output=True, text=True, check=True, encoding="utf-8")
    fragments = CodeFragments(result.stdout).fragments
    assert ''.join(text for _, text in fragments) == 'long/path/component'
    assert [attrs.get('id') for attrs, _ in fragments] == ['code-ref', None, None]
    assert all(attrs.get('class') == 'token' and attrs.get('data-source') == 'sample'
               for attrs, _ in fragments)


def test_code_with_spaces_is_not_split_at_flag_separators():
    """A command's spaces are already break points; fragmenting flags can clip cells."""
    source = '| Item | Value |\n| --- | --- |\n| Flags | `--subset test --sample 0` |\n'
    result = subprocess.run([os.environ.get('QUARTO', 'quarto'), 'pandoc',
                             '--from=markdown', '--to=html', '--lua-filter=scripts/filters/tables.lua'],
                            cwd=ROOT, input=source, capture_output=True, text=True, check=True, encoding="utf-8")
    fragments = CodeFragments(result.stdout).fragments
    assert [text for _, text in fragments] == ['--subset test --sample 0']


def _render(source):
    return subprocess.run([os.environ.get('QUARTO', 'quarto'), 'pandoc',
                           '--from=markdown', '--to=html', '--columns=72', '--lua-filter=scripts/filters/tables.lua'],
                          cwd=ROOT, input=source, capture_output=True, text=True, check=True, encoding="utf-8").stdout


def test_even_split_widths_give_way_to_content():
    """A long pipe table with equal dashes loses its equal widths; uneven widths stay."""
    long_cell = 'a milestone described in a sentence long enough to pass the column limit'
    even = f'| Name | Rule | Space |\n|---|---|---|\n| Classic | `RL` | {long_cell} |\n'
    uneven = f'| Name | Rule | Space |\n|--|--|----|\n| Classic | `RL` | {long_cell} |\n'
    pair = f'| Supported | Not supported |\n|---|---|\n| {long_cell} | A claim |\n'
    assert '<col style="width' not in _render(even)
    # An alignment colon lengthens a dash run by one, so these still split evenly.
    for separator in ('|---|---:|---:|', '|:---|---:|:---:|', '|----|----:|----:|'):
        aligned = f'| Name | Rule | Space |\n{separator}\n| Classic | `RL` | {long_cell} |\n'
        assert '<col style="width' not in _render(aligned), separator
    kept = _render(uneven)
    assert kept.count('width: 25%') == 2 and kept.count('width: 50%') == 1
    # Two even columns set one list against another, so their split stays.
    assert _render(pair).count('width: 50%') == 2


def test_short_hyphenated_tokens_stay_whole():
    """Dates, case numbers and tallies are marked to stay on one line; prose and code are not."""
    html = _render('| Date | Case | Vote | Note | Path | Group | Error |\n|---|---|---|---|---|---|---|\n'
                   '| 2026-02-15 | 2026-DEL-003-001 | 6-1-0 | a well-known result | `a-b` | Part-time | -0.01 |\n')
    cells = re.findall(r'<td([^>]*)>(.*?)</td>', html, re.S)
    whole = [text for attrs, text in cells if re.search(r'class="[^"]*\bwhole\b', attrs)]
    assert whole == ['2026-02-15', '2026-DEL-003-001', '6-1-0']

