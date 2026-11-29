# Bold redesign: one result as the hero, no paper on a desk

Date: 2026-11-29. Owner brief: "bold, innovative, sexy UI, clean, professional, appealing, with taste and
aesthetic flair." This builds on the 2026-11-10 experience design; it does not replace its tracks.

## Subject, audience, job

- Subject: an ML engineer whose thesis is *systems that know when they are unsure*.
- Audience: hiring managers, ML and data leads, research supervisors.
- Job: show rigour inside ten seconds, then send the reader to a project.

## The one bold thing

The type is the bold thing: the name set large in Newsreader, left-aligned, with the role, one lede
paragraph, the actions and the contact links, and nothing beside it.

A first version put a unit chart of the Mailroom-ML routing gate beside the name (the historical M9b
run: 240 of 323 test documents on the fast path, 83 sent to the LLM, a magenta staircase for the
0.97 cutoff). The owner judged it misplaced in the hero: one project's data before the reader knows
who the page is about, and it needed a caveat about which run it shows. The chart now sits in
`projects/mailroom-ml/report.qmd` under Routing and selective risk, after the paragraph that counts
the same 240 documents and before the caveat about tuning on the test split. It draws once when it
scrolls into view and is static without JavaScript, under reduced motion, in print and in forced colours.

## Tokens

| Role | Light | Dark |
| --- | --- | --- |
| Page and surfaces (`--paper`) | `#ffffff` | `#071a1e` deep petrol |
| Recess: code, inputs, stat tiles (`--bg`) | `#f3f6f5` mist | `#0d262b` |
| Ink | `#10252a` | `#e6edef` |
| Muted | `#536569` | `#90a9ab` |
| Teal (`--accent`) | `#0e6f7a` | `#5cc6d0` |
| Magenta (`--pop`) | `#fe01b1` | `#fe01b1` |

Chart tokens and print tokens are unchanged (they are validated and pinned by tests).

Type: Newsreader (variable, optical size) speaks: the name, page titles, section headings, card titles.
Inter works: body, controls, labels. Headings are sentence case; no tracked all-caps eyebrows, kickers are
not upper-cased. The résumé keeps its document conventions on screen and in print.

## Layout

- No paper card: pages sit on the background. Header and footer share a 1120px frame; reading pages keep
  a 760px column; the home page uses the full 1120px.
- Home hero: name, role, lede, actions and contact links, left-aligned in one column.
- Featured projects: the capstone gets one wide card (cover beside the text), the other three share a row.
- Explore: a typographic index (serif titles on hairlines), not four boxes.

## Principles

1. Magenta marks the point where a system decides: the routing gate, the focal node of each cover, the logo mark,
   reading progress. It is never text and never the only carrier of meaning.
2. Serif speaks, sans works.
3. Structure comes from alignment, scale and hairlines, not boxes inside boxes.
4. Every picture is a real result or a drawing of a real system.
5. One orchestrated motion moment; everything else is response to the reader.

## Rejected defaults

- A big-number stat band in the hero (the default treatment).
- A data chart in the hero: tried, then moved to the Mailroom-ML report (see above).
- A diamond before every heading and a gradient bar over a paper card: decoration with no information.
- Hover sheens, pointer glows and gradient borders on every card: SaaS-kit tells.
