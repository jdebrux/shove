# Shove

An obstacle race for the browser. Run, jump and shove your way past rivals, and steal their gear.

## Playing

| | Keyboard | Gamepad |
|---|---|---|
| Move | W A S D or arrows | Left stick |
| Look | Drag | Right stick |
| Jump | Space | A |
| Shove | E, Shift or click | B or X |
| Use what you carry | Q and F | LB and RB |
| Back to the last save point | R | Y |
| Pause | Esc or P | Start |
| Menu | Tab, Enter, and Esc to go back | Left stick, A, and B to go back |

**Race** on the first screen leads to the courses, then to what to bring. **Pause** has the way out, and **Settings** for sound, the camera, colours and scenery. Settings hold for every course. "As the course has it" hands colours and scenery back to each course.

The line up the side of the screen shows how far everyone has got. A thick yellow ring marks whoever has your gear.

On a touch screen, drag on the left to move and on the right to look. The rest are buttons.

Everyone brings one piece of gear and has room for one more. A shove knocks the newest piece loose, and whoever reaches it keeps it. Gear that sinks or lies too long goes back to whoever brought it.

- **Plank**: bridges a gap up to 9 m wide, or leans on a wall up to 3 m high. Anyone can run along it. Press again to take it up, whoever is on it.
- **Grapple**: swings up to a hook within 15 m, or hauls back a rival just ahead.

Gates block the way. Stand on the pad in front to open one, then run through before it rises again. Stand on the pad behind it to keep it shut, for 4 seconds in all. A shove or a grapple moves whoever is holding it. A plank goes over a shut gate, but falls when it opens.

The rules are written in [Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly. The page draws them with three.js.

## Island trips

Choose **Islands**, pick one of three, then what to bring, and press **Set off**. You start on a jetty with an empty boat behind you.

- Walk into loot to pick it up. You can carry three pieces, and any number of shells. With full hands, a stranger piece takes the place of your plainest.
- The tide rises three times. The bar at the top left shows when, and a horn sounds 15 seconds before. The first two cover the low paths. The last covers the way home.
- Stand in the yellow ring by the boat to leave whenever you like. That puts your haul in your stash. If the last tide catches you first, the sea takes the haul, but never the gear you brought.
- Monkeys chase whoever is carrying something, and hide what they snatch in their nest. Goats stand in a row across a bridge. Pots leap at where you are heading. Shove any of them to get your things back.
- The arrow at the top left points to the boat, and a balloon floats over it.

Two trips that bring something home open the next kind of island, up to the fifth. The stash lists every piece you own. What makes a piece odd does nothing yet.

The address names the island, such as `#trip=26.1` for seed 26 at hardness 1, so a friend can try the same one.

## Setup

You need Node, Blood 0.0.22 in `~/.blood`, and LLVM with LLD for WebAssembly builds.

```sh
brew install llvm lld
npm install
npx playwright install chromium   # only for the browser checks
```

## Racing friends

```sh
npm run online   # builds, then plays at http://127.0.0.1:4174
```

Choose **With friends**, then **Get my link**. Send the link or the 8-letter code to up to five friends. Rivals fill the empty places. Whoever made the room picks the course and presses **Start the race**. If they leave, the next person takes over.

To try it alone, open the link in a second window, and keep both in view. A browser stops drawing a hidden page, so a rival runs for it until you look again. A window keeps its place in the room when it is reloaded or loses the network for up to 2 minutes, and a rival runs for it meanwhile.

The server answers only to this computer. `build/online build/site 4174 https://example.org` also lets in pages from that address, for a proxy on this computer that passes them on. The proxy MUST add encryption.

## Commands

```sh
npm run build   # builds the page into build/site
npm start       # plays it at http://127.0.0.1:4173
npm test        # every check, after a build
```

`node test/play.mjs keys,phone` runs only those browser checks. `FREE=1 node test/play.mjs cost` measures frame time. `node test/online-load.mjs 100 toys 1` measures how hard 100 rooms on that course work the race server, with one person in each. Worktrees take turns to run browser checks, so one may wait for another.

`build/race levels/pier.json 7 3600` runs race number 7 for 3600 ticks. It prints a fingerprint, then each racer's finish tick, falls and shoves.

## Layout

| Folder | What it holds |
|---|---|
| `rules/` | The race itself: movement, hazards, rivals, and level checks. Shared by every other part |
| `web/` | What the page can call |
| `race/` | The command-line runner |
| `server/` | The race server: the site, rooms, and everyone's wishes on one port |
| `levels/` | Levels, as data |
| `page/` | Drawing, camera, controls and sound |
| `page/menu.js`, `page/style.css` | The screens of the menu, the way between them, and how everything looks |
| `page/film.js` | The camera that watches rivals race behind the menu |
| `page/pad.js` | Reading a gamepad, and moving from button to button with it |
| `page/art/` | The logo, stickers and course pictures. `brand/` draws all but the course pictures |
| `page/net.js` | The page's side of an online race: guessing ahead, and going back when a guess was wrong |
| `page/modes/` | One file for each way to play. `page/modes.js` lists them and says what one can do |
| `page/editor/` | The course editor. `parts.js` lists every part, and `route.js` works out the way round |
| `rules/island*.blood`, `page/island*.js` | Islands, trips, pests and the stash |
| `page/places/` | One file for each place a course can be set in |
| `test/` | Checks that native and WebAssembly agree, and that rivals finish. `checks/` holds browser checks, and `extra/` any that need no browser |
| `docs/` | The plan, and what has been decided |

## Making a course in the page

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

## Making a course by hand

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

## Making a place

Copy a file in `page/places/`, then list it in `page/world.js`. A place says how each part looks, and `around` fills in the backdrop. A place with `space` has no sea, `sea` gives a different one, and `fall` says what the page shows when someone falls. `top` and `ramp` give the ground its own look, and `shore` adds edges that the tide covers. `page/site.js` finds free space for it around any course, so a place MUST NOT use fixed positions near the track.

## Changing the look

`brand/draw.mjs` holds the animals as line drawings, and `brand/make.mjs` turns them into the logo, the icon and the stickers:

```sh
node brand/make.mjs   # writes page/art/*.svg
```

The colours are at the top of `page/style.css`, and MUST match the ones in `brand/make.mjs`. `docs/licences.md` lists what came from elsewhere.

## Rules to keep

- The same level, seed and wishes MUST always give the same race. The rules MUST NOT read a clock, the network, or any randomness but the seed.
- People, rivals and the network all act through the same `Wish`, so none can do what the others cannot.
- Every wish is packed by `Wish.pack` before the rules see it, so a race can be replayed anywhere from its wishes.
- `World.become` copies a whole race. A field of `World` MUST NOT have a default, so that the compiler catches one it leaves out.
- The race server trusts no message. It MUST check who sent it, how long it is, how often they come, and what that seat may do.
- Only the race server decides what happened online. A page guesses, and MUST NOT announce a result until the server has sent it.
- Gear opens routes and causes trouble. It MUST NOT make anyone run faster or jump higher.
- Every piece of gear belongs to whoever brought it. It MUST NOT be copied or lost, whoever carries it.
- A crowd can take turns to hold a gate, so every gate MUST have a way round that needs no gear.
- Levels are untrusted. `Level.load` MUST check every number before a race uses it.
- The page draws the level that `race_level` hands back, never the file itself, so it cannot show something the rules refused.
- Everything drawn on or beside the track MUST match what the rules make solid. `node test/play.mjs match` checks this on every course in every place.
- Pink and white stripes mean danger. Nothing else may use them, and neither may the logo or the menu.
- Every screen of the menu asks one question, and has a way back.
