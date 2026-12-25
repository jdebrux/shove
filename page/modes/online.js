// Racing friends: a room to meet in, and the races it runs.
import { $, game, place, plural } from '../game.js'
import { CODE, LETTERS, Room, WHY, follow } from '../net.js'
import { TICK } from '../race.js'
import { NAMES } from '../cast.js'
import { GEAR } from '../gear.js'
import { progress } from '../progress.js'

const the = i => `the ${NAMES[i]}`, The = i => `The ${NAMES[i]}`, tidy = text => text.toUpperCase().split('').filter(c => LETTERS.includes(c)).join('').slice(0, CODE)
const SAID = {
  [WHY.WRONG]: 'No room has that code. Check it with your friend.',
  [WHY.FULL]: 'That room is full. Six can play at once.',
  [WHY.BUSY]: 'Every room is taken just now. Try again in a while.',
  [WHY.TRIES]: 'Too many wrong codes. Wait a minute, then try again.',
  [WHY.GONE]: 'That room has closed, or your place in it was given up.',
  [WHY.TAKEN]: 'You opened this room in another window, so this one has stepped out.',
  [WHY.OLD]: 'This page is out of date. Reload it to play online.',
  [WHY.NOWHERE]: 'There is no race server here. It may be switched off, or this may be a copy of the page without one. Every other way to play still works.',
  [WHY.LOST]: 'The connection was lost for too long. Join again with the same code.',
}

const make = (tag, set = {}, ...inside) => { const e = Object.assign(document.createElement(tag), set); e.append(...inside); return e }
const group = (label, id) => { const e = make('div', { className: 'seg', id }); e.setAttribute('role', 'group'); e.setAttribute('aria-label', label); return e }

// Before and in a room.
const box = make('input', { id: 'online-code', type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, placeholder: 'ABCD EFGH' }), join = make('button', { textContent: 'Join' })
const outside = make('form', { id: 'online-door', noValidate: true }, make('label', { htmlFor: 'online-code', textContent: 'Have a code?' }), make('div', { className: 'online-row' }, box, join))
const code = make('strong', { id: 'online-shown' }), copy = make('button', { type: 'button', textContent: 'Copy link', className: 'quiet' }), leave = make('button', { type: 'button', textContent: 'Leave', className: 'quiet' })
const people = make('ul', { id: 'online-people' }), tracks = group('Course', 'online-tracks'), bring = group('What to bring', 'online-bring')
const inside = make('div', { id: 'online-room', hidden: true }, make('div', { className: 'online-row' }, code, copy, leave), people, tracks, bring)
const news = make('div', { id: 'online-news' }); news.setAttribute('role', 'status')
const panel = make('div', { id: 'panel-online', hidden: true }, news, outside, inside)
const signal = make('span', { id: 'online-signal', hidden: true })

let room = null, race = null, before = null
// Whether this player went back to the menu during a race that is still on.
let stepped = false, entering = 0, results = ''

const say = text => { news.textContent = text }, chosen = () => game.mode?.id === 'online'
const save = () => { try { room?.inside ? sessionStorage.shoveSeat = JSON.stringify({ code: room.code, secret: [...room.secret] }) : delete sessionStorage.shoveSeat } catch {} }
function saved() { try { const s = JSON.parse(sessionStorage.shoveSeat); return tidy(s.code).length === CODE && s.secret.length === 16 ? s : null } catch { return null } }
/** Keeps the address one that friends can follow. */
function address(name) { try { history.replaceState(null, '', '#' + name) } catch {} }
const link = () => `${location.origin}${location.pathname}#room=${room.code}`

/** Draws the panel, and the big button above it. */
function show() {
  const isIn = !!room?.inside, trying = room && !isIn
  outside.hidden = isIn; inside.hidden = !isIn; join.disabled = !!trying; box.readOnly = !!trying
  if (isIn) {
    const leads = room.lead === room.seat
    code.textContent = `${room.code.slice(0, 4)} ${room.code.slice(4)}`; code.setAttribute('aria-label', `Room code: ${room.code.split('').join(' ')}`)
    people.replaceChildren(...room.people.flatMap((p, i) => p.here || p.away ? [make('li', { className: p.away ? 'away' : '' }, make('b', { textContent: NAMES[i] }), `${i === room.seat ? ' (you)' : ''}${i === room.lead ? ', chooses the course' : ''}${p.away ? ', dropped out' : ''}`)] : []))
    for (const b of tracks.children) { b.disabled = !leads; b.setAttribute('aria-pressed', b.value === room.course) }
    for (const b of bring.children) b.setAttribute('aria-pressed', +b.value === room.people[room.seat]?.gear)
  }
  if (chosen()) button(!isIn ? (trying ? 'Joining' : 'Make a room') : room.racing ? 'Join in' : room.lead === room.seat ? 'Start' : 'Waiting', trying || isIn && !room.racing && room.lead !== room.seat)
}
function button(text, off) { $('play').textContent = text; $('play').disabled = !!off }

/** Tells everyone what changed, in a line that screen readers speak. */
function notice() {
  const now = room.people, lines = []
  if (before) now.forEach((p, i) => {
    const was = before.people[i], held = p.here || p.away, had = was.here || was.away; if (i === room.seat) return
    if (held && !had) lines.push(`${The(i)} joined.`)
    else if (!held && had) lines.push(`${The(i)} left.`)
    else if (p.away && was.here) lines.push(`${The(i)} dropped out. A rival has taken over until they are back.`)
    else if (p.here && was.away) lines.push(`${The(i)} is back.`)
  })
  else {
    const others = now.flatMap((p, i) => i !== room.seat && (p.here || p.away) ? [the(i)] : [])
    lines.push(`You are in${others.length ? ` with ${new Intl.ListFormat('en-GB').format(others)}` : ''}.`, room.lead === room.seat ? 'Send your friends the link or the code.' : `${The(room.lead)} starts the race.`)
  }
  if (before && before.lead !== room.lead) lines.push(room.lead === room.seat ? 'You choose the course now.' : `${The(room.lead)} chooses the course now.`)
  if (!lines.length) return
  const back = !before; before = { people: now, lead: room.lead }
  say(lines.join(' ')); if (race && !back) game.tell(lines.join(' '), '', 3.5)
}

function meet(begin) {
  room?.shut(); before = null; stepped = false; if (race) game.menu()
  const mine = room = new Room(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/online`, {
    welcome() { if (race?.signal === 'lost') game.tell('You are back in the race.', 'good'); save(); address(`room=${room.code}`); show() },
    room() {
      notice(); show()
      if (chosen() && !game.playing && game.pick.course !== room.course) look()
    },
    async go(story, same) {
      if (same && race) return race.restart(story)
      // It ended while this page was away, and nobody was watching it here.
      if (!room.racing && !race) return
      if (!same) stepped = false
      show(); if (chosen() && !stepped) await enter()
    },
    lost() { before = null; if (race) game.tell('Connection lost. Trying to get back in…', 'bad', 8); say('Connection lost. Trying to get back in…') },
    out(why) { if (room !== mine) return; room = null; if (why !== WHY.NOWHERE) save(); address(game.pick.course); say(SAID[why] ?? 'You left the room.'); if (race) game.menu(); show() },
  })
  begin(room); show()
}

/** Shows the course that has been chosen. */
async function look() { const id = room.course; await game.travel(id).catch(() => say('That course could not be loaded.')); if (room?.inside) address(`room=${room.code}`) }

/** Joins the race that is on. */
async function enter() {
  const turn = ++entering, story = room.story; stepped = false
  if (game.pick.course !== story.course) { await game.travel(story.course); address(`room=${room.code}`) }
  // The room may have closed, or started another race, while the course loaded.
  if (turn !== entering || room?.story !== story || !chosen() || game.pick.course !== story.course) return
  race = follow(game.course, room, { wrong(times) { if (times > 2) game.tell('This page keeps losing step with the race. Reload it.', 'bad', 6) } }); results = ''
  game.show(race, { me: room.seat }); $('pause').hidden = true; $('hud').append(signal)
  for (const n of ['pointerdown', 'keydown']) addEventListener(n, game.sound.wake, { once: true })
}

/** Whether the server has said that someone finished. The page only guesses at the last few ticks, and could be wrong. */
const home = r => r.finish && Math.round((r.finish + 3) / TICK) <= race.known
/** Everyone who has finished so far, first to last. */
function table() { return game.order().filter(home).map((r, n) => `${place(n + 1)} ${r === race.racers[game.me] ? 'you' : the(race.racers.indexOf(r))} ${r.finish.toFixed(1)}`).join(', ') }
function card(title) {
  const me = race.racers[game.me], leads = room?.lead === room?.seat, on = race.racers.filter((r, i) => !home(r) && room?.people[i]?.here).length
  game.end(title, `${table()}.${race.over ? '' : on ? ` ${plural(on, 'friend is', 'friends are')} still running.` : ''} You had ${plural(me.falls, 'fall', 'falls')} and landed ${plural(me.shoves, 'shove', 'shoves')}.`)
  $('again').hidden = !leads || !race.over && on > 0; $('change').textContent = 'Back to the room'
}

box.onkeydown = e => e.stopPropagation()
box.oninput = () => { const t = tidy(box.value); if (t.length === CODE) box.value = `${t.slice(0, 4)} ${t.slice(4)}` }
outside.onsubmit = e => {
  e.preventDefault(); game.sound.wake(); const c = tidy(box.value)
  if (c.length < CODE) { say(`A code has ${CODE} letters.`); return box.focus() }
  say('Looking for the room…'); meet(r => r.join(c, game.pick.gear))
}
copy.onclick = async () => {
  try { await navigator.clipboard.writeText(link()); say('Link copied. Send it to your friends.') } catch { say(link()) }
}
leave.onclick = () => { const r = room; r.leave() }

export default {
  id: 'online', name: 'Online', go: 'Make a room', panel, css: 'modes/online.css', live: true,
  ready() {
    tracks.replaceChildren(...game.list.map(l => make('button', { type: 'button', value: l.id, textContent: l.name, onclick() { room.choose(l.id) } })))
    bring.replaceChildren(...[1, 2].map(n => make('button', { type: 'button', value: n, textContent: GEAR[n].name, onclick() { game.choose({ gear: n }); room.pick(n) } })))
    // Coming back after a reload, or with the browser's back button.
    const seat = saved(); if (seat) { game.use('online'); say('Going back to your room…'); meet(r => r.back(seat.code, seat.secret)) }
    // The big button's words depend on the room, so they are put right whenever this mode is chosen.
    new MutationObserver(() => { if (!panel.hidden) show(); else $('play').disabled = false }).observe(panel, { attributes: true, attributeFilter: ['hidden'] }); show()
    // The page lets go of the big button in its first frame, even for a guest who has to wait.
    requestAnimationFrame(() => requestAnimationFrame(show))
  },
  link(name, value) {
    if (name !== 'room') return false
    const c = tidy(value); if (room?.code === c && c) return true
    if (c.length === CODE) { say('Looking for the room…'); meet(r => r.join(c, game.pick.gear)) } else say(SAID[WHY.WRONG])
    return true
  },
  start() {
    if (!room) { const known = game.list.some(l => l.id === game.pick.course); say('Making a room…'); return meet(r => r.make(game.pick.gear, known ? game.pick.course : game.list[0].id)) }
    if (!room.inside) return
    if (room.racing && !race) return enter()
    room.start()
  },
  /** Back to the room. The racer runs on without this player, who can join in again. */
  draw() { progress(game) },
  leave() { progress(); stepped = !!race && !race.over; race = null; entering++; signal.hidden = true; $('again').hidden = false; $('change').textContent = 'Change course'; show(); if (room?.inside && game.pick.course !== room.course) queueMicrotask(look) },
  tick() {
    const words = { good: '', weak: 'Weak connection', lost: 'Reconnecting' }[race.signal]
    if (signal.textContent !== words) { signal.textContent = words; signal.hidden = !words; signal.dataset.now = race.signal }
    const me = race.racers[game.me]; if (!home(me) && !race.over) return
    // The card is drawn again as each of the others comes in.
    const now = table() + race.over + room?.lead + room?.people.map(p => p.here); if (now === results) return
    results = now; card(home(me) ? `You came ${place(game.order().indexOf(me) + 1)}` : 'Time is up')
  },
  banner() { return race.catching ? { big: 'Catching up' } : {} },
}
