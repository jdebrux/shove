# Playing

## Controls

| | Keyboard | Gamepad |
|---|---|---|
| Move | W A S D or arrows | Left stick |
| Look | Drag | Right stick |
| Jump, hold for higher | Space | A |
| Slide | Shift or C | B or LT |
| Shove | E or click | X |
| Use what you carry | Q and F | LB and RB |
| Back to the last save point | R | Y |
| Pause | Esc or P | Start |
| Menu | Tab, Enter, and Esc to go back | Left stick, A, and B to go back |

You are at full speed within a few steps, and go where you point.

- **Slide**: hold it while running for a burst of speed. The slide ends once the burst is spent, though a downhill keeps it going.
- **Jump**: hold it for height. A press just before landing, or just after running off an edge, still counts.
- **Wall run**: jump alongside a tall wall and keep pushing forward. Jump again to kick off it.

**Race** on the first screen leads to the courses, then to what to bring. **Pause** has the way out, and **Settings** for sound, the camera, colours and scenery. Settings hold for every course. "As the course has it" hands colours and scenery back to each course.

The line up the side of the screen shows how far everyone has got. A thick yellow ring marks whoever has your gear.

The camera turns only for you. Run forward and to one side and it comes round behind you, or run straight to one side and it stays put. Drag, or use the right stick, to turn it yourself.

On a touch screen, drag on the left to move and on the right to look. The rest are buttons.

## Fighting

Press shove and you lunge at whoever is ahead. The lunge turns a little towards them, and a blue ring shows who. Once you have gone you cannot steer until it ends.

- **A hit** freezes you both for a moment, then sends them flying. The faster you run, the further they go. You keep your speed with a little on top, and your slide boost is ready again.
- **A miss** costs you speed, and a moment before you can shove again.
- A flying body knocks over whoever it meets, and comes back off walls.
- At a run, a hit also shakes gear loose.
- **Floored?** Press slide as you land to roll out and carry on. Only your first press counts. It works against racers, not against spinning bars or barrels.
- **Slide into someone** to trip them.
- A **fresh slide**, the kind that kicks you forward, also passes under a shove. You get one every 2 seconds, or sooner if you land a hit.
- **Jump** over a slide. A shove still reaches you in the air.

On island trips there is no lunge: a shove lands at once on whoever is in front.

## Gear and gates

Everyone brings one piece of gear and has room for one more. A hard hit knocks the newest piece loose, and whoever reaches it keeps it. Gear that sinks or lies too long goes back to whoever brought it.

- **Plank**: bridges a gap up to 12 m wide, or leans on a wall up to 3 m high. Anyone can run along it. Press again to take it up, whoever is on it.
- **Grapple**: swings up to a hook within 15 m, or hauls back a rival just ahead.

Gates block the way. Stand on the pad in front to open one, then run through before it rises again. Stand on the pad behind it to keep it shut, for 4 seconds in all. A shove or a grapple moves whoever is holding it. A plank goes over a shut gate, but falls when it opens.

## Island trips

Choose **Islands**, pick one of three, then what to bring, and press **Set off**. You start on a jetty with an empty boat behind you.

- Walk into loot to pick it up. You can carry three pieces, and any number of shells. With full hands, a stranger piece takes the place of your plainest.
- The tide rises three times. The bar at the top left shows when, and a horn sounds 15 seconds before. The first two cover the low paths. The last covers the way home.
- Stand in the yellow ring by the boat to leave whenever you like. That puts your haul in your stash. If the last tide catches you first, the sea takes the haul, but never the gear you brought.
- Monkeys chase whoever is carrying something, and hide what they snatch in their nest. Goats stand in a row across a bridge. Pots leap at where you are heading. Shove any of them to get your things back.
- The arrow at the top left points to the boat, and a balloon floats over it.

Two trips that bring something home open the next kind of island, up to the fifth. The stash lists every piece you own. What makes a piece odd does nothing yet.

The address names the island, such as `#trip=26.1` for seed 26 at hardness 1, so a friend can try the same one.

## Racing friends

```sh
npm run online   # builds, then plays at http://127.0.0.1:4174
```

Choose **With friends**, then **Get my link**. Send the link or the 8-letter code to up to five friends. Rivals fill the empty places. Whoever made the room picks the course and presses **Start the race**. If they leave, the next person takes over.

To try it alone, open the link in a second window, and keep both in view. A browser stops drawing a hidden page, so a rival runs for it until you look again. A window keeps its place in the room when it is reloaded or loses the network for up to 2 minutes, and a rival runs for it meanwhile.

The server answers only to this computer. `build/online build/site 4174 https://example.org` also lets in pages from that address, for a proxy on this computer that passes them on. The proxy MUST add encryption.
