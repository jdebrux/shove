// A trip to an island: land, fill your hands, and be back at the boat before the tide.
import { game, plural, seed } from '../game.js'
import { card, el, screen } from '../bits.js'
import { AT, CUES, MOST_HAUL, RISING, makeIsland, stash } from '../island.js'
import { HARD, QUIRKS, STRANGE, hints, islandName, lootName } from '../island-names.js'
import { GEAR } from '../gear.js'

const news = el('p', { id: 'trip-news', hidden: true, aria: { role: 'status' } }), list = el('div', { id: 'offers', className: 'cards few' }), more = el('p', { id: 'trip-open' }), owned = el('p', { id: 'trip-owned' })
const isles = screen('isles', 'Pick an island', news, list, el('div', { className: 'notes' }, more, owned))
const box = el('details', { id: 'stash' }, el('summary', { textContent: 'Or something from your stash' }), el('p', { textContent: 'Quirks wake up at the fair. Until then, every piece works like a plain one.' }), el('ul'))
const hud = el('div', { id: 'trip-hud', hidden: true })
hud.innerHTML = `<div class="tide"><b></b><i class="track"><i class="fill"></i><i class="mark"></i><i class="mark"></i><i class="mark"></i></i></div><div class="carry">${'<span class="slot-loot"></span>'.repeat(MOST_HAUL)}<span class="shells"></span></div><div class="home"><svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-10 8 6 0 2-8 6Z" fill="currentColor"/></svg><span></span></div>`
document.body.append(hud)

let offers = [], chosen = 0, reach = 1, until = 0, home = null, piece = null, ended = false, island = null
// What has been explained already. Each line is said once, ever.
let told = {}; try { told = JSON.parse(localStorage.shoveTold || '{}') } catch {}
function teach(key, text, seconds = 5) { if (told[key]) return false; told[key] = 1; try { localStorage.shoveTold = JSON.stringify(told) } catch {} game.tell(text, '', seconds); return true }

const icon = l => `<svg viewBox="0 0 24 24" aria-hidden="true">${l.gear === 'Plank' ? '<path d="M5 17 17 5l3 3L8 20Z" fill="currentColor"/>' : '<path d="M12 21V9M5 11a7 7 0 0 0 14 0" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="6" r="3" fill="none" stroke="currentColor" stroke-width="2.6"/>'}</svg>`
const pips = n => `<span class="pips" aria-hidden="true">${'●'.repeat(n)}${'○'.repeat(3 - n)}</span>`

function offer() { const next = stash.offers(seed()); ({ reach, until } = next); offers = next.list.map(o => ({ ...o, made: null })); chosen = Math.min(chosen, offers.length - 1) }
const made = o => o.made ??= makeIsland(o.seed, o.hard), name = o => `isle-${o.seed}-${o.hard}`
/** The tide needs an island's own scenery, so only the colours can change. */
const dress = ({ level }) => ({ place: level.place, scheme: game.look.scheme || level.colours })
/** Shows an island beside the last screen before a trip. */
function preview(i) { chosen = i; island = made(offers[i]); game.enter(island, name(offers[i]), dress(island)); game.menu(); draw(); game.go('ready') }

/** Brings both screens up to date. */
function draw() {
  news.hidden = !stash.news; news.textContent = stash.news
  list.replaceChildren(...offers.map((o, i) => {
    const course = made(o), n = course.island, h = hints(n), b = card(islandName(n), [`${HARD[n.hard]}, ${h.minutes} minutes`, h.about], null, { data: { offer: i }, on: () => preview(i) }), canvas = b.querySelector('canvas')
    // The picture is kept, because the cards are drawn again after every trip.
    if (o.canvas) canvas.replaceWith(o.canvas); else { o.canvas = canvas; canvas.shoot = () => game.photo(canvas, course, name(o), dress(course)) } return b
  }))
  more.textContent = until ? `Bring something home from ${plural(until, 'more trip', 'more trips')} to open ${HARD[reach + 1].toLowerCase()} islands.` : 'Every kind of island is open.'
  const { loot, coins } = stash.now; owned.textContent = `Your stash: ${plural(loot.length, 'piece', 'pieces')}, ${plural(coins, 'shell', 'shells')}`; box.classList.toggle('empty', !loot.length)
  if (piece && !loot.some(l => l.id === piece)) piece = null
  document.querySelectorAll('[data-gear]').forEach(b => b.setAttribute('aria-pressed', !piece && b.dataset.gear === String(game.pick.gear)))
  box.lastElementChild.replaceChildren(...[...loot].reverse().map(l => {
    const { strange, name, does } = QUIRKS[l.quirk], line = el('span', { className: 'kind', textContent: `${name} ${l.gear.toLowerCase()}. ${STRANGE[strange]} ` }); line.insertAdjacentHTML('beforeend', pips(strange))
    const li = el('li', { data: { piece: l.id } }, el('div', {}, el('b', { textContent: lootName(l) }), line, el('span', { textContent: does })), el('button', { aria: { pressed: piece === l.id, label: `Bring ${lootName(l)}` }, on: () => { piece = piece === l.id ? null : l.id; game.menu(bringing().gear); draw(); box.querySelector(`[data-piece="${l.id}"] button`).focus() } }, piece === l.id ? 'Bringing it' : 'Bring it')); li.insertAdjacentHTML('afterbegin', icon(l)); return li
  }))
}
/** What the player brings: the piece from the stash if there is one, and the kind of gear it is. */
function bringing() { const own = stash.now.loot.find(l => l.id === piece); return { own, gear: own ? own.gear === 'Grapple' ? 2 : 1 : game.pick.gear } }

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
const called = i => lootName(game.race.pieces[i]), WHO = { Monkey: 'A monkey', Goat: 'A goat', Pot: 'Something in a pot' }
const MEET = { 1: ['monkey', 'That monkey wants what you are carrying. Run, or shove it first.'], 2: ['goat', 'Goats never move out of the way. Dodge round the end, or shove one off.'], 3: ['pot', 'Something lives in that pot. It jumps where you are heading, so change your mind.'] }

/** Puts away everything that only a trip shows. */
function clear() { hud.hidden = true; document.body.classList.remove('trip'); ended = false }

function finish(trip) {
  const lost = trip.over === 2, haul = trip.lastHaul, coins = trip.lastCoins, was = Math.min(5, 1 + (stash.now.hauls / 2 | 0)); ended = true
  const list = [...haul.map(l => `${lootName(l)} (${STRANGE[QUIRKS[l.quirk].strange].toLowerCase()})`), ...coins ? [plural(coins, 'shell', 'shells')] : []], text = list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0]
  if (!lost) trip.bank()
  const now = Math.min(5, 1 + (stash.now.hauls / 2 | 0)), gear = GEAR[bringing().gear].name.toLowerCase()
  game.end(lost ? 'The tide got you' : haul.length ? 'Home and dry!' : 'Empty-handed', `${lost ? text ? `The sea took ${text}. Your ${gear} is safe.` : `You had nothing to lose, and your ${gear} is safe.` : text ? `You brought home ${text}.` : 'There is always the next island.'}${now > was ? ` ${HARD[now]} islands are open now!` : ''}${stash.news && !lost ? ' ' + stash.news : ''}`, { again: 'Next trip', change: null })
  hud.hidden = true; game.sound.play(lost ? 'lost' : 'home')
}

export default {
  id: 'trip', name: 'Islands', line: 'Solo trips for odd loot', who: 'flamingo', at: 'isles', word: 'trip', screens: [isles], extras: box, css: 'modes/trip.css',
  /** The address names the island, so a reload or a friend gets the same one. */
  address: at => at === 'ready' ? `trip=${offers[chosen].seed}.${offers[chosen].hard}` : '',
  card() { const h = hints(island.island); return { name: islandName(island.island), about: `${h.loot}. Watch out for ${h.pests}. ${h.gear}`, go: 'Set off' } },
  dress: () => dress(game.course), brought() { piece = null; draw() },
  ready() { stash.load() },
  /** An island is explored behind the menu. */
  open() { if (!home) { home = game.last; offer() } island = made(offers[0]); game.enter(island, name(offers[0]), dress(island)); game.menu(); draw() },
  shut() { game.travel(game.list.some(l => l.id === home) ? home : game.list[0].id); home = piece = null },
  start() {
    if (ended) return game.leave()
    const { gear, own } = bringing(), trip = island.trip(gear, { own }); clear(); game.show(trip); hud.hidden = false; document.body.classList.add('trip'); drawHud()
    teach('land', 'Grab what you can carry, and be back at the boat before the tide.', 6)
  },
  leave() { if (ended) offer(); clear(); draw() },
  tick() { const { race: trip } = game; if (trip.over && !ended) finish(trip); else if (!trip.over) { trip.lastHaul = trip.haul; trip.lastCoins = trip.coins } },
  draw() { if (!ended) drawHud() },
  hear({ cue, who, force }) {
    const { race: trip } = game, mine = who === 0, { sound, tell } = game, pest = trip.pests[who - 1]
    if (cue === CUES.FOUND) { sound.play('took'); const p = trip.pieces[force]; tell(`${lootName(p)}! ${QUIRKS[p.quirk].strange ? `${STRANGE[QUIRKS[p.quirk].strange]}.` : ''}`, 'good', 3); if (!told.keep) teach('keep', `You found ${lootName(p)}. Get it back to the boat to keep it.`) }
    if (cue === CUES.SHELL) sound.play('shell')
    if (cue === CUES.SPILT && mine) { const p = trip.pieces.find(p => p.at === AT.LOOSE && p.by === 0 && p.age !== 0); if (p) { sound.play('lost'); tell(`You dropped ${lootName(p)}!`, 'bad') } }
    if (cue === CUES.ROBBED) { sound.play('lost'); tell(`${WHO[pest.kind]} has ${called(force)}! Shove it to get it back.`, 'bad', 4) }
    if (cue === CUES.NESTED) tell(`The monkey hid ${called(force)} in its nest.`, 'bad', 4)
    if (cue === CUES.SCATTERED) { sound.play('lost'); tell(`${plural(force, 'shell', 'shells')} went flying!`, 'bad') }
    if (cue === CUES.WASHED) tell(trip.pieces[force].at === AT.GONE ? `The sea has ${called(force)} for good.` : `${called(force)} washed up where it was found.`, 'bad', 4)
    if (cue === CUES.FULL && !teach('full', 'Your hands are full. A stranger piece would take the place of your plainest.')) tell('Your hands are full.')
    if (cue === CUES.SWAPPED) tell(`You put down ${called(force)}.`)
    if (cue === CUES.TIDE_SOON) { sound.play('horn'); tell(RISE[force], force === 2 ? 'bad' : '', 5) }
    if (cue === CUES.TIDE_RISES) { sound.play('surge'); tell('The tide is rising!', 'bad', 3) }
    if (cue === CUES.SPOTTED) { sound.play({ 1: 'chatter', 2: 'bleat', 3: 'lid' }[force]); teach(...MEET[force]) }
  },
  /** `#trip=seed.hardness` opens one island. */
  link(value) { const [, s, hard] = /^(\d{1,8})\.([1-5])$/.exec(value) ?? []; if (!s) return; offers[0] = { seed: +s, hard: +hard, made: null }; preview(0) },
}
