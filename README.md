<img src="docs/assets/header.webp" width="100%" alt="Shove. A gull with chips on its head, a crab, a pufferfish, a walrus and a frog run down a pier past a row of beach huts.">

**An obstacle race for the browser.** Run, slide, jump and shove your way past
five rivals, and steal their gear while you're at it. Race the computer, or send
friends a link.

## Quick start

You need Node, [Blood](https://blood-lang.org) 0.0.22 in `~/.blood`, and LLVM
with LLD.

```sh
brew install llvm lld
npm run build
npm start          # http://127.0.0.1:4173
```

To race friends, run `npm run online` instead and open
<http://127.0.0.1:4174>. Choose **With friends**, then **Get my link**. The
server only answers to your own computer, so playing over the internet needs
[a proxy in front of it](docs/playing.md#racing-friends).

## How a race works

<img src="docs/assets/race.webp" width="100%" alt="Mid-race on Pier Pressure: animals carrying planks and grapples run past beach huts, with your place, the time and your two gear slots on screen.">

- **Everyone brings one thing**, a plank or a grapple, and has room for one more.
- **A hard hit knocks it loose.** Shove at a run or slide into them. Whoever gets there first keeps it.
- **Gear opens short cuts and causes trouble.** It never makes anyone faster.
- **Gates need holding.** Stand on the pad to open one, then leg it.

| Way to play | |
|---|---|
| **Race** | Five rivals, on the four courses that come with it or ones you make |
| **With friends** | Up to six, joined by link or code. No accounts |
| **Islands** | Solo trips for loot, before the tide comes in |
| **Make** | Build a course, test it, and share it as a link or a file |

## Controls

| | Keyboard | Gamepad |
|---|---|---|
| Move | WASD or arrows | Left stick |
| Look | Drag | Right stick |
| Jump, hold for higher | Space | A |
| Slide | Shift or C | B or LT |
| Shove | E or click | X |
| Use your gear | Q and F | LB and RB |

On a touch screen, drag on the left to move and on the right to look.

## Under the hood

The rules are written in Blood and compiled to WebAssembly, and three.js draws
what they decide. The same course, seed and button presses give the same race on
every computer, so online only the presses travel. Each page guesses a little
ahead, and the server has the final say.

## More

- [Playing](docs/playing.md): every control, gates, island trips and racing friends
- [Making courses](docs/courses.md): the editor, level files and new places
- [Development](docs/development.md): checks, project layout and rules to keep
- [Licences](docs/licences.md): three.js and two fonts. All the art is drawn in code
