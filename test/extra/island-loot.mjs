// Every piece of loot on many islands MUST be one that a guide can fetch and bring home before the last tide.
import { open } from '../isle.mjs'

const SEEDS = +(process.env.SEEDS ?? 30), HARDEST = 5, bad = []; let pieces = 0, longest = 0
// A guide who meets a bar at a bad moment MAY set off a little later, as anyone would.
const TRIES = [[1, 0], [2, 0], [1, 2], [2, 2], [1, 5], [2, 5]]
for (let hard = 1; hard <= HARDEST; hard++) for (let seed = 1; seed <= SEEDS; seed++) {
  // Handles run out, so every island gets its own copy of the rules.
  const lib = await open(), n = lib.make(seed, hard)
  for (let k = 0; k < n.finds.length; k++) {
    pieces++
    const home = TRIES.some(([gear, wait]) => {
      const t = lib.trip(seed, hard, gear, { pests: false }); let s
      for (let i = 1; ; i++) { if (i > wait * 60) t.guide(10 + k); t.step(); if (i % 30 === 0 && (s = t.read()).over) break }
      t.close(); if (s.over !== 1 || s.pieces[k].at !== 1) return false
      longest = Math.max(longest, s.secs); return true
    })
    if (!home) bad.push(`island ${seed}.${hard}: piece ${k} on ground ${n.finds[k].ground}`)
  }
}
console.log(bad.length ? 'FAIL' : 'ok  ', `${pieces - bad.length} of ${pieces} pieces fetched and brought home from ${SEEDS * HARDEST} islands, the longest in ${longest.toFixed(0)} s`)
if (bad.length) { console.log(bad.slice(0, 8).join('\n')); process.exit(1) }
