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
which is gitignored like the rest of ``.10x/`` (see notes.py), so nothing there is committed to a source branch by accident.
Read or list what is already there with ``python3 scripts/evidence/notes.py list`` and ``get``.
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
index of what each folder proves is `.10x/wiki/reviews.md` on this branch.

`.10x/` (agent wiki, metrics, specs and decisions) and `.autoresearch/` (the hill-climb snapshot) are
the living notes. Start with `.10x/wiki/index.md`. From a checkout of `main`, `python3 scripts/evidence/notes.py`
fetches and publishes them, and lists or downloads any other folder here without fetching the whole branch.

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


def publish_without_fetching(args: argparse.Namespace, dest: str, files: dict[str, Path]) -> str:
    """Publish from a clone that never fetched the branch, such as a cloud session's, without downloading
    the gigabyte of evidence that is already there. Returns the commit."""
    from notes import Notes
    notes = Notes(args.remote, 600)
    notes.fetch()
    there = notes.tree(notes.tip, dest)
    listed = "\n".join(map(str, files.values())).encode()
    new = dict(zip(files, notes.git("hash-object", "-w", "--stdin-paths", data=listed).decode().split()))
    changes = {name: new.get(name) for name in {**there, **new} if new.get(name) != there.get(name)}
    if not changes:
        print(f"{dest} is already published at {notes.tip[:12]}; nothing to commit.")
        return notes.tip
    commit = notes.push(changes, args.message or f"Publish {dest} ({len(files)} files)")
    print(f"Pushed {len(files)} files to {args.remote}/{BRANCH} at {commit[:12]} under {dest}/.")
    return commit


def print_links(remote: str, commit: str, dest: str, names: list[str]) -> None:
    base = repository_url(remote)
    if not base:
        return
    print(f"\nFolder: {base}/tree/{commit}/{dest}")
    for name in names[:60]:
        print(f"{base}/blob/{commit}/{name}")
    if len(names) > 60:
        print(f"… and {len(names) - 60} more in the folder link.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("source", type=Path, help="folder of evidence to publish")
    parser.add_argument("--dest", help="path on the evidence branch (default reviews/<folder name>)")
    parser.add_argument("--message", help="commit message")
    parser.add_argument("--remote", default="origin")
    parser.add_argument("--push", action="store_true", help="push the new commit to <remote>/evidence")
    args = parser.parse_args(argv)

    os.chdir(git("rev-parse", "--show-toplevel"))
    source = args.source.resolve()
    if not source.is_dir():
        sys.exit(f"{args.source} is not a folder")
    if Path("docs").resolve() in [source, *source.parents]:
        sys.exit("docs/ is the published site, not evidence")
    dest = (args.dest or f"reviews/{source.name}").strip("/")
    # A symlink would publish its target's contents under its own, harmless-looking name.
    links = sorted(p.relative_to(source).as_posix() for p in source.rglob("*") if p.is_symlink())
    if links:
        sys.exit(f"refusing {links[0]}: it is a symbolic link; copy the file in instead")
    files = sorted(p for p in source.rglob("*") if p.is_file() and p.name != ".DS_Store")
    if not files:
        sys.exit(f"{args.source} has no files")
    for path in files:
        rel = path.relative_to(source).as_posix()
        if REFUSED.search(rel):
            sys.exit(f"refusing {rel}: it looks like a secret")
        if path.stat().st_size > LARGE:
            sys.exit(f"refusing {rel}: over 50 MB; compress it or link it from the pull request")

    named = {f"{dest}/{path.relative_to(source).as_posix()}": path for path in files}
    known = any(git("rev-parse", "--verify", "--quiet", ref, check=False)
                for ref in (f"refs/heads/{BRANCH}", f"refs/remotes/{args.remote}/{BRANCH}"))
    if args.push and not known and git("ls-remote", args.remote, f"refs/heads/{BRANCH}", check=False):
        print_links(args.remote, publish_without_fetching(args, dest, named), dest, list(named))
        return 0
    if args.push:
        git("fetch", "--quiet", args.remote, f"+refs/heads/{BRANCH}:refs/remotes/{args.remote}/{BRANCH}", check=False)
    remote_tip = git("rev-parse", "--verify", "--quiet", f"refs/remotes/{args.remote}/{BRANCH}", check=False)
    local_tip = git("rev-parse", "--verify", "--quiet", f"refs/heads/{BRANCH}", check=False)
    # Build on whichever tip contains the other, so neither unpushed local evidence nor a newer
    # remote publish is dropped. Diverged tips need a person to reconcile them.
    if remote_tip and local_tip and remote_tip != local_tip:
        if is_ancestor(remote_tip, local_tip):
            parent = local_tip
        elif is_ancestor(local_tip, remote_tip):
            parent = remote_tip
        else:
            sys.exit(f"Local {BRANCH} and {args.remote}/{BRANCH} have diverged; reconcile them before publishing.")
    else:
        parent = local_tip or remote_tip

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
        tree = git("write-tree", env=env)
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
    print_links(args.remote, commit, dest, list(named))
    if not args.push:
        print("\nNot pushed. Add --push to publish these links.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
