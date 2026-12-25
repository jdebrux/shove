// The menu: one question on each screen, and a way back from every one. Also the sheet that pauses a race.
import { $, game } from './game.js'
import { card, el } from './bits.js'
import { GEAR } from './gear.js'
import { PLACES } from './world.js'
import { SCHEMES } from './looks.js'
import { VIEWS } from './camera.js'
import { MODES } from './modes.js'
import { A, B, START, read, step } from './pad.js'

const { chase, sound, look } = game, menu = $('menu'), sheet = $('paused')
/** The screen on show, where Settings was opened from, and whether it is open over a race. */
let at = 'home', from = 'home', over = false
const open = () => menu.querySelector(`.screen[data-at="${at}"]`)
const calm = matchMedia('(prefers-reduced-motion: reduce)')

/** Centres the race in what the menu leaves free: beside or above a screen that stands aside, or between the top and bottom of a full one. */
function fit() {
  if (menu.hidden) return chase.aim(innerWidth, innerHeight)
  const screen = open(), r = screen.getBoundingClientRect()
  if (screen.matches('.aside')) return r.left > 1 ? chase.aim(r.left, innerHeight, 1.25) : chase.aim(innerWidth, r.top + 24, 1.5)
  const all = [...screen.children].filter(e => e.checkVisibility()).map(e => e.getBoundingClientRect())
  let most = 60, mid = innerHeight
  for (let i = 1; i < all.length; i++) { const a = all[i - 1].bottom, b = all[i].top; if (b - a > most) { most = b - a; mid = a + b } }
  chase.aim(innerWidth, mid)
}
/** Puts the right thing in front, the race or the menu. */
function settle() {
  const up = !game.playing || over; menu.hidden = !up; game.covered = up && !open().classList.contains('aside'); document.body.classList.toggle('on', !up)
  // The last screen shows what the player picked, so everyone waits for it. Less motion means nobody runs at all.
  game.backdrop = !game.playing && !calm.matches && (at === 'settings' ? from : at) !== 'ready'
  $('pause').hidden = up || !$('end').hidden; $('pause').lastElementChild.textContent = game.mode.quick ? game.mode.out : 'Pause'; $('pause').firstElementChild.toggleAttribute('hidden', !!game.mode.quick); fit()
}
/** Keeps the address one that leads back here. */
function address() { try { const text = at === 'home' ? '' : game.mode.address?.(at); history.replaceState(null, '', text ? '#' + text : location.pathname + location.search) } catch {} }
const turn = id => { at = id; for (const s of menu.children) s.hidden = s.dataset.at !== id }
/** Shows a screen of the menu. */
function go(id) {
  if (id === 'settings') from = at
  turn(id); over = game.playing
  if (id === 'home') for (const b of $('modes').children) b.children[1].textContent = MODES.find(m => m.id === b.dataset.mode).line
  if (id === 'courses') { $('own').hidden = game.mode.live || !$('own').querySelector('button'); menu.querySelectorAll('[data-course]').forEach(b => b.setAttribute('aria-current', b.dataset.course === game.last)) }
  if (id === 'ready') { const { name, about, go } = game.mode.card(); $('name').textContent = name; $('about').textContent = about; $('play').textContent = go; for (const m of MODES) if (m.extras) m.extras.hidden = m !== game.mode }
  if (id === 'settings') { $('scenery').hidden = over && !!game.mode.dress; mark() }
  settle(); menu.scrollTop = open().scrollTop = 0; fit(); develop()
  if (id !== 'settings') address()
  // Before the first key or tap, a ring round a button would only look odd.
  if (navigator.userActivation?.hasBeenActive !== false || document.body.matches('.pad')) ready()
}
/** Puts the likeliest button of the open screen in hand. */
function ready() {
  const all = [...open().querySelectorAll('button:enabled')].filter(b => !b.closest('header') && b.checkVisibility()), first = { home: `[data-mode=${game.mode.id}]`, courses: '[aria-current=true]', ready: '#play' }[at]
  ;(all.find(b => b.matches(first ?? '*')) ?? all[0])?.focus({ preventScroll: true })
}
/** One step back: from a screen to the one before, or from a race to its pause. */
function back() {
  if (game.playing && !over) return game.mode.quick ? leave() : pause()
  if (over) { over = false; turn(from); settle(); return pause() }
  if (at !== 'home') go(at === 'settings' ? from : at === game.mode.at ? 'home' : game.mode.at)
}

/** Stops the race and says what can be done, or carries on if it was stopped. A race with friends goes on meanwhile. */
function pause() {
  if (!game.playing || over) return; if (!$('end').hidden) return leave(); if (sheet.open) return sheet.close()
  game.paused = !game.mode.live; $('paused-title').textContent = game.paused ? 'Paused' : 'Still racing'; $('afresh').hidden = !!game.mode.live; $('leave').textContent = game.mode.out ?? 'Leave'; sheet.showModal()
}
sheet.onclose = () => { if (game.playing && !over && !sheet.open) { game.paused = false; $('view').focus() } }
/** Leaves a race for the screen this way to play starts from. */
function leave() { game.menu(); go(game.mode.at) }

// A gamepad on the menu, the sheets and the result. The editor reads its own.
let was = null, quiet = 0
/** Lets a gamepad move from button to button, press them and go back. During a race, only Start is read here. */
function steer(dt) {
  const got = read(dt); if (!got) return
  const { all, way, down } = got, box = document.querySelector('dialog[open]'), room = box ?? (!menu.hidden ? open() : $('end').hidden ? null : $('end')), now = document.activeElement
  if (all.length || way) document.body.classList.add('pad')
  // Someone still jumping at the finish MUST NOT press a button they have not seen yet.
  if (room !== was) { was = room; quiet = room === $('end') ? 0.8 : 0 }
  if (!room) { if (all.includes(START)) game.mode.quick ? leave() : pause(); return }
  // A button held down here MUST NOT count as a jump once the race goes on.
  game.controls.pad = down
  if ((quiet -= dt) > 0) return
  if (box && (all.includes(B) || box === sheet && all.includes(START))) return box.close()
  if (all.includes(B) && !menu.hidden) return back()
  if (!room.contains(now) && (way || all.includes(A))) return room === open() && !menu.hidden ? ready() : room.querySelector('button:enabled:not([hidden])')?.focus()
  if (now.type === 'range' && /Left|Right/.test(way)) { way === 'ArrowLeft' ? now.stepDown() : now.stepUp(); return void now.dispatchEvent(new Event('input')) }
  if (way) step(room, way); if (all.includes(A)) now.click()
}
addEventListener('pointerdown', () => document.body.classList.remove('pad'))

/** Chooses a way to play, and shows its first screen. */
function use(id) {
  if (game.playing) game.menu()
  const was = game.mode; game.mode = MODES.find(m => m.id === id); if (was !== game.mode) was.shut?.()
  if (was !== game.mode) game.mode.open?.(); go(game.mode.at)
}
async function choose(id) { if (game.mode.course) game.mode.course(id); else if (await game.travel(id)) go('ready') }

const frame = () => new Promise(d => requestAnimationFrame(() => requestAnimationFrame(d)))
let round = 0
/** Takes the pictures that are missing from the open screen, one at a time, so that the menu never sticks. `canvas.shoot` takes one. */
async function develop() { const mine = ++round; for (const c of open().querySelectorAll('canvas')) if (c.shoot) { await frame(); if (mine !== round || menu.hidden) return; const { shoot } = c; c.shoot = null; await shoot(c) } }

// Settings.
const RANGE = { dist: 'm', high: 'm', wide: '°' }, OWN = { id: '', name: 'As the course has it' }
/** Buttons to pick one from. `now` gives the id of the one that is on. */
const pills = []
function many(id, key, list, now, pick) { $(id).replaceChildren(...list.map(o => el('button', { data: { [key]: o.id }, on: () => { pick(o); mark() } }, o.name))); pills.push({ id, key, now }) }
function mark() {
  for (const { id, key, now } of pills) for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset[key] === now())
  for (const k in RANGE) { $(k).value = chase.set[k]; $(k + '-v').textContent = `${+(+chase.set[k]).toFixed(1)}${RANGE[k]}` } $('swing').checked = chase.set.swing
}
function mute(on) { sound.mute = on; try { localStorage.shoveMute = on ? 'yes' : 'no' } catch {} mark() }
many('sounds', 'sound', [{ id: 'on', name: 'On' }, { id: 'off', name: 'Off' }], () => sound.mute ? 'off' : 'on', o => mute(o.id === 'off'))
many('cameras', 'camera', VIEWS, () => VIEWS.find(v => ['dist', 'high', 'wide'].every(k => v[k] === chase.set[k]))?.id, ({ dist, high, wide }) => { Object.assign(chase.set, { dist, high, wide }); chase.save() })
many('schemes', 'scheme', [OWN, ...SCHEMES], () => look.scheme, o => game.restyle({ scheme: o.id })); many('places', 'place', [OWN, ...PLACES], () => look.place, o => game.restyle({ place: o.id }))
for (const k in RANGE) $(k).oninput = e => { chase.set[k] = +e.target.value; chase.save(); mark() }
$('swing').onchange = e => { chase.set.swing = e.target.checked; chase.save() }

// The screens.
for (const m of MODES) {
  if (m.css) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: m.css }))
  if (m.screens) menu.append(...m.screens); if (m.extras) $('extras').append(m.extras)
}
$('modes').inert = true; $('modes').append(...MODES.map(m => el('button', { className: 'tile', data: { mode: m.id }, on: () => use(m.id) }, el('b', { textContent: m.name }), el('span', { textContent: m.line }), el('img', { src: `art/${m.who}.svg`, alt: '' }))))
$('bring').append(...[1, 2].map(id => el('button', { className: 'gear', data: { gear: id }, on: () => { game.choose({ gear: id }); game.menu(); game.mode.brought?.() } }, el('img', { src: `art/${GEAR[id].id}.svg`, alt: '' }), el('b', { textContent: GEAR[id].name }), el('span', { textContent: GEAR[id].about }))))
menu.addEventListener('click', e => { if (e.target.closest('.back')) back() })
$('settings').onclick = () => go('settings'); $('play').onclick = $('again').onclick = game.start; $('change').onclick = leave
$('pause').onclick = () => game.mode.quick ? leave() : pause()
$('carry').onclick = () => sheet.close(); $('afresh').onclick = game.start; $('leave').onclick = leave; $('tweak').onclick = () => { sheet.close(); go('settings') }
addEventListener('resize', () => { game.resize(); fit() })

/** Fills in the courses there are to race. */
export function fill(list) {
  $('courses').replaceChildren(...list.map(l => { const c = card(l.name, l.about ?? '', l.picture && `art/course-${l.id}.jpg`, { data: { course: l.id }, on: () => choose(l.id) }), canvas = c.querySelector('canvas'); if (canvas) canvas.shoot = async () => game.photo(canvas, await game.load.url(l.id + '.json'), l.id); return c }))
}
/** Called whenever a race begins or ends. */
function shown() { if (over) turn(from); over = false; if (sheet.open) sheet.close(); settle() }
Object.assign(game, { mode: MODES[0], go, address, back, pause, leave, use, develop, mute, shown, steer })
