#!/usr/bin/env python3
"""Query and check the agent wiki in .10x/wiki/ as a knowledge graph.

The wiki lives on the evidence branch: python3 scripts/evidence/notes.py pull fetches it, and
python3 scripts/evidence/notes.py push -m "<what changed>" publishes edits.

The wiki is a set of short Markdown pages with front matter (title, summary, tags, updated).
Nodes are pages, the repository files they link to, the pull requests and issues they cite
(#123) and their tags. Edges are the links between them. Nothing is generated into the tree
except the overview diagram in index.md, so the graph never goes stale on its own.

    python3 scripts/wiki/kg.py brief                 # every page in one screen: start here
    python3 scripts/wiki/kg.py find "page budget"    # pages that mention a term, with the lines
    python3 scripts/wiki/kg.py show workflow         # one page, plus what links in and out
    python3 scripts/wiki/kg.py neighbors '#207'      # what touches a PR, issue, file, tag or page
    python3 scripts/wiki/kg.py path emergence metrics
    python3 scripts/wiki/kg.py json                  # the whole graph, for tools
    python3 scripts/wiki/kg.py check                 # links, front matter, orphans, size, diagram
    python3 scripts/wiki/kg.py mermaid --write       # refresh the overview diagram in index.md
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import deque
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WIKI = ROOT / ".10x" / "wiki"
REQUIRED = ("title", "summary", "tags", "updated")
MAX_LINES = 120
LINK = re.compile(r"(?<!!)\[([^\]]*)\]\(([^)\s]+)\)")
TICKET = re.compile(r"(?<![\w/&#])#(\d{2,4})\b")
TICK = re.compile(r"`([^`\s]+)`")
START, END = "<!-- graph:start -->", "<!-- graph:end -->"


class Page:
    def __init__(self, path: Path):
        self.path = path
        self.slug = path.relative_to(WIKI).with_suffix("").as_posix()
        text = path.read_text(encoding="utf-8")
        self.meta: dict[str, object] = {}
        self.body = text
        if text.startswith("---\n"):
            head, _, self.body = text[4:].partition("\n---\n")
            for line in head.splitlines():
                key, sep, value = line.partition(":")
                if not sep:
                    continue
                value = value.strip()
                if value.startswith("[") and value.endswith("]"):
                    self.meta[key.strip()] = [v.strip() for v in value[1:-1].split(",") if v.strip()]
                else:
                    self.meta[key.strip()] = value.strip('"')
        # The generated overview diagram does not count toward a page's length.
        self.lines = re.sub(re.escape(START) + ".*?" + re.escape(END), "", text, flags=re.S).count("\n") + 1

    @property
    def title(self) -> str:
        return str(self.meta.get("title", self.slug))

    @property
    def summary(self) -> str:
        return str(self.meta.get("summary", ""))

    @property
    def tags(self) -> list[str]:
        tags = self.meta.get("tags", [])
        return tags if isinstance(tags, list) else [str(tags)]


def load(wiki: Path = WIKI) -> list[Page]:
    global WIKI
    WIKI = wiki
    return sorted((Page(p) for p in wiki.rglob("*.md")), key=lambda p: (p.slug != "index", p.slug))


def shown(path: Path) -> str:
    return path.relative_to(ROOT).as_posix() if ROOT in path.parents else str(path)


def code_free(body: str) -> str:
    return re.sub(r"```.*?```", "", body, flags=re.S)


def graph(pages: list[Page]) -> tuple[dict[str, dict], list[tuple[str, str, str]], list[str]]:
    """Return nodes, edges (source, target, kind) and broken-link problems."""
    nodes: dict[str, dict] = {}
    edges: set[tuple[str, str, str]] = set()
    problems: list[str] = []
    by_path = {p.path.resolve(): p for p in pages}
    for page in pages:
        nodes[f"page:{page.slug}"] = {"kind": "page", "title": page.title, "summary": page.summary,
                                      "tags": page.tags, "path": shown(page.path)}
    for page in pages:
        me = f"page:{page.slug}"
        body = code_free(page.body)
        for _, target in LINK.findall(body):
            if re.match(r"[a-z]+:", target) or target.startswith("#"):
                continue
            file = (page.path.parent / target.split("#")[0]).resolve()
            if file in by_path:
                edges.add((me, f"page:{by_path[file].slug}", "links"))
            elif file.exists() and ROOT in file.parents:
                rel = file.relative_to(ROOT).as_posix()
                nodes.setdefault(f"file:{rel}", {"kind": "file", "path": rel})
                edges.add((me, f"file:{rel}", "cites"))
            else:
                problems.append(f"{page.slug}: broken link {target}")
        for number in set(TICKET.findall(body)):
            nodes.setdefault(f"#{number}", {"kind": "ticket", "url": f"https://github.com/Exios66/resume/issues/{number}"})
            edges.add((me, f"#{number}", "mentions"))
        for tick in set(TICK.findall(body)):
            rel = tick.rstrip("/.,:;")
            if "/" in rel and not rel.startswith(("http", "-", "$")) and (ROOT / rel).exists():
                nodes.setdefault(f"file:{rel}", {"kind": "file", "path": rel})
                edges.add((me, f"file:{rel}", "cites"))
        for tag in page.tags:
            nodes.setdefault(f"tag:{tag}", {"kind": "tag"})
            edges.add((me, f"tag:{tag}", "tagged"))
    return nodes, sorted(edges), problems


def resolve(term: str, nodes: dict[str, dict]) -> str:
    if term in nodes:
        return term
    if f"page:{term}" in nodes:
        return f"page:{term}"
    hits = [n for n in nodes if n.startswith("page:") and n.endswith("/" + term)]
    if len(hits) == 1:
        return hits[0]
    for prefix in ("file:", "tag:", "#"):
        if prefix + term.lstrip("#") in nodes:
            return prefix + term.lstrip("#")
    hits = [n for n in nodes if term.lower() in n.lower()]
    if len(hits) == 1:
        return hits[0]
    sys.exit(f"No single node matches {term!r}" + (f"; candidates: {', '.join(hits[:12])}" if hits else ""))


def mermaid(pages: list[Page], edges: list[tuple[str, str, str]]) -> str:
    ids = {p.slug: f"n{i}" for i, p in enumerate(pages)}
    lines = ["```mermaid", "graph LR"]
    for page in pages:
        lines.append(f'  {ids[page.slug]}["{page.title}"]')
    for source, target, kind in edges:
        if kind == "links" and source != "page:index":
            lines.append(f"  {ids[source[5:]]} --> {ids[target[5:]]}")
    lines.append("```")
    return "\n".join(lines)


def check(pages: list[Page]) -> list[str]:
    nodes, edges, problems = graph(pages)
    slugs = {p.slug for p in pages}
    if "index" not in slugs:
        return ["index.md is missing"]
    for page in pages:
        missing = [k for k in REQUIRED if not page.meta.get(k)]
        if missing:
            problems.append(f"{page.slug}: front matter lacks {', '.join(missing)}")
        if page.lines > MAX_LINES:
            problems.append(f"{page.slug}: {page.lines} lines; keep pages under {MAX_LINES} and split by topic")
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(page.meta.get("updated", ""))):
            problems.append(f"{page.slug}: updated must be YYYY-MM-DD")
    seen, queue = {"page:index"}, deque(["page:index"])
    while queue:
        node = queue.popleft()
        for source, target, kind in edges:
            if source == node and kind == "links" and target not in seen:
                seen.add(target)
                queue.append(target)
    for page in pages:
        if f"page:{page.slug}" not in seen:
            problems.append(f"{page.slug}: not reachable from index.md")
    index = next(p for p in pages if p.slug == "index").path.read_text(encoding="utf-8")
    if START in index and END in index:
        current = index.split(START)[1].split(END)[0].strip()
        if current != mermaid(pages, edges):
            problems.append("index.md: overview diagram is stale; run python3 scripts/wiki/kg.py mermaid --write")
    else:
        problems.append(f"index.md: needs the {START} … {END} block")
    return problems


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("command", choices=["brief", "find", "show", "neighbors", "path", "json", "check", "mermaid"])
    parser.add_argument("terms", nargs="*")
    parser.add_argument("--write", action="store_true", help="mermaid: write the diagram into index.md")
    parser.add_argument("--wiki", type=Path, default=WIKI, help=argparse.SUPPRESS)
    args = parser.parse_args(argv)
    pages = load(args.wiki)
    if not pages:
        sys.exit(f"No wiki in {shown(WIKI)}. It lives on the evidence branch: run python3 scripts/evidence/notes.py pull")
    nodes, edges, _ = graph(pages)

    if args.command == "brief":
        print(f"Agent wiki: {len(pages)} pages in {WIKI.relative_to(ROOT) if ROOT in WIKI.parents else WIKI}. "
              "Open a page with `kg.py show <name>`.\n")
        for page in pages:
            print(f"- {page.slug}: {page.title}. {page.summary} [{', '.join(page.tags)}; {page.meta.get('updated', '?')}]")
    elif args.command == "find":
        term = " ".join(args.terms).lower()
        if not term:
            sys.exit("find needs a term")
        ranked = []
        for page in pages:
            hits = [line.strip() for line in page.body.splitlines() if term in line.lower()]
            head = term in (page.title + " " + page.summary + " " + " ".join(page.tags)).lower()
            if hits or head:
                ranked.append((-(len(hits) + 5 * head), page, hits))
        for _, page, hits in sorted(ranked, key=lambda r: r[0]):
            print(f"{page.slug}: {page.title}")
            for line in hits[:4]:
                print(f"    {line[:200]}")
        if not ranked:
            print(f"No page mentions {term!r}. Try `grep -rn {term!r} .10x`.")
    elif args.command == "show":
        node = resolve(args.terms[0] if args.terms else "index", nodes)
        if not node.startswith("page:"):
            sys.exit(f"{node} is not a page; use neighbors")
        page = next(p for p in pages if f"page:{p.slug}" == node)
        print(page.path.read_text(encoding="utf-8"))
        incoming = sorted(s[5:] for s, t, k in edges if t == node and k == "links")
        print(f"\n— linked from: {', '.join(incoming) or 'nothing'}")
    elif args.command == "neighbors":
        node = resolve(args.terms[0], nodes)
        print(f"{node}: {json.dumps(nodes[node], ensure_ascii=False)}")
        for source, target, kind in edges:
            if source == node:
                print(f"  → {kind} {target}")
            elif target == node:
                print(f"  ← {kind} {source}")
    elif args.command == "path":
        if len(args.terms) != 2:
            sys.exit("path needs two nodes")
        start, goal = (resolve(t, nodes) for t in args.terms)
        adjacent: dict[str, set[str]] = {}
        for source, target, _ in edges:
            adjacent.setdefault(source, set()).add(target)
            adjacent.setdefault(target, set()).add(source)
        previous, queue = {start: None}, deque([start])
        while queue and goal not in previous:
            node = queue.popleft()
            for nxt in sorted(adjacent.get(node, ())):
                if nxt not in previous:
                    previous[nxt] = node
                    queue.append(nxt)
        if goal not in previous:
            print("No path.")
            return 1
        route, node = [], goal
        while node:
            route.append(node)
            node = previous[node]
        print(" → ".join(reversed(route)))
    elif args.command == "json":
        print(json.dumps({"nodes": nodes, "edges": [{"source": s, "target": t, "kind": k} for s, t, k in edges]},
                         indent=1, ensure_ascii=False))
    elif args.command == "check":
        problems = check(pages)
        for problem in problems:
            print(f"FAIL {problem}")
        print(f"{len(pages)} pages, {len(nodes)} nodes, {len(edges)} edges: "
              + ("ok" if not problems else f"{len(problems)} problems"))
        return 1 if problems else 0
    elif args.command == "mermaid":
        diagram = mermaid(pages, edges)
        if not args.write:
            print(diagram)
            return 0
        index = WIKI / "index.md"
        text = index.read_text(encoding="utf-8")
        before, _, rest = text.partition(START)
        _, _, after = rest.partition(END)
        index.write_text(f"{before}{START}\n{diagram}\n{END}{after}", encoding="utf-8")
        print("index.md overview updated.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
