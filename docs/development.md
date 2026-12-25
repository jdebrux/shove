# Development

[Set up](../README.md#quick-start) first. The checks also need a browser:

```sh
npm install
npx playwright install chromium
```

## Commands

```sh
npm run build   # builds the page into build/site
npm start       # plays it at http://127.0.0.1:4173
npm test        # every check, after a build
```

`node test/play.mjs keys,phone` runs only those browser checks. `FREE=1 node test/play.mjs cost` measures frame time. `node test/online-load.mjs 100 toys 1` measures how hard 100 rooms on that course work the race server, with one person in each. Browser checks take turns, so one run may wait for another.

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
| `docs/` | Notes on playing, making courses and working on the code |

## Changing the look

`brand/draw.mjs` holds the animals as line drawings, and `brand/make.mjs` turns them into the logo, the icon and the stickers:

```sh
node brand/make.mjs   # writes page/art/*.svg
```

The colours are at the top of `page/style.css`, and MUST match the ones in `brand/make.mjs`. [licences.md](licences.md) lists what came from elsewhere.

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
