// Loads the wasm rules in Node, for checks that need no browser.
import fs from 'node:fs'
export async function open(wasm, level) {
  const m = await WebAssembly.compile(fs.readFileSync(wasm))
  const { exports: e } = await WebAssembly.instantiate(m, { env: {} })
  e.__wasm_call_ctors?.()
  const bytes = fs.readFileSync(level)
  const p = Number(e.blood_alloc(bytes.length, 16))
  new Uint8Array(e.memory.buffer).set(bytes, p)
  return { m, e, start: (seed, people = 0, total = 6) => e.race_open(p, bytes.length, seed, people, total) }
}
