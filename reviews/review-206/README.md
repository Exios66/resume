# Review of 22 December on #206: before and after

The CodeFactor review asked for the museum's long functions to be split without changing what a visitor sees.

- `before-after-*.jpg`: the terminal and every space, before (`e9b90753`) on the left and after on the right, at 1280 and 375 px.
  The clock is stopped, so each pair can be compared pixel by pixel. Each label says whether the pair is identical.
  The museum is drawn the same in both themes, so the light sheets show the terminal, the studies and the hall.
- `head/`: the terminal, a study, the hall and the map after the change, at 1280 and 375 px and on a phone held sideways (812×375), in both themes.
- `threads.md`: 36 older threads that had been resolved without a reply, and the findings that were only in a review's body, each checked against the source.
- `comparison.txt`: the pixel comparison of all the captures, including the views taken after walking into each space, for the split
  and again for the shader fix that followed it.
