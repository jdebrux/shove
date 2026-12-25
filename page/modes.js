// The ways to play. To add one, write a file in modes/ and list it here. The page opens on the first.
import race from './modes/race.js'
import online from './modes/online.js'
import trip from './modes/trip.js'
import editor from './modes/editor.js'

/**
 * A mode has an `id`, and a tile on the first screen with its `name`, a `line` about it, and `who`, a sticker in page/art. `at` is the
 * screen it opens on. `start()` begins or repeats a race. It MUST end in `game.show(race)`, unless the mode draws its own frames.
 * The rest is optional:
 * - `screens`: screens of its own, made with `screen` in page/bits.js. `css`: the address of its styles.
 * - `open()` and `shut()`: called when it is chosen on the menu, and when another is.
 * - `ready()`: called once, when the first course has loaded.
 * - `card()`: the `name`, `about` and `go` button of the last screen before a race. `extras`: an element for it. `brought()`: called when a piece of gear is picked there.
 * - `course(id)`: called when a course is picked, in place of getting ready to race on it.
 * - `address(at)`: what to put in the address on one of its screens. `word` and `link(value)`: `link` is called for `#word=value`.
 * - `leave()`: called when a race ends for any reason.
 * - `tick()`: called after each tick of a race. `hear(event, near)`: called for each event in it.
 * - `draw(t)`: called before each frame is drawn. `frame(dt)`: returns true to take over the whole frame.
 * - `banner(me)`: returns new text for `big`, `pos` or `clock`. `finish(me)`: called when the player crosses the line.
 * - `key(code)`: returns true if it used the key.
 * - `live`: true if the race cannot be stopped. `out`: the words for leaving one. `quick`: true if that takes the place of the pause button.
 * - `dress()`: the place and colours of a course that cannot use other scenery.
 */
export const MODES = [race, online, trip, editor]
