// The rules live in Blood, compiled to WebAssembly. This file only passes numbers in and out.
export const TICK = 1 / 60
export const CUE = { JUMPED: 1, LANDED: 2, SPLASHED: 3, KNOCKED: 4, SWUNG: 5, SAVED: 6, FINISHED: 7, SLID: 20, HIT: 22, MISSED: 23, BOWLED: 24, SLAMMED: 25, ROLLED: 26, LAID: 8, PULLED: 9, HOOKED: 10, YANKED: 11, DROPPED: 12, TOOK: 13, HOME: 14, NOPE: 15, OPENED: 16, SHUT: 17, BOLTED: 18, FREED: 19 }

// These MUST match `race_read` in web/web.blood.
const HEAD = 11, RACER = 32, EVENT = 6, ROOM = 4096
const FIELDS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'face', 'on', 'stun', 'safe', 'out', 'swing', 'along', 'finish', 'falls', 'shoves', 'steals', 'tired', 'left', 'leftOwner', 'right', 'rightOwner', 'rope', 'ropeX', 'ropeY', 'ropeZ', 'sliding', 'wall', 'stop', 'live', 'rolling', 'floored']

const fetchBytes = async url => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return new Uint8Array(await r.arrayBuffer()) }

/** Loads the rules. Returns two ways to load a level: by its address, or from its bytes. */
export async function loadRules(wasmUrl) {
  const { instance } = await WebAssembly.instantiate(await fetchBytes(wasmUrl), { env: {} }), rules = instance.exports
  rules.__wasm_call_ctors?.()
  const give = size => Number(rules.blood_alloc(size, 16)), out = give(ROOM * 4)
  /** Lends some memory to `use`, and takes it back. A page can load any number of levels, so none of it MUST be kept. */
  const lend = (size, use) => { const at = give(size); try { return use(at) } finally { rules.blood_free(at, 16) } }
  const load = bytes => {
    const start = options => lend(bytes.length, at => { new Uint8Array(rules.memory.buffer).set(bytes, at); return new Race(rules, at, bytes.length, out, options) })
    // The page draws the level the rules accepted, and never reads the file itself.
    const trial = start({ seed: 1, people: 0, total: 1 }), size = rules.race_level(trial.handle, 0, 0)
    const level = JSON.parse(lend(size, room => { rules.race_level(trial.handle, room, size); return new TextDecoder().decode(new Uint8Array(rules.memory.buffer, room, size)) })); trial.close()
    return { level, start }
  }
  return { bytes: load, url: async address => load(await fetchBytes(address)), rules, give }
}

class Race {
  constructor(rules, level, size, out, { seed, people, total, gear }) {
    Object.assign(this, { rules, out, racers: [], rafts: [], spinners: [], rollers: [], poppers: [], loose: [], planks: [], gates: [], events: [] })
    this.handle = rules.race_open(level, size, seed, people, total)
    if (!this.handle) throw new Error('This level could not be loaded.')
    if (gear) this.equip(0, gear); else this.read()
  }

  /** `press` is { jump, shove, back, left, right, slide, short }. */
  wish(who, x, z, press) { this.rules.race_wish(this.handle, who, x, z, bits(press)) }
  /** Chooses what a racer brings, before the start: 1 is a plank, 2 is a grapple. `gear` does it for the first one. */
  equip(who, gear) { this.rules.race_equip(this.handle, who, gear); this.read() }
  /** What each of someone's two slots would do now. */
  hint(who) {
    this.rules.race_hint(this.handle, who, this.out, 14); const v = new Float32Array(this.rules.memory.buffer, this.out, 14)
    return [0, 7].map(at => { const [kind, x, y, z, x1, y1, z1] = v.subarray(at, at + 7); return { kind, x, y, z, x1, y1, z1 } })
  }
  /** Who a racer would go for if they shoved now, or -1. */
  mark(who) { return this.rules.race_mark(this.handle, who) }
  auto(who, on) { this.rules.race_auto(this.handle, who, on ? 1 : 0) }
  floor(x, z) { return this.rules.race_floor(this.handle, x, z) }
  print() { return this.rules.race_print(this.handle) >>> 0 }
  close() { this.rules.race_close(this.handle); this.handle = 0 }

  step() { this.rules.race_step(this.handle); this.read() }

  read() {
    const n = this.rules.race_read(this.handle, this.out, ROOM)
    // Memory can move when it grows, so the view MUST be made afresh.
    const v = new Float32Array(this.rules.memory.buffer, this.out, n)
    const [tick, clock, countdown, racers, rafts, spinners, rollers, loose, planks, gates, events] = v
    this.tick = tick; this.clock = clock * TICK; this.countdown = countdown * TICK
    let at = HEAD
    for (let i = 0; i < racers; i++, at += RACER) {
      const r = this.racers[i] ??= { was: {} }
      for (const k of ['x', 'y', 'z', 'face']) r.was[k] = r[k]
      FIELDS.forEach((k, f) => r[k] = v[at + f])
      // Ten more than the kind means a plank that is down.
      r.gear = [r.left, r.right].map(g => g > 10 ? 0 : g); r.down = [r.left > 10, r.right > 10]; r.owner = [r.leftOwner, r.rightOwner]
      // Coming back from a fall is a jump cut, not a slide across the level.
      if (!(Math.hypot(r.x - r.was.x, r.y - r.was.y, r.z - r.was.z) < 2)) Object.assign(r.was, { x: r.x, y: r.y, z: r.z, face: r.face })
    }
    const take = (list, count) => { for (let i = 0; i < count; i++) { const now = v[at++]; list[i] = { was: list[i]?.now ?? now, now } } }
    take(this.rafts, rafts); take(this.spinners, spinners); take(this.rollers, rollers)
    this.loose = Array.from({ length: loose }, () => { const [kind, owner, x, y, z] = v.subarray(at, at += 5); return { kind, owner, x, y, z } })
    this.planks = Array.from({ length: planks }, () => { const [who, left, x0, y0, z0, x1, y1, z1] = v.subarray(at, at += 8); return { who, left, x0, y0, z0, x1, y1, z1 } })
    // Who works each pad is a racer's number, or -1.
    for (let i = 0; i < gates; i++, at += 4) this.gates[i] = { was: this.gates[i]?.now ?? v[at], now: v[at], opener: v[at + 1], holder: v[at + 2], left: v[at + 3] }
    this.events = Array.from({ length: events }, () => { const [cue, who, x, y, z, force] = v.subarray(at, at += EVENT); return { cue, who, x, y, z, force } })
    at = 0; take(this.poppers, this.rules.race_pops(this.handle, this.out, ROOM))
  }
}

/** The buttons of a wish as the rules number them. */
export const bits = p => (p.jump ? 1 : 0) | (p.shove ? 2 : 0) | (p.back ? 4 : 0) | (p.left ? 8 : 0) | (p.right ? 16 : 0) | (p.slide ? 32 : 0) | (p.short ? 64 : 0)
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
/** Where something is between two ticks. */
export const between = (p, t) => p.was + (p.now - p.was) * t
export const turning = (p, t) => p.was + wrap(p.now - p.was) * t
