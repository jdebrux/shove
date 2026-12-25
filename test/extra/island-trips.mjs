// Whole trips with pests: every island loads, nobody is stranded, no gear is lost or copied, and the balance is printed.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { AT, open } from '../isle.mjs'

const SEEDS = +(process.env.SEEDS ?? 60), LOAD = 300, STYLES = ['careful', 'average', 'greedy']
let lib = await open(), made = 0, slow = 0
for (let hard = 1; hard <= 5; hard++) {
  lib = await open(); const seen = new Set()
  for (let seed = 1; seed <= LOAD; seed++) {
    const start = performance.now(), n = lib.make(seed, hard), size = lib.give(JSON.stringify(n.level)), race = lib.e.race_open(lib.given, size, seed, 1, 1); slow = Math.max(slow, performance.now() - start)
    assert.ok(race, `island ${seed}.${hard} loads`); lib.e.race_close(race); made++; seen.add(n.shape)
    assert.ok(n.finds.length >= 8, `island ${seed}.${hard} has loot`); assert.ok(n.lairs.length, 'and pests')
    // Everything on the way home MUST outlast the last warning.
    for (const l of n.links) if (['Easy', 'Main', 'Water'].includes(l.join)) assert.ok(l.low >= 0 && l.needs === 'None', `island ${seed}.${hard} keeps a dry way without gear`)
  }
  assert.equal(seen.size, 5, 'every shape turns up')
}
console.log(`   ${made} islands made and loaded, the slowest in ${slow.toFixed(0)} ms`)

/** Everything a trip holds MUST be in exactly one place, and the gear someone brought MUST stay theirs. */
function sound(t, s, gear, where) {
  assert.equal(s.pieces.length, t.island.finds.length, where)
  assert.ok(s.pieces.filter(p => p.at === AT.HAUL).length <= 3, `${where}: three hands`)
  const held = s.pieces.map((p, i) => p.at === AT.HELD ? `${p.by}:${i + 1}` : '').filter(Boolean).sort(), holds = s.pests.filter(q => q.holds).map(q => `${q.who}:${q.holds}`).sort()
  assert.deepEqual(held, holds, `${where}: a pest holds what it took, and nothing else`)
  assert.equal(t.me().gear, gear, `${where}: the gear they brought`)
}

const table = STYLES.map(() => [1, 2, 3, 4, 5].map(() => ({ secs: [], haul: [], coins: [], falls: [], robbed: [], caught: 0 }))), empty = JSON.stringify({ version: 1, coins: 0, next: 1, hauls: 0, loot: [] })
let ticks = 0, spent = 0
for (let hard = 1; hard <= 5; hard++) {
  lib = await open()
  for (let seed = 1; seed <= SEEDS; seed++) {
    const greed = seed % 3, gear = 1 + (seed >> 1) % 2, where = `trip ${seed}.${hard}`, t = lib.trip(seed, hard, gear), row = table[greed][hard - 1], start = performance.now(); let s
    for (let i = 1; ; i++) { t.guide(greed); t.step(); ticks++; if (i % 20 === 0) { s = t.read(); sound(t, s, gear, where); if (s.over) break } if (i === 600) assert.equal(t.bank(empty), null, 'nothing can be banked half way') }
    spent += performance.now() - start
    const haul = s.pieces.filter(p => p.at === AT.HAUL).length, after = t.bank(empty)
    if (s.over === 1) {
      const stash = JSON.parse(after); assert.equal(stash.loot.length, haul, `${where}: every piece is banked once`); assert.equal(stash.coins, s.coins); assert.equal(stash.hauls, haul ? 1 : 0); assert.equal(new Set(stash.loot.map(l => l.id)).size, haul)
      assert.equal(t.bank(empty), null, 'and never twice'); row.secs.push(s.secs); row.haul.push(haul); row.coins.push(s.coins)
    } else { row.caught++; assert.equal(after, null, 'the sea keeps what it took'); assert.equal(haul + s.coins, 0) }
    row.falls.push(t.me().falls); row.robbed.push(s.robbed); t.close()
  }
}
const mid = a => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0, mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0
for (const [i, name] of STYLES.entries()) for (const [j, r] of table[i].entries()) console.log(`   ${name.padEnd(8)} hardness ${j + 1}: home ${r.secs.length} of ${r.secs.length + r.caught}, ${Math.min(...r.secs).toFixed(0)} to ${Math.max(...r.secs).toFixed(0)} s (usually ${mid(r.secs).toFixed(0)}), ${mean(r.haul).toFixed(1)} pieces, ${mid(r.coins)} shells, ${mean(r.falls).toFixed(1)} falls, robbed ${mean(r.robbed).toFixed(1)} times`)
const all = table.flat(), caught = all.reduce((n, r) => n + r.caught, 0), total = SEEDS * 5
assert.ok(caught <= total * 0.03, `${caught} of ${total} trips never got home`)

// The same trips on this machine's own build and in wasm.
lib = await open()
for (const [seed, hard, gear, greed] of [[1, 1, 1, 0], [2, 2, 2, 1], [3, 3, 1, 2], [4, 4, 2, 2], [5, 5, 1, 1], [77, 5, 2, 2], [4242, 3, 2, 1], [16777216, 4, 1, 2]]) {
  const t = lib.trip(seed, hard, gear); let i = 0, s; do { t.guide(greed); t.step(); i++; s = t.read() } while (!s.over)
  const here = `${t.print()} ${i} ${s.pieces.filter(p => p.at === AT.HAUL).length} ${s.coins}`, native = execFileSync('build/race', ['isle', seed, hard, gear, greed].map(String)).toString().trim()
  assert.equal(here, native, `island ${seed}.${hard} plays out the same in both`); t.close()
}
// A page can go on more trips than the rules have handles for.
for (let i = 0; i < 1100; i++) { const t = lib.trip(3, 1, 1); t.step(); t.close() }
console.log(`ok   ${total} trips, ${caught} caught by the tide, ${(spent * 1000 / ticks).toFixed(0)} µs a tick, and 8 the same natively and in wasm`)
