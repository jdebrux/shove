// What every mode shares: the scene, the camera, the controls, the course on show, and the race being drawn.
import { between, turning, CUE, TICK } from './race.js'
import { Pose } from './pose.js'
import { Chase } from './camera.js'
import { Screen } from './draw.js'
import { Controls } from './controls.js'
import { sound } from './sound.js'
import { buildCast } from './cast.js'
import { buildGear, GEAR } from './gear.js'
import { M, kit } from './kit.js'
import { buildWorld, PLACES } from './world.js'
import { SCHEMES, applyScheme } from './looks.js'
import * as words from './words.js'

export const $ = id => document.getElementById(id)
export const RACERS = 6
export const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]
export const place = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th')
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`
const phone = matchMedia('(pointer: coarse)').matches, detail = phone ? 0.7 : 1

const screen = new Screen($('view')), chase = new Chase(), poses = Array.from({ length: RACERS }, (_, n) => new Pose(n))
const cast = buildCast(detail), gear = buildGear(detail, cast); screen.scene.add(cast.root, gear.root)
let bank = 0, last = 0

/** The one shared state. Modes read it, and change it only through the functions below. */
export const game = {
  screen, chase, poses, cast, sound, phone, detail,
  /** The race being drawn, which of its racers is the player, and whether a person is playing it. */
  race: null, me: 0, playing: false, paused: false, time: 0,
  /** The mode chosen on the menu. page/modes.js says what one can do. */
  mode: null,
  /** The course on show, what is drawn of it, and the picks made on the menu. */
  course: null, view: null, pick: { course: '', place: '', scheme: '', gear: 1 },
  /** The courses on the menu, and what loads one: `load.url(address)` or `load.bytes(bytes)`. */
  list: [], load: null,
  tell: words.tell, choose, visit, travel, enter, show, menu, start, pause, end, order, puff, resize: () => screen.resize(chase.lens),
}
const { pick } = game

// The course, the place it is set in, and the colours are all chosen separately.
const courses = new Map(), worlds = new Map()
let trips = 0
/** Colours and place fall back to the first of each, because a level can name ones this page does not have. */
function choose(next) {
  Object.assign(pick, next); if (!GEAR[pick.gear]) pick.gear = 1
  if (!PLACES.some(p => p.id === pick.place)) pick.place = PLACES[0].id
  const scheme = SCHEMES.find(s => s.id === pick.scheme) || SCHEMES[0], { level } = game.course; pick.scheme = scheme.id
  const key = pick.course + '/' + pick.place, view = game.view = worlds.get(key) ?? buildWorld(detail, level, pick.place)
  // The last few worlds are kept, so switching back is instant.
  worlds.delete(key); worlds.set(key, view); screen.scene.add(view.root)
  for (const [k, w] of worlds) { w.root.visible = w === view; if (worlds.size > 4 && w !== view) { w.dispose(); worlds.delete(k) } }
  chase.lens.far = view.reach; chase.sea = level.sea; applyScheme(scheme, view.space)
  for (const k of ['course', 'place', 'scheme', 'gear']) document.querySelectorAll(`[data-${k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[k] === String(pick[k])))
  $('about').textContent = GEAR[pick.gear].about
  try { localStorage.pierPick = JSON.stringify(pick) } catch {}
}
function visit(id) { choose({ place: id, scheme: PLACES.find(p => p.id === id).scheme }) }
/** Shows a loaded course, in the place and colours it was made for unless `as` says otherwise. Every different course MUST have its own `id`. */
function enter(course, id, as = {}) { trips++; game.course = course; choose({ course: id, place: course.level.place, scheme: course.level.colours, ...as }) }
/** Loads a course from the menu, and races rivals round it behind the menu. */
async function travel(id, as) {
  const trip = ++trips
  if (!courses.has(id)) courses.set(id, await game.load.url(id + '.json'))
  // Another course was picked while this one loaded.
  if (trip !== trips) return
  enter(courses.get(id), id, as); menu()
  try { history.replaceState(null, '', '#' + id) } catch {}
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
  game.race.racers.forEach(r => { if (r.on && r.stun <= 0 && Math.hypot(r.vx, r.vz) > 7.2 && Math.random() < dt * 5) puff(r.x, r.y + 0.1, r.z, 1, 0.8, 0.5) })
}

/** Turns what happened in a tick into sound and dust. */
function hear(event) {
  const { cue, who, x, y, z, force } = event, mine = who === game.me, me = game.race.racers[game.me], near = Math.hypot(x - me.x, z - me.z) < 14
  if (cue === CUE.JUMPED) { puff(x, y + 0.1, z, 3, 1.4, 0.7); if (mine) sound.play('jump') }
  if (cue === CUE.LANDED) { poses[who].squash = force; if (force > 0.4) { puff(x, y + 0.1, z, 4, 1.8, 0.8); if (mine) sound.play('land') } }
  if (cue === CUE.SPLASHED) { puff(x, game.course.level.sea - 0.2, z, 9, 6, 1.6); if (near) sound.play(game.view.fall.sound) }
  if (cue === CUE.KNOCKED) { puff(x, y + 1, z, 5, 3, 0.8); if (near) sound.play('hit') }
  if (cue === CUE.SWUNG && mine) sound.play('swing')
  if (cue === CUE.SAVED && mine) sound.play('save')
  if (cue === CUE.FINISHED && mine && game.playing) game.mode.finish?.(me)
  words.hear(game, event, near)
  if (game.playing) game.mode.hear?.(event, near)
}

/** Swaps in a race to draw. `me` is the player's seat, and `playing` is false for the race behind the menu. */
function show(race, { me = 0, playing = true } = {}) {
  if (game.paused) pause()
  game.race?.close(); Object.assign(game, { race, me, playing }); bank = 0
  const r = race.racers[me]; chase.cut(r.face, r.y); words.fresh(race)
  $('intro').hidden = playing; $('end').hidden = true; $('big').textContent = ''
  for (const id of ['hud', 'gear', 'pause', 'menu']) $(id).hidden = !playing
  if (playing) $('view').focus()
}
/** Back to the menu, with rivals racing each other behind it. */
function menu() {
  if (game.playing) game.mode.leave?.()
  const race = game.course.start({ seed: seed(), people: 0, total: RACERS }); while (race.countdown > 0) race.step()
  show(race, { playing: false })
}
function start() { sound.wake(); game.mode.start() }
function pause() { if (!game.playing && !game.paused || game.mode.live) return; const p = game.paused = !game.paused; $('pause').textContent = p ? 'Play on' : 'Freeze'; $('pause').setAttribute('aria-pressed', p) }
/** The racers, from first to last. */
function order() { return [...game.race.racers].sort((a, b) => (a.finish || 1e6) - (b.finish || 1e6) || b.along - a.along) }
/** Shows the card that ends a race. */
function end(title, text) { game.tell(''); $('end').hidden = false; $('gear').hidden = true; $('place').textContent = title; $('sum').textContent = text }

const controls = game.controls = new Controls($('view'), {
  stick: $('stick'), buttons: { jump: $('t-jump'), shove: $('t-shove'), left: $('g-left'), right: $('g-right') }, playing: () => game.playing, look: d => chase.spin += d,
  key(code) {
    if (game.mode.key?.(code)) return true
    const n = /^Digit([1-9])$/.exec(code)
    if (n && SCHEMES[n[1] - 1]) choose({ scheme: SCHEMES[n[1] - 1].id })
    else if (code === 'KeyT') visit(PLACES[(PLACES.findIndex(p => p.id === pick.place) + 1) % PLACES.length].id)
    else if (code === 'KeyP') pause()
    else if (code === 'Escape' && game.playing) menu()
    else if (code === 'KeyM') game.mute(!sound.mute)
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
  if (left !== was) sound.play(left ? 'tick' : 'go')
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
  poses.forEach((p, i) => {
    const g = cast.racers[i]; if (!race.racers[i]) { g.visible = false; return }
    p.apply(g, !chase.set.swing)
    // A rival right in front of the camera would hide everything else.
    if (i !== ME && g.position.distanceTo(chase.lens.position) < 2.4) g.visible = false
  })
  // Puffs shrink near the lens, so a scuffle never hides who took what.
  puffs.forEach((p, i) => { const o = dust[i]; o.visible = p.left > 0; if (o.visible) { o.position.set(p.x, p.y, p.z); o.scale.setScalar(Math.max(0.01, p.size * Math.sin(p.left * Math.PI * 0.85 + 0.3) * Math.min(1, Math.max(0, (o.position.distanceTo(chase.lens.position) - 2.5) / 4)))) } })
  const at = poses[ME].at, hint = running ? race.hint(ME) : null
  gear.draw(race, poses, chase.lens, hint, ME, game.time, t); if (hint) words.showGear(race.racers[ME], hint, ME)
  race.draw?.(t)
  if (playing) game.mode.draw?.(t)
  screen.draw(chase.lens, at.x + Math.sin(chase.yaw) * 15, at.z + Math.cos(chase.yaw) * 15, playing && at, game.time)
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
  screen.tune(real, now, chase.lens)
  if (game.mode.frame?.(dt)) return
  if (!game.paused) {
    game.time += dt; bank += dt * (game.race.pace ?? 1)
    while (bank >= TICK) { bank -= TICK; step() }
    if (!game.playing && game.race.racers.every(r => r.finish)) menu()
    const { race } = game, t = bank / TICK, me = race.racers[game.me]
    race.racers.forEach((r, i) => poses[i].advance(r, t, dt, game.time))
    words.fade(dt); movePuffs(dt); chase.follow(me, poses[game.me], race, dt, controls.drag)
    if (game.playing) { banner(me); words.advise(game, me) }
  }
  draw(bank / TICK)
}
export function run() { requestAnimationFrame(t => { last = t; frame(t); $('load').remove(); $('play').disabled = false }) }
