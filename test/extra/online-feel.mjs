// How a race feels over a slow, uneven network: what it costs, how smoothly everyone moves, and whether each sound comes exactly once.
import assert from 'node:assert/strict'
import { slow, until } from '../online.mjs'
import { Player } from '../players.mjs'

const [delay = 50, jitter = 25] = process.argv.slice(2, 4).map(Number), course = process.argv[4] ?? 'pier', road = await slow(); Object.assign(road, { delay, jitter })
const a = new Player(await Player.load(road.url)); a.room.make(1, course); await until('a room', () => a.room.people.length)
const b = new Player(await Player.load(road.url), { gear: 2 }); b.room.join(a.room.code, 2); await until('a seat', () => b.room.people.length)
const mid = (list, part) => list.sort((x, y) => x - y)[Math.floor(list.length * part)], people = [a, b], back = [], depth = [], lead = [], shake = [], off = []; let story, bytes, since
for (const p of people) {
  const moves = []; let known = 0
  p.each = race => {
    if (race.catching || race.over || race.countdown > 0) return
    if (race.known !== known) { known = race.known; back.push(race.back.ms); depth.push(race.back.ticks); lead.push(race.lead) }
    race.racers.forEach((r, i) => {
      const now = Math.hypot(r.x - r.was.x, r.z - r.was.z), was = moves[i]; moves[i] = r.out > 0 || r.safe > 2 ? undefined : now
      // How much further someone moves in one tick than in the last. Standing on a moving raft or being knocked over is not a tremble.
      if (i !== p.room.seat && was !== undefined && moves[i] !== undefined && r.stun <= 0) shake.push(Math.abs(now - was))
    })
  }
}
a.room.start(); await until('the race', () => people.every(p => p.race?.known > 180)); road.up = road.down = 0; since = performance.now()
await until('the end', () => { if (!a.ends.length) bytes = [road.up, road.down].map(v => v / people.length / (performance.now() - since) * 1000); return people.every(p => p.ends.length) }, course === 'pier' ? 100000 : 400000); story = a.room.story
assert.deepEqual(a.ends, b.ends)

// Everything that truly happened, from the tape alone.
const { rules } = a.site, race = a.course.start({ seed: story.seed, people: 6, total: 6 }), now = new Uint32Array(6).fill(128 | 128 << 8), truth = []; story.gear.forEach((g, i) => race.equip(i, g))
for (let at = 0; at < story.size;) {
  const mark = story.tape[at++]; if (mark === 129) break; if (mark === 128) { at += 4; continue }
  for (let i = 0; i < 6; i++) if (mark >> i & 1) { now[i] = story.tape[at] | story.tape[at + 1] << 8 | story.tape[at + 2] << 16; at += 3 } else now[i] &= 0x80ffff
  new Uint32Array(rules.memory.buffer, race.out, 6).set(now); rules.net_play(race.handle, race.out, 6); race.read(); truth.push(...race.events)
}
const count = list => list.reduce((all, e) => { const k = `${e.cue} by ${e.who}`; all[k] = (all[k] ?? 0) + 1; return all }, {}), real = count(truth); let extra = 0, total = 0
for (const p of people) {
  // The page runs on alone after the end, so the last few are its own.
  const seat = p.room.seat, heard = count(p.events.slice(0, p.last ?? undefined))
  for (const k of new Set([...Object.keys(real), ...Object.keys(heard)])) {
    const [cue, , who] = k.split(' ').map(Number), said = heard[k] ?? 0, was = real[k] ?? 0; total += was; extra += Math.max(0, said - was)
    assert.ok(said >= was, `${k}: happened ${was} times, and seat ${seat} heard ${said}`)
    if ([7, 12, 13, 14, 18, 19].includes(cue)) assert.equal(said, was, `news ${k} came ${said} times`)
    // Someone may jump on their own page just after a knock that it has not heard of yet, and only that can undo it.
    if (who === seat && [1, 5].includes(cue)) assert.ok(said - was <= (real[`4 by ${seat}`] ?? 0), `their own ${cue === 1 ? 'jump' : 'shove'} sounded ${said} times, not ${was}`)
  }
}
const steady = mid(shake, 0.99), worst = mid(shake, 0.999)
console.log(`online-feel on ${course} at ${delay} to ${delay + jitter} ms each way: ${bytes.map(b => (b / 1000).toFixed(1)).join(' kB/s up and ')} kB/s down each, ${mid(lead, 0.5)} ticks ahead, goes back ${mid(depth, 0.5)} ticks in ${mid(back, 0.5).toFixed(3)} ms (99% under ${mid(back, 0.99).toFixed(3)}), rivals' steps change by ${(steady * 100).toFixed(1)} cm at the most in 99% of ticks and ${(worst * 100).toFixed(1)} cm in 99.9%, ${extra} of ${total} sounds were guesses that did not come true`)
// Most ticks are smooth either way, so the few jumps count for more here.
const jolt = Math.sqrt(shake.reduce((all, v) => all + v * v, 0) / shake.length)
assert.ok(jolt < 0.02, `rivals jolt by ${jolt} m`); assert.ok(extra < total * 0.12, 'few sounds are wrong'); await road.stop(); process.exit(0)
