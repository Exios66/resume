# Evidence

This orphan branch holds review evidence (screenshots, recordings, logs, verify records) so that
`main` holds only the site and its tooling. It is never merged. Publish with
`python3 scripts/evidence/publish.py <folder> --push` from a checkout of `main`; the condensed
index of what each folder proves is `.10x/wiki/reviews.md` on this branch.

`.10x/` (agent wiki, metrics, specs and decisions) and `.autoresearch/` (the hill-climb snapshot) are
the living notes. Start with `.10x/wiki/index.md`. From a checkout of `main`, `python3 scripts/evidence/notes.py`
fetches and publishes them, and lists or downloads any other folder here without fetching the whole branch.

`reviews/` also holds the evidence that lived in `.10x/reviews/` on `main` until 18 December 2026,
under the same folder names.
