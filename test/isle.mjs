// Islands and trips in Node, for the checks in extra/.
import fs from 'node:fs'

export const AT = { LYING: 0, HAUL: 1, HELD: 2, NEST: 3, LOOSE: 4, GONE: 5 }
const PIECE = 6, PEST = 4, HEAD = 10
export async function open() {
  const { instance } = await WebAssembly.instantiate(fs.readFileSync('build/race.wasm'), { env: {} }), e = instance.exports
  e.__wasm_call_ctors?.()
  const ROOM = 400_000, text = Number(e.blood_alloc(ROOM, 16)), out = Number(e.blood_alloc(16384, 16)), given = Number(e.blood_alloc(ROOM, 16))
  const give = v => { const b = typeof v === 'string' ? new TextEncoder().encode(v) : v; new Uint8Array(e.memory.buffer).set(b, given); return b.length }
  const take = n => { if (n > ROOM) throw new Error('too long'); return new TextDecoder().decode(new Uint8Array(e.memory.buffer, text, n)) }
  /** An island, exactly as the page gets it. */
  const make = (seed, hard) => JSON.parse(take(e.island_text(seed, hard, text, ROOM)))
  /** A trip. `change` may alter the level first. */
  function trip(seed, hard, gear, { pests = true } = {}) {
    const island = make(seed, hard), n = give(JSON.stringify(island.level)), race = e.race_open(given, n, seed, 1, pests ? 1 + island.lairs.length : 1)
    if (!race) throw new Error(`island ${seed}/${hard} was refused`)
    const t = e.island_start(seed, hard, race, gear)
    const read = () => {
      const n = e.island_read(t, out, 4096), v = new Float32Array(e.memory.buffer, out, n), [secs, water, coins, over, boat, robbed, pieces, count, shells] = v
      return { secs, water, coins, over, boat, robbed, pieces: Array.from({ length: pieces }, (_, i) => { const [at, by, since, x, y, z] = v.subarray(HEAD + i * PIECE, HEAD + i * PIECE + PIECE); return { at, by, since, x, y, z } }), pests: Array.from({ length: count }, (_, i) => { const [who, mind, left, holds] = v.subarray(HEAD + pieces * PIECE + i * PEST); return { who, mind, left, holds } }), shells }
    }
    const me = () => { const n = e.race_read(race, out, 4096), v = new Float32Array(e.memory.buffer, out, n), [, , , racers, rafts, spins, rolls, loose, planks, gates, events] = v; let at = 11 + racers * 26 + rafts + spins + rolls + loose * 5 + planks * 8 + gates * 4; return { x: v[11], y: v[12], z: v[13], on: v[18], out: v[21], falls: v[25], gear: (v[29] || v[31]) % 10, events: Array.from({ length: events }, (_, i) => ({ cue: v[at + i * 6], who: v[at + i * 6 + 1], x: v[at + i * 6 + 2], y: v[at + i * 6 + 3], z: v[at + i * 6 + 4], force: v[at + i * 6 + 5] })) } }
    return {
      island, race, t, read, me, step: () => e.island_step(t, race), guide: greed => e.island_guide(t, race, greed), print: () => e.island_print(t, race) >>> 0,
      wish: (x, z, press = 0) => e.race_wish(race, 0, x, z, press),
      bank(stash) { const n = give(stash), size = e.island_bank(t, given, n, text, ROOM); return size ? take(size) : null },
      close() { e.island_end(t); e.race_close(race) },
    }
  }
  return { e, make, trip, give, take, given, text, ROOM }
}
