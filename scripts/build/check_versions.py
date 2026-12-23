#!/usr/bin/env python3
"""Check that every project's version tag on the site is its repository's latest release.

Run from the repository root: python3 scripts/build/check_versions.py
Part of scripts/checks.py. It reads each case study's repository from the "Code" tab of its
project navigation, lists the repository's tags with `git ls-remote` (public repositories need no
token), and compares the newest release with the version shown on the case study, on the
project's card in projects/index.qmd and, for a featured project, on its home-page card in index.qmd.

Rules (fail on any):
- A repository with a release (a tag shaped vX.Y.Z or X.Y.Z) must show "Version X.Y.Z", its newest
  release, on the case study, the card and the home-page card if it is featured.
- A repository without releases may show a version only if it equals the version in its package
  manifest (package.json or pyproject.toml) at the default branch's head.
- The case study and the cards never disagree.

Network: the check needs GitHub. If it cannot reach a repository it fails; set VERSIONS_OFFLINE=1 to
skip it explicitly, which prints SKIPPED so a skipped check is never mistaken for a pass.
"""
import json
import os
import pathlib
import re
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
PROJECTS = ROOT / "projects"
HOME = ROOT / "index.qmd"
SEMVER = re.compile(r"^v?(\d+)\.(\d+)\.(\d+)$")
VERSION_TAG = re.compile(r"\[Version ([^\]]+)\]\{\.tag \.status\}")
NAV = re.compile(r"::: \{\.project-nav\}\n(.*?)\n:::", re.S)
CODE_LINK = re.compile(r"\[Code\]\((https://github\.com/[\w.-]+/[\w.-]+)")
CARD = re.compile(r"::: \{\.card[^}]*\}\n(.*?)\n:::", re.S)

# Case studies without a card on projects/index.qmd: two belong to the Digital Mailroom capstone, whose
# section links them, and the pilot study is listed on Research. Every other project needs a card.
WITHOUT_CARD = {"mailroom-corpus-eda", "mailroom-reloaded", "natd"}


class Unreachable(Exception):
    """GitHub could not be reached for a repository."""


def semver(tag):
    """(major, minor, patch) for a release tag such as v1.2.3 or 1.2.3, else None."""
    m = SEMVER.match(tag.strip())
    return tuple(int(x) for x in m.groups()) if m else None


def latest_release(tags):
    """The newest release among tag names as "X.Y.Z", or None when none is a release."""
    releases = [v for v in (semver(t) for t in tags) if v]
    return ".".join(map(str, max(releases))) if releases else None


def code_repo(qmd):
    """The repository URL of a case study's "Code" tab, or None."""
    nav = NAV.search(qmd)
    link = CODE_LINK.search(nav.group(1)) if nav else None
    return link.group(1).removesuffix(".git") if link else None


def shown_versions(text):
    """Every "Version X" status tag in a block of page source."""
    return VERSION_TAG.findall(text)


def card_for(index, slug):
    """Source of the projects-index card that links to <slug>.qmd, or ""."""
    for card in CARD.finditer(index):
        if f"]({slug}.qmd)" in card.group(1):
            return card.group(1)
    return ""


def manifest_version(files):
    """Version from package.json or pyproject.toml contents, keyed by file name."""
    if files.get("package.json"):
        version = json.loads(files["package.json"]).get("version")
        if version:
            return version
    if files.get("pyproject.toml"):
        m = re.search(r'^\[project\][^\[]*?^version\s*=\s*"([^"]+)"', files["pyproject.toml"], re.M | re.S)
        if m:
            return m.group(1)
    return None


def remote_tags(url):
    out = subprocess.run(["git", "ls-remote", "--tags", "--refs", url], capture_output=True, text=True,
                         timeout=120, env={**os.environ, "GIT_TERMINAL_PROMPT": "0"}, encoding="utf-8")
    if out.returncode:
        raise Unreachable(f"{url}: git ls-remote failed: {out.stderr.strip()[:200]}")
    return [line.split("refs/tags/", 1)[1] for line in out.stdout.splitlines() if "refs/tags/" in line]


def remote_manifest(url):
    with tempfile.TemporaryDirectory() as tmp:
        clone = subprocess.run(["git", "clone", "-q", "--depth", "1", "--filter=blob:none", "--no-checkout", url, tmp],
                               capture_output=True, text=True, timeout=300,
                               env={**os.environ, "GIT_TERMINAL_PROMPT": "0", "GIT_LFS_SKIP_SMUDGE": "1"}, encoding="utf-8")
        if clone.returncode:
            raise Unreachable(f"{url}: clone failed: {clone.stderr.strip()[:200]}")
        files = {}
        for name in ("package.json", "pyproject.toml"):
            show = subprocess.run(["git", "-C", tmp, "show", f"HEAD:{name}"], capture_output=True, text=True, encoding="utf-8")
            if show.returncode == 0:
                files[name] = show.stdout
        return manifest_version(files)


def check(slugs=None, tags_of=remote_tags, manifest_of=remote_manifest):
    """Return (rows, problems). rows: (slug, repo, latest release, page, card, home card)."""
    index = (PROJECTS / "index.qmd").read_text(encoding="utf-8")
    home = HOME.read_text(encoding="utf-8")
    rows, problems = [], []
    for path in sorted(PROJECTS.glob("*.qmd")):
        slug = path.stem
        if slug == "index" or (slugs and slug not in slugs):
            continue
        qmd = path.read_text(encoding="utf-8")
        repo = code_repo(qmd)
        page, card = shown_versions(qmd), shown_versions(card_for(index, slug))
        featured = card_for(home, f"projects/{slug}")
        home_card = shown_versions(featured)
        places = [("case study", page)] + ([] if slug in WITHOUT_CARD else [("projects card", card)]) \
            + ([("home page card", home_card)] if featured else [])
        if not repo:
            if page or card or home_card:
                problems.append(f"{slug}: shows a version but has no Code link to check it against")
            continue
        release = latest_release(tags_of(repo))
        rows.append((slug, repo, release or "-", ", ".join(page) or "-", ", ".join(card) or "-",
                     (", ".join(home_card) or "-") if featured else ""))
        if release:
            for where, shown in places:
                if shown != [release]:
                    problems.append(f"{slug}: {where} shows {shown or 'no version'}; newest release of {repo} is {release}")
        elif page or card or home_card:
            expected = manifest_of(repo)
            for where, shown in places:
                if shown != [expected]:
                    problems.append(f"{slug}: {where} shows {shown or 'no version'}; {repo} has no release and its "
                                    f"manifest says {expected or 'no version'}")
    return rows, problems


def main():
    if os.environ.get("VERSIONS_OFFLINE") == "1":
        print("SKIPPED: project version check (VERSIONS_OFFLINE=1); tags were not compared with GitHub")
        return 0
    try:
        rows, problems = check()
    except (Unreachable, subprocess.TimeoutExpired) as err:
        print(f"FAILED: project version check could not reach GitHub ({err}). "
              "Set VERSIONS_OFFLINE=1 to skip it explicitly.")
        return 2
    width = max(len(r[0]) for r in rows)
    for slug, repo, release, page, card, home_card in rows:
        home_col = f"home {home_card:<8} " if home_card else " " * 14
        print(f"{slug:<{width}}  release {release:<8} page {page:<8} card {card:<8} {home_col}{repo}")
    if problems:
        print("\n".join(["", "Project versions are stale:"] + [f"- {p}" for p in problems]))
        return 1
    print(f"project versions current: {len(rows)} repositories checked")
    return 0


if __name__ == "__main__":
    sys.exit(main())
