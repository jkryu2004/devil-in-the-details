# Devil in the Details — prototype

Interactive prototype for *Senior Stu — MANHUNT*.

## Run it
The fonts and the scene-image swap only work over http (not by double-clicking `index.html`):

```bash
cd "/Users/jackie/Desktop/school/SENIOR STU/CLAUDE WEBSITE SESH" && python3 serve.py
```
Then open http://localhost:5173

## Flow
Title → headline table → pick a headline
- **1993 newspaper** → West Memphis Three: cutscenes → Level 1 maze → cutscene → Level 2 maze → breaking news → police-officer POV → Level 3 maze → verdict → sentence → case file
- **2021 tweet** → Montero: charts → flashback → letter (choice) → release → outrage feed → response → case file
- **1979 D&D clipping / 2022 phone notification** → sealed (coming soon)

## Where to edit
| What | File |
|---|---|
| All story text, choices, meter changes, maze settings | `js/story.js` |
| Table headlines (position, rotation, text) | `HEADLINES` at the bottom of `js/story.js` |
| Colors, type sizes, layout | `css/style.css` |
| Title-screen ornament (frame A/B) | `js/frame.js` |
| Maze look / difficulty | `js/maze.js` + `level` blocks in `js/story.js` |

## Swapping in real art
Drop an image at `assets/scenes/<scene-id>.png` (or `.jpg` / `.webp`) and it replaces the placeholder drawing.
Draw at **2800×2000 (7:5)** and keep important things inside the center 2520×1740 (the scene area changes shape with the window).
Pixelate and dither it yourself before exporting: the site shows your file exactly as drawn (`PIXELATE_IMAGES = false` in `js/scenes.js`).
Setting it to `true` makes the site pixelate and dither it instead, tuned by `ART` in the same file.
Scenes players see: `downtown, park, bedroom, news, police` (WM3), `dorm, tunnels, oilfield, news2` (Egbert),
`vanity, live, scarlet` (Doja Cat), `stage, church, letter, hell, response` (Lil Nas X).

## Testing shortcuts
- Jump to any node: `#wm3/level3`, `#montero/feed`, `#table`
- `?theme=dark`, `?frame=flourish`
- Back arrow (top left of the game screen) returns to the tabletop

Note: Valeria Secret's **lowercase** keys are the clean caps from the brand guidelines (uppercase keys are the
ornate swash set), so display text is set with `text-transform: lowercase`.
