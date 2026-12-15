# Degree completed: wording and graduate research (15 December 2026)

Owner request: the M.S. is finished, so the site must stop saying "candidate" and "expected", name the degree
exactly, say plainly what it is, and present the graduate research at UW–Madison with its evidence.

## The wording, used the same way everywhere

- Title: **Master of Science in Psychology: Data Science in Human Behavior**, UW–Madison, December 2026.
  Compact places (kickers, the degree line, page descriptions) use "M.S. in Psychology: Data Science in Human
  Behavior".
- What it is: a psychology degree with a heavy concentration in data science; roughly 95% of the coursework is
  data science and data engineering; it was the owner's formal data science training, building on a B.S. in
  Psychology.
- Changed: home ("Now"), About (opening, description, education), Research (kicker, opening, description),
  Résumé (description, summary, education), Digital-Mailroom (dates, capstone tense, results wording), its
  appendix, and `README.md`.

## Graduate research section

`research.qmd` now shows the three public studies as cards with their cover drawing, the course or partner and
term, and an "Evidence" line whose numbers are copied from the case study each card links to: Digital-Mailroom
($0.83 against $5.02; 99.8% against 98.3%), Psychometric Digital Twin (5.02 against 4.49 points; 241
respondents) and MapReduce-Reloaded (23 features, 3.7×). The AI Terrarium entry and the scholarship are unchanged.
`styles.css` gains one rule so a link inside a card's text can be followed (`.card p a`).

## Checks on the final tree

- `scripts/hillclimb/hc.sh checks`: 481 passed, 2,220 subtests, "All checks passed."
- `node scripts/hillclimb/excellence.cjs --skip engines`: `excellence_gaps=6`, the same six as before.
- `.venv/bin/python scripts/hillclimb/kpi.py`: `experience_gaps=5`, `pages_over_budget=0`.
- A first draft made the printed résumé three pages (`test_no_script_and_print_from_dark` failed) and one résumé
  line 83 characters wide; the résumé lines were shortened until both passed.
- Tests changed on purpose: `tests/python/test_resume_content.py` now pins "UW–Madison (Dec 2026)", the degree
  line without "Candidate", and "heavy data science concentration".
- Screenshots in `shots/`: Research at 1280 light and dark and 375 light and dark; About at 1280 light and 375
  dark; home at 1280 light and dark and 375 light; Résumé at 1280 light.

## Not checked, and for the owner to confirm

- The final GPA (3.85 is kept), and the conferral date beyond "December 2026".
- Whether the capstone's own results may now be published. The page says they are not published here.
- The Recreation & Wellbeing job still reads "Jun 2026 – Present".
- Firefox and WebKit were not run on these pages beyond the suite's targeted cases; no screen reader or real phone.
