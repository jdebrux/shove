// What every mode shares: the scene, the camera, the controls, the course on show, and the race being drawn.
import * as T from 'three'
import { between, turning, CUE, TICK } from './race.js'
import { Pose } from './pose.js'
import { Chase } from './camera.js'
import { Film } from './film.js'
import { Screen } from './draw.js'
import { Controls } from './controls.js'
import { sound } from './sound.js'
import { buildCast } from './cast.js'
import { buildHits } from './hits.js'
import { buildGear, GEAR } from './gear.js'
import { M, kit } from './kit.js'
import { buildWorld, PLACES } from './world.js'
import { SCHEMES, U, applyScheme } from './looks.js'
import * as words from './words.js'

export const $ = id => document.getElementById(id)
export const RACERS = 6
export const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]
export const place = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th')
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`
const phone = matchMedia('(pointer: coarse)').matches, detail = phone ? 0.7 : 1

const screen = new Screen($('view')), chase = new Chase(), film = new Film(), poses = Array.from({ length: RACERS }, (_, n) => new Pose(n))
const cast = buildCast(detail), gear = buildGear(detail, cast), hits = buildHits(screen.scene); screen.scene.add(cast.root, gear.root)
let bank = 0, last = 0, drawn = 0

/** The one shared state. Modes read it, and change it only through its functions. page/menu.js adds a few more. */
export const game = {
  screen, chase, film, poses, cast, sound, phone, detail,
  /** The race being drawn, which of its racers is the player, and whether a person is playing it. */
  race: null, me: 0, playing: false, paused: false, time: 0,
  /** The mode chosen on the menu. page/modes.js says what one can do. */
  mode: null,
  /** The course on show, what is drawn of it, and the picks made on the menu. */
  course: null, view: null, pick: { course: '', place: '', scheme: '', gear: 1 },
  /** The scenery and colours the player wants on every course. An empty one leaves it to the course. */
  look: { place: '', scheme: '' },
  /** Whether a screen of the menu fills the window, so that keys for the race do nothing. */
  covered: false,
  /** Whether rivals race behind the menu, watched by the camera in page/film.js. */
  backdrop: false,
  /** The courses on the menu, and what loads one: `load.url(address)` or `load.bytes(bytes)`. */
  list: [], load: null,
  tell: words.tell, choose, wear, restyle, travel, enter, photo, show, menu, start, end, order, puff, resize: () => screen.resize(chase.lens),
}
const { pick, look } = game

// The course, the place it is set in, and the colours are all chosen separately.
const courses = new Map(), worlds = new Map()
let trips = 0
/** What is drawn of a course in a place. The last few are kept, so switching back is instant. */
function world(id, level, place) {
  const key = id + '/' + place, view = worlds.get(key) ?? buildWorld(detail, level, place)
  worlds.delete(key); worlds.set(key, view); screen.scene.add(view.root)
  for (const [k, w] of worlds) { w.root.visible = w === view; if (worlds.size > 5 && w !== view && w !== game.view) { w.dispose(); worlds.delete(k) } }
  return view
}
const paint = (scheme, space) => applyScheme(SCHEMES.find(s => s.id === scheme), space)
/** Colours and place fall back to the first of each, because a level can name ones this page does not have. */
function known({ place, scheme }) { return { place: (PLACES.find(p => p.id === place) ?? PLACES[0]).id, scheme: (SCHEMES.find(s => s.id === scheme) ?? SCHEMES[0]).id } }
function choose(next) {
  Object.assign(pick, next); Object.assign(pick, known(pick)); if (!GEAR[pick.gear]) pick.gear = 1
  const { level } = game.course, view = game.view = world(pick.course, level, pick.place); chase.lens.far = view.reach; chase.sea = level.sea; paint(pick.scheme, view.space)
  document.querySelectorAll('[data-gear]').forEach(b => b.setAttribute('aria-pressed', b.dataset.gear === String(pick.gear)))
  // Only a course that is there next time is worth remembering.
  if (game.list.some(l => l.id === pick.course) || pick.course.startsWith('my-')) game.last = pick.course
  try { localStorage.pierPick = JSON.stringify({ course: game.last, gear: pick.gear }) } catch {}
}
/** The place and colours to show a level in. Scenery from somewhere else brings its own colours. */
function wear(level) { return { place: look.place || level.place, scheme: look.scheme || (look.place ? PLACES.find(p => p.id === look.place).scheme : level.colours) } }
/** Changes what the player wants every course to look like. */
function restyle(next) { Object.assign(look, next); try { localStorage.shoveLook = JSON.stringify(look) } catch {} choose(game.mode.dress?.() ?? wear(game.course.level)) }
/** Shows a loaded course, in the place and colours it was made for unless `as` says otherwise. Every different course MUST have its own `id`. */
function enter(course, id, as = {}) { trips++; game.course = course; choose({ course: id, place: course.level.place, scheme: course.level.colours, ...as }) }
/** Loads a course from the menu, and lines everyone up on it behind the menu. */
async function travel(id, as) {
  const trip = ++trips
  if (!courses.has(id)) courses.set(id, await game.load.url(id + '.json'))
  // Another course was picked while this one loaded.
  if (trip !== trips) return false
  const course = courses.get(id); enter(course, id, { ...wear(course.level), ...as }); menu(); return true
}

const above = new T.PerspectiveCamera(40, 1, 1, 3000)
/** Takes a picture of a course from above. */
function photo(canvas, { level }, id, as = {}) {
  const { place, scheme } = known({ place: level.place, scheme: level.colours, ...as }), view = world(id, level, place), all = [...level.blocks, ...level.rafts.map(r => ({ x0: r.x - r.half_x, x1: r.x + r.half_x, z0: r.z - r.half_z, z1: r.z + r.half_z }))]
  const least = k => Math.min(...all.map(b => b[k])), most = k => Math.max(...all.map(b => b[k])), x = (least('x0') + most('x1')) / 2, z = (least('z0') + most('z1')) / 2, far = Math.hypot(most('x1') - least('x0'), most('z1') - least('z0')) / 2 / Math.tan(20 * Math.PI / 180) * 0.8
  const hidden = [cast.root, gear.root, hits.root, dust[0].parent].map(o => [o, o.visible]); hidden.forEach(([o]) => { o.visible = false }); paint(scheme, view.space); U.uHazeK.value = 0
  const { width, height } = screen.gl.domElement, side = Math.min(width, height); above.aspect = width / height; above.fov = 2 * Math.atan(Math.tan(20 * Math.PI / 180) * height / side) * 180 / Math.PI; above.position.set(x + far * 0.42, far * 0.62, z + far * 0.66); above.lookAt(x, 0, z); above.updateProjectionMatrix()
  screen.draw(above, x, z, null, 0); canvas.width = canvas.height = Math.min(640, side); canvas.getContext('2d').drawImage(screen.gl.domElement, (width - side) / 2, (height - side) / 2, side, side, 0, 0, canvas.width, canvas.height)
  hidden.forEach(([o, was]) => { o.visible = was }); if (view !== game.view) { view.root.visible = false; game.view.root.visible = true } paint(pick.scheme, game.view.space)
  // The screen was borrowed, so the race goes back on it before anyone sees.
  if (game.race) draw(bank / TICK)
}

// Puffs of dust and spray.
const puffs = Array.from({ length: 40 }, () => ({ left: 0 }))
let nextPuff = 0
const dust = (() => { const k = kit(detail), all = puffs.map(() => { const g = k.group(k.root); k.put(g, k.ball(0.3, 18), M('cream', 'plain', { air: 1 })); return g }); k.bake(all); screen.scene.add(k.root); return all })()
function puff(x, y, z, many, speed, size) {
  for (; many > 0; many--) Object.assign(puffs[nextPuff = (nextPuff + 1) % puffs.length], { left: 1, x, y, z, vx: (Math.random() - 0.5) * speed * 2, vy: Math.random() * speed, vz: (Math.random() - 0.5) * speed * 2, size: size * (0.6 + Math.random() * 0.8) })
}
function movePuffs(dt) {
  for (const p of puffs) if (p.left > 0) { p.left -= dt * 1.8; p.vy -= dt * 3; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt }
  game.race.racers.forEach(r => { if (r.on && r.stun <= 0 && (r.sliding || Math.hypot(r.vx, r.vz) > 14) && Math.random() < dt * 5) puff(r.x, r.y + 0.1, r.z, 1, 0.8, 0.5) })
}

/** Turns what happened in a tick into sound and dust. */
function hear(event) {
  // A race behind the menu makes dust, and no noise.
  const { cue, who, x, y, z, force } = event, mine = game.playing && who === game.me, me = game.race.racers[game.me], near = game.playing && Math.hypot(x - me.x, z - me.z) < 14
  if (cue === CUE.JUMPED) { puff(x, y + 0.1, z, 3, 1.4, 0.7); if (mine) sound.play('jump') }
  if (cue === CUE.LANDED) { poses[who].squash = force; if (force > 0.4) { puff(x, y + 0.1, z, 4, 1.8, 0.8); if (mine) sound.play('land') } }
  if (cue === CUE.SPLASHED) { puff(x, game.course.level.sea - 0.2, z, 9, 6, 1.6); if (near) sound.play(game.view.fall.sound) }
  if (cue === CUE.KNOCKED) { puff(x, y + 1, z, 5, 3, 0.8); if (near) sound.play('hit') }
  if (cue === CUE.HIT) {
    // The camera kicks hard for a hit the player is in, and only a little for one they see.
    const close = game.playing ? Math.min(1, Math.max(0, 1 - (Math.hypot(x - me.x, z - me.z) - 3) / 16)) * (mine || me.stop > 0 ? 1 : 0.25) : 0
    hits.flash(x, y + 1, z, 1 + force); puff(x, y + 1, z, 4 + Math.round(4 * force), 4 + 4 * force, 0.6); chase.jolt((0.3 + 0.35 * force) * close, (0.5 + 0.5 * force) * close)
    if (near) sound.thud(force)
  }
  if (cue === CUE.BOWLED) { hits.flash(x, y + 1, z, 1.6); if (near) sound.play('bolt') }
  if (cue === CUE.SLAMMED) { hits.flash(x, y + 1, z, 2); puff(x, y + 1, z, 6, 5, 0.7); if (near) sound.thud(1) }
  if (cue === CUE.MISSED && mine) sound.play('nope')
  if (cue === CUE.ROLLED) { puff(x, y + 0.2, z, 5, 3, 0.6); if (mine) sound.play('lay') }
  // A shove close by is heard as it starts, which is the warning to slide under it.
  if (cue === CUE.SWUNG && (mine || game.playing && Math.hypot(x - me.x, z - me.z) < 4)) sound.play('swing')
  if (cue === CUE.SLID) { puff(x, y + 0.1, z, 3, 1.6, 0.6); if (mine) sound.play('swing') }
  if (cue === CUE.SAVED && mine) sound.play('save')
  if (cue === CUE.FINISHED && mine && game.playing) game.mode.finish?.(me)
  words.hear(game, event, near)
  if (game.playing) game.mode.hear?.(event, near)
}

/** Swaps in a race to draw. `me` is the player's seat, and `playing` is false for the race behind the menu. */
function show(race, { me = 0, playing = true } = {}) {
  game.paused = false; game.race?.close(); Object.assign(game, { race, me, playing }); bank = 0
  const r = race.racers[me]; chase.cut(r.face, r.y); film.cut(); words.fresh(race)
  $('end').hidden = true; $('big').textContent = ''; $('gear').hidden = $('hud').hidden = !playing
  game.shown(); if (playing) $('view').focus()
}
/** Swaps the race for one that has not begun, to go behind the menu. The player has `gear` on their back. */
function menu(gear = pick.gear) {
  if (game.playing) game.mode.leave?.()
  show(game.course.start({ seed: seed(), people: 0, total: RACERS, gear }), { playing: false })
}
function start() { sound.wake(); game.mode.start() }
/** The racers, from first to last. */
function order() { return [...game.race.racers].sort((a, b) => (a.finish || 1e6) - (b.finish || 1e6) || b.along - a.along) }
/** Shows the card that ends a race. Either button can be left out with null. */
function end(title, text, { again = 'Race again', change = 'Change course' } = {}) {
  game.tell(''); $('end').hidden = false; $('gear').hidden = $('pause').hidden = true; $('place').textContent = title; $('sum').textContent = text
  for (const [id, words] of [['again', again], ['change', change]]) { $(id).hidden = !words; $(id).textContent = words ?? '' }
}

const controls = game.controls = new Controls($('view'), {
  stick: $('stick'), buttons: { jump: $('t-jump'), shove: $('t-shove'), slide: $('t-slide'), left: $('g-left'), right: $('g-right') }, playing: () => game.playing && $('menu').hidden && !$('paused').open, look: d => chase.turn(d),
  key(code) {
    if (game.mode.key?.(code)) return true
    if (document.querySelector('dialog[open]:not(#paused)')) return false
    const n = /^Digit([1-9])$/.exec(code)
    if (code === 'Escape') game.back()
    else if (code === 'KeyP' && game.playing) game.pause()
    else if (code === 'KeyM') game.mute(!sound.mute)
    else if (game.covered) return false
    else if (n && SCHEMES[n[1] - 1]) restyle({ scheme: SCHEMES[n[1] - 1].id })
    else if (code === 'KeyT') restyle({ place: PLACES[(PLACES.findIndex(p => p.id === pick.place) + 1) % PLACES.length].id })
    else return false
    return true
  },
})

function step() {
  const { race } = game, was = Math.ceil(race.countdown)
  if (game.playing) { const w = controls.direction(chase.heading); race.wish(game.me, w.x, w.z, controls.presses()) }
  gear.remember(race); race.step(); race.events.forEach(hear)
  if (game.playing) game.mode.tick?.()
  const left = Math.ceil(race.countdown)
  if (left !== was && game.playing) sound.play(left ? 'tick' : 'go')
}

function draw(t) {
  const { race, view, me: ME, playing } = game, { rollers, rafts } = game.course.level, running = playing && !race.racers[ME].finish
  view.spinners.forEach((g, i) => g.rotation.set(0, turning(race.spinners[i], t), Math.PI / 2))
  view.rollers.forEach((g, i) => { g.position.x = between(race.rollers[i], t); g.rotation.z = -g.position.x / rollers[i].radius })
  view.poppers.forEach((g, i) => { const up = race.poppers?.[i] ? between(race.poppers[i], t) : 0; g.visible = up > 0; g.position.y = g.userData.y + up * g.userData.high })
  view.rafts.forEach((g, i) => { const d = between(race.rafts[i], t), r = rafts[i]; g.position.x = r.x + (r.turned ? 0 : d); g.position.z = r.z + (r.turned ? d : 0) })
  // Only the next corner has its arrow, because several at once point every way.
  const next = view.arrows.find(g => g.userData.mile > race.racers[ME].along - 3); view.arrows.forEach(g => g.visible = g === next)
  view.gates.forEach((g, i) => g.draw(race.gates[i], race, poses, running ? ME : null, chase.lens, game.time, t))
  const aim = running ? race.mark(ME) : -1
  hits.frame(game.time, chase.lens, aim >= 0 ? poses[aim].at : null)
  poses.forEach((p, i) => {
    const g = cast.racers[i]; if (!race.racers[i]) { g.visible = false; return }
    p.apply(g, !chase.set.swing); hits.body(g, p, race.racers[i], i, game.time)
    // A rival right in front of the camera would hide everything else.
    if (i !== ME && g.position.distanceTo(chase.lens.position) < 2.4) g.visible = false
  })
  // Puffs shrink near the lens, so a scuffle never hides who took what.
  puffs.forEach((p, i) => { const o = dust[i]; o.visible = p.left > 0; if (o.visible) { o.position.set(p.x, p.y, p.z); o.scale.setScalar(Math.max(0.01, p.size * Math.sin(p.left * Math.PI * 0.85 + 0.3) * Math.min(1, Math.max(0, (o.position.distanceTo(chase.lens.position) - 2.5) / 4)))) } })
  const at = poses[ME].at, hint = running ? race.hint(ME) : null, far = game.backdrop ? 0 : 15, focus = game.backdrop ? film.look : at
  gear.draw(race, poses, chase.lens, hint, ME, game.time, t); if (hint) words.showGear(race.racers[ME], hint, ME)
  race.draw?.(t)
  if (playing) game.mode.draw?.(t)
  screen.draw(chase.lens, focus.x + Math.sin(chase.heading) * far, focus.z + Math.cos(chase.heading) * far, playing && at, game.time)
}

function banner(me) {
  const { race } = game, holding = race.gates.find(g => g.holder === game.me)
  const text = race.countdown > 0 ? String(Math.ceil(race.countdown)) : race.clock < 0.7 ? 'Go!' : me.out > 0 ? game.view.fall.word : holding ? String(Math.ceil(holding.left)) : ''
  const now = { big: text, pos: place(order().indexOf(me) + 1), clock: (me.finish || race.clock).toFixed(1), ...game.mode.banner?.(me) }
  for (const id in now) if ($(id).textContent !== now[id]) $(id).textContent = now[id]
}

function frame(now) {
  requestAnimationFrame(frame)
  const real = (now - last) / 1000, dt = Math.min(0.05, Math.max(0.001, real)); last = now
  if (game.mode.frame?.(dt)) return
  game.steer(dt)
  // Behind the menu, half as many frames are plenty, and save battery.
  if (!game.playing && now - drawn < 30) return
  const passed = Math.min(0.05, Math.max(0.001, (now - drawn) / 1000)); drawn = now
  if (game.playing) screen.tune(real, now, chase.lens)
  if (!game.paused) {
    game.time += passed; bank += passed * (game.race.pace ?? 1)
    // Behind the last screen everyone waits at the start.
    while (bank >= TICK) { bank -= TICK; if (game.playing || game.backdrop) step() }
    // A race behind the menu that is over, or stuck, starts again.
    if (game.backdrop && (game.race.racers.every(r => r.finish) || game.race.clock > 240)) menu()
    const { race } = game, t = bank / TICK, me = race.racers[game.me]
    // Anyone frozen by a hit holds the pose they were in.
    race.racers.forEach((r, i) => { if (!r.stop) poses[i].advance(r, t, passed, game.time) })
    words.fade(passed); movePuffs(passed)
    if (game.backdrop) film.follow(chase.lens, race, poses, game.course.level, passed)
    else { chase.follow(me, poses[game.me], race, me.stop ? 0 : passed); chase.shake(game.time, passed) }
    if (game.playing) { banner(me); words.advise(game, me) }
  } else if (!$('menu').hidden) chase.follow(game.race.racers[game.me], poses[game.me], game.race, passed) // Camera settings show at once, even while paused.
  draw(bank / TICK)
}
export function run() { requestAnimationFrame(t => { last = t; frame(t); document.body.classList.add('live'); $('load').remove(); $('modes').inert = false }) }
