// The rules live in Blood, compiled to WebAssembly. This file only passes numbers in and out.
export const TICK = 1 / 60
export const CUE = { JUMPED: 1, LANDED: 2, SPLASHED: 3, KNOCKED: 4, SWUNG: 5, SAVED: 6, FINISHED: 7 }

// These MUST match `race_read` in web/web.blood.
const HEAD = 8, RACER = 16, EVENT = 6, ROOM = 4096
const FIELDS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'face', 'on', 'stun', 'safe', 'out', 'swing', 'along', 'finish', 'falls', 'shoves']

const fetchBytes = async url => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return new Uint8Array(await r.arrayBuffer()) }

/** Loads the rules. Returns a function that loads a level by its address. */
export async function loadRules(wasmUrl) {
  const { instance } = await WebAssembly.instantiate(await fetchBytes(wasmUrl), { env: {} }), rules = instance.exports
  rules.__wasm_call_ctors?.()
  const give = size => Number(rules.blood_alloc(size, 16)), out = give(ROOM * 4)
  return async levelUrl => {
    const bytes = await fetchBytes(levelUrl), at = give(bytes.length); new Uint8Array(rules.memory.buffer).set(bytes, at)
    const start = options => new Race(rules, at, bytes.length, out, options), trial = start({ seed: 1, people: 0, total: 1 })
    // The page draws the level the rules accepted, and never reads the file itself.
    const size = rules.race_level(trial.handle, 0, 0), room = give(size); rules.race_level(trial.handle, room, size)
    const level = JSON.parse(new TextDecoder().decode(new Uint8Array(rules.memory.buffer, room, size))); trial.close()
    return { level, start }
  }
}

class Race {
  constructor(rules, level, size, out, { seed, people, total }) {
    Object.assign(this, { rules, out, racers: [], rafts: [], spinners: [], rollers: [], events: [] })
    this.handle = rules.race_open(level, size, seed, people, total)
    if (!this.handle) throw new Error('This level could not be loaded.')
    this.read()
  }

  /** `press` is { jump, shove, back }. */
  wish(who, x, z, press) { this.rules.race_wish(this.handle, who, x, z, (press.jump ? 1 : 0) | (press.shove ? 2 : 0) | (press.back ? 4 : 0)) }
  auto(who, on) { this.rules.race_auto(this.handle, who, on ? 1 : 0) }
  floor(x, z) { return this.rules.race_floor(this.handle, x, z) }
  print() { return this.rules.race_print(this.handle) >>> 0 }
  close() { this.rules.race_close(this.handle); this.handle = 0 }

  step() { this.rules.race_step(this.handle); this.read() }

  read() {
    const n = this.rules.race_read(this.handle, this.out, ROOM)
    // Memory can move when it grows, so the view MUST be made afresh.
    const v = new Float32Array(this.rules.memory.buffer, this.out, n)
    const [tick, clock, countdown, racers, rafts, spinners, rollers, events] = v
    this.tick = tick; this.clock = clock * TICK; this.countdown = countdown * TICK
    let at = HEAD
    for (let i = 0; i < racers; i++, at += RACER) {
      const r = this.racers[i] ??= { was: {} }
      for (const k of ['x', 'y', 'z', 'face']) r.was[k] = r[k]
      FIELDS.forEach((k, f) => r[k] = v[at + f])
      // Coming back from a fall is a jump cut, not a slide across the level.
      if (!(Math.hypot(r.x - r.was.x, r.y - r.was.y, r.z - r.was.z) < 2)) Object.assign(r.was, { x: r.x, y: r.y, z: r.z, face: r.face })
    }
    const take = (list, count) => { for (let i = 0; i < count; i++) { const now = v[at++]; list[i] = { was: list[i]?.now ?? now, now } } }
    take(this.rafts, rafts); take(this.spinners, spinners); take(this.rollers, rollers)
    this.events = Array.from({ length: events }, () => { const [cue, who, x, y, z, force] = v.subarray(at, at += EVENT); return { cue, who, x, y, z, force } })
  }
}

export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
/** Where something is between two ticks. */
export const between = (p, t) => p.was + (p.now - p.was) * t
export const turning = (p, t) => p.was + wrap(p.now - p.was) * t
