# Shove!

An obstacle race for the browser. Run, jump and shove your way past rivals.

The rules are written in [Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly. The page draws them with three.js.

## Setup

You need Node, Blood 0.0.22 in `~/.blood`, and LLVM with LLD for WebAssembly builds.

```sh
brew install llvm lld
npm install
npx playwright install chromium   # only for the browser checks
```

## Commands

```sh
npm run build   # builds the page into build/site
npm start       # plays it at http://127.0.0.1:4173
npm test        # every check, after a build
```

`build/race levels/pier.json 7 3600` runs race number 7 for 3600 ticks. It prints a fingerprint, then each racer's finish tick, falls and shoves.

## Layout

| Folder | What it holds |
|---|---|
| `rules/` | The race itself: movement, hazards, rivals, and level checks. Shared by every other part |
| `web/` | What the page can call |
| `race/` | The command-line runner |
| `levels/` | Levels, as data |
| `page/` | Drawing, camera, controls and sound |
| `test/` | Checks that native and WebAssembly agree, that rivals finish, and that the page plays |

## Rules to keep

- The same level, seed and wishes MUST always give the same race. The rules MUST NOT read a clock, the network, or any randomness but the seed.
- People, rivals and the network all act through the same `Wish`, so none can do what the others cannot.
- Levels are untrusted. `Level.load` MUST check every number before a race uses it.
- The scenery in `page/world.js` still matches `levels/pier.json` by hand. Change both together.
