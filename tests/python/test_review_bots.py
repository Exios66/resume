"""The review bots' instructions must keep pointing at files that exist, and both bots must skip the same generated files."""
import json
import re
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
RABBIT = (ROOT / ".coderabbit.yaml").read_text(encoding="utf-8")
CODEANT = {name: json.loads((ROOT / ".codeant" / f"{name}.json").read_text(encoding="utf-8")) for name in ("configuration", "instructions", "review")}
RULES = CODEANT["instructions"]["instructions"] + CODEANT["review"]["rules"]
FILES = subprocess.run(["git", "ls-files", "-z"], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split("\0")


def _listed(section, item):
    """What a list of the reviews section of CodeRabbit's file holds. Read by its indentation: the tests install no YAML reader."""
    reviews = re.search(r"^reviews:\n((?:  .*\n|\s*\n)*)", RABBIT, re.M)[1]
    listed = re.search(rf"^  {section}:\n((?:    .*\n|\s*\n)*)", reviews, re.M)[1]
    found = re.findall(item, listed, re.M)
    assert len(found) == len(re.findall(r"^    - ", listed, re.M)), f"an entry of {section} is not written as the others are"
    return found


def _each(pattern):
    """A pattern with {a,b} in it, once for each."""
    group = re.search(r"\{([^}]*)\}", pattern)
    return [one for part in group[1].split(",") for one in _each(pattern.replace(group[0], part, 1))] if group else [pattern]


def _files(pattern):
    """The tracked files a pattern names."""
    parts = {"**/": "(?:.*/)?", "**": ".*", "*": "[^/]*"}
    match = re.compile("".join(parts.get(part, re.escape(part)) for part in re.split(r"(\*\*/|\*\*|\*)", pattern))).fullmatch
    return [file for file in FILES if match(file)]


@pytest.mark.parametrize("pattern", sorted({one for listed in (_listed("path_instructions", r'^    - path: "(.*)"$'), *(rule["files"] for rule in RULES))
                                            for pattern in listed for one in _each(pattern)}))
def test_every_instruction_is_about_files_that_exist(pattern):
    assert _files(pattern), f"no file is named {pattern}"


def _filter(name):
    """The patterns of one of CodeAnt's file filters. It takes them as one string with commas, and refuses the file when they are a list."""
    patterns = CODEANT["configuration"]["file_filters"]["config"][name]
    assert isinstance(patterns, str), f"CodeAnt reads {name} as one string, with commas between the patterns"
    found = patterns.split(",") if patterns else []
    assert all(re.fullmatch(r"[^\s{}]+", one) for one in found), "a pattern is empty, or holds a space or a {a,b} that the commas would cut in two"
    return found


def test_both_bots_skip_the_same_files():
    skipped = {pattern for pattern in _listed("path_filters", r'^    - "!(.*)"$') if "node_modules" not in pattern}
    rabbit = {file for pattern in skipped for file in _files(pattern)}
    # CodeAnt ignores what to skip as soon as it is told what to include.
    assert _filter("include_files") == []
    codeant = {file for pattern in _filter("exclude_files") if "node_modules" not in pattern for file in _files(pattern)}
    assert rabbit == codeant
    assert "docs/index.html" in codeant and "docs/assets/emergence/walk.js" in codeant
    assert "assets/emergence/walk.js" not in codeant


def test_the_rules_are_whole():
    names = [rule["id"] for rule in RULES]
    assert len(names) == len(set(names)) and all(rule["description"] and rule["scope"] == ["pr"] for rule in RULES)
    # CodeRabbit refuses a longer tone, and with it the whole file.
    assert len(re.search(r'^tone_instructions: "(.*)"$', RABBIT, re.M)[1]) <= 250
