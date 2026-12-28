# The Hall of Mirrors: plan for the second room upstairs

Status (28 December 2026): the owner likes the look and asked for the rest. Stages 0 to 3 are built in #252, which waits, unmerged,
for the owner's yes. Source: the owner's `psych755-jjb` at `a1126a0`, and
the [case study](../../projects/psychometric-digital-twin.qmd). The report cites the older `100110f` for its AUCs, which this
room does not show. The average misses for steps one to four are the case study's own; the AI's fifth step (5.07) is only in the source.

## What it is for

241 people filled in a questionnaire about how nervous they feel when speaking in a group. An AI was told about each person
and asked to answer as them. The room lets a visitor see how good a likeness that made: hardly better than none. It pairs
with the planetarium, whose point is also a caution.

Goals: understood in one minute without knowing statistics; calm and beautiful; true to the published numbers.
Not goals: a live AI, a game that guesses at real people, a camera, a new study.

## What a visitor meets

1. **The door** at nine o'clock on the gallery, straight across from the planetarium's. The abacus that stands there moves
   into the room, where it belongs with the statistics.
2. **The room**: a long hall in moonlit blue and old silver glass, dark wood and a few candles, with benches. Mirrors along
   both sides repeat it into the dusk. Little brass and no gold blaze, so it is its own place beside the planetarium.
3. **Two tall mirrors at the end**, and before them a jointed wooden figure of the kind artists draw from. It is nobody.
   The left mirror is a simple statistical model (a random forest), the right one the AI (DeepSeek, second prompt version).
   A true mirror would show one figure. These show it double: the further apart the two images, the larger the average miss.
   A fine line in the glass marks how far one is out by always guessing the average.
4. **Tell it more** goes through the four steps. The numbers are told on the placard, and written in light over each mirror. A page before
   the visitor, as in the planetarium, would have hidden the mirrors.

   | Step | What was told | Statistical model | AI | Always guessing the average |
   | --- | --- | ---: | ---: | ---: |
   | 1 | Age, sex, country, whether a student | 5.72 | 5.05 | 4.93 |
   | 2 | and their work | 5.59 | 5.15 | 4.93 |
   | 3 | and where they answered | 5.05 | 4.89 | 4.93 |
   | 4 | and how they travel | 4.68 | 4.97 | 4.93 |

   Average miss in points, on a scale from 6 to 30. A fifth step, two written answers, went to the AI only: 5.07.
5. **See the crowd** shows, after step 4, how many were called calm, in between and nervous, as three columns of light.

   | | Calm | In between | Nervous |
   | --- | ---: | ---: | ---: |
   | The people themselves | 130 | 61 | 50 |
   | The statistical model | 96 | 133 | 12 |
   | The AI (240 answers could be read) | 78 | 162 | 0 |

   The AI's mirror never shows a nervous person. The model named 12, and 3 of them were right.

A link leads to the case study. Two buttons and the link are all the room adds to the screen.

## Rules for what it says

- Averages and whole-group counts only. No person, no invented person, no quotation, no result by sex, age, country or work.
- The build script reads four named summary tables and nothing else. A test holds it to that, and compares every number
  with the case study.
- Never "the AI beat the average" at step 3: 4.89 against 4.93 is within the noise of one run on 241 people.
- Never "statistics won". The forest is behind the AI until step 4, and ends only just better than a constant guess.
  It is shown because it learns from each step. The study's best model reached 4.49, and the case study says so.
- The average guess was worked out on the same 241 people, which flatters it a little. The case study says so too.

## How it is built

- Room 12, in files of its own. `glasshouse.js` and `mirrorroom.js` are fetched when the door is first used; the plan and the
  numbers come with the walk, whose map needs them: `mirrors.js` (plan and words; no drawing),
  `glasshouse.js` (drawing), `mirrorroom.js` (what a visitor can do, and the room's styles), `mirror-data.js` (the numbers, made by `scripts/build/make-mirrors.py`).
- The mirrors are openings with a second, turned copy of the room behind them, not a second camera. At most two copies deep
  on the sides, one on weaker devices.
- The page's text size, the 14 px floor, sideways phones, the map, the terminal's search, the visitor's stamps, the keyboard,
  spoken text and reduced motion follow the planetarium, whose helpers are reused (`laid()`, `space()`, `shared()`).

## Stages

0. **Groundwork, nothing visible.** One list of what each room has, in place of the 17 tests for room 10 or 11 in `walk.js`,
   and a list of doors in place of one. The present tests must pass unchanged.
1. **The look.** The room, figure and mirrors at step 1. Pictures on a phone and a computer go to the owner. **Stop here for a yes.**
2. **The working room.** Steps, crowd, words, data and its tests, keyboard, spoken text. The map, the search, the stamp and reduced
   motion came with stage 1, because the present tests ask them of every room. On a phone, "Case study" and "Sit down" should share a row.
3. **Sound and proof.** Quiet, low and soft, nothing glassy or metallic, under the same limits for hiss and likeness (.78) as
   every room. Random visitors, one full run, one round of reviews.
4. **Merge** when the owner says so.

## What the review found, and what changed

| # | Problem in the first draft | Change |
| --- | --- | --- |
| 1 | There was no free place for a door: all twelve wall panels are taken | The abacus gives up nine o'clock and moves inside |
| 2 | The code knows one door upstairs, and tests for rooms 10 and 11 by number in 17 lines | Stage 0 comes first, on its own |
| 3 | A reflection standing to one side would say the AI guessed too high or too low. An average miss has no direction | The image splits evenly to both sides |
| 4 | Only the change would have been drawn, which makes one point look huge | Drawn from zero, all on one scale, with the numbers in words |
| 5 | The story "statistics learns, the AI does not" hides that the AI was closer for three steps, and that neither did well | The average guess is always in view, and the rules above fix the wording |
| 6 | One light for each of the 241 people would stand for individuals | Three columns with a count |
| 7 | A composed example person would look like a real one and invite stereotypes | A wooden figure, and no groups |
| 8 | Real reflections would draw the room again for every mirror, too slow for phones | A turned copy behind the glass, two deep at most |
| 9 | Endless reflections can make people dizzy | They fade to dusk after two, nothing sways, and reduced motion holds still |
| 10 | The museum page downloads 150 KB at first, which is its limit | The room's styles come with the room. Nothing is added to `scope.css` unless as much is taken out |
| 11 | Glass suggests bells and glass harmonica, the metallic sound the owner dislikes | Soft and low instead |
| 12 | The fifth step, for the AI only, was left out without a word | It is named |
| 13 | The case study's appendix gives "exact match" the meaning of band accuracy | Put right: it means that the predicted score equals the reported one. The appendix also has the crowd's table now, and the 5.07 |

## What stage 1 settled

- The mirrors turn the line of sight itself (`glasshouse.js`), up to three times, or two on weaker devices. The furniture is drawn again,
  turned round, behind each wall that the picture looks toward, and the wall hides all but what a mirror's opening lets through.
- Two images stand 13 cm apart for each point of the average miss: 74 cm for the model, 66 cm for the AI. The pale line over their heads is that
  distance. The two warm upright lines are where always guessing the average would put them: 64 cm.
- The figure looks into the mirrors, one hand raised as if it were about to speak, so a visitor sees its back and the mirrors show its face.
- A frame on a phone draws about 117,000 triangles.

## What stages 2 and 3 settled

- The first press of "Look closer" (or a tap on the figure or an end mirror) says step 1 and walks the visitor to where both mirrors are
  seen whole (`view`, `go()` in `walk.js`), round the figure if need be. Someone on a bench keeps their seat. The placard keeps its words
  on that walk. The buttons say what they do next: "Tell it more", "Start again", "See the crowd", "See the pairs".
- The crowd stands 14 cm outside the middle of each mirror, so that the figure hides no column. A column is 1.05 cm a person, from zero.
  The amber marks are the people's own numbers. The images fade before the columns rise. Reduced motion shows the end state at once.
- The moon stands in the middle of its round window from everywhere in the room, as the owner asked.
- When somebody pauses or asks for less motion, whatever is on its way in the glass is finished at once (`halt()`).
- The room's styles are in `mirrorroom.js`, because the museum page is at its limit for the first download.
- The sound is a low pair of notes, the second its softer reflection from the other side. For the crowd the left side plays three notes
  and the right side two: the AI called no one nervous. `test_museum_sound_stays_gentle` holds it to every limit.

Cannot be proven here: smoothness on a real phone, real speakers, a screen reader.
