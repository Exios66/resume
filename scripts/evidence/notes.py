#!/usr/bin/env python3
"""Read and update what lives on the ``evidence`` branch: the agent notes and the review evidence.

``.10x/`` (the agent wiki, metrics, specs and decisions) and ``.autoresearch/`` (the hill-climb
snapshot) are kept at those same paths on ``evidence``, so review bots never read them. On a source
branch both are gitignored working copies that this script fills and publishes:

    python3 scripts/evidence/notes.py pull                              # fetch or refresh .10x
    python3 scripts/evidence/notes.py pull .autoresearch                # the hill-climb snapshot (76 MB)
    python3 scripts/evidence/notes.py status                            # what you changed since the last pull
    python3 scripts/evidence/notes.py push -m "Say what #270 changed"   # publish your .10x edits

Everything else on the branch (``reviews/``, ``specs/``) is review evidence. Read it with

    python3 scripts/evidence/notes.py list reviews                      # what is there; also list reviews/<folder>
    python3 scripts/evidence/notes.py get reviews/<folder>              # download it into .10x/evidence/reviews/<folder>

and add or replace a folder of it with ``python3 scripts/evidence/publish.py <folder> --push``. None of these fetches the whole
branch, which is over a gigabyte.

``pull`` keeps your edits: a file changed on both sides is merged, and lines that clash are left
between conflict markers for you to settle. Where markers cannot show it (a file deleted on one side, a
picture), the other version is put beside yours as ``<name>.theirs``. ``push`` publishes nothing until
the markers and those files are gone. It pulls first, then adds one commit to the branch;
it never rewrites it, and it refuses text that looks like a password, key, token or session link.
Fetching goes through a small repository of its own inside ``.git``, so your checkout, index and
branches are untouched and a shallow clone stays small.
The branch is public with the repository, so read your changes before you publish them.
"""
from __future__ import annotations

import argparse
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from publish import BRANCH, LARGE, REFUSED  # noqa: E402

FOLDERS = (".10x", ".autoresearch")
SCRATCH = ".10x/evidence/"  # captures on their way to reviews/, published by publish.py
BINARY = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".mp4", ".webm", ".mov", ".zip", ".pdf"}
PRIVATE = re.compile(rb"claude\.ai/code/session_[0-9A-Za-z]{6,}")
TRAILER = re.compile(r"^(Claude-Session|Co-Authored-By):", re.I | re.M)
# The usual shapes of a credential: a vendor's prefix, a private key, a signed web token, or a long value given to a telling name.
SECRET = re.compile(rb"""(?<![A-Za-z0-9])(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}|glpat-[\w-]{20,}|sk-[\w-]{20,}|[sr]k_live_\w{16,}
    |hf_[A-Za-z0-9]{20,}|A[KS]IA[0-9A-Z]{16}|AIza[\w-]{30,}|xox[a-z]-[\w-]{10,}|npm_[A-Za-z0-9]{30,}|eyJ[\w-]{15,}\.eyJ[\w-]{10,})
    |-----BEGIN\ [A-Z ]*PRIVATE\ KEY
    |(?i:password|passwd|secret|token|api[_-]?key|access[_-]?key)["']?\s*[:=]\s*["']?(?=[\w/+.-]*[0-9])[\w/+-]{16,}""", re.X)
LOGIN = re.compile(r"://[^/\s]*@")  # the user name and token that a remote's address may hold
THEIRS = ".theirs"  # the other side of a clash that markers cannot show; push refuses while it is there
CONFLICT = re.compile(rb"^(<{7}|>{7}) ", re.M)
Files = dict[str, str]  # path -> blob id


class Notes:
    """The checkout and its side repository, which holds only the newest state of the evidence branch."""

    def __init__(self, remote: str, timeout: int):
        self.root = Path(self._run("git", "rev-parse", "--show-toplevel").decode().strip())
        os.chdir(self.root)
        self.timeout = timeout
        self.url = self._run("git", "remote", "get-url", remote).decode().strip()
        self.push_url = self._run("git", "remote", "get-url", "--push", remote).decode().strip()
        self.dir = Path(self._run("git", "rev-parse", "--absolute-git-dir").decode().strip()) / "agent-notes.git"
        if not (self.dir / "HEAD").is_file():
            self._run("git", "init", "--quiet", "--bare", str(self.dir))
        self.tip = ""

    def _run(self, *args: str, data: bytes | None = None, env: dict | None = None, codes: tuple = (0,),
             hint: str = "") -> bytes:
        try:
            done = subprocess.run(args, input=data, capture_output=True, env=env, timeout=getattr(self, "timeout", None))
        except subprocess.TimeoutExpired:
            sys.exit(f"{' '.join(args[:4])} took longer than {self.timeout} seconds")
        if done.returncode not in codes:
            text = f"{' '.join(args)} failed:\n{done.stderr.decode(errors='replace').strip()}\n{hint}".rstrip()
            sys.exit(LOGIN.sub("://", text))
        return done.stdout

    def git(self, *args: str, **kwargs) -> bytes:
        return self._run("git", f"--git-dir={self.dir}", *args, **kwargs)

    def tracked(self, folders: list[str]) -> str:
        """A file of the notes that this branch still tracks, if there is one."""
        return self._run("git", "ls-files", "--", *folders).decode().split("\n")[0]

    def fetch(self) -> None:
        self.git("fetch", "--quiet", "--depth=1", "--filter=blob:none", self.url, f"+refs/heads/{BRANCH}:refs/heads/{BRANCH}")
        self.tip = self.git("rev-parse", f"refs/heads/{BRANCH}").decode().strip()

    def tree(self, commit: str, path: str) -> Files:
        """The files at a path of the branch, which may be one file or a folder."""
        if not commit:
            return {}
        rows = self.git("ls-tree", "-r", "-z", commit, "--", path).decode().split("\0")
        return {row.split("\t", 1)[1]: row.split()[2] for row in rows if row}

    def entries(self, path: str) -> list[str]:
        """What is directly in a folder of the branch, folders with a slash at the end."""
        rows = self.git("ls-tree", "-z", self.tip, "--", *([f"{path}/"] if path else [])).decode().split("\0")
        return [row.split("\t", 1)[1] + ("/" if row.split()[1] == "tree" else "") for row in rows if row]

    def base(self, folder: str) -> str:
        """The commit this checkout's copy came from, or nothing before the first pull."""
        return self.git("for-each-ref", "--format=%(objectname)", f"refs/base/{folder.lstrip('.')}").decode().strip()

    def set_base(self, folder: str, commit: str) -> None:
        self.git("update-ref", f"refs/base/{folder.lstrip('.')}", commit)

    def local(self, folder: str) -> Files:
        found = [p for p in sorted((self.root / folder).rglob("*")) if (p.is_file() or p.is_symlink()) and p.name != ".DS_Store"]
        names = [name for name in (p.relative_to(self.root).as_posix() for p in found) if not name.startswith(SCRATCH)]
        for name in names:
            if (self.root / name).is_symlink():
                sys.exit(f"refusing {name}: it is a symbolic link; copy the file in instead")
        if not names:
            return {}
        listed = "\n".join(str(self.root / name) for name in names).encode()
        return dict(zip(names, self.git("hash-object", "-w", "--no-filters", "--stdin-paths", data=listed).decode().split()))

    def blob(self, path: Path) -> str:
        return self.git("hash-object", "--no-filters", "--", str(path)).decode().strip()

    def read(self, blob: str) -> bytes:
        return self.git("cat-file", "blob", blob)

    def write(self, files: Files) -> None:
        """Put these blobs at their paths. One checkout of one tree, so that git downloads all missing blobs together."""
        if not files:
            return
        with tempfile.TemporaryDirectory() as scratch:
            env = {**os.environ, "GIT_INDEX_FILE": str(Path(scratch) / "list")}
            rows = "".join(f"100644 {blob}\t{name}\0" for name, blob in files.items()).encode()
            self.git("update-index", "-z", "--index-info", data=rows, env=env)
            tree = self.git("write-tree", "--missing-ok", env=env).decode().strip()
            env["GIT_INDEX_FILE"] = str(Path(scratch) / "checkout")
            self.git(f"--work-tree={self.root}", "-c", "core.autocrlf=false", "read-tree", "--reset", "-u", tree, env=env)

    def settle(self, name: str, mine: str | None, base: str | None, theirs: str | None) -> bool:
        """Merge a file both sides changed. False when a person must decide; the working copy then shows both sides,
        so that a later pull or push cannot mistake an open clash for a decision."""
        if mine and base and theirs and Path(name).suffix.lower() not in BINARY:
            return self.merge(name, mine, base, theirs)
        beside = self.root / f"{name}{THEIRS}"
        beside.parent.mkdir(parents=True, exist_ok=True)
        beside.write_bytes(self.read(theirs) if theirs else f"{name} was deleted on the {BRANCH} branch.\n".encode())
        return False

    def merge(self, name: str, mine: str, base: str, theirs: str) -> bool:
        with tempfile.TemporaryDirectory() as scratch:
            paths = [Path(scratch) / part for part in ("mine", "base", "theirs")]
            for path, blob in zip(paths, (mine, base, theirs)):
                path.write_bytes(self.read(blob))
            merged = self._run("git", "merge-file", "-p", "-L", "yours", "-L", "last pull", "-L", BRANCH,
                               *map(str, paths), codes=tuple(range(128)))
        (self.root / name).write_bytes(merged)
        return not CONFLICT.search(merged)

    def last_pull(self, folder: str, mine: Files, theirs: Files) -> Files:
        """The files as they were last pulled here. Stops when edits cannot be told from an old copy."""
        if not mine:
            return {}  # a folder that is gone is fetched again, not taken as a wish to delete every file
        since = self.base(folder)
        unknown = [name for name in mine if name in theirs and mine[name] != theirs[name]]
        if unknown and not since:
            sys.exit(f"{unknown[0]} differs from the {BRANCH} branch and was never pulled here "
                     f"({len(unknown)} such files). Move {folder}/ aside, pull, and copy your edits back.")
        return self.tree(since, folder)

    def pull(self, folder: str) -> list[str]:
        """Bring the working copy up to the branch and return the files that need a person."""
        mine, theirs = self.local(folder), self.tree(self.tip, folder)
        base = self.last_pull(folder, mine, theirs)
        news = [name for name in sorted({*theirs, *base}) if theirs.get(name) not in (base.get(name), mine.get(name))]
        untouched = [name for name in news if mine.get(name) == base.get(name)]
        gone = [name for name in untouched if name not in theirs]
        come = {name: theirs[name] for name in untouched if name in theirs}
        self.stop_at_file_and_folder(set(mine) - set(gone), come)
        for name in gone:
            self.remove(name)
        self.write(come)
        both = [name for name in news if name not in untouched]
        clash = [name for name in both if not self.settle(name, mine.get(name), base.get(name), theirs.get(name))]
        self.set_base(folder, self.tip)
        return clash

    def stop_at_file_and_folder(self, staying: set[str], come: Files) -> None:
        """One side has a file where the other has a folder. Writing it would erase what is there, so change nothing."""
        folders = {parent.as_posix(): name for name in staying for parent in Path(name).parents}
        for name in come:
            here = folders.get(name) or next((p.as_posix() for p in Path(name).parents if p.as_posix() in staying), None)
            if here:
                sys.exit(f"{name} on {BRANCH} takes the place of your {here}: one is a file where the other is a folder. "
                         "Nothing was changed. Move yours out of the way, run this again, and put your edits back.")

    def remove(self, name: str) -> None:
        """Delete a file and the folders that it leaves empty."""
        path = self.root / name
        path.unlink()
        for parent in path.parents:
            if parent.parent == self.root or any(parent.iterdir()):
                break
            parent.rmdir()

    def changes(self, folder: str) -> dict[str, str | None]:
        """What differs from the last pull: path -> new blob, or None for a deleted file."""
        mine, base = self.local(folder), self.tree(self.base(folder), folder)
        if not mine:
            return {}
        return {name: mine.get(name) for name in sorted({*mine, *base}) if mine.get(name) != base.get(name)}

    def check(self, changes: dict[str, str | None]) -> None:
        """Stop before anything goes public that should not. A push cannot be taken back."""
        for name in (name for name, blob in changes.items() if blob):
            if why := self.objection(name):
                sys.exit(f"refusing {name}: {why}")

    def objection(self, name: str) -> str:
        path = self.root / name
        if name.endswith(THEIRS):
            return "it is the other side of a clash. Settle the file it stands beside, then delete this one"
        if REFUSED.search(name):
            return "it looks like a secret"
        if path.stat().st_size > LARGE:
            return "over 50 MB"
        suffix = path.suffix.lower()
        if name.startswith(".10x/") and suffix in {*BINARY, ".log"}:
            return "publish captures with python3 scripts/evidence/publish.py <folder> --push"
        if suffix in BINARY:
            return ""
        text = path.read_bytes()
        for pattern, why in ((CONFLICT, "still has a conflict marker"), (PRIVATE, "holds a session link"),
                             (SECRET, "holds what looks like a password, key or token")):
            if found := pattern.search(text):
                line = text.count(b"\n", 0, found.start()) + 1
                return f"line {line} {why}"  # never the value itself
        return ""

    def push(self, changes: dict[str, str | None], message: str) -> str:
        with tempfile.TemporaryDirectory() as scratch:
            env = {**os.environ, "GIT_INDEX_FILE": str(Path(scratch) / "index")}
            self.git("read-tree", self.tip, env=env)
            rows = "".join(f"{'100644' if blob else '0'} {blob or '0' * 40}\t{name}\0" for name, blob in changes.items())
            self.git("update-index", "-z", "--index-info", data=rows.encode(), env=env)
            # The files nobody changed were never downloaded, so git must not look for them.
            tree = self.git("write-tree", "--missing-ok", env=env).decode().strip()
        # Commit as this checkout does; the side repository does not see its settings.
        who = [part for key in ("user.name", "user.email")
               if (value := self._run("git", "config", key, codes=(0, 1)).decode().strip()) for part in ("-c", f"{key}={value}")]
        commit = self.git(*who, "commit-tree", tree, "-p", self.tip, "-m", message).decode().strip()
        self.git("push", "--quiet", self.push_url, f"{commit}:refs/heads/{BRANCH}",
                 hint="Nothing was published. If somebody published meanwhile, run the same command again.")
        self.git("update-ref", f"refs/heads/{BRANCH}", commit)
        self.tip = commit
        return commit


def arguments(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("command", choices=["pull", "push", "status", "list", "get"])
    parser.add_argument("folders", nargs="*", metavar="path",
                        help=f"{' or '.join(FOLDERS)} (default .10x); for list and get, any path on the branch")
    parser.add_argument("-m", "--message", default="", help="push: what changed, for the commit")
    parser.add_argument("--remote", default="origin")
    parser.add_argument("--timeout", type=int, default=600, help="seconds one git command may take")
    args = parser.parse_args(argv)
    args.folders = [folder.strip("/") for folder in args.folders]
    if args.command in ("list", "get"):
        if args.command == "get" and not args.folders:
            parser.error("get needs a path; python3 scripts/evidence/notes.py list shows what there is")
        return args
    args.folders = args.folders or [FOLDERS[0]]
    if unknown := [folder for folder in args.folders if folder not in FOLDERS]:
        parser.error(f"{unknown[0]} is not one of {', '.join(FOLDERS)}")
    if args.command == "push" and not args.message.strip():
        parser.error('push needs -m "what changed"')
    if PRIVATE.search(args.message.encode()) or TRAILER.search(args.message):
        parser.error("no session links or co-author trailers in the message")
    return args


def show(notes: Notes, paths: list[str]) -> int:
    for path in paths or [""]:
        entries = notes.entries(path)
        if not entries:
            print(f"Nothing at {path} on {BRANCH}")
            return 1
        print("\n".join(entries))
    return 0


def download(notes: Notes, paths: list[str]) -> int:
    for path in paths:
        if path.split("/")[0] in FOLDERS:
            sys.exit(f"{path} is part of the notes: use pull, which keeps track of your edits")
        files = notes.tree(notes.tip, path)
        if not files:
            print(f"Nothing at {path} on {BRANCH}")
            return 1
        # A copy that is older, or edited, may not be mixed with the current files, nor replaced unasked.
        there = notes.root / SCRATCH / path
        here = [p.relative_to(notes.root / SCRATCH).as_posix() for p in (there, *there.rglob("*")) if p.is_file()]
        odd = [name for name in here if name not in files or notes.blob(notes.root / SCRATCH / name) != files[name]]
        if odd:
            print(f"{SCRATCH}{odd[0]} is edited here or no longer on {BRANCH} ({len(odd)} such files). "
                  f"Publish {SCRATCH}{path}, or move it away or delete it, then get it again.")
            return 1
        come = {f"{SCRATCH}{name}": blob for name, blob in files.items()}
        above = [parent for parent in there.parents if notes.root in parent.parents]
        notes.stop_at_file_and_folder({p.relative_to(notes.root).as_posix() for p in above if p.is_symlink() or p.is_file()}, come)
        notes.write(come)
        print(f"{len(files)} files in {SCRATCH}{path}")
    return 0


def publish_changes(notes: Notes, folders: list[str], message: str) -> None:
    changes = {name: blob for folder in folders for name, blob in notes.changes(folder).items()}
    if not changes:
        print("Nothing to publish.")
        return
    notes.check(changes)
    commit = notes.push(changes, message)
    for folder in folders:
        notes.set_base(folder, commit)
    for name, blob in changes.items():
        print(f"{'published' if blob else 'deleted'}  {name}")
    print(f"Pushed {commit[:12]} to {BRANCH}.")


def main(argv: list[str] | None = None) -> int:
    args = arguments(argv)
    notes = Notes(args.remote, args.timeout)
    if args.command in ("list", "get"):
        notes.fetch()
        return (show if args.command == "list" else download)(notes, args.folders)
    tracked = notes.tracked(args.folders)
    if tracked:
        sys.exit(f"{tracked} is tracked on this branch, which is older than the move of the notes to {BRANCH}. "
                 "Merge main first; until then the notes here are plain files of the branch.")
    if args.command == "status":
        for name, blob in ((name, blob) for folder in args.folders for name, blob in notes.changes(folder).items()):
            print(f"{'changed' if blob else 'deleted'}  {name}")
        return 0

    notes.fetch()
    clash = [name for folder in args.folders for name in notes.pull(folder)]
    for name in clash:
        print(f"CONFLICT {name}: changed here and on {BRANCH}; settle it, then push")
    if clash:
        return 1
    if args.command == "push":
        publish_changes(notes, args.folders, args.message)
    else:
        print(f"{', '.join(args.folders)}: up to date with {BRANCH} at {notes.tip[:12]}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
