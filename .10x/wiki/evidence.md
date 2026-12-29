---
title: Evidence
summary: Screenshots, recordings and verify records go to the evidence branch, never to main; how to publish and find them.
tags: [process, evidence]
updated: 2026-12-18
---

# Evidence

Until 18 December 2026 every pull request committed its proof under `.10x/reviews/<task>/`:
510 files and 104 MB of screenshots on `main` by then. That folder now lives on the orphan
`evidence` branch, byte for byte (its `reviews/` tree hash equals the old `.10x/reviews/` tree,
`57f86d0f`). `main` keeps only the site, its tooling and this wiki. A test fails if images, video
or logs are committed under `.10x/` again.

## Capture and publish

```sh
mkdir -p .10x/evidence/my-task                 # gitignored scratch folder
SHOT_OUT=.10x/evidence/my-task scripts/hillclimb/hc.sh shot index.html 375 light home-375-light
python3 scripts/evidence/publish.py .10x/evidence/my-task --push
```

[publish.py](../../scripts/evidence/publish.py) commits the folder to `evidence` under
`reviews/my-task/` with a temporary index (your branch, index and files are untouched), pushes it,
and prints permalinks pinned to that commit. Paste those into the pull request. Publishing the same
folder again replaces it. It refuses `docs/`, files over 50 MB and names that look like secrets;
still read every file first, because the branch is public with the repository. Dragging images
into the pull request also works for one-off shots.

Keep a short `README.md` in the folder: what it proves, the commit it was taken on, commands and
results, what was not checked. Then add one line to [Reviews](reviews.md).

## Find old evidence

```sh
git fetch origin evidence
git show origin/evidence:reviews/<folder>/README.md
git ls-tree -r --name-only origin/evidence reviews/<folder>
```

Pull request bodies that link `blob/<old commit>/.10x/reviews/...` keep working: those commits
still exist. The archived logs in `.10x/archive/` cite `.10x/reviews/<folder>/`; read that as
`reviews/<folder>/` on `evidence`.

## What is not moved

- Hill-climb keeps archive screenshots and proof records in `.autoresearch/` through `hc.sh log keep`
  and `hc.sh evidence`; `evidence_check.py` reads them there ([Hill-climb](areas/hillclimb.md)).
  About 60 MB; moving it is a separate change to that tooling.
- Reusable checkers moved to `scripts/content/` ([Projects](projects.md)).
- Specs, ADRs and decisions stay in `.10x/specs/`, `.10x/adrs/` and `.10x/decisions/`. The Studies
  in Emergence spec's 22 screenshots moved to `specs/emergence/` on `evidence`; its README links
  them there, and its `check.cjs` now writes new captures to `.10x/evidence/emergence-spec/`.
