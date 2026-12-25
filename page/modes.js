// The ways to play. To add one, write a file in modes/ and list it here. The page opens on the first.
import race from './modes/race.js'
import online from './modes/online.js'
import trip from './modes/trip.js'
import editor from './modes/editor.js'

/**
 * A mode has an `id`, a `name` for its button, and `go`, the words on the button that starts it. The rest is optional:
 * - `panel`: an element for the menu, shown while this mode is chosen. `css`: the address of its styles.
 * - `open()` and `shut()`: called when it is chosen on the menu, and when another is.
 * - `ready()`: called once, when the first course has loaded.
 * - `start()`: called by the big button. It MUST end in `game.show(race)`, unless the mode draws its own frames.
 * - `leave()`: called on the way back to the menu.
 * - `tick()`: called after each tick of a race. `hear(event, near)`: called for each event in it.
 * - `draw(t)`: called before each frame is drawn. `frame(dt)`: returns true to take over the whole frame.
 * - `banner(me)`: returns new text for `big`, `pos` or `clock`. `finish(me)`: called when the player crosses the line.
 * - `key(code)`: returns true if it used the key.
 * - `live`: true if the race cannot be frozen.
 * - `link(name, value)`: called for `#name=value` in the address. Returns true if it is for this mode.
 */
export const MODES = [race, online, trip, editor]
