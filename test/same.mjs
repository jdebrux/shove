// `node test/same.mjs [LEVEL...]`: races the same seeds natively and in WebAssembly, and checks the fingerprints match.
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import { promisify } from 'node:util'
import { open } from './wasm.mjs'
const run = promisify(execFile), RACES = 40, AT_ONCE = 4
const levels = process.argv.length > 2 ? process.argv.slice(2) : fs.readdirSync('levels').filter(f => f.endsWith('.json')).map(f => 'levels/' + f)
let bad = 0
for (const level of levels) {
  // Long enough for whole races, however long the course is.
  const { route } = JSON.parse(fs.readFileSync(level)), long = route.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - route[i].x, p.z - route[i].z), 0), TICKS = Math.max(3600, Math.round(long * 10))
  const { e, start } = await open('build/race.wasm', level), began = performance.now()
  const wasm = Array.from({ length: RACES }, (_, s) => { const h = start(s); if (!h) throw new Error(`${level} was refused`); for (let i = 0; i < TICKS; i++) e.race_step(h); const p = e.race_print(h) >>> 0; e.race_close(h); return p })
  const each = (performance.now() - began) / RACES / TICKS * 1000
  let next = 0, wrong = 0
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    while (next < RACES) { const s = next++, n = +(await run('build/race', [level, s, TICKS])).stdout.split(' ')[0]; if (n !== wasm[s]) { wrong++; console.log(`seed ${s}: native ${n}, wasm ${wasm[s]}`) } }
  }))
  console.log(`${level}: ${RACES - wrong}/${RACES} races match, ${each.toFixed(1)} µs a tick in wasm`); bad += wrong
}
process.exit(bad ? 1 : 0)
