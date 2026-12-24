// Races the same seeds natively and in WebAssembly, and checks the fingerprints match.
import { execFileSync } from 'node:child_process'
import { open } from './wasm.mjs'
const level = 'levels/pier.json', TICKS = 3600, RACES = 40
const { e, start } = await open('build/race.wasm', level)
let wrong = 0
const began = performance.now()
const wasm = Array.from({ length: RACES }, (_, s) => { const h = start(s); for (let i = 0; i < TICKS; i++) e.race_step(h); const p = e.race_print(h) >>> 0; e.race_close(h); return p })
const each = (performance.now() - began) / RACES / TICKS * 1000
wasm.forEach((p, s) => { const n = +execFileSync('build/race', [level, s, TICKS], { encoding: 'utf8' }).split(' ')[0]; if (n !== p) { wrong++; console.log(`seed ${s}: native ${n}, wasm ${p}`) } })
console.log(`${RACES - wrong}/${RACES} races match, ${each.toFixed(1)} µs a tick in wasm`)
process.exit(wrong ? 1 : 0)
