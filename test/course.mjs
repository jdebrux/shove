// Loads the page's own way into the rules in Node, and races rivals round courses.
import fs from 'node:fs'

/** The rules, loaded as the page loads them, so that checks cover that code too. */
export async function rules(wasm = 'build/race.wasm') {
  const real = globalThis.fetch
  globalThis.fetch = async () => { const b = fs.readFileSync(wasm); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) } }
  try { const { loadRules } = await import('../page/race.js'); return await loadRules(wasm) } finally { globalThis.fetch = real }
}
