# Bold redesign: one result as the hero, no paper on a desk

Date: 2026-11-29. Owner brief: "bold, innovative, sexy UI, clean, professional, appealing, with taste and
aesthetic flair." This builds on the 2026-11-10 experience design; it does not replace its tracks.

## Subject, audience, job

- Subject: an ML engineer whose thesis is *systems that know when they are unsure*.
- Audience: hiring managers, ML and data leads, research supervisors.
- Job: show rigour inside ten seconds, then send the reader to a project.

## The one bold thing

The home hero shows a real result instead of decoration: a unit chart of the Mailroom-ML routing gate on its
323-document test split, from the historical M9b run (the caption says so; M9c routes differently). 240 dots are filled (fast path, no wrong document type), 83 are hollow (sent to the
LLM), and a magenta staircase marks the gate between them. The counts come from
`projects/mailroom-ml/report.qmd` (Routing and selective risk). The caption carries the report's caveat that
the 0.97 cutoff was tuned on the same split. It draws once on load (filled rows, then the gate, then the
hollow rows) and is static under reduced motion, in print and in forced colours. Everything else stays quiet.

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
- Home hero: name, role, lede and actions on the left; the gate chart on the right. On phones the chart
  follows the actions. Everything is left-aligned.
- Featured projects: the capstone gets one wide card (cover beside the text), the other three share a row.
- Explore: a typographic index (serif titles on hairlines), not four boxes.

## Principles

1. Magenta marks the point where a system decides: the gate, the focal node of each cover, the logo mark,
   reading progress. It is never text and never the only carrier of meaning.
2. Serif speaks, sans works.
3. Structure comes from alignment, scale and hairlines, not boxes inside boxes.
4. Every picture is a real result or a drawing of a real system.
5. One orchestrated motion moment; everything else is response to the reader.

## Rejected defaults

- A big-number stat band in the hero (the default treatment); replaced by the unit chart.
- A diamond before every heading and a gradient bar over a paper card: decoration with no information.
- Hover sheens, pointer glows and gradient borders on every card: SaaS-kit tells.
