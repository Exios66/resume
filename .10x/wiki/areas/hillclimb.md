---
title: Hill-climb
summary: The measured polish loop (one change, measure, keep or revert), its segments, commands and ledger.
tags: [area, process, metrics]
updated: 2026-12-29
---

# Hill-climb

For polish, sweeps and audits. The procedure is the
[portfolio-hillclimb skill](../../../.claude/skills/portfolio-hillclimb/SKILL.md); the
`portfolio-hillclimber` agent in `.claude/agents/` runs batches of it. Routine fixes and features
do not need a ledger entry.

## The loop

1. `hc.sh restore`, `hc.sh status`, then `hc.sh next` to pick an area.
2. Make one small change.
3. `hc.sh experiment` (render, audit, KPI, excellence; about 4.5 minutes for the full benchmark).
4. Screenshots with `hc.sh shot`; proof with `hc.sh verify` or `hc.sh compare`.
5. `hc.sh checks` (the gate, stamped against the exact commit).
6. Keep (`hc.sh log keep`) or revert (`hc.sh discard`). Every run is logged in `autoresearch.jsonl`.

The audit (`autoresearch.audit.cjs`) and checks are fixed within a segment; never change them to
rescue a result. Segments start with `hc.sh segment` and a baseline; segment 27 scores
`excellence_gaps` with gates `polish_defects=0` and `experience_gaps` ≤ 5 ([Quality bars](../quality-bars.md)).

## Commands worth knowing

| Command | Use |
| --- | --- |
| `hc.sh doctor` | tools present |
| `hc.sh quick` | fast inner loop (Lua, Node, Python without the browser suite), about 15 s |
| `hc.sh findings` | scored polish findings |
| `hc.sh probe` | unscored discovery probes (focus, touch, layout shift, measure, contrast…) |
| `hc.sh next` | ranks areas by ledger outcomes, probes, weight and backlog tags (Thompson sampling) |
| `hc.sh verify` / `compare` | proof in real engines, device profiles, a real Chrome or phone over CDP |
| `hc.sh evidence` / `verify-evidence` | write and re-check hashed proof records |

All of them are described in the [command map](../../../scripts/hillclimb/README.md).

## Where things live

- Ledger and notes: `autoresearch.jsonl`, `autoresearch.ideas.md`; snapshots in `.autoresearch/`
  (records, evidence, screenshots; `hc.sh log keep` archives a kept run's shots there). It is a gitignored copy of the
  folder on the `evidence` branch: `hc.sh restore` fetches it, `hc.sh snapshot` fills it, `notes.py push .autoresearch` publishes it.
- Local scratch: `.hillclimb-shots/`, `.hillclimb-evidence/` (gitignored).
- Metrics and adaptive-priority rules: [metrics.md](../../metrics.md), "Adaptive priorities".

## State of the loop (18 December 2026)

Runs up to 228. Segment 27 took `excellence_gaps` from 134 to 6; it reads 7 on `main` today. What is
left needs the owner (titles, a résumé bullet) or a bar fix at the next segment boundary (nested
list items counted as one block in the measure bar on MapReduce). Stretch bars proposed for the next
segment: LCP ≤ 1.8 s, first load ≤ 100 KB.
