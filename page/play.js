// Starts the page: the menu, the settings, and the first course.
import { $, game, run } from './game.js'
import { loadRules } from './race.js'
import { GEAR } from './gear.js'
import { PLACES } from './world.js'
import { SCHEMES } from './looks.js'
import { MODES } from './modes.js'

const { chase, sound, pick } = game

// Settings.
const RANGE = { dist: 'm', high: 'm', wide: '°' }
function showSettings() { for (const k in RANGE) { $(k).value = chase.set[k]; $(k + '-v').textContent = `${+(+chase.set[k]).toFixed(1)}${RANGE[k]}` } $('swing').checked = chase.set.swing }
game.mute = on => { sound.mute = $('mute').checked = on }
for (const k in RANGE) $(k).oninput = e => { chase.set[k] = +e.target.value; chase.save(); showSettings() }
$('swing').onchange = e => { chase.set.swing = e.target.checked; chase.save() }
$('mute').onchange = e => game.mute(e.target.checked)
$('reset').onclick = () => { chase.restore(); showSettings() }

// The menu.
$('play').onclick = $('again').onclick = game.start
$('pause').onclick = () => { game.pause(); $('view').focus() }
$('menu').onclick = $('change').onclick = game.menu
const buttons = (id, k, list, go) => $(id).replaceChildren(...list.map(l => { const b = document.createElement('button'); b.dataset[k] = l.id; b.textContent = l.name; b.onclick = () => go(l.id); return b }))
buttons('places', 'place', PLACES, id => { game.visit(id); $('view').focus() }); buttons('schemes', 'scheme', SCHEMES, id => { game.choose({ scheme: id }); $('view').focus() })
buttons('bring', 'gear', [1, 2].map(id => ({ id, name: GEAR[id].name })), id => game.choose({ gear: id }))

/** Chooses a way to play. */
game.use = id => {
  if (game.playing) game.menu()
  const was = game.mode; game.mode = MODES.find(m => m.id === id)
  for (const m of MODES) if (m.panel) m.panel.hidden = m !== game.mode
  document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === id))
  $('play').textContent = game.mode.go
  if (was !== game.mode) { was?.shut?.(); game.mode.open?.() }
}
buttons('modes', 'mode', MODES, game.use); $('modes').hidden = MODES.length < 2
for (const m of MODES) {
  if (m.css) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: m.css }))
  if (m.panel && !m.panel.isConnected) $('panels').append(m.panel)
}
game.use(MODES[0].id)

const [load, list] = await Promise.all([loadRules('race.wasm'), fetch('levels.json').then(r => r.json())])
Object.assign(game, { load, list }); buttons('courses', 'course', list, id => game.travel(id))

/** `#name=value` in the address belongs to a mode. Anything else names a course. */
const address = () => { const text = location.hash.slice(1); try { return decodeURIComponent(text) } catch { return text } }, known = id => list.some(l => l.id === id)
function follow(text) {
  const [, name, value] = /^(\w+)=(.*)$/s.exec(text) ?? [], mode = name && MODES.find(m => m.link?.(name, value))
  if (mode) game.use(mode.id)
}
let saved = {}
try { saved = JSON.parse(localStorage.pierPick || '{}') } catch {}
const linked = address(), first = known(linked) ? linked : known(saved.course) ? saved.course : list[0].id
await game.travel(first, { gear: saved.gear, ...(saved.course === first && { place: saved.place, scheme: saved.scheme }) })
for (const m of MODES) m.ready?.()
follow(linked); addEventListener('hashchange', () => { const id = address(); if (!known(id)) follow(id); else if (id !== pick.course) game.travel(id) })
showSettings(); game.resize(); addEventListener('resize', game.resize); run()

// For tests, and for poking at a race from the browser console.
globalThis.shove = game
