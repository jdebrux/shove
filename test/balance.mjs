// `node test/balance.mjs LEVEL RACES`: how rivals do on a level, and where they fall. Long courses get fewer races, because worth.mjs runs hundreds more.
import fs from 'node:fs'
import { open } from './wasm.mjs'
const [level = 'levels/pier.json', races = JSON.parse(fs.readFileSync(process.argv[2] ?? 'levels/pier.json')).route.length > 50 ? 50 : 100] = process.argv.slice(2)
const { e, start } = await open('build/race.wasm', level)
const HEAD = 11, RACER = 26, N = 4096, out = Number(e.blood_alloc(N * 4, 16)), TOTAL = 6, LIMIT = 18000
const times = Array.from({ length: TOTAL }, () => []), falls = {}, fell = Array(TOTAL).fill(0), wins = Array(TOTAL).fill(0)
let lost = 0
for (let s = 1; s <= +races; s++) {
  const h = start(s, 0, TOTAL)
  let v
  for (let i = 0; i < LIMIT; i++) {
    e.race_step(h)
    const n = e.race_read(h, out, N); v = new Float32Array(e.memory.buffer, out, n)
    const [, , , racers, rafts, spins, rolls, loose, planks, gates, events] = v
    for (let k = 0, at = HEAD + racers * RACER + rafts + spins + rolls + loose * 5 + planks * 8 + gates * 4; k < events; k++, at += 6)
      if (v[at] === 3) { fell[v[at + 1]]++; const spot = [2, 4].map(k => Math.round(v[at + k] / 6) * 6).join(); falls[spot] = (falls[spot] ?? 0) + 1 }
    let home = true; for (let r = 0; r < TOTAL; r++) home &&= v[HEAD + r * RACER + 13] > 0
    if (home) break
  }
  let best = [Infinity]
  for (let i = 0; i < TOTAL; i++) { const t = v[HEAD + i * RACER + 13]; if (t) { times[i].push(t); if (t < best[0]) best = [t, i] } else lost++ }
  wins[best[1]]++
  e.race_close(h)
}
const mid = a => a.sort((x, y) => x - y)[a.length >> 1]
console.log(level)
times.forEach((t, i) => console.log(`  racer ${i}: finished ${t.length}/${races}, median ${mid(t)?.toFixed(1)} s, ${t[0]?.toFixed(1)} to ${t.at(-1)?.toFixed(1)}, ${(fell[i] / races).toFixed(1)} falls, ${wins[i]} wins`))
console.log('  never finished:', lost, ' falls by x,z:', JSON.stringify(falls))
process.exit(lost ? 1 : 0)
