"""The agent wiki stays linked and small, and the agent notes and review evidence stay off source branches.

The wiki in .10x/wiki/ is checked as a graph by scripts/wiki/kg.py. It lives on the orphan `evidence`
branch with the rest of .10x/ and .autoresearch/: scripts/evidence/notes.py fetches and publishes them,
and scripts/evidence/publish.py publishes captures.
"""
import re
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
KG = ROOT / "scripts" / "wiki" / "kg.py"
PUBLISH = ROOT / "scripts" / "evidence" / "publish.py"
NOTES = ROOT / "scripts" / "evidence" / "notes.py"
needs_wiki = pytest.mark.skipif(not (ROOT / ".10x" / "wiki" / "index.md").is_file(),
                                reason="the wiki is on the evidence branch: run python3 scripts/evidence/notes.py pull")


def run(*args, cwd=ROOT):
    return subprocess.run([sys.executable, *map(str, args)], cwd=cwd, capture_output=True, text=True)


def page(path: Path, title: str, body: str, **meta):
    path.parent.mkdir(parents=True, exist_ok=True)
    fields = {"title": title, "summary": f"About {title}.", "tags": "[t]", "updated": "2026-12-18", **meta}
    head = "\n".join(f"{k}: {v}" for k, v in fields.items() if v is not None)
    path.write_text(f"---\n{head}\n---\n\n{body}\n", encoding="utf-8")


@needs_wiki
def test_the_wiki_passes_its_graph_check():
    result = run(KG, "check")
    assert result.returncode == 0, result.stdout + result.stderr


@needs_wiki
def test_brief_lists_every_page_with_its_summary():
    out = run(KG, "brief").stdout
    pages = sorted(p for p in (ROOT / ".10x" / "wiki").rglob("*.md"))
    assert len(pages) >= 10
    for path in pages:
        slug = path.relative_to(ROOT / ".10x" / "wiki").with_suffix("").as_posix()
        assert f"- {slug}: " in out


def test_check_reports_broken_links_orphans_front_matter_length_and_a_stale_diagram(tmp_path):
    wiki = tmp_path / "wiki"
    page(wiki / "index.md", "Index", "[A](a.md) [gone](missing.md)\n\n<!-- graph:start -->\n<!-- graph:end -->")
    page(wiki / "a.md", "A", "\n".join(f"line {n}" for n in range(130)), updated="18 Dec")
    page(wiki / "orphan.md", "Orphan", "Nobody links here.", summary=None)
    out = run(KG, "check", "--wiki", wiki).stdout
    assert "index: broken link missing.md" in out
    assert "orphan: not reachable from index.md" in out
    assert "orphan: front matter lacks summary" in out
    assert "a: updated must be YYYY-MM-DD" in out
    assert "keep pages under 120" in out
    assert "overview diagram is stale" in out
    assert run(KG, "mermaid", "--write", "--wiki", wiki).returncode == 0
    assert "overview diagram is stale" not in run(KG, "check", "--wiki", wiki).stdout


def test_queries_follow_links_and_tickets(tmp_path):
    wiki = tmp_path / "wiki"
    page(wiki / "index.md", "Index", "[Area](areas/x.md)\n\n<!-- graph:start -->\n<!-- graph:end -->")
    page(wiki / "areas" / "x.md", "X area", "Shipped in #207. See [Index](../index.md).")
    assert "← mentions page:areas/x" in run(KG, "neighbors", "#207", "--wiki", wiki).stdout
    assert run(KG, "path", "index", "#207", "--wiki", wiki).stdout.strip() == "page:index → page:areas/x → #207"
    assert "Shipped in #207" in run(KG, "find", "shipped", "--wiki", wiki).stdout


def test_the_notes_are_not_tracked_on_a_source_branch():
    """Review bots read what a branch tracks, so neither folder may come back, by a merge or by `git add -f`."""
    files = subprocess.run(["git", "ls-files", ".10x", ".autoresearch"], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split("\n")
    assert files == [""], (f"{len(files) - 1} files of the notes are tracked here (first: {files[:3]}). They live on the evidence "
                           "branch: git rm -r --cached them, and publish edits with scripts/evidence/notes.py push")
    for path in (".10x/wiki/now.md", ".autoresearch/session-notes.md"):
        assert subprocess.run(["git", "check-ignore", "-q", "--no-index", path], cwd=ROOT).returncode == 0, f"{path} is not ignored"


def pointers():
    """Every line of a tracked text file, outside the built site and the tests, that names one of the two folders."""
    listed = subprocess.run(["git", "grep", "-n", "-I", "-E", r"\.(10x|autoresearch)/", "--", ".", ":!docs", ":!tests"],
                            cwd=ROOT, capture_output=True, text=True).stdout.splitlines()
    assert len(listed) > 20
    return [line.split(":", 2) for line in listed]


def test_no_link_looks_for_the_notes_on_main():
    """A relative link into .10x/ worked while main held it; on GitHub it now opens nothing."""
    wrong = [f"{file}:{line}" for file, line, text in pointers()
             if re.search(r"\]\((?!https?:)[^)]*\.(10x|autoresearch)/|/(blob|tree|raw)/main/\.(10x|autoresearch)", text)]
    assert not wrong, f"link to github.com/Exios66/resume/blob/evidence/… instead: {wrong}"


def test_every_command_for_the_notes_can_be_pasted_as_it_stands():
    """The script is not executable and not on the PATH, and push does nothing without -m."""
    listed = subprocess.run(["git", "grep", "-n", "-I", "-E", r"notes\.py (pull|push|status|list|get)", "--", ".", ":!docs", ":!tests/python"],
                            cwd=ROOT, capture_output=True, text=True).stdout.splitlines()
    assert len(listed) > 15
    wrong = [line for line in listed for command in re.finditer(r"(\S+ )?(\S*)notes\.py (\w+)( \.autoresearch| \$SNAP)?( -m)?", line)
             if not (command[1] or "").endswith("python3 ") or not command[2].endswith("scripts/evidence/") or (command[3] == "push" and not command[5])]
    assert not wrong


@needs_wiki
def test_every_note_that_main_points_to_exists():
    gone = {f"{file}:{line} {name}" for file, line, text in pointers() if "/blob/36c63804" not in text and "/tree/36c63804" not in text
            for name in re.findall(r"\.10x/(?!evidence/)[\w./-]+\.(?:md|cjs|py|html)\b", text) if not (ROOT / name).is_file()}
    assert not gone


def test_a_missing_wiki_says_how_to_fetch_it(tmp_path):
    (tmp_path / "wiki").mkdir()
    result = run(KG, "brief", "--wiki", tmp_path / "wiki")
    assert result.returncode == 1 and "scripts/evidence/notes.py pull" in result.stderr


def git(cwd, *args):
    return subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True, check=True).stdout.strip()


@pytest.fixture
def repo(tmp_path):
    git(tmp_path, "init", "-q", "-b", "main")
    git(tmp_path, "config", "user.email", "test@example.invalid")
    git(tmp_path, "config", "user.name", "Test")
    (tmp_path / "site.txt").write_text("site\n")
    git(tmp_path, "add", "site.txt")
    git(tmp_path, "commit", "-q", "-m", "site")
    return tmp_path


def test_publish_commits_to_the_evidence_branch_without_touching_the_checkout(repo):
    shots = repo / ".10x" / "evidence" / "task"
    shots.mkdir(parents=True)
    (shots / "a.png").write_bytes(b"png")
    (shots / "README.md").write_text("proof\n")
    head, status = git(repo, "rev-parse", "HEAD"), git(repo, "status", "--porcelain")
    result = run(PUBLISH, shots, cwd=repo)
    assert result.returncode == 0, result.stderr
    assert git(repo, "rev-parse", "HEAD") == head and git(repo, "status", "--porcelain") == status
    assert git(repo, "branch", "--show-current") == "main"
    assert git(repo, "ls-tree", "-r", "--name-only", "evidence").split() == [
        "README.md", "reviews/task/README.md", "reviews/task/a.png"]
    (shots / "a.png").unlink()
    (shots / "b.png").write_bytes(b"png2")
    assert run(PUBLISH, shots, cwd=repo).returncode == 0
    assert git(repo, "ls-tree", "-r", "--name-only", "evidence", "reviews/task").split() == [
        "reviews/task/README.md", "reviews/task/b.png"]
    assert len(git(repo, "log", "--format=%H", "evidence").split()) == 2
    assert "already published" in run(PUBLISH, shots, cwd=repo).stdout


def test_publish_refuses_the_site_and_secrets(repo):
    (repo / "docs").mkdir()
    (repo / "docs" / "index.html").write_text("<p>")
    assert "published site" in run(PUBLISH, repo / "docs", cwd=repo).stderr
    leak = repo / "leak"
    leak.mkdir()
    (leak / ".env").write_text("TOKEN=x")
    assert "looks like a secret" in run(PUBLISH, leak, cwd=repo).stderr
    # A harmless name that links to a secret must not publish the secret's contents.
    (repo / "key.pem").write_text("PRIVATE")
    disguised = repo / "disguised"
    disguised.mkdir()
    (disguised / "notes.txt").symlink_to(repo / "key.pem")
    assert "symbolic link" in run(PUBLISH, disguised, cwd=repo).stderr
    assert git(repo, "branch", "--list", "evidence") == ""


def test_publish_keeps_unpushed_local_evidence(repo, tmp_path_factory):
    remote = tmp_path_factory.mktemp("remote")
    git(remote, "init", "-q", "--bare")
    git(repo, "remote", "add", "origin", str(remote))
    for name in ("pushed", "local", "later"):
        (repo / name).mkdir()
        (repo / name / "a.txt").write_text(name)
    assert run(PUBLISH, repo / "pushed", "--push", cwd=repo).returncode == 0
    assert run(PUBLISH, repo / "local", cwd=repo).returncode == 0
    # The remote-tracking tip is now behind local evidence; the next publish must build on local.
    assert run(PUBLISH, repo / "later", cwd=repo).returncode == 0
    assert git(repo, "ls-tree", "--name-only", "evidence", "reviews/").split() == [
        "reviews/later", "reviews/local", "reviews/pushed"]


@pytest.fixture
def shared(tmp_path, monkeypatch):
    """A remote whose evidence branch holds notes and older evidence, and two checkouts of its main."""
    for variable in ("GIT_AUTHOR_NAME", "GIT_AUTHOR_EMAIL", "GIT_COMMITTER_NAME", "GIT_COMMITTER_EMAIL"):
        monkeypatch.delenv(variable, raising=False)
    # Git downloads a missing blob by itself, and by default not from a remote that is a folder.
    for key, value in {"GIT_CONFIG_COUNT": "1", "GIT_CONFIG_KEY_0": "protocol.file.allow", "GIT_CONFIG_VALUE_0": "always"}.items():
        monkeypatch.setenv(key, value)
    remote, seed = tmp_path / "remote.git", tmp_path / "seed"
    git(tmp_path, "init", "-q", "--bare", "-b", "main", str(remote))
    git(remote, "config", "uploadpack.allowFilter", "true")
    git(tmp_path, "init", "-q", "-b", "main", str(seed))
    git(seed, "config", "user.email", "test@example.invalid")
    git(seed, "config", "user.name", "Test")
    (seed / ".gitignore").write_text("/.10x/\n/.autoresearch/\n")
    git(seed, "add", ".gitignore")
    git(seed, "commit", "-q", "-m", "site")
    git(seed, "push", "-q", remote.as_uri(), "main")
    git(seed, "switch", "-q", "--orphan", "evidence")
    for name, text in {".10x/wiki/now.md": "one\ntwo\nthree\nfour\nfive\n", ".10x/old.md": "old\n",
                       ".autoresearch/notes.md": "runs\n", "reviews/task/proof.txt": "proof\n"}.items():
        (seed / name).parent.mkdir(parents=True, exist_ok=True)
        (seed / name).write_text(text)
    git(seed, "add", "-f", ".")
    git(seed, "commit", "-q", "-m", "evidence")
    git(seed, "push", "-q", remote.as_uri(), "evidence")
    checkouts = []
    for name in ("a", "b"):
        git(tmp_path, "clone", "-q", "--depth", "1", remote.as_uri(), name)  # shallow and main only, as in a cloud session
        git(tmp_path / name, "config", "user.name", name.upper())
        git(tmp_path / name, "config", "user.email", f"{name}@example.invalid")
        checkouts.append(tmp_path / name)
    return remote, *checkouts


def notes(cwd, *args):
    return run(NOTES, *args, cwd=cwd)


def test_notes_are_fetched_edited_and_published_from_a_shallow_checkout(shared):
    remote, a, b = shared
    before, refs = git(remote, "rev-parse", "evidence"), git(a, "for-each-ref")
    assert notes(a, "pull").returncode == 0
    assert (a / ".10x/wiki/now.md").read_text().startswith("one\n") and not (a / ".autoresearch").exists()
    assert "Nothing to publish" in notes(a, "push", "-m", "none").stdout and git(remote, "rev-parse", "evidence") == before
    (a / ".10x/wiki/now.md").write_text("ONE\ntwo\nthree\nfour\nfive\n")
    (a / ".10x/new.md").write_text("new\n")
    (a / ".10x/old.md").unlink()
    (a / ".10x/evidence/task").mkdir(parents=True)
    (a / ".10x/evidence/task/shot.png").write_bytes(b"png")  # a capture for publish.py, not a note
    assert notes(a, "status").stdout.splitlines() == ["changed  .10x/new.md", "deleted  .10x/old.md", "changed  .10x/wiki/now.md"]
    result = notes(a, "push", "-m", "Say what changed")
    assert result.returncode == 0, result.stderr
    assert git(remote, "rev-parse", "evidence~1") == before, "one commit on top; the branch is never rewritten"
    assert git(remote, "log", "-1", "--format=%an <%ae> %cn: %B", "evidence") == "A <a@example.invalid> A: Say what changed"
    assert git(remote, "diff", "--name-status", "evidence~1", "evidence").split("\n") == [
        "A\t.10x/new.md", "D\t.10x/old.md", "M\t.10x/wiki/now.md"]
    assert notes(b, "pull").returncode == 0 and (b / ".10x/new.md").is_file() and not (b / ".10x/old.md").exists()
    # The checkout itself never notices: same branch and refs, nothing to commit.
    assert git(a, "for-each-ref") == refs and git(a, "status", "--porcelain") == ""


def test_notes_edited_in_two_places_are_merged_and_clashes_are_never_published(shared):
    remote, a, b = shared
    now = ".10x/wiki/now.md"
    assert notes(a, "pull").returncode == notes(b, "pull").returncode == 0
    (a / now).write_text("ONE\ntwo\nthree\nfour\nfive\n")
    (b / now).write_text("one\ntwo\nthree\nfour\nFIVE\n")
    assert notes(a, "push", "-m", "a").returncode == notes(b, "push", "-m", "b").returncode == 0
    assert git(remote, "show", f"evidence:{now}") == "ONE\ntwo\nthree\nfour\nFIVE"
    assert notes(a, "pull").returncode == 0 and (a / now).read_text().endswith("FIVE\n")
    (a / now).write_text("from a\n")
    (b / now).write_text("from b\n")
    assert notes(a, "push", "-m", "a").returncode == 0
    tip = git(remote, "rev-parse", "evidence")
    clash = notes(b, "push", "-m", "b")
    assert clash.returncode == 1 and f"CONFLICT {now}" in clash.stdout
    assert "conflict marker" in notes(b, "push", "-m", "b").stderr
    assert git(remote, "rev-parse", "evidence") == tip
    (b / now).write_text("settled\n")
    assert notes(b, "push", "-m", "b").returncode == 0 and git(remote, "show", f"evidence:{now}") == "settled"
    # Deleted here and changed there: said out loud, not decided by the script.
    assert notes(a, "pull").returncode == 0
    (a / now).unlink()
    (b / now).write_text("newer\n")
    assert notes(b, "push", "-m", "b").returncode == 0
    assert f"CONFLICT {now}" in notes(a, "push", "-m", "a").stdout
    # Saying it once is not enough: a session start may have been the one that heard it.
    assert notes(a, "pull").returncode == 0
    refused = notes(a, "push", "-m", "a")
    assert refused.returncode == 1 and "other side of a clash" in refused.stderr
    assert git(remote, "show", f"evidence:{now}") == "newer" == (a / f"{now}.theirs").read_text().strip()
    (a / f"{now}.theirs").rename(a / now)
    assert "Nothing to publish" in notes(a, "push", "-m", "a").stdout


def test_clashes_that_markers_cannot_show_wait_for_a_person(shared):
    """The same new file on both sides, a changed picture, and an edit to a file that was deleted meanwhile."""
    remote, a, b = shared
    new, shot, old = ".10x/new.md", ".autoresearch/shot.png", ".10x/old.md"
    for checkout in (a, b):
        assert notes(checkout, "pull", ".10x", ".autoresearch").returncode == 0
        (checkout / new).write_text(f"from {checkout.name}\n")
        (checkout / shot).write_bytes(checkout.name.encode())
    (a / old).unlink()
    (b / old).write_text("edited\n")
    assert notes(a, "push", ".10x", ".autoresearch", "-m", "a").returncode == 0
    tip = git(remote, "rev-parse", "evidence")
    clash = notes(b, "push", ".10x", ".autoresearch", "-m", "b")
    assert clash.returncode == 1 and clash.stdout.count("CONFLICT") == 3
    assert (b / new).read_text() == "from b\n" and (b / f"{new}.theirs").read_text() == "from a\n"
    assert (b / shot).read_bytes() == b"b" and (b / f"{shot}.theirs").read_bytes() == b"a"
    assert (b / old).read_text() == "edited\n" and "deleted" in (b / f"{old}.theirs").read_text()
    assert notes(b, "push", ".10x", ".autoresearch", "-m", "b").returncode == 1 and git(remote, "rev-parse", "evidence") == tip
    for name in (new, shot, old):
        (b / f"{name}.theirs").unlink()
    assert notes(b, "push", ".10x", ".autoresearch", "-m", "b").returncode == 0
    assert git(remote, "show", f"evidence:{new}") == "from b" and git(remote, "show", f"evidence:{old}") == "edited"


def test_a_removed_copy_is_fetched_again_and_never_published_as_a_deletion(shared):
    remote, a, _ = shared
    assert notes(a, "pull", ".10x", ".autoresearch").returncode == 0
    tip = git(remote, "rev-parse", "evidence")
    shutil.rmtree(a / ".10x")
    assert notes(a, "status").stdout == ""
    assert "Nothing to publish" in notes(a, "push", "-m", "gone").stdout
    assert (a / ".10x/wiki/now.md").is_file() and git(remote, "rev-parse", "evidence") == tip


def test_a_copy_of_unknown_age_is_not_overwritten(shared):
    _, a, _ = shared
    (a / ".10x").mkdir()
    (a / ".10x/old.md").write_text("somebody's edit\n")
    result = notes(a, "pull")
    assert result.returncode == 1 and "aside" in result.stderr
    assert (a / ".10x/old.md").read_text() == "somebody's edit\n"


@pytest.mark.parametrize("name,content,why", [
    (".10x/shot.png", b"png", "publish.py"),
    (".10x/.env", b"TOKEN=x", "looks like a secret"),
    (".10x/log.md", b"see https://claude.ai/code/session_" + b"0123456789abc", "session link"),
    # Put together here, so that no scanner takes this file for the leak.
    (".10x/log.md", b"ok\n$ GH_TOKEN=" + b"ghp_" + b"a1" * 18 + b" gh api user", "line 2 holds what looks like a password, key or token"),
    (".10x/log.md", b"x-" + b"sk-" + b"ant-" + b"b2" * 20, "password, key or token"),
    (".10x/log.md", b"{\"api_key\": \"" + b"c3" * 12 + b"\"}", "password, key or token"),
    (".10x/run.log", b"fine", "publish.py"),
    (".autoresearch/run.log", b"password=" + b"d4" * 12, "line 1 holds what looks like a password, key or token"),
    (".10x/log.md", b"-----BEGIN " + b"OPENSSH PRIVATE KEY-----", "password, key or token"),
])
def test_notes_that_must_not_be_public_are_refused(shared, name, content, why):
    remote, a, _ = shared
    tip, folder = git(remote, "rev-parse", "evidence"), name.split("/")[0]
    assert notes(a, "pull", folder).returncode == 0
    (a / name).write_bytes(content)
    result = notes(a, "push", folder, "-m", "x")
    assert result.returncode == 1 and why in result.stderr
    assert content.split()[-1].decode(errors="replace") not in result.stderr or name.endswith((".png", ".env", ".10x/run.log"))
    assert git(remote, "rev-parse", "evidence") == tip


def test_ordinary_notes_are_not_taken_for_secrets(shared):
    """Names such as risk-model-…, commit ids and hashes fill these notes."""
    remote, a, _ = shared
    assert notes(a, "pull").returncode == 0
    (a / ".10x/log.md").write_text("`shots/run-214-telematics-risk-model-1280-dark-focus-p30.png` sha256 " + "ab12" * 16
                                   + "\nThe token budget: 120000. Set GH_TOKEN=<your token>, or token = os.environ\n")
    assert notes(a, "push", "-m", "x").returncode == 0
    assert "risk-model" in git(remote, "show", "evidence:.10x/log.md")


def test_a_branch_that_still_tracks_the_notes_is_left_alone(shared):
    _, a, _ = shared
    (a / ".10x").mkdir()
    (a / ".10x/old.md").write_text("tracked\n")
    git(a, "add", "-f", ".10x/old.md")
    result = notes(a, "pull")
    assert result.returncode == 1 and "Merge main first" in result.stderr
    assert (a / ".10x/old.md").read_text() == "tracked\n"


def test_evidence_is_listed_read_and_replaced_without_fetching_the_branch(shared):
    """A cloud session's clone holds one commit of main. The branch it needs is over a gigabyte."""
    remote, a, b = shared
    before = git(remote, "rev-parse", "evidence")
    assert notes(a, "list").stdout.split() == [".10x/", ".autoresearch/", "reviews/"]
    assert notes(a, "list", "reviews/task").stdout.split() == ["reviews/task/proof.txt"]
    assert notes(a, "list", "reviews/none").returncode == notes(a, "get", "reviews/none").returncode == 1
    assert notes(a, "get", "reviews/task").returncode == 0
    copy = a / ".10x/evidence/reviews/task"
    assert (copy / "proof.txt").read_text() == "proof\n"
    assert notes(a, "status").stdout == "", "a download is not an edit of the notes"
    assert "use pull" in notes(a, "get", ".10x/wiki").stderr
    # Update that evidence and add to it, from the same clone.
    (copy / "proof.txt").unlink()
    (copy / "better.png").write_bytes(b"png")
    result = run(PUBLISH, copy, "--push", cwd=a)
    assert result.returncode == 0, result.stderr
    assert git(remote, "rev-parse", "evidence~1") == before
    assert git(remote, "diff", "--name-status", "--no-renames", "evidence~1", "evidence").split("\n") == [
        "A\treviews/task/better.png", "D\treviews/task/proof.txt"]
    assert git(remote, "log", "-1", "--format=%an", "evidence") == "A"
    assert git(a, "branch", "--all", "--list", "*evidence") == ""
    assert "already published" in run(PUBLISH, copy, "--push", cwd=a).stdout
    assert notes(b, "pull").returncode == 0 and (b / ".10x/wiki/now.md").is_file()


def test_a_download_of_evidence_is_never_mixed_with_an_older_or_edited_one(shared):
    remote, a, b = shared
    for checkout in (a, b):
        assert notes(checkout, "get", "reviews/task").returncode == 0
    copy, theirs = b / ".10x/evidence/reviews/task", a / ".10x/evidence/reviews/task"
    assert notes(b, "get", "reviews/task").returncode == 0, "the same files again are no problem"
    (theirs / "proof.txt").unlink()
    (theirs / "better.png").write_bytes(b"png")
    assert run(PUBLISH, theirs, "--push", cwd=a).returncode == 0
    refused = notes(b, "get", "reviews/task")
    assert refused.returncode == 1 and "proof.txt" in refused.stdout and [p.name for p in copy.iterdir()] == ["proof.txt"]
    shutil.rmtree(copy)
    assert notes(b, "get", "reviews/task").returncode == 0 and [p.name for p in copy.iterdir()] == ["better.png"]
    (copy / "better.png").write_bytes(b"mine")
    assert notes(b, "get", "reviews/task").returncode == 1 and (copy / "better.png").read_bytes() == b"mine"
    # A file of yours where the branch has a folder.
    shutil.rmtree(copy)
    copy.write_text("mine")
    for path in ("reviews/task", "reviews/task/better.png"):
        assert notes(b, "get", path).returncode == 1 and copy.read_text() == "mine"


def test_a_folder_that_became_a_file_never_erases_an_edit_inside_it(shared):
    """And the other way round. Where nothing was edited, the change simply arrives."""
    remote, a, b = shared
    topic, page = ".10x/topic", ".10x/topic/a.md"
    assert notes(a, "pull").returncode == 0
    (a / topic).mkdir()
    (a / page).write_text("one\n")
    assert notes(a, "push", "-m", "folder").returncode == notes(b, "pull").returncode == 0
    shutil.rmtree(a / topic)
    (a / topic).write_text("a file now\n")
    assert notes(a, "push", "-m", "file").returncode == 0 and git(remote, "show", f"evidence:{topic}") == "a file now"
    (b / page).write_text("edited\n")
    for command in (["pull"], ["pull"], ["push", "-m", "b"]):  # it stays refused, not only the first time
        refused = notes(b, *command)
        assert refused.returncode == 1 and "Nothing was changed" in refused.stderr
        assert (b / page).read_text() == "edited\n"
    (b / page).write_text("one\n")
    assert notes(b, "pull").returncode == 0 and (b / topic).read_text() == "a file now\n"
    (a / topic).unlink()
    (a / topic).mkdir()
    (a / page).write_text("two\n")
    (b / topic).write_text("edited\n")
    assert notes(a, "push", "-m", "folder again").returncode == 0
    assert "Nothing was changed" in notes(b, "pull").stderr and (b / topic).read_text() == "edited\n"


def test_publishing_uses_the_push_address_of_the_remote(shared):
    """Many clones read over HTTPS and write over SSH. Here only the push address accepts anything."""
    remote, a, _ = shared
    readable = remote.parent / "readable.git"
    git(remote.parent, "clone", "-q", "--bare", str(remote), str(readable))
    git(readable, "config", "uploadpack.allowFilter", "true")
    git(a, "remote", "set-url", "origin", readable.as_uri())
    git(a, "remote", "set-url", "--push", "origin", remote.as_uri())
    before = git(readable, "rev-parse", "evidence")
    assert notes(a, "pull").returncode == 0
    (a / ".10x/new.md").write_text("new\n")
    assert notes(a, "push", "-m", "x").returncode == 0
    assert git(remote, "show", "evidence:.10x/new.md") == "new" and git(readable, "rev-parse", "evidence") == before


def test_a_failure_never_shows_the_login_in_the_address_of_the_remote(shared):
    """The session hook prints what this script says, and the address may hold a token."""
    _, a, _ = shared
    git(a, "remote", "set-url", "origin", "nosuch://somebody:dummy-p@ss@example.invalid/x.git")  # git has no such transport, so it fails at once
    result = notes(a, "pull")
    assert result.returncode == 1 and "example.invalid" in result.stderr
    assert "somebody" not in result.stderr and "ss@" not in result.stderr and "dummy" not in result.stderr
