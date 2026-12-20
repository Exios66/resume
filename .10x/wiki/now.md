---
title: Now
summary: The current state of main, open pull requests, live numbers and the next steps. Rewritten, never appended.
tags: [state]
updated: 2026-12-20
---

# Now (20 December 2026)

Trust GitHub over this page for merge state: `gh pr list`, `git log origin/main`. Rewrite this page
when the state changes; move anything that shipped to one line in [History](history.md).

## Main

`main` carries #206, the squash of `staging/studies-in-emergence`: the Owlcot terminal, the
Morningstar Unlimited dawn and boot, the Museum of Emergence (six galleries, aquarium, garden, free
walk), the side-by-side preview (#208), the job-search hill-climb (#177) and the portfolio copy updates.
GitHub Pages deploys `main:/docs` to https://exios66.github.io/resume/; the museum is reached from
Home → Explore → **Open the Owlcot terminal** → log in → **Museum** (or type `museum`). Before it,
`main` was `d6743914` (#218).

## Numbers on main

| Metric | Value | Bar |
| --- | ---: | --- |
| `polish_defects` | 0 | gate, must stay 0 |
| `experience_gaps` | 0 | #205 applied the owner's titles; now a regression guard |
| `excellence_gaps` | 7 | four long titles, three line-measure findings (last measured before #202–#205) |
| `pages_over_budget` | 0 | gate |

See [Quality bars](quality-bars.md) for what each counts.

## Open pull requests

None for the museum. Expansion (new exhibits, environments and plaques) starts only after #206 is
verified live, as its own follow-up branch and PR. Merge order and method: [Workflow](workflow.md).

The project-card accuracy pass (`fix/project-card-claims`) is stacked on #206's branch and lands after it.
Once it lands, the cards on Home, Projects and Research will state what their case studies measured.
`tests/python/test_card_claims.py` checks the figures listed in its `FIGURES` map, each with its surrounding
words, against the Projects card and the case study, requires each Home and Research card to state at least
one of them, and rejects the old vague wording. It does not check figures outside that map. When writing a card,
take numbers and model names from the case study, and say when a result is an upper bound, untested or unpublished.

## Next steps

- Owner decisions: [Owner](owner.md) lists what is waiting (Clarity ID, #71 employment, cover signoff).
- Studies in Emergence: confirm the live Pages build, then the physical iPhone and Android checks in the
  [development plan](../specs/emergence/museum.md); expansion follows as separate PRs. See
  [Studies in Emergence](areas/emergence.md).
- Next hill-climb segment: fix the measure bar for nested lists (MapReduce artefact) at a segment
  boundary ([Hill-climb](areas/hillclimb.md)).
- In-flight branches that still add files under `.10x/reviews/` must publish them with
  [Evidence](evidence.md) instead when they next rebase.
