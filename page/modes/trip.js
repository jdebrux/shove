// A trip to an island: land, fill your hands, and be back at the boat before the tide.
import { $, game, plural, seed } from '../game.js'
import { AT, CUES, MOST_HAUL, RISING, makeIsland, stash } from '../island.js'
import { HARD, QUIRKS, STRANGE, hints, islandName, lootName } from '../island-names.js'
import { GEAR } from '../gear.js'

const make = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }
const panel = make('div'), hud = make('div'); panel.id = 'panel-trip'; hud.id = 'trip-hud'; hud.hidden = true
panel.innerHTML = '<p id="trip-news" role="status" hidden></p><h2>Where to</h2><div id="offers" role="group" aria-label="Island"></div><p id="trip-open"></p><h2>What to bring</h2><div id="trip-bring" class="seg" role="group" aria-label="What to bring"></div><p id="trip-about"></p><details id="stash"><summary></summary><p class="fair">Quirks wake up at the fair. Until then, every piece works like a plain one.</p><ul></ul></details>'
hud.innerHTML = `<div class="tide"><b></b><i class="track"><i class="fill"></i><i class="mark"></i><i class="mark"></i><i class="mark"></i></i></div><div class="carry">${'<span class="slot-loot"></span>'.repeat(MOST_HAUL)}<span class="shells"></span></div><div class="home"><svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-10 8 6 0 2-8 6Z" fill="currentColor"/></svg><span></span></div>`
document.body.append(hud)

const RACE = $('pitch').textContent, TRIP = 'Land on an island, fill your hands, and be back at the boat before the tide.'
let offers = [], chosen = 0, reach = 1, until = 0, home = null, bring = { gear: 1, piece: null }, ended = false, island = null
// What has been explained already. Each line is said once, ever.
let told = {}; try { told = JSON.parse(localStorage.shoveTold || '{}') } catch {}
function teach(key, text, seconds = 5) { if (told[key]) return false; told[key] = 1; try { localStorage.shoveTold = JSON.stringify(told) } catch {} game.tell(text, '', seconds); return true }

const icon = l => `<svg viewBox="0 0 24 24" aria-hidden="true">${l.gear === 'Plank' ? '<path d="M5 17 17 5l3 3L8 20Z" fill="currentColor"/>' : '<path d="M12 21V9M5 11a7 7 0 0 0 14 0" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="6" r="3" fill="none" stroke="currentColor" stroke-width="2.6"/>'}</svg>`
const pips = n => `<span class="pips" aria-hidden="true">${'●'.repeat(n)}${'○'.repeat(3 - n)}</span>`

function offer() { const next = stash.offers(seed()); ({ reach, until } = next); offers = next.list.map(o => ({ ...o, made: null })); chosen = Math.min(chosen, offers.length - 1) }
const made = o => o.made ??= makeIsland(o.seed, o.hard)
/** Shows an island behind the menu, with a guide trying it out. */
function preview(i) {
  chosen = i; const o = offers[i]; island = made(o); show(o); game.menu(); draw()
}
/** The address names the island, so a reload or a friend gets the same one. */
function show(o) { game.enter(island, `isle-${o.seed}-${o.hard}`); keep(); try { history.replaceState(null, '', `#trip=${o.seed}.${o.hard}`) } catch {} }
/** The page remembers the last course raced on, and an island is not one. */
function keep() { if (home) try { localStorage.pierPick = JSON.stringify({ ...game.pick, course: home.course, place: home.place, scheme: home.scheme }) } catch {} }

function draw() {
  const news = $('trip-news'); news.hidden = !stash.news; news.textContent = stash.news
  $('offers').replaceChildren(...offers.map((o, i) => {
    const n = made(o).island, h = hints(n), b = make('button', 'offer'); b.dataset.offer = i; b.setAttribute('aria-pressed', i === chosen)
    b.append(make('b', '', islandName(n)), make('span', 'hard', `${HARD[n.hard]}, ${h.minutes} minutes`), make('span', '', h.about), make('span', '', `${h.loot}. Watch out for ${h.pests}.`), make('span', '', h.gear)); b.onclick = () => preview(i); return b
  }))
  $('trip-open').textContent = until ? `Bring something home from ${plural(until, 'more trip', 'more trips')} to open ${HARD[reach + 1].toLowerCase()} islands.` : 'Every kind of island is open.'
  $('trip-bring').replaceChildren(...[1, 2].map(g => { const b = make('button', '', GEAR[g].name); b.dataset.bring = g; b.setAttribute('aria-pressed', !bring.piece && bring.gear === g); b.onclick = () => { bring = { gear: g, piece: null }; draw() }; return b }))
  const own = stash.now.loot.find(l => l.id === bring.piece); $('trip-about').textContent = own ? `You are bringing ${lootName(own)}. It works like a plain ${own.gear.toLowerCase()} on a trip, and always comes home.` : GEAR[bring.gear].about
  const { loot, coins } = stash.now, box = $('stash'); box.querySelector('summary').textContent = `Your stash: ${plural(loot.length, 'piece', 'pieces')}, ${plural(coins, 'shell', 'shells')}`; box.querySelector('.fair').hidden = !loot.length
  box.querySelector('ul').replaceChildren(...[...loot].reverse().map(l => {
    const { strange, name, does } = QUIRKS[l.quirk], li = make('li'), b = make('button', 'quiet', bring.piece === l.id ? 'Bringing it' : 'Bring it'), text = make('div'); li.dataset.piece = l.id; li.innerHTML = icon(l)
    const line = make('span', 'kind', `${name} ${l.gear.toLowerCase()}. ${STRANGE[strange]} `); line.insertAdjacentHTML('beforeend', pips(strange)); text.append(make('b', '', lootName(l)), line, make('span', '', does))
    b.setAttribute('aria-pressed', bring.piece === l.id); b.setAttribute('aria-label', `Bring ${lootName(l)}`); b.onclick = () => { bring = bring.piece === l.id ? { gear: bring.gear, piece: null } : { gear: l.gear === 'Grapple' ? 2 : 1, piece: l.id }; draw() }; li.append(text, b); return li
  }))
}

const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, set = (e, v) => { if (e.textContent !== v) e.textContent = v }
function drawHud() {
  const { race: trip } = game, { rises } = trip.island, long = rises[2] + RISING, next = rises.findIndex(r => trip.secs < r + RISING), wait = rises[next] - trip.secs, tide = hud.querySelector('.tide'), last = next === 2
  set(tide.firstChild, wait > 0 ? `${last ? 'Last tide' : 'Tide'} in ${clock(wait)}` : 'The tide is rising!'); tide.dataset.now = wait <= 0 || last && wait < 30 ? 'rising' : wait < 15 ? 'soon' : ''
  tide.querySelector('.fill').style.transform = `scaleX(${Math.min(1, trip.secs / long)})`; tide.querySelectorAll('.mark').forEach((m, i) => { m.style.left = `${rises[i] / long * 100}%` })
  const haul = trip.haul; hud.querySelectorAll('.slot-loot').forEach((s, i) => { const l = haul[i], key = l ? `${l.gear}${QUIRKS[l.quirk].strange}` : ''; if (s.dataset.has !== key) { s.dataset.has = key; s.innerHTML = l ? icon(l) + pips(QUIRKS[l.quirk].strange) : '' } })
  set(hud.querySelector('.shells'), plural(trip.coins, 'shell', 'shells'))
  const me = trip.racers[0], { boat } = trip.island, dx = boat.x - me.x, dz = boat.z - me.z, h = game.chase.heading, far = Math.hypot(dx, dz)
  hud.querySelector('.home svg').style.transform = `rotate(${Math.atan2(Math.sin(h) * dz - Math.cos(h) * dx, Math.sin(h) * dx + Math.cos(h) * dz)}rad)`; set(hud.querySelector('.home span'), far < 3 ? 'Stay in the ring to leave' : `Boat ${Math.round(far)} m`)
}

const RISE = ['The low sand is about to flood.', 'The tide will cover everything but the paths soon.', 'Last tide coming. Get back to the boat!']
const name = i => lootName(game.race.pieces[i]), WHO = { Monkey: 'A monkey', Goat: 'A goat', Pot: 'Something in a pot' }
const MEET = { 1: ['monkey', 'That monkey wants what you are carrying. Run, or shove it first.'], 2: ['goat', 'Goats never move out of the way. Dodge round the end, or shove one off.'], 3: ['pot', 'Something lives in that pot. It jumps where you are heading, so change your mind.'] }

/** Puts away everything that only a trip shows. */
function clear() { hud.hidden = true; document.body.classList.remove('trip'); $('again').textContent = 'Race again'; $('change').hidden = false; ended = false }

function finish(trip) {
  const lost = trip.over === 2, haul = trip.lastHaul, coins = trip.lastCoins, was = Math.min(5, 1 + (stash.now.hauls / 2 | 0)); ended = true
  const list = [...haul.map(l => `${lootName(l)} (${STRANGE[QUIRKS[l.quirk].strange].toLowerCase()})`), ...coins ? [plural(coins, 'shell', 'shells')] : []], text = list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0]
  if (!lost) trip.bank()
  const now = Math.min(5, 1 + (stash.now.hauls / 2 | 0)), gear = GEAR[bring.gear].name.toLowerCase()
  game.end(lost ? 'The tide got you' : haul.length ? 'Home and dry!' : 'Empty-handed', `${lost ? text ? `The sea took ${text}. Your ${gear} is safe.` : `You had nothing to lose, and your ${gear} is safe.` : text ? `You brought home ${text}.` : 'There is always the next island.'}${now > was ? ` ${HARD[now]} islands are open now!` : ''}${stash.news && !lost ? ' ' + stash.news : ''}`)
  $('again').textContent = 'Next trip'; $('change').hidden = true; hud.hidden = true; game.sound.play(lost ? 'lost' : 'home')
}

export default {
  id: 'trip', name: 'Island trip', go: 'Set off', panel, css: 'modes/trip.css',
  ready() { stash.load(); if (game.mode === this) this.open() },
  open() { if (!game.load || home) return; home = { ...game.pick }; $('pitch').textContent = TRIP; offer(); preview(chosen) },
  shut() { const was = home; home = null; $('pitch').textContent = RACE; if (was) game.travel(was.course, { place: was.place, scheme: was.scheme }) },
  start() {
    if (ended) { game.menu(); return }
    const own = stash.now.loot.find(l => l.id === bring.piece), trip = island.trip(bring.gear, { own }); clear(); game.show(trip); hud.hidden = false; document.body.classList.add('trip'); drawHud()
    teach('land', 'Grab what you can carry, and be back at the boat before the tide.', 6)
  },
  leave() { const next = ended; clear(); if (next) { offer(); const o = offers[chosen]; island = made(o); show(o) } draw() },
  tick() { const { race: trip } = game; if (trip.over && !ended) finish(trip); else if (!trip.over) { trip.lastHaul = trip.haul; trip.lastCoins = trip.coins } },
  draw() { if (!ended) drawHud() },
  hear({ cue, who, force }) {
    const { race: trip } = game, mine = who === 0, { sound, tell } = game, pest = trip.pests[who - 1]
    if (cue === CUES.FOUND) { sound.play('took'); const p = trip.pieces[force]; tell(`${lootName(p)}! ${QUIRKS[p.quirk].strange ? `${STRANGE[QUIRKS[p.quirk].strange]}.` : ''}`, 'good', 3); if (!told.keep) teach('keep', `You found ${lootName(p)}. Get it back to the boat to keep it.`) }
    if (cue === CUES.SHELL) sound.play('shell')
    if (cue === CUES.SPILT && mine) { const p = trip.pieces.find(p => p.at === AT.LOOSE && p.by === 0 && p.age !== 0); if (p) { sound.play('lost'); tell(`You dropped ${lootName(p)}!`, 'bad') } }
    if (cue === CUES.ROBBED) { sound.play('lost'); tell(`${WHO[pest.kind]} has ${name(force)}! Shove it to get it back.`, 'bad', 4) }
    if (cue === CUES.NESTED) tell(`The monkey hid ${name(force)} in its nest.`, 'bad', 4)
    if (cue === CUES.SCATTERED) { sound.play('lost'); tell(`${plural(force, 'shell', 'shells')} went flying!`, 'bad') }
    if (cue === CUES.WASHED) tell(trip.pieces[force].at === AT.GONE ? `The sea has ${name(force)} for good.` : `${name(force)} washed up where it was found.`, 'bad', 4)
    if (cue === CUES.FULL && !teach('full', 'Your hands are full. A stranger piece would take the place of your plainest.')) tell('Your hands are full.')
    if (cue === CUES.SWAPPED) tell(`You put down ${name(force)}.`)
    if (cue === CUES.TIDE_SOON) { sound.play('horn'); tell(RISE[force], force === 2 ? 'bad' : '', 5) }
    if (cue === CUES.TIDE_RISES) { sound.play('surge'); tell('The tide is rising!', 'bad', 3) }
    if (cue === CUES.SPOTTED) { sound.play({ 1: 'chatter', 2: 'bleat', 3: 'lid' }[force]); teach(...MEET[force]) }
  },
  /** `#trip=seed.hardness` opens one island. */
  link(name, value) {
    const [, s, hard] = name === 'trip' && /^(\d{1,8})\.([1-5])$/.exec(value) || []; if (!s) return false
    if (!home) { home = { ...game.pick }; $('pitch').textContent = TRIP }; if (!offers.length) offer(); offers[chosen = 0] = { seed: +s, hard: +hard, made: null }; preview(0); return true
  },
}
