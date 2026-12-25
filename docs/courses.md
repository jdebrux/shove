# Making courses

## In the page

Choose **Make**, then **New course**. You start with a short course that already works, and it is saved on this device as you go. It is also under **Race**, with a picture of its own.

- Pick a ready-made piece and press **Add to the end**, or tap where it goes. **Ground**, **Dangers** and **Extras** have single parts.
- Tap anything to pick it. Then drag it, pull its yellow handles, or change its settings.
- The blue line is the way rivals run. It works itself out. Pick the start, the finish or a save point, and pull the line to send them another way.
- A red mark says what is wrong in plain words. Often a button beside it puts it right.
- **Test** drops you in at the start, and **Test here** where you are looking. **Send rivals round**, under **Course**, runs eight races and shows where rivals fall or get stuck.
- **Share or save** makes a link or a file. Nobody else can see a course until you send one. If a course is too big for a link, it says so, and you can send the file.

| | Keyboard | Gamepad |
|---|---|---|
| Move the cursor, or what is picked | Arrows | Left stick |
| Change size | Shift and arrows | Hold X, left stick |
| Pick, or put down | Enter | A |
| Put away, unpick | Esc | B |
| Next or previous part | N and B | RB and LB |
| Turn, copy, delete | T, C, Delete | Y, then choose |
| Higher or lower | Page Up and Page Down | Y, then choose |
| Undo, redo | Ctrl+Z, Ctrl+Shift+Z | Select, then Y for redo |
| Test, test here | P, Shift+P | Start |
| Turn, tilt, see all, zoom | O, V, F, + and - | Right stick, triggers to zoom |
| Half or whole metres | G | Y, then choose |

To add a part to the editor, add a row to `page/editor/parts.js`. To add a ready-made piece, add a row to `page/editor/sets.js`.

## By hand

Add a file to `levels/` and build. It becomes a course on the menu, with scenery, and `npm test` checks that rivals can finish it. `#its-file-name` in the address opens it.

A level has a `name`, a `sea` height, `blocks`, a `route`, and `finish`, the number of the route point that ends the race, counting from 0. Everything else is optional. `about` is the line under its name on the menu, and `page/art/course-its-file-name.jpg` is its picture. Without one, the page takes a picture from above. Distances are metres, angles are radians, and a course usually runs towards smaller `z`.

| Part | What it is |
|---|---|
| `blocks` | Flat ground. `look` is `Deck`, `Path`, `Wall` or `Huts` |
| `ramps` | Slopes, from `y0` to `y1` |
| `curves` | Curved walls to run up, with a fence along the top |
| `rails` | Waist-high fences between any two points |
| `posts` | Round things to run around. `look` is `Keep` or `Treat` |
| `rafts` | Moving platforms |
| `belts` | Flat ground that carries whoever stands on it, at `push` metres a second. Each MUST lie on one flat block |
| `spinners`, `rollers` | Hazards that knock racers over |
| `poppers` | Drums that jump out of the ground and knock racers over. They peep out first, as a warning. Each MUST stand on one flat block |
| `hooks` | Places a grapple can catch |
| `gates` | Barriers that rise out of the ground. `opens` is the pad in front, and `bolts` the one behind |
| `detours` | Ways round. Only rivals read them: the `gear` they need, the route point they leave `from`, and the `points` to follow. One with no gear is the way round a gate |
| `props` | Scenery that nobody can touch: `Arch`, `Tower` or `Wheel` |
| `route` | The way round. Points with `save` are where racers return after a fall, and `wide` says how far rivals spread out |

`turned` gives a ramp, curve, raft, belt or roller a quarter turn. `rules/level.blood` describes every number.

A course longer than 400 metres is a long one. Its rivals bunch up and go after thieves. `node test/worth.mjs levels/toys.json 60` prints what gear is worth on it, how often it changes hands, how close races end, and where people fall.

`place` and `colours` pick the scenery the course opens with. Players can change both under **Settings**.

## A new place

Copy a file in `page/places/`, then list it in `page/world.js`. A place says how each part looks, and `around` fills in the backdrop. A place with `space` has no sea, `sea` gives a different one, and `fall` says what the page shows when someone falls. `top` and `ramp` give the ground its own look, and `shore` adds edges that the tide covers. `page/site.js` finds free space for it around any course, so a place MUST NOT use fixed positions near the track.
