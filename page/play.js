// Ties the page together: loads a race, passes on what the player wants, and draws the result.
import { loadRules, between, turning, CUE, TICK } from './race.js'
import { Pose } from './pose.js'
import { Chase } from './camera.js'
import { Screen } from './draw.js'
import { Controls } from './controls.js'
import { sound } from './sound.js'
import { buildCast, NAMES } from './cast.js'
import { buildGear, GEAR } from './gear.js'
import { M, kit } from './kit.js'
import { buildWorld, PLACES } from './world.js'
import { SCHEMES, applyScheme } from './looks.js'

const $ = id => document.getElementById(id), ME = 0, RACERS = 6
const phone = matchMedia('(pointer: coarse)').matches, detail = phone ? 0.7 : 1, plural = (n, one, many) => `${n} ${n === 1 ? one : many}`
const place = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th')
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]

const screen = new Screen($('view')), chase = new Chase(), poses = Array.from({ length: RACERS }, (_, n) => new Pose(n))
let race, playing = false, paused = false, time = 0, bank = 0, last = 0

const cast = buildCast(detail), gear = buildGear(detail, cast); screen.scene.add(cast.root, gear.root)

// The course, the place it is set in, and the colours are all chosen separately.
const courses = new Map(), worlds = new Map(), pick = { course: '', place: '', scheme: '', gear: 1 }
let load, course, view, trips = 0
/** Colours and place fall back to the first of each, because a level can name ones this page does not have. */
function choose(next) {
  Object.assign(pick, next); if (!GEAR[pick.gear]) pick.gear = 1
  if (!PLACES.some(p => p.id === pick.place)) pick.place = PLACES[0].id
  const scheme = SCHEMES.find(s => s.id === pick.scheme) || SCHEMES[0]; pick.scheme = scheme.id
  const key = pick.course + '/' + pick.place; view = worlds.get(key) ?? buildWorld(detail, course.level, pick.place)
  // The last few worlds are kept, so switching back is instant.
  worlds.delete(key); worlds.set(key, view); screen.scene.add(view.root)
  for (const [k, w] of worlds) { w.root.visible = w === view; if (worlds.size > 4 && w !== view) { w.dispose(); worlds.delete(k) } }
  chase.lens.far = view.reach; chase.sea = course.level.sea; applyScheme(scheme)
  for (const k of ['course', 'place', 'scheme', 'gear']) document.querySelectorAll(`[data-${k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[k] === String(pick[k])))
  $('about').textContent = GEAR[pick.gear].about
  try { localStorage.pierPick = JSON.stringify(pick) } catch {}
}
const visit = id => choose({ place: id, scheme: PLACES.find(p => p.id === id).scheme })
/** Moves everyone to another course, in the place and colours it was made for unless `as` says otherwise. */
async function travel(id, as = {}) {
  const trip = ++trips
  if (!courses.has(id)) courses.set(id, await load(id + '.json'))
  // Another course was picked while this one loaded.
  if (trip !== trips) return
  course = courses.get(id); choose({ course: id, place: course.level.place, scheme: course.level.colours, ...as }); demo()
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
  race.racers.forEach(r => { if (r.on && r.stun <= 0 && Math.hypot(r.vx, r.vz) > 7.2 && Math.random() < dt * 5) puff(r.x, r.y + 0.1, r.z, 1, 0.8, 0.5) })
}

/** Turns what happened in a tick into sound and dust. */
function hear({ cue, who, x, y, z, force }) {
  const mine = who === ME, me = race.racers[ME], near = Math.hypot(x - me.x, z - me.z) < 14
  if (cue === CUE.JUMPED) { puff(x, y + 0.1, z, 3, 1.4, 0.7); if (mine) sound.play('jump') }
  if (cue === CUE.LANDED) { poses[who].squash = force; if (force > 0.4) { puff(x, y + 0.1, z, 4, 1.8, 0.8); if (mine) sound.play('land') } }
  if (cue === CUE.SPLASHED) { puff(x, course.level.sea - 0.2, z, 9, 6, 1.6); if (near) sound.play('splash') }
  if (cue === CUE.KNOCKED) { puff(x, y + 1, z, 5, 3, 0.8); if (near) sound.play('hit') }
  if (cue === CUE.SWUNG && mine) sound.play('swing')
  if (cue === CUE.SAVED && mine) sound.play('save')
  if (cue === CUE.FINISHED && mine && playing) finish(me)
  if (cue >= CUE.OPENED) hearGate(cue, who, x, z, near)
  else if (cue >= CUE.LAID && playing) hearGear(cue, who, force, near)
}

// Gear, in words. `brought` is the kind each racer came with, which is enough to name any piece.
let brought = [], newsFor = 0
const the = i => `the ${NAMES[i]}`, The = i => `The ${NAMES[i]}`, thing = i => GEAR[brought[i]].name.toLowerCase()
function tell(text, mood = '', seconds = 2.6) { $('news').textContent = text; $('news').className = mood; newsFor = text ? seconds : 0 }
function hearGear(cue, who, other, near) {
  if (race.racers[ME].finish) return
  const mine = who === ME
  if (near && cue === CUE.LAID) sound.play('lay')
  if (near && cue === CUE.PULLED) sound.play('pull')
  if (near && (cue === CUE.HOOKED || cue === CUE.YANKED)) sound.play('hook')
  if (cue === CUE.YANKED && other === ME) tell(`${The(who)} hauled you back!`, 'bad')
  if (cue === CUE.DROPPED && mine) { sound.play('lost'); tell(other === ME ? `You dropped your ${thing(ME)}!` : `You dropped ${the(other)}’s ${thing(other)}!`, 'bad') }
  if (cue === CUE.TOOK && mine) { sound.play('took'); tell(other === ME ? `You got your ${thing(ME)} back!` : `You have ${the(other)}’s ${thing(other)}!`, 'good') }
  if (cue === CUE.TOOK && !mine && other === ME) { sound.play('lost'); tell(`${The(who)} has your ${thing(ME)}. Shove them to get it back!`, 'bad', 4) }
  if (cue === CUE.HOME && mine) { sound.play('took'); tell(`Your ${thing(ME)} came back.`, 'good') }
  if (cue === CUE.NOPE && mine) sound.play('nope')
}

/** Gates, in words. `told` stops the same advice coming twice in a race. */
let told = false
function hearGate(cue, who, x, z, near) {
  if (near) sound.play({ [CUE.OPENED]: 'open', [CUE.SHUT]: 'shut', [CUE.BOLTED]: 'bolt', [CUE.FREED]: 'pull' }[cue])
  const me = race.racers[ME]; if (!playing || me.finish || cue !== CUE.BOLTED) return
  if (who === ME) tell('You are holding the gate shut!', 'good')
  else if (Math.hypot(x - me.x, z - me.z) < 26 && view.gates.some(g => g.past({ x, z }) > 0 && g.past(me) < 0)) tell(`${The(who)} is holding the gate shut! Go round it, over it, or haul them off.`, 'bad', 4)
}
function adviseGate(me) {
  if (told || newsFor > 0 || me.finish) return
  if (view.gates.some((g, i) => { const past = g.past(me); return race.gates[i].now > 0.9 && past < -1 && past > -9 && Math.hypot(me.x - course.level.gates[i].opens.x, me.z - course.level.gates[i].opens.z) < 14 })) { told = true; tell('Stand on the pad to open the gate.', '', 3) }
}

/** Shows what each slot holds and what it would do right now. */
function showGear(me, hint) {
  const DOES = ['', 'Lay it', 'Swing up', 'Haul them back']
  for (const [n, id] of [[0, 'g-left'], [1, 'g-right']]) {
    const kind = me.gear[n] || (me.down[n] ? 1 : 0), rest = kind === 2 && me.tired > 0.3, now = !kind ? 'empty' : me.down[n] ? 'down' : hint[n].kind ? 'ready' : 'held'
    const does = !kind ? 'Shove to steal' : me.down[n] ? 'Pull it up' : rest ? 'Winding in' : DOES[hint[n].kind] || (me.owner[n] === ME ? 'Yours' : `${NAMES[me.owner[n]][0].toUpperCase()}${NAMES[me.owner[n]].slice(1)}’s`), b = $(id), text = [kind, now, does].join()
    if (b.dataset.text !== text) { b.dataset.text = text; b.dataset.now = now; b.children[1].textContent = kind ? GEAR[kind].name : 'Empty'; b.children[2].textContent = does }
    b.children[3].style.transform = `scaleX(${rest ? 1 - me.tired / 4 : 0})`
  }
}

// Race flow.
function begin(people) {
  race?.close()
  race = course.start({ seed: seed(), people, total: RACERS })
  if (people) race.equip(ME, pick.gear)
  const me = race.racers[ME]; chase.cut(me.face, me.y); bank = 0; brought = race.racers.map(r => r.gear[0]); told = false; tell('')
}
/** Back to the title, with rivals racing each other behind it. */
function demo() {
  playing = false; if (paused) pause(); begin(0); while (race.countdown > 0) race.step()
  $('intro').hidden = false; $('end').hidden = $('hud').hidden = $('gear').hidden = $('pause').hidden = $('menu').hidden = true; $('big').textContent = ''
}
function start() {
  sound.wake(); if (paused) pause(); begin(1); playing = true
  $('intro').hidden = $('end').hidden = true; $('hud').hidden = $('gear').hidden = $('pause').hidden = $('menu').hidden = false; $('view').focus()
}
function pause() { if (!playing && !paused) return; paused = !paused; $('pause').textContent = paused ? 'Play on' : 'Freeze'; $('pause').setAttribute('aria-pressed', paused) }
const order = () => [...race.racers].sort((a, b) => (a.finish || 1e6) - (b.finish || 1e6) || b.along - a.along)
function finish(me) {
  tell(''); $('end').hidden = false; $('gear').hidden = true; $('place').textContent = `You came ${place(order().indexOf(me) + 1)}`
  $('sum').textContent = `${me.finish.toFixed(1)} seconds, ${plural(me.falls, 'fall', 'falls')}, ${plural(me.shoves, 'shove', 'shoves')} landed, ${plural(me.steals, 'thing', 'things')} stolen`
}

const controls = new Controls($('view'), {
  stick: $('stick'), buttons: { jump: $('t-jump'), shove: $('t-shove'), left: $('g-left'), right: $('g-right') }, playing: () => playing, look: d => chase.spin += d,
  key(code) {
    const n = /^Digit([1-5])$/.exec(code)
    if (n) choose({ scheme: SCHEMES[n[1] - 1].id })
    else if (code === 'KeyT') visit(PLACES[(PLACES.findIndex(p => p.id === pick.place) + 1) % PLACES.length].id)
    else if (code === 'KeyP') pause()
    else if (code === 'Escape' && playing) demo()
    else if (code === 'KeyM') mute(!sound.mute)
    else return false
    return true
  },
})

function step() {
  const was = Math.ceil(race.countdown)
  if (playing) { const w = controls.direction(chase.heading); race.wish(ME, w.x, w.z, controls.presses()) }
  gear.remember(race); race.step(); race.events.forEach(hear)
  const left = Math.ceil(race.countdown)
  if (left !== was) sound.play(left ? 'tick' : 'go')
}

function draw(t) {
  const { rollers, rafts } = course.level
  view.spinners.forEach((g, i) => g.rotation.set(0, turning(race.spinners[i], t), Math.PI / 2))
  view.rollers.forEach((g, i) => { g.position.x = between(race.rollers[i], t); g.rotation.z = -g.position.x / rollers[i].radius })
  view.rafts.forEach((g, i) => { const d = between(race.rafts[i], t), r = rafts[i]; g.position.x = r.x + (r.turned ? 0 : d); g.position.z = r.z + (r.turned ? d : 0) })
  view.gates.forEach((g, i) => g.draw(race.gates[i], race, poses, playing && !race.racers[ME].finish ? ME : null, chase.lens, time, t))
  poses.forEach((p, i) => {
    const g = cast.racers[i]; p.apply(g, !chase.set.swing)
    // A rival right in front of the camera would hide everything else.
    if (i !== ME && g.position.distanceTo(chase.lens.position) < 2.4) g.visible = false
  })
  // Puffs shrink near the lens, so a scuffle never hides who took what.
  puffs.forEach((p, i) => { const o = dust[i]; o.visible = p.left > 0; if (o.visible) { o.position.set(p.x, p.y, p.z); o.scale.setScalar(Math.max(0.01, p.size * Math.sin(p.left * Math.PI * 0.85 + 0.3) * Math.min(1, Math.max(0, (o.position.distanceTo(chase.lens.position) - 2.5) / 4)))) } })
  const me = poses[ME].at, hint = playing && !race.racers[ME].finish ? race.hint(ME) : null
  gear.draw(race, poses, chase.lens, hint, ME, time, t); if (hint) showGear(race.racers[ME], hint)
  screen.draw(chase.lens, me.x + Math.sin(chase.yaw) * 15, me.z + Math.cos(chase.yaw) * 15, playing && me, time)
}

function banner(me) {
  const holding = race.gates.find(g => g.holder === ME)
  const text = race.countdown > 0 ? String(Math.ceil(race.countdown)) : race.clock < 0.7 ? 'Go!' : me.out > 0 ? 'Splash!' : holding ? String(Math.ceil(holding.left)) : ''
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
    if (newsFor > 0 && (newsFor -= dt) <= 0) tell('')
    movePuffs(dt); chase.follow(me, poses[ME], race, dt, controls.drag)
    if (playing) { banner(me); adviseGate(me) }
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
$('menu').onclick = $('change').onclick = demo
const buttons = (id, k, list, go) => $(id).replaceChildren(...list.map(l => { const b = document.createElement('button'); b.dataset[k] = l.id; b.textContent = l.name; b.onclick = () => go(l.id); return b }))
buttons('places', 'place', PLACES, id => { visit(id); $('view').focus() }); buttons('schemes', 'scheme', SCHEMES, id => { choose({ scheme: id }); $('view').focus() })
buttons('bring', 'gear', [1, 2].map(id => ({ id, name: GEAR[id].name })), id => choose({ gear: id }))

const [rules, list] = await Promise.all([loadRules('race.wasm'), fetch('levels.json').then(r => r.json())])
load = rules; buttons('courses', 'course', list, id => travel(id))
let saved = {}
try { saved = JSON.parse(localStorage.pierPick || '{}') } catch {}
const known = id => list.some(l => l.id === id), linked = decodeURIComponent(location.hash.slice(1)), first = known(linked) ? linked : known(saved.course) ? saved.course : list[0].id
await travel(first, { gear: saved.gear, ...(saved.course === first && { place: saved.place, scheme: saved.scheme }) })
addEventListener('hashchange', () => { const id = decodeURIComponent(location.hash.slice(1)); if (known(id) && id !== pick.course) travel(id) })
showSettings(); screen.resize(chase.lens); addEventListener('resize', () => screen.resize(chase.lens))
requestAnimationFrame(t => { last = t; frame(t); $('load').remove(); $('play').disabled = false })

// For tests, and for poking at a race from the browser console.
globalThis.shove = { get race() { return race }, get course() { return course }, get view() { return view }, get paused() { return paused }, pick, travel, screen, chase, poses, start, choose, visit }
