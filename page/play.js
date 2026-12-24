// Ties the page together: loads a race, passes on what the player wants, and draws the result.
import { loadRules, between, turning, CUE, TICK } from './race.js'
import { Pose } from './pose.js'
import { Chase } from './camera.js'
import { Screen } from './draw.js'
import { Controls } from './controls.js'
import { sound } from './sound.js'
import { buildWorld, PLACES } from './world.js'
import { SCHEMES, applyScheme } from './looks.js'

const $ = id => document.getElementById(id), ME = 0, RACERS = 6
const phone = matchMedia('(pointer: coarse)').matches, plural = (n, one, many) => `${n} ${n === 1 ? one : many}`
const place = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th')
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]

const screen = new Screen($('view')), chase = new Chase(), poses = Array.from({ length: RACERS }, (_, n) => new Pose(n))
let race, open, playing = false, paused = false, time = 0, bank = 0, last = 0

// Place and colours are chosen separately. Each place is built when first visited.
const views = {}, pick = { place: 'pier', scheme: 'day' }
let view
function choose(next) {
  Object.assign(pick, next)
  if (!PLACES.some(p => p.id === pick.place)) pick.place = 'pier'
  const scheme = SCHEMES.find(s => s.id === pick.scheme) || SCHEMES[0]; pick.scheme = scheme.id
  if (!views[pick.place]) { views[pick.place] = buildWorld(phone ? 0.7 : 1, pick.place); screen.scene.add(views[pick.place].root) }
  view = views[pick.place]
  for (const v of Object.values(views)) v.root.visible = v === view
  applyScheme(scheme)
  for (const k of ['place', 'scheme']) document.querySelectorAll(`[data-${k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[k] === pick[k]))
  try { localStorage.pierPick = JSON.stringify(pick) } catch {}
}
const visit = id => choose({ place: id, scheme: PLACES.find(p => p.id === id).scheme })

// Puffs of dust and spray.
const puffs = Array.from({ length: 40 }, () => ({ left: 0 }))
let nextPuff = 0
function puff(x, y, z, many, speed, size) {
  for (; many > 0; many--) Object.assign(puffs[nextPuff = (nextPuff + 1) % puffs.length], { left: 1, x, y, z, vx: (Math.random() - 0.5) * speed * 2, vy: Math.random() * speed, vz: (Math.random() - 0.5) * speed * 2, size: size * (0.6 + Math.random() * 0.8) })
}
function movePuffs(dt) {
  for (const p of puffs) if (p.left > 0) { p.left -= dt * 1.8; p.vy -= dt * 3; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt }
  race.racers.forEach(r => { if (r.on && r.stun <= 0 && Math.hypot(r.vx, r.vz) > 7.2 && Math.random() < dt * 5) puff(r.x, r.y + 0.1, r.z, 1, 0.8, 0.5) })
}

/** Turns what happened in a tick into sound and dust. */
function hear({ cue, who, x, y, z, force }) {
  const mine = who === ME, me = race.racers[ME], near = Math.hypot(x - me.x, z - me.z) < 14
  if (cue === CUE.JUMPED) { puff(x, y + 0.1, z, 3, 1.4, 0.7); if (mine) sound.play('jump') }
  if (cue === CUE.LANDED) { poses[who].squash = force; if (force > 0.4) { puff(x, y + 0.1, z, 4, 1.8, 0.8); if (mine) sound.play('land') } }
  if (cue === CUE.SPLASHED) { puff(x, -5.6, z, 9, 6, 1.6); if (near) sound.play('splash') }
  if (cue === CUE.KNOCKED) { puff(x, y + 1, z, 5, 3, 1); if (near) sound.play('hit') }
  if (cue === CUE.SWUNG && mine) sound.play('swing')
  if (cue === CUE.SAVED && mine) sound.play('save')
  if (cue === CUE.FINISHED && mine && playing) finish(me)
}

// Race flow.
function begin(people) {
  race?.close()
  race = open({ seed: seed(), people, total: RACERS })
  chase.cut(race.racers[ME].face); bank = 0
}
/** Rivals race each other behind the title. */
function demo() { playing = false; begin(0); while (race.countdown > 0) race.step() }
function start() {
  sound.wake(); begin(1); playing = true; if (paused) pause()
  $('intro').hidden = $('end').hidden = true; $('hud').hidden = $('pause').hidden = false; $('view').focus()
}
function pause() { if (!playing) return; paused = !paused; $('pause').textContent = paused ? 'Play on' : 'Freeze'; $('pause').setAttribute('aria-pressed', paused) }
const order = () => [...race.racers].sort((a, b) => (a.finish || 1e6) - (b.finish || 1e6) || b.along - a.along)
function finish(me) {
  $('end').hidden = false; $('place').textContent = `You came ${place(order().indexOf(me) + 1)}`
  $('sum').textContent = `${me.finish.toFixed(1)} seconds, ${plural(me.falls, 'fall', 'falls')}, ${plural(me.shoves, 'shove', 'shoves')} landed`
}

const controls = new Controls($('view'), {
  stick: $('stick'), buttons: { jump: $('t-jump'), shove: $('t-shove') }, playing: () => playing, look: d => chase.spin += d,
  key(code) {
    const n = /^Digit([1-5])$/.exec(code)
    if (n) choose({ scheme: SCHEMES[n[1] - 1].id })
    else if (code === 'KeyT') visit(PLACES[(PLACES.findIndex(p => p.id === pick.place) + 1) % PLACES.length].id)
    else if (code === 'KeyP') pause()
    else if (code === 'KeyM') mute(!sound.mute)
    else return false
    return true
  },
})

function step() {
  const was = Math.ceil(race.countdown)
  if (playing) { const w = controls.direction(chase.heading); race.wish(ME, w.x, w.z, controls.presses()) }
  race.step(); race.events.forEach(hear)
  const left = Math.ceil(race.countdown)
  if (left !== was) sound.play(left ? 'tick' : 'go')
}

function draw(t) {
  view.bar.rotation.set(0, turning(race.spinners[0], t), Math.PI / 2)
  view.cart.position.x = between(race.rollers[0], t); view.cart.rotation.z = -view.cart.position.x / 0.72
  view.rafts.forEach((g, i) => g.position.x = between(race.rafts[i], t))
  poses.forEach((p, i) => p.apply(view.racers[i], !chase.set.swing))
  puffs.forEach((p, i) => { const o = view.puffs[i]; o.visible = p.left > 0; if (o.visible) { o.position.set(p.x, p.y, p.z); o.scale.setScalar(Math.max(0.01, p.size * Math.sin(p.left * Math.PI * 0.85 + 0.3))) } })
  const me = poses[ME].at
  screen.draw(chase.lens, me.x + Math.sin(chase.yaw) * 15, me.z + Math.cos(chase.yaw) * 15, time)
}

function banner(me) {
  const text = race.countdown > 0 ? String(Math.ceil(race.countdown)) : race.clock < 0.7 ? 'Go!' : me.out > 0 ? 'Splash!' : ''
  const at = place(order().indexOf(me) + 1), clock = (me.finish || race.clock).toFixed(1)
  for (const [id, s] of [['big', text], ['pos', at], ['clock', clock]]) if ($(id).textContent !== s) $(id).textContent = s
}

function frame(now) {
  requestAnimationFrame(frame)
  const real = (now - last) / 1000, dt = Math.min(0.05, Math.max(0.001, real)); last = now
  screen.tune(real, now, chase.lens)
  if (!paused) {
    time += dt; bank += dt
    while (bank >= TICK) { bank -= TICK; step() }
    if (!playing && race.racers.every(r => r.finish)) demo()
    const t = bank / TICK, me = race.racers[ME]
    race.racers.forEach((r, i) => poses[i].advance(r, t, dt, time))
    movePuffs(dt); chase.follow(me, poses[ME], race, dt, controls.drag)
    if (playing) banner(me)
  }
  draw(bank / TICK)
}

// Settings.
const RANGE = { dist: 'm', high: 'm', wide: '°' }
function showSettings() { for (const k in RANGE) { $(k).value = chase.set[k]; $(k + '-v').textContent = `${+(+chase.set[k]).toFixed(1)}${RANGE[k]}` } $('swing').checked = chase.set.swing }
function mute(on) { sound.mute = $('mute').checked = on }
for (const k in RANGE) $(k).oninput = e => { chase.set[k] = +e.target.value; chase.save(); showSettings() }
$('swing').onchange = e => { chase.set.swing = e.target.checked; chase.save() }
$('mute').onchange = e => mute(e.target.checked)
$('reset').onclick = () => { chase.restore(); showSettings() }
$('play').onclick = $('again').onclick = start
$('pause').onclick = () => { pause(); $('view').focus() }
for (const [id, k, list, go] of [['places', 'place', PLACES, visit], ['schemes', 'scheme', SCHEMES, s => choose({ scheme: s })]]) {
  $(id).replaceChildren(...list.map(l => { const b = document.createElement('button'); b.dataset[k] = l.id; b.textContent = l.name; b.onclick = () => { go(l.id); $('view').focus() }; return b }))
}

let saved = {}
try { saved = JSON.parse(localStorage.pierPick || '{}') } catch {}
choose(saved); showSettings(); screen.resize(chase.lens)
addEventListener('resize', () => screen.resize(chase.lens))
open = await loadRules('race.wasm', 'pier.json')
demo()
requestAnimationFrame(t => { last = t; frame(t); $('load').remove(); $('play').disabled = false })

// For tests, and for poking at a race from the browser console.
globalThis.shove = { get race() { return race }, get paused() { return paused }, pick, screen, chase, poses, start, choose, visit }
