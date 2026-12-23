"""The agent wiki stays linked and small, and review evidence stays off source branches.

The wiki in .10x/wiki/ is checked as a graph by scripts/wiki/kg.py. Evidence is published to the
orphan `evidence` branch by scripts/evidence/publish.py; nothing binary goes under .10x/ again.
"""
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
KG = ROOT / "scripts" / "wiki" / "kg.py"
PUBLISH = ROOT / "scripts" / "evidence" / "publish.py"
BINARY = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".mp4", ".webm", ".mov", ".log", ".zip", ".pdf"}


def run(*args, cwd=ROOT):
    return subprocess.run([sys.executable, *map(str, args)], cwd=cwd, capture_output=True, text=True, encoding="utf-8")


def page(path: Path, title: str, body: str, **meta):
    path.parent.mkdir(parents=True, exist_ok=True)
    fields = {"title": title, "summary": f"About {title}.", "tags": "[t]", "updated": "2026-12-18", **meta}
    head = "\n".join(f"{k}: {v}" for k, v in fields.items() if v is not None)
    path.write_text(f"---\n{head}\n---\n\n{body}\n", encoding="utf-8")


def test_the_wiki_passes_its_graph_check():
    result = run(KG, "check")
    assert result.returncode == 0, result.stdout + result.stderr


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


def test_no_binary_evidence_is_committed_under_10x():
    files = subprocess.run(["git", "ls-files", ".10x"], cwd=ROOT, capture_output=True, text=True, encoding="utf-8").stdout.split()
    binary = [f for f in files if Path(f).suffix.lower() in BINARY]
    assert not binary, (f"{len(binary)} evidence files under .10x/ (first: {binary[:3]}). Publish them with "
                        "scripts/evidence/publish.py; see .10x/wiki/evidence.md")


def git(cwd, *args):
    return subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True, check=True, encoding="utf-8").stdout.strip()


@pytest.fixture
def repo(tmp_path):
    git(tmp_path, "init", "-q", "-b", "main")
    git(tmp_path, "config", "user.email", "test@example.invalid")
    git(tmp_path, "config", "user.name", "Test")
    (tmp_path / "site.txt").write_text("site\n", encoding="utf-8")
    git(tmp_path, "add", "site.txt")
    git(tmp_path, "commit", "-q", "-m", "site")
    return tmp_path


def test_publish_commits_to_the_evidence_branch_without_touching_the_checkout(repo):
    shots = repo / ".10x" / "evidence" / "task"
    shots.mkdir(parents=True)
    (shots / "a.png").write_bytes(b"png")
    (shots / "README.md").write_text("proof\n", encoding="utf-8")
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
    (repo / "docs" / "index.html").write_text("<p>", encoding="utf-8")
    assert "published site" in run(PUBLISH, repo / "docs", cwd=repo).stderr
    leak = repo / "leak"
    leak.mkdir()
    (leak / ".env").write_text("TOKEN=x", encoding="utf-8")
    assert "looks like a secret" in run(PUBLISH, leak, cwd=repo).stderr
    # A harmless name that links to a secret must not publish the secret's contents.
    (repo / "key.pem").write_text("PRIVATE", encoding="utf-8")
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
        (repo / name / "a.txt").write_text(name, encoding="utf-8")
    assert run(PUBLISH, repo / "pushed", "--push", cwd=repo).returncode == 0
    assert run(PUBLISH, repo / "local", cwd=repo).returncode == 0
    # The remote-tracking tip is now behind local evidence; the next publish must build on local.
    assert run(PUBLISH, repo / "later", cwd=repo).returncode == 0
    assert git(repo, "ls-tree", "--name-only", "evidence", "reviews/").split() == [
        "reviews/later", "reviews/local", "reviews/pushed"]
