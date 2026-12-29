---
title: Accessibility and motion
summary: Reduced motion, forced colours, print, browser translation, contrast and targets, and the tests that hold them.
tags: [area, accessibility]
updated: 2026-12-27
---

# Accessibility and motion

## Motion

- Shared `--motion-*` tokens. Motion: chart draw-in, theme cross-fade, cross-document view
  transitions (titles named in CSS, no head script), stat count-up, cover motif life, the Studies in
  Emergence drawing and the Owlcot scenes.
- Everything stops under reduced motion, forced colours and print; a preference change after load
  stops motion too. The count-up never leaves a zero, and the page still appears if `site.js` never runs.
- The motion-matrix browser test covers 15 cases plus a control.

## Forced colours

Transitions and animations stop; system colours (Canvas, CanvasText, ButtonText, LinkText) replace
tokens; a chosen state keeps a visible mark (an underline where a box shadow vanished).

## Print

Interactive parts hide; stills replace canvases; ink is dark on white.

## Translation

One English source that browser translators can translate in place. post-render marks code, charts
and diagrams `translate="no"`, wraps project and owner names (`PROTECTED_NAMES`), and moves hint
and button text out of CSS `content:`. The stylesheet handles longer German, spaceless Chinese and
right-to-left Arabic. Checks: `-k translated_pages` (four pages, three engines) and
`node scripts/hillclimb/translation-sweep.cjs` (every page; simulated, not the real translators).

## Phone navigation

Through 720 px the header scrolls with the page. Keep the two rows of links separate. Negative margins
can make 44 px targets overlap even when their labels look clear. At larger text sizes, allow another row
so the home link still contains the name. Run `-k "phone_header or home_navigation_and_reading_space"`
to check the layout. At 200% text, Chromium, Firefox and WebKit check for overlapping links, title
overflow and horizontal page overflow at 320 and 390 px.

## The sticky header

From 721 px the header stays at the top, so `html` has `scroll-padding-top: 80px`: nothing scrolled to, by a jump link
or by Shift+Tab, may stop under it (WCAG 2.4.11). A `scroll-margin-top` on that width only adds to it. The header's own
controls take the 80 px back, or reaching one from halfway down a page would scroll it. Test:
`-k under_the_header` (three pages, three engines). axe and the audit do not measure this.

## Bars

AAA contrast, 44 px phone targets, 14 px phone text, 45–80 character measure: see
[Quality bars](../quality-bars.md). axe runs in the browser suite.

## Not covered

No real phones or tablets, no screen reader pass, no physical international keyboard (AltGr is
simulated), no Windows High Contrast. Say so in every pull request that touches these areas.
