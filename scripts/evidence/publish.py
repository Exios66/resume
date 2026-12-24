#!/usr/bin/env python3
"""Publish review evidence to the ``evidence`` branch, never to ``main``.

Screenshots, recordings, logs and verify records prove a pull request but are not part of the
site. Committing them next to the source made every pull request add megabytes that ``main``
then carried for ever. This script commits a local folder to the orphan ``evidence`` branch with
git plumbing (a temporary index; your checkout, index and current branch are untouched), and
prints permalinks pinned to that commit for the pull request body.

    python3 scripts/evidence/publish.py .10x/evidence/my-task            # commit locally, print links
    python3 scripts/evidence/publish.py .10x/evidence/my-task --push     # and push origin/evidence

By default the folder lands at ``reviews/<folder name>/`` on the branch; ``--dest`` changes that.
Publishing to the same destination again replaces its files. Capture into ``.10x/evidence/``,
which is gitignored, so nothing there is committed to a source branch by accident.
Read the files before publishing: the evidence branch is public with the repository.
"""
from __future__ import annotations

import argparse
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

BRANCH = "evidence"
LARGE = 50 * 1024 * 1024
REFUSED = re.compile(r"(^|/)(\.env(\..*)?|.*\.pem|.*\.key|id_[a-z0-9]+|credentials\.json)$", re.I)
ROOT_README = """# Evidence

This orphan branch holds review evidence (screenshots, recordings, logs, verify records) so that
`main` holds only the site and its tooling. It is never merged. Publish with
`python3 scripts/evidence/publish.py <folder> --push` from a checkout of `main`; the condensed
index of what each folder proves is `.10x/wiki/reviews.md` on `main`.

`reviews/` also holds the evidence that lived in `.10x/reviews/` on `main` until 18 December 2026,
under the same folder names.
"""


def git(*args: str, env: dict | None = None, data: bytes | None = None, check: bool = True) -> str:
    result = subprocess.run(["git", *args], input=data, capture_output=True, env=env)
    if check and result.returncode:
        sys.exit(f"git {' '.join(args)} failed:\n{result.stderr.decode().strip()}")
    return result.stdout.decode().strip()


def is_ancestor(older: str, newer: str) -> bool:
    return subprocess.run(["git", "merge-base", "--is-ancestor", older, newer], capture_output=True).returncode == 0


def repository_url(remote: str) -> str | None:
    url = git("remote", "get-url", remote, check=False)
    match = re.search(r"github\.com[:/]([^/]+)/(.+?)(\.git)?$", url)
    return f"https://github.com/{match[1]}/{match[2]}" if match else None


def collect(folder: Path) -> tuple[Path, list[Path]]:
    """The folder to publish and its files, after refusing anything that must not be public."""
    source = folder.resolve()
    if not source.is_dir():
        sys.exit(f"{folder} is not a folder")
    if Path("docs").resolve() in [source, *source.parents]:
        sys.exit("docs/ is the published site, not evidence")
    # A symlink would publish its target's contents under its own, harmless-looking name.
    links = sorted(p.relative_to(source).as_posix() for p in source.rglob("*") if p.is_symlink())
    if links:
        sys.exit(f"refusing {links[0]}: it is a symbolic link; copy the file in instead")
    files = sorted(p for p in source.rglob("*") if p.is_file() and p.name != ".DS_Store")
    if not files:
        sys.exit(f"{folder} has no files")
    for path in files:
        rel = path.relative_to(source).as_posix()
        if REFUSED.search(rel):
            sys.exit(f"refusing {rel}: it looks like a secret")
        if path.stat().st_size > LARGE:
            sys.exit(f"refusing {rel}: over 50 MB; compress it or link it from the pull request")
    return source, files


def tip(remote: str) -> str:
    """The commit to build on: whichever of the local and remote branch holds the other, so neither unpushed
    local evidence nor a newer remote publish is dropped. Tips that diverged need a person to reconcile them."""
    ours = git("rev-parse", "--verify", "--quiet", f"refs/heads/{BRANCH}", check=False)
    theirs = git("rev-parse", "--verify", "--quiet", f"refs/remotes/{remote}/{BRANCH}", check=False)
    if not (ours and theirs) or ours == theirs or is_ancestor(theirs, ours):
        return ours or theirs
    if is_ancestor(ours, theirs):
        return theirs
    sys.exit(f"Local {BRANCH} and {remote}/{BRANCH} have diverged; reconcile them before publishing.")


def write_tree(parent: str, dest: str, source: Path, files: list[Path]) -> str:
    """The parent's tree with ``dest`` replaced by these files, written through an index of its own."""
    with tempfile.TemporaryDirectory() as scratch:
        env = {**os.environ, "GIT_INDEX_FILE": str(Path(scratch) / "index")}
        if parent:
            git("read-tree", parent, env=env)
        else:
            blob = git("hash-object", "-w", "--stdin", data=ROOT_README.encode())
            git("update-index", "--add", "--cacheinfo", f"100644,{blob},README.md", env=env)
        git("rm", "--cached", "-r", "-q", "--ignore-unmatch", "--", dest, env=env)
        for path in files:
            blob = git("hash-object", "-w", "--", str(path))
            git("update-index", "--add", "--cacheinfo", f"100644,{blob},{dest}/{path.relative_to(source).as_posix()}", env=env)
        return git("write-tree", env=env)


def print_links(remote: str, commit: str, dest: str, source: Path, files: list[Path]) -> None:
    base = repository_url(remote)
    if not base:
        return
    print(f"\nFolder: {base}/tree/{commit}/{dest}")
    for path in files[:60]:
        print(f"{base}/blob/{commit}/{dest}/{path.relative_to(source).as_posix()}")
    if len(files) > 60:
        print(f"… and {len(files) - 60} more in the folder link.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("source", type=Path, help="folder of evidence to publish")
    parser.add_argument("--dest", help="path on the evidence branch (default reviews/<folder name>)")
    parser.add_argument("--message", help="commit message")
    parser.add_argument("--remote", default="origin")
    parser.add_argument("--push", action="store_true", help="push the new commit to <remote>/evidence")
    args = parser.parse_args(argv)

    os.chdir(git("rev-parse", "--show-toplevel"))
    source, files = collect(args.source)
    dest = (args.dest or f"reviews/{source.name}").strip("/")
    if args.push:
        git("fetch", "--quiet", args.remote, f"+refs/heads/{BRANCH}:refs/remotes/{args.remote}/{BRANCH}", check=False)
    parent = tip(args.remote)
    tree = write_tree(parent, dest, source, files)
    if parent and git("rev-parse", f"{parent}^{{tree}}") == tree:
        print(f"{dest} is already published at {parent[:12]}; nothing to commit.")
        commit = parent
    else:
        message = args.message or f"Publish {dest} ({len(files)} files)"
        commit = git("commit-tree", tree, *(["-p", parent] if parent else []), "-m", message)
        git("update-ref", f"refs/heads/{BRANCH}", commit)
        print(f"Committed {len(files)} files to {BRANCH} at {commit[:12]} under {dest}/.")
    if args.push:
        pushed = subprocess.run(["git", "push", "--quiet", args.remote, f"{commit}:refs/heads/{BRANCH}"])
        if pushed.returncode:
            sys.exit("Push was rejected. Someone published meanwhile: run the same command again.")
        print(f"Pushed to {args.remote}/{BRANCH}.")
    print_links(args.remote, commit, dest, source, files)
    if not args.push:
        print("\nNot pushed. Add --push to publish these links.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
