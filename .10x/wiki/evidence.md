---
title: Evidence
summary: Screenshots, recordings and verify records go to the evidence branch, never to main; how to publish and find them.
tags: [process, evidence]
updated: 2026-12-29
---

# Evidence

Until 18 December 2026 every pull request committed its proof under `.10x/reviews/<task>/`:
510 files and 104 MB of screenshots on `main` by then. That folder now lives on the orphan
`evidence` branch, byte for byte (its `reviews/` tree hash equals the old `.10x/reviews/` tree,
`57f86d0f`). Since #270 this wiki, the rest of `.10x/` and `.autoresearch/` live there too, at the same paths, so that
review bots do not read them. `main` keeps only the site and its tooling, and a test fails if either folder is tracked again.

## Read and change these notes

```sh
python3 scripts/evidence/notes.py pull                     # fetch or refresh .10x/; your edits are kept
python3 scripts/wiki/kg.py check                           # after an edit
python3 scripts/evidence/notes.py push -m "What changed"  # one new commit on evidence
```

[notes.py](../../scripts/evidence/notes.py) merges edits made in two places and stops at a clash. `pull .autoresearch`
fetches the hill-climb snapshot (76 MB). The notes describe `main`: publish edits about a pull request after it merges.
Never rebase or force-push `evidence`; pull requests link to its commits.

## Capture and publish

```sh
mkdir -p .10x/evidence/my-task                 # gitignored scratch folder
SHOT_OUT=.10x/evidence/my-task scripts/hillclimb/hc.sh shot index.html 375 light home-375-light
python3 scripts/evidence/publish.py .10x/evidence/my-task --push
```

[publish.py](../../scripts/evidence/publish.py) commits the folder to `evidence` under
`reviews/my-task/` with a temporary index (your branch, index and files are untouched), pushes it,
and prints permalinks pinned to that commit. Paste those into the pull request. Publishing the same
folder again replaces it: `get` it, change it and publish `.10x/evidence/reviews/<folder>`. It refuses `docs/`, files over 50 MB and names that look like secrets;
still read every file first, because the branch is public with the repository. Dragging images
into the pull request also works for one-off shots.

Keep a short `README.md` in the folder: what it proves, the commit it was taken on, commands and
results, what was not checked. Then add one line to [Reviews](reviews.md).

## Find old evidence

```sh
python3 scripts/evidence/notes.py list reviews            # every folder; also: list reviews/<folder>
python3 scripts/evidence/notes.py get reviews/<folder>    # download it into .10x/evidence/reviews/<folder>
```

Pull request bodies that link `blob/<old commit>/.10x/reviews/...` keep working: those commits
still exist. The archived logs in `.10x/archive/` cite `.10x/reviews/<folder>/`; read that as
`reviews/<folder>/` on `evidence`.

## Where the rest is

- Hill-climb keeps archive screenshots and proof records in the local `.autoresearch/` through `hc.sh log keep`
  and `hc.sh snapshot`; `notes.py push .autoresearch` publishes them ([Hill-climb](areas/hillclimb.md)).
- Reusable checkers moved to `scripts/content/` ([Projects](projects.md)).
- Specs, ADRs and decisions stay in `.10x/specs/`, `.10x/adrs/` and `.10x/decisions/`. The Studies
  in Emergence spec's 22 screenshots moved to `specs/emergence/` on `evidence`; its README links
  them there, and its `check.cjs` now writes new captures to `.10x/evidence/emergence-spec/`.
