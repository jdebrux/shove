// Plays the built page in a real browser. `node test/play.mjs keys,phone` runs only those checks.
// `FREE=1 node test/play.mjs cost` measures frame time, and is best run alone.
import './turn.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { browser, open, opened, server } from './browser.mjs'

// Every file in checks/ adds its own.
const folder = path.join(import.meta.dirname, 'checks'), checks = {}
for (const f of fs.readdirSync(folder).sort()) for (const [name, check] of Object.entries((await import(path.join(folder, f))).default)) {
  if (checks[name]) throw new Error(`Two checks are called ${name}.`)
  checks[name] = check
}
// These start first, so that nothing is left waiting for them at the end.
const LONG = ['dropouts', 'delays', 'online', 'finish', 'gates', 'second', 'toys', 'station', 'match', 'phone-toys', 'phone-station']
const want = process.argv[2]?.split(',') ?? [...LONG, ...Object.keys(checks).filter(n => n !== 'cost' && !LONG.includes(n))]; let bad = 0
// Six at a time. With more, a busy machine lets hazards move on between one key press and the next.
const run = n => opened.run([], async () => { try { await checks[n](); console.log('ok  ', n) } catch (e) { bad++; console.log('FAIL', n, e.message.slice(0, 500)) } finally { await Promise.all(opened.getStore().map(c => c.close())) } })
// A page that cannot start would make every check wait in turn, so that is found out first.
checks.start = async () => assert.deepEqual((await open()).wrong, [])
await run('start'); if (bad) want.length = 0
await Promise.all(Array.from({ length: 6 }, async () => { while (want.length) await run(want.shift()) }))
await browser.close(); server.close(); process.exit(bad ? 1 : 0)
