// Racing friends: a room to meet in, and the races it runs.
import { $, game, place, plural } from '../game.js'
import { el, screen } from '../bits.js'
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

// Before a room.
const box = el('input', { id: 'online-code', type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, placeholder: 'ABCD EFGH' }), join = el('button', { className: 'main', type: 'submit' }, 'Join')
join.type = 'submit'
const first = el('button', { id: 'online-make', className: 'main pop', on: () => game.start() }, 'Get my link')
const door = el('form', { id: 'online-door', className: 'halves', noValidate: true },
  el('section', { className: 'panel ink' }, el('h2', { textContent: 'Start a room' }), el('p', { textContent: 'You get a link to send. Up to six can race.' }), el('img', { src: 'art/crab.svg', alt: '' }), first),
  el('section', { className: 'panel' }, el('h2', { textContent: 'Join a room' }), el('label', { htmlFor: 'online-code', textContent: 'Type the code your friend sent' }), box, el('img', { src: 'art/frog.svg', alt: '' }), join))
// In a room.
const code = el('strong', { id: 'online-shown' }), copy = el('button', { id: 'online-copy', className: 'main plain' }, 'Copy the link'), quit = el('button', { id: 'online-leave', className: 'link' }, 'Leave the room')
const people = el('ul', { id: 'online-people' }), track = el('div', { id: 'online-track' }), change = el('button', { id: 'online-change', on: () => game.go('courses') }, 'Change course'), start = el('button', { id: 'online-go', className: 'main', on: () => game.start() })
const bring = el('div', { id: 'online-bring', className: 'two', aria: { role: 'group', label: 'What to bring' } }, ...[1, 2].map(n => el('button', { className: 'gear', value: n, on: () => { game.choose({ gear: n }); room.pick(n) } }, el('img', { src: `art/${GEAR[n].id}.svg`, alt: '' }), el('b', { textContent: GEAR[n].name }))))
const inside = el('div', { id: 'online-room', className: 'halves', hidden: true },
  el('div', { className: 'stack' }, el('section', { className: 'panel pop' }, el('p', { textContent: 'Send this to your friends' }), code, copy, quit), el('section', { className: 'panel' }, el('h2', { textContent: 'Bring one thing' }), bring)),
  el('section', { className: 'panel' }, people, el('div', { className: 'track' }, track, change), start))
const news = el('p', { id: 'online-news', aria: { role: 'status' } }), friends = screen('friends', 'With friends', news, door, inside), title = friends.querySelector('h1')
const signal = el('span', { id: 'online-signal', hidden: true })

let room = null, race = null, before = null
// Whether this player went back to the menu during a race that is still on.
let stepped = false, entering = 0, results = ''

const say = text => { news.textContent = text }, chosen = () => game.mode?.id === 'online'
const save = () => { try { room?.inside ? sessionStorage.shoveSeat = JSON.stringify({ code: room.code, secret: [...room.secret] }) : delete sessionStorage.shoveSeat } catch {} }
function saved() { try { const s = JSON.parse(sessionStorage.shoveSeat); return tidy(s.code).length === CODE && s.secret.length === 16 ? s : null } catch { return null } }
const link = () => `${location.origin}${location.pathname}#room=${room.code}`

const capital = i => NAMES[i][0].toUpperCase() + NAMES[i].slice(1)
/** Draws the screen: the way in, or the room. */
function show() {
  const isIn = !!room?.inside, trying = room && !isIn
  door.hidden = isIn; inside.hidden = !isIn; title.textContent = isIn ? 'Your room' : 'With friends'; first.disabled = join.disabled = !!trying; box.readOnly = !!trying
  if (!isIn) return
  const { seat, lead, racing } = room, leads = lead === seat, now = game.list.find(l => l.id === room.course)
  code.textContent = `${room.code.slice(0, 4)} ${room.code.slice(4)}`; code.setAttribute('aria-label', `Room code: ${room.code.split('').join(' ')}`)
  people.replaceChildren(...room.people.map((p, i) => {
    const here = p.here || p.away, note = !here ? 'Rival' : p.away ? 'Dropped out' : i === lead ? 'Picks the course' : ''
    return el('li', { className: !here ? 'rival' : p.away ? 'away' : '' }, el('img', { src: `art/${NAMES[i]}.svg`, alt: '' }), el('b', { textContent: capital(i) + (i === seat ? ' (you)' : '') }), note && el('small', { textContent: note }))
  }))
  track.replaceChildren(...[now?.picture && el('img', { src: `art/course-${now.id}.jpg`, alt: '' }), el('div', {}, el('b', { textContent: now?.name ?? '' }), el('span', { textContent: now?.about ?? '' }))].filter(Boolean)); change.hidden = !leads
  for (const b of bring.children) b.setAttribute('aria-pressed', +b.value === room.people[seat]?.gear)
  start.textContent = racing ? 'Join in' : leads ? 'Start the race' : `Waiting for ${the(lead)}`; start.disabled = !racing && !leads
}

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
  if (before && before.lead !== room.lead) lines.push(room.lead === room.seat ? 'You pick the course now.' : `${The(room.lead)} picks the course now.`)
  if (!lines.length) return
  const back = !before; before = { people: now, lead: room.lead }
  say(lines.join(' ')); if (race && !back) game.tell(lines.join(' '), '', 3.5)
}

function meet(begin) {
  room?.shut(); before = null; stepped = false; if (race) game.leave()
  const mine = room = new Room(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/online`, {
    welcome() { if (race?.signal === 'lost') game.tell('You are back in the race.', 'good'); save(); const fresh = !door.hidden && friends.checkVisibility(); show(); fresh ? game.go('friends') : game.address() },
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
    out(why) { if (room !== mine) return; room = null; if (why !== WHY.NOWHERE) save(); say(SAID[why] ?? 'You left the room.'); show(); if (race) game.leave(); else if (friends.checkVisibility()) game.go('friends') },
  })
  begin(room); show()
}

/** Shows the course that has been chosen. */
const look = () => game.travel(room.course).catch(() => say('That course could not be loaded.'))

/** Joins the race that is on. */
async function enter() {
  const turn = ++entering, story = room.story; stepped = false
  if (game.pick.course !== story.course) await game.travel(story.course)
  // The room may have closed, or started another race, while the course loaded.
  if (turn !== entering || room?.story !== story || !chosen() || game.pick.course !== story.course) return
  race = follow(game.course, room, { wrong(times) { if (times > 2) game.tell('This page keeps losing step with the race. Reload it.', 'bad', 6) } }); results = ''
  game.show(race, { me: room.seat }); $('hud').append(signal)
  for (const n of ['pointerdown', 'keydown']) addEventListener(n, game.sound.wake, { once: true })
}

/** Whether the server has said that someone finished. The page only guesses at the last few ticks, and could be wrong. */
const home = r => r.finish && Math.round((r.finish + 3) / TICK) <= race.known
/** Everyone who has finished so far, first to last. */
function table() { return game.order().filter(home).map((r, n) => `${place(n + 1)} ${r === race.racers[game.me] ? 'you' : the(race.racers.indexOf(r))} ${r.finish.toFixed(1)}`).join(', ') }
function card(title) {
  const me = race.racers[game.me], leads = room?.lead === room?.seat, on = race.racers.filter((r, i) => !home(r) && room?.people[i]?.here).length
  game.end(title, `${table()}.${race.over ? '' : on ? ` ${plural(on, 'friend is', 'friends are')} still running.` : ''} You had ${plural(me.falls, 'fall', 'falls')} and landed ${plural(me.shoves, 'shove', 'shoves')}.`, { again: leads && (race.over || !on) ? 'Race again' : null, change: 'Back to the room' })
}

box.onkeydown = e => e.stopPropagation()
box.oninput = () => { const t = tidy(box.value); if (t.length === CODE) box.value = `${t.slice(0, 4)} ${t.slice(4)}` }
door.onsubmit = e => {
  e.preventDefault(); game.sound.wake(); const c = tidy(box.value)
  if (c.length < CODE) { say(`A code has ${CODE} letters.`); return box.focus() }
  say('Looking for the room…'); meet(r => r.join(c, game.pick.gear))
}
copy.onclick = async () => {
  try { await navigator.clipboard.writeText(link()); say('Link copied. Send it to your friends.') } catch { say(link()) }
}
quit.onclick = () => room.leave()

export default {
  id: 'online', name: 'With friends', get line() { return room?.inside ? 'Your room is still open' : 'Send a link, race together' }, who: 'crab', at: 'friends', word: 'room', screens: [friends], css: 'modes/online.css', live: true, out: 'Back to the room',
  address: () => room?.inside ? `room=${room.code}` : '',
  course(id) { room.choose(id); game.go('friends') },
  ready() {
    show()
    // Coming back after a reload, or with the browser's back button.
    const seat = saved(); if (seat) { game.use('online'); say('Going back to your room…'); meet(r => r.back(seat.code, seat.secret)) }
  },
  link(value) {
    const c = tidy(value); if (room?.code === c && c) return
    if (c.length === CODE) { say('Looking for the room…'); meet(r => r.join(c, game.pick.gear)) } else say(SAID[WHY.WRONG])
  },
  start() {
    if (!room) { const known = game.list.some(l => l.id === game.pick.course); say('Making a room…'); return meet(r => r.make(game.pick.gear, known ? game.pick.course : game.list[0].id)) }
    if (!room.inside) return
    if (room.racing && !race) return enter()
    room.start()
  },
  /** Back to the room. The racer runs on without this player, who can join in again. */
  draw() { progress(game) },
  leave() { progress(); stepped = !!race && !race.over; race = null; entering++; signal.hidden = true; show(); if (room?.inside && game.pick.course !== room.course) queueMicrotask(look) },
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
