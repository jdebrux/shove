// Starts the page: the menu, the rules, and the first course.
import { game, run } from './game.js'
import { fill } from './menu.js'
import { loadRules } from './race.js'
import { MODES } from './modes.js'

const kept = key => { try { return JSON.parse(localStorage[key] || '{}') ?? {} } catch { return {} } }
const [load, list] = await Promise.all([loadRules('race.wasm'), fetch('levels.json').then(r => r.json())])
Object.assign(game, { load, list }); fill(list)
const { place, scheme } = kept('shoveLook'), { course, gear } = kept('pierPick')
if (typeof place === 'string') game.look.place = place; if (typeof scheme === 'string') game.look.scheme = scheme

/** `#name=value` in the address belongs to a mode. Anything else names a course. */
const address = () => { const text = location.hash.slice(1); try { return decodeURIComponent(text) } catch { return text } }, known = id => list.some(l => l.id === id)
async function follow(text) {
  const [, name, value] = /^(\w+)=(.*)$/s.exec(text) ?? [], mode = name && MODES.find(m => m.word === name)
  if (mode) { game.use(mode.id); mode.link(value) } else if (known(text)) { if (game.mode !== MODES[0]) game.use(MODES[0].id); if (await game.travel(text)) game.go('ready') }
}
const linked = address(), first = known(linked) ? linked : known(course) ? course : list[0].id
await game.travel(first, { gear }); game.go('home')
for (const m of MODES) m.ready?.()
await follow(linked); addEventListener('hashchange', () => follow(address())); game.resize(); run()

// For tests, and for poking at a race from the browser console.
globalThis.shove = game
