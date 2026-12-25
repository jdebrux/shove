// Online play: talks to the race server, and keeps this page's race in step with everyone else's.
import { CUE, wrap } from './race.js'

export const SEATS = 6
// These MUST match server/server.blood, server/room.blood and rules/replay.blood.
const VERSION = 1, SAY = { MAKE: 1, JOIN: 2, BACK: 3, PICK: 4, CHOOSE: 5, START: 6, WISH: 7, AGAIN: 8, LEAVE: 9 }, HEAR = { WELCOME: 1, ROOM: 2, REFUSED: 3, GO: 4, TAPE: 5 }
const PRINTED = 128, OVER = 129, AWAY = 1 << 23, STEER = 65535, BUTTONS = 31 << 16, STILL = 128 | 128 << 8
/** Why the server said no. The last two never come from it. */
export const WHY = { WRONG: 1, FULL: 2, BUSY: 3, TRIES: 4, GONE: 5, TAKEN: 6, OLD: 7, NOWHERE: 8, LOST: 9 }
/** Letters a code can have, and how many. */
export const LETTERS = 'ABCDEFGHJKMNPRSTWXYZ', CODE = 8

const text = new TextDecoder(), bytes = s => new TextEncoder().encode(s)
const u24 = (b, at) => b[at] | b[at + 1] << 8 | b[at + 2] << 16, u32 = (b, at) => (u24(b, at) | b[at + 3] << 24) >>> 0
/** Milliseconds: to open a connection, of silence before it is called lost, and to keep trying for. The server keeps a seat for a little longer. */
const OPENS = 6000, QUIET = { racing: 4000, waiting: 14000 }, TRIES = 110000

/** A room of friends, seen from this page. It keeps trying to get back in if the connection goes. */
export class Room {
  /**
   * `on` hears what happens: `welcome()`, `room()` after any change, `go(story, same)` when a race starts or has to be played again,
   * `lost()` while it tries to get back in, and `out(why)` when it is over.
   */
  constructor(url, on) { Object.assign(this, { url, on, socket: null, inside: false, lost: false, code: '', secret: null, seat: 0, lead: 0, racing: false, people: [], course: '', story: null, trip: 0 }) }

  make(gear, course) { this.open([SAY.MAKE, VERSION, gear, ...bytes(course)]) }
  join(code, gear) { this.open([SAY.JOIN, VERSION, gear, ...bytes(code)]) }
  back(code, secret) { Object.assign(this, { code, secret, inside: true, since: performance.now() }); this.open([SAY.BACK, VERSION, ...secret, ...bytes(code)]) }
  pick(gear) { this.say([SAY.PICK, gear]) }
  choose(course) { this.say([SAY.CHOOSE, ...bytes(course)]) }
  start() { this.say([SAY.START]) }
  again() { this.say([SAY.AGAIN]) }
  wish(number, tick, w) { this.say([SAY.WISH, number, tick, tick >> 8, tick >> 16, tick >> 24, w, w >> 8, w >> 16]) }
  leave() { this.say([SAY.LEAVE]); this.end() }

  say(message) { if (this.socket?.readyState === 1) this.socket.send(Uint8Array.from(message)) }

  open(hello) {
    this.shut(); let socket; const asked = performance.now()
    try { socket = this.socket = new WebSocket(this.url) } catch { return this.end(WHY.NOWHERE) }
    socket.binaryType = 'arraybuffer'; this.heard = asked
    socket.onopen = () => { this.asked = this.heard = performance.now(); socket.send(Uint8Array.from(hello)) }
    socket.onmessage = e => { this.heard = performance.now(); this.hear(new Uint8Array(e.data)) }
    socket.onclose = () => this.dropped()
    this.watch = setInterval(() => { if (performance.now() - this.heard > (socket.readyState === 0 ? OPENS : this.racing ? QUIET.racing : QUIET.waiting)) this.dropped() }, 500)
  }
  /** Lets go of the socket without hearing from it again. */
  shut() { clearInterval(this.watch); clearTimeout(this.retry); const s = this.socket; this.socket = null; if (s) { s.onopen = s.onmessage = s.onclose = null; s.close() } }
  dropped() {
    this.shut()
    if (!this.inside) return this.end(WHY.NOWHERE)
    const now = performance.now(); if (!this.lost) { this.lost = true; this.since = now; this.wait = 250; this.on.lost?.() }
    if (now - this.since > TRIES) return this.end(WHY.LOST)
    this.retry = setTimeout(() => this.open([SAY.BACK, VERSION, ...this.secret, ...bytes(this.code)]), this.wait); this.wait = Math.min(4000, this.wait * 2)
  }
  end(why) { this.shut(); this.inside = false; this.on.out?.(why) }

  hear(m) {
    const what = m[0]
    if (what === HEAR.WELCOME) {
      this.trip = performance.now() - this.asked; this.seat = m[1]; this.secret = m.slice(2, 18); this.code = text.decode(m.subarray(18)); this.inside = true; this.lost = false
      this.on.welcome?.()
    } else if (what === HEAR.ROOM) {
      this.lead = m[1]; this.racing = m[2] === 1; this.people = Array.from({ length: SEATS }, (_, i) => ({ here: m[3 + i * 2] === 1, away: m[3 + i * 2] === 2, gear: m[4 + i * 2] }))
      this.course = text.decode(m.subarray(3 + SEATS * 2)); this.on.room?.()
    } else if (what === HEAR.REFUSED) this.end(m[1])
    else if (what === HEAR.GO) {
      const same = this.story?.number === m[1] && this.story.seed === u32(m, 2)
      this.story = { number: m[1], seed: u32(m, 2), long: u32(m, 6), gear: [...m.subarray(10, 10 + SEATS)], course: text.decode(m.subarray(10 + SEATS)), tape: new Uint8Array(4096), size: 0, early: [] }
      this.on.go?.(this.story, same)
    } else if (what === HEAR.TAPE && this.story) {
      const s = this.story, more = m.subarray(2); if (m[1] !== 127) s.early.push(m[1] << 24 >> 24)
      if (s.size + more.length > s.tape.length) { const t = new Uint8Array((s.size + more.length) * 2); t.set(s.tape.subarray(0, s.size)); s.tape = t }
      s.tape.set(more, s.size); s.size += more.length
    }
  }
}

/** The furthest to guess ahead of the server, and the most ticks to replay in one go. */
const AHEAD = 45, AT_ONCE = 2400
/** A sound or puff that this page can foresee. News waits until it is certain, because taking it back would be confusing. */
const SURE = new Set([CUE.DROPPED, CUE.TOOK, CUE.HOME, CUE.BOLTED, CUE.FREED, CUE.FINISHED]), foreseen = (e, me) => !SURE.has(e.cue) && (e.cue !== CUE.YANKED || e.who === me)
/** Two of the same thing this many ticks apart are one thing, seen a little differently after going back. */
const ALIKE = 25

/**
 * A race that the server runs. It has the same shape as `Race`, so the stage can draw it.
 * `agreed` is the race as the server has told it. The race on show is that, plus a guess at the ticks still on their way here.
 * Each tick it goes back to `agreed` and guesses again, so nothing the page got wrong can last.
 */
export function follow(course, room, on = {}) {
  let story = room.story
  const fresh = () => { const r = course.start({ seed: story.seed, people: SEATS, total: SEATS }); story.gear.forEach((g, i) => r.equip(i, g)); return r }
  const race = fresh(), { rules, out } = race, me = room.seat, close = race.close.bind(race)
  let agreed, at, known, now, over, wrong = 0, asked = false
  // The tick on show, this player's own wishes for the last few, and buttons the server has not used yet.
  let tick = 0, next = STILL, owed = 0, owedAt = 0; const mine = new Map()
  let usual = Math.max(2, Math.ceil(room.trip / 16) + 2), hush = 0, silent = 0, trust = 0
  const slip = Array.from({ length: SEATS }, () => ({ x: 0, y: 0, z: 0, face: 0 })); let raw = spots(race.handle), said = []

  function restart(next) { story = next; agreed?.close(); agreed = fresh(); at = known = 0; now = new Uint32Array(SEATS).fill(STILL); over = asked = false; race.catching = true; race.truth = agreed }
  restart(story)

  function play(handle, wishes) { new Uint32Array(rules.memory.buffer, out, SEATS).set(wishes); rules.net_play(handle, out, SEATS) }
  function spots(handle) { rules.net_spots(handle, out, SEATS * 4); const v = new Float32Array(rules.memory.buffer, out, SEATS * 4); return Array.from({ length: SEATS }, (_, i) => ({ x: v[i * 4], y: v[i * 4 + 1], z: v[i * 4 + 2], face: v[i * 4 + 3] })) }
  /** Passes on what just happened, unless it was passed on already. */
  function listen(handle, t, sure) {
    const n = rules.net_heard(handle, out, 1024); if (!n) return
    const v = Float32Array.from(new Float32Array(rules.memory.buffer, out, n * 6))
    for (let i = 0; i < n; i++) {
      const [cue, who, x, y, z, force] = v.subarray(i * 6, i * 6 + 6), e = { cue, who, x, y, z, force }, other = cue >= CUE.YANKED && cue <= CUE.HOME ? force : 0
      if (!sure && !foreseen(e, me)) continue
      const was = said.find(s => s.cue === cue && s.who === who && s.other === other && Math.abs(s.tick - t) < ALIKE && !(sure && s.sure))
      if (was) { was.sure ||= sure; continue }
      said.push({ cue, who, other, tick: t, sure }); race.events.push(e)
    }
  }
  /** Plays what the server has sent into `agreed`. Returns how many ticks that was. */
  function read() {
    let n = 0; const { tape } = story
    while (at < story.size && n < AT_ONCE) {
      const mark = tape[at++]
      if (mark === OVER) { over = true; continue }
      if (mark === PRINTED) {
        const good = u32(tape, at) === agreed.print(); at += 4
        // Asking for the whole race again puts it right. A page that keeps going wrong has different rules, and only a reload helps.
        if (!good && !asked) { asked = true; room.again(); on.wrong?.(++wrong) }
        continue
      }
      for (let i = 0; i < SEATS; i++) if (mark >> i & 1) { now[i] = u24(tape, at); at += 3 } else now[i] &= AWAY | STEER
      play(agreed.handle, now); known++; n++
      const w = mine.get(known) ?? 0; mine.delete(known)
      if (w & BUTTONS) { owed |= w & BUTTONS; owedAt = known } else if (known - owedAt > AHEAD) owed = 0
      owed &= ~now[me]
      if (!race.catching) listen(agreed.handle, known, true)
    }
    return n
  }
  /** What everyone probably wants in a tick the server has not sent: the same direction, and no buttons. */
  function guess(t) {
    const all = now.map(w => w & (AWAY | STEER)), w = mine.get(t)
    if (w !== undefined && !over) all[me] = w | (t === known + 1 ? owed : 0)
    return all
  }
  /** How many ticks to add, so that wishes reach the server just before it needs them. */
  function hurry() {
    const e = story.early; if (e.length > 60) e.splice(0, e.length - 60)
    if (tick < trust || e.length < 8) { if (tick < trust) e.length = 0; race.pace = 1; return 0 }
    const last = Math.max(...e.slice(-8)); if (last < -2) return leap(1 - last)
    const low = [...e].sort((a, b) => a - b)[e.length * 0.1 | 0], short = 1 - low
    if (short > 6) return leap(short)
    race.pace = 1 + Math.max(-4, Math.min(4, short)) * 0.01; return 0
  }
  /** Until the server has seen the new timing, what it says is about the old. */
  function leap(n) { n = Math.min(n, AHEAD - 5 - (tick - known)); if (n < 1) return 0; trust = tick + n + usual; story.early.length = 0; return n }

  race.wish = (who, x, z, press) => { next = rules.net_pack(x, z, (press.jump ? 1 : 0) | (press.shove ? 2 : 0) | (press.back ? 4 : 0) | (press.left ? 8 : 0) | (press.right ? 16 : 0)) }
  race.step = () => {
    race.events = []; const drawn = race.racers.map(({ x, y, z, face }) => ({ x, y, z, face })), came = read(), t0 = performance.now()
    silent = came ? 0 : silent + 1
    if (race.catching) {
      if (at < story.size || at < story.long) return
      race.catching = false; tick = Math.max(known, Math.min(tick, known + AHEAD)); hush = 2; on.caught?.()
    }
    if (came) {
      rules.net_copy(race.handle, agreed.handle)
      if (tick < known) { tick = known; hush = 2 }
      for (let t = known + 1; t <= tick; t++) { play(race.handle, guess(t)); listen(race.handle, t, false) }
      race.back = { ticks: tick - known, ms: performance.now() - t0 }
      raw = spots(race.handle); raw.forEach((p, i) => { for (const k of ['x', 'y', 'z']) slip[i][k] = drawn[i][k] - p[k]; slip[i].face = wrap(drawn[i].face - p.face) })
      said = said.filter(s => s.tick > known - 60)
    }
    // Once a race is over, this page runs on alone behind the result.
    let more = over ? 1 : tick - known >= AHEAD ? 0 : tick === known ? Math.round(usual) : 1 + hurry()
    if (!over && more) usual += (tick + more - known - usual) * 0.02
    for (; more > 0; more--) {
      tick++
      if (over) now.fill(AWAY | STILL)
      else mine.set(tick, more > 1 ? (mine.get(tick - 1) ?? next) & STEER : next)
      play(race.handle, guess(tick)); listen(race.handle, tick, over)
      if (!over && more === 1) room.wish(story.number, tick, next)
    }
    const events = race.events; race.read(); race.events = events
    race.racers.forEach((r, i) => {
      const s = slip[i], p = raw[i], cut = hush > 0 || Math.hypot(r.x - p.x, r.y - p.y, r.z - p.z) > 2 || Math.hypot(s.x, s.y, s.z) > 5
      raw[i] = { x: r.x, y: r.y, z: r.z, face: r.face }
      for (const k of ['x', 'y', 'z', 'face']) { s[k] = cut ? 0 : s[k] * 0.86; r[k] += s[k]; r.was[k] = cut ? r[k] : drawn[i][k] }
    })
    if (hush) hush--
    race.lead = tick - known; race.signal = room.lost || silent > 90 ? 'lost' : silent > 24 || usual > 22 ? 'weak' : 'good'
  }
  race.close = () => { agreed.close(); close() }
  Object.defineProperties(race, { over: { get: () => over }, known: { get: () => known } })
  return Object.assign(race, { restart, pace: 1, lead: 0, signal: 'good', back: { ticks: 0, ms: 0 } })
}
