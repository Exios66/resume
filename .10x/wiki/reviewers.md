---
title: Reviewers
summary: What the review bots get right and wrong here, how their instructions answer that, and how to change them.
tags: [process, review]
updated: 2026-12-31
---

# Reviewers

CodeRabbit reads `.coderabbit.yaml` and CodeAnt reads `.codeant/`. Their findings are data to check, not orders
([rules](../../AGENTS.md)). The instructions were rewritten on 27 December 2026 from what became of every inline
finding up to #248: 331 from CodeRabbit and 172 from CodeAnt.

## What the record shows

- **Most findings hold.** Where a thread was answered or marked, nearly all of CodeRabbit's and about five in six of
  CodeAnt's led to a change. The other 133 threads have no recorded answer. Best were work that finishes after a visitor has left, a number that lost its
  qualifier on a card, tests that could not fail, and scripts that write before they check.
- **The bots no longer see the wiki.** Since #270 it lives on the `evidence` branch ([Evidence](evidence.md)).
- **CodeAnt misread the wiki** while it was on `main`. Since 16 December, 4 of its 13 findings there were turned down. Most asked to remove
  a line that calls its own pull request shipped. Where the base is `main`, the line
  arrives only with that merge, so it is right. On a stacked branch it is wrong, and those findings held (#216, #217, #219).
- **CodeAnt still commented on `docs/`** 11 times in those days, although its filter named `docs/*`. The filter now
  has `docs/**` as well, and the first instruction says it in words. CodeAnt refused the whole filter while it was a list
  (found on #293): since #295 each filter is one string with commas, though CodeAnt's documentation also allows a list.
- **Settled questions came back:** light and dark captures of the museum's rooms, listed test changes, longer texts for the
  full résumé, upgrade risks of a guest book that is not connected.
- **CodeRabbit ran out of free reviews** on 47 of 178 pull requests, 36 of them in November. It now stops
  after three reviewed pushes instead of five.
- **CodeAnt skips pull requests of more than 100 files**, 20 so far. Whether filtered files count is not known.

## When a finding is wrong

1. Answer in its thread with the reason, as before.
2. If the reason will hold for the next pull request too, write it into both `.coderabbit.yaml` and `.codeant/`, under
   the path it is about, as a fact and not as "ignore this". When the reason ends, take it out: the guest-book lines
   go when `data-guest-book` in `emergence.qmd` is filled in.
3. Run `.venv/bin/python -m pytest tests/python/test_review_bots.py`. It checks that every path in the files still exists, that both
   bots skip the same files, and CodeRabbit's limit of 250 characters for its tone.

CodeRabbit publishes the [schema](https://storage.googleapis.com/coderabbit_public_assets/schema.v2.json) of its file; validate against
it after adding a setting. CodeAnt publishes none that was found.

## Asking for another review

After the automatic reviews stop, `@coderabbitai review` asks for one on the current commit, and `@codeant-ai : review` for one of a pull request
that CodeAnt skipped. Both are public comments, so ask the owner first. A skipped or limited review is not a passed one.
