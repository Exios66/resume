# Museum polish (#226)

Before and after captures for the rebuilt museum renderer, the koi pond garden, the toolbar and the boot and shutdown scenes. "Staging" is `98274103`; "This branch" is the tree of `ce678585`. Chromium with software rendering.

| File | What it shows |
|---|---|
| `round-reflections-blossom.jpg` | The latest round alone: `946a1324` above, `ce678585` below. Floors reflect the room, and the crowns are covered in small clusters |
| `every-space.jpg` | Every room, the aquarium, the rotunda and four garden views, drawn straight from the renderer |
| `sheet-1280-museum.jpg`, `sheet-375-museum.jpg` | Hall, garden and aquarium, staging against this branch, dark |
| `sheet-1280-themes.jpg` | Login, desktop and hall at 1280 px, both themes |
| `sheet-375-themes.jpg` | Login, desktop, hall, garden and aquarium at 375 px, both themes |
| `after-375-garden-controls.png` | The phone garden with its title and controls, which step back after 5 quiet seconds |
| `sequence-375-boot.jpg`, `sequence-375-shut.jpg` | Boot and shutdown every half second on a fake clock, 375 px, dark. Captured before `946a1324`; `scope.js`, which draws them, has not changed since that commit |

The desktop and museum captures are byte-identical in light and dark at both widths; only the login page follows the theme.

Not checked: real phones or graphics cards, Firefox 3D, Windows, and the boot and shutdown animation in the light theme.
