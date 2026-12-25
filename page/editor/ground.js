// Where the ground is, and what stands on it. The rules decide what is solid, and this MUST agree with them. `test/extra/editor.mjs` compares the two.
import { PARTS, rowOf } from './parts.js'

export const NONE = -Infinity
const height = (f, x, z) => typeof f.y === 'number' ? f.y : f.y(x, z)

/** Everything solid that stays still: patches of floor, round things and fences. */
export function solids(level) {
  const floors = [], rounds = [], fences = []
  for (const row of PARTS) if (row.floor || row.stops) for (const p of level[row.key] ?? []) {
    if (rowOf(row.key, p) !== row) continue
    if (row.floor) floors.push(...row.floor(p).map(f => ({ ...f, part: p })))
    if (row.stops) { const s = row.stops(p); rounds.push(...s.rounds ?? []); fences.push(...s.fences ?? []) }
  }
  return { floors, rounds, fences }
}

/** The highest ground at a spot, or NONE over the sea. `but` leaves out some parts. */
export function groundAt(level, x, z, but = null) {
  let y = NONE
  for (const row of PARTS) if (row.floor) for (const p of level[row.key] ?? []) if (rowOf(row.key, p) === row && !but?.has(p)) for (const f of row.floor(p)) if (x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1) y = Math.max(y, height(f, x, z))
  return y > level.sea ? y : NONE
}

/** The floor that something would stand on at a spot, or null. Walls and huts are too tall to count. `but` leaves out some parts. */
export function floorAt(level, x, z, but = null) {
  let best = null
  for (const row of PARTS) if (row.floor && (!row.sits || row.key === 'ramps')) for (const p of level[row.key] ?? []) if (rowOf(row.key, p) === row && !but?.has(p)) for (const f of row.floor(p)) if (x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1) { const y = height(f, x, z); if (y > (best?.y ?? NONE)) best = { y, part: p } }
  return best
}

const MOST_CELLS = 220000
/** A map of the course in small squares, for finding the way round. Rafts are drawn in the middle of their drift. */
export function chart(level) {
  const { floors, rounds, fences } = solids(level), rafts = level.rafts ?? [], gates = level.gates ?? []
  const all = [...floors, ...rafts.map(r => ({ x0: r.x - r.half_x, x1: r.x + r.half_x, z0: r.z - r.half_z, z1: r.z + r.half_z }))]
  if (!all.length) return null
  const low = k => all.reduce((v, b) => Math.min(v, b[k]), Infinity), high = k => all.reduce((v, b) => Math.max(v, b[k]), -Infinity), x0 = low('x0') - 1, z0 = low('z0') - 1, wide = high('x1') + 1 - x0, long = high('z1') + 1 - z0
  const size = Math.max(0.5, Math.sqrt(wide * long / MOST_CELLS)), nx = Math.ceil(wide / size), nz = Math.ceil(long / size), n = nx * nz
  const y = new Float32Array(n).fill(NONE), raft = new Int16Array(n), gate = new Int16Array(n), shut = new Uint8Array(n), risky = new Uint8Array(n)
  const X = i => x0 + (i % nx + 0.5) * size, Z = i => z0 + ((i / nx | 0) + 0.5) * size
  /** Calls `f` for each square whose middle is in a box. */
  const each = (b, f) => { for (let v = Math.max(0, Math.ceil((b.z0 - z0) / size - 0.5)); v < nz && z0 + (v + 0.5) * size < b.z1; v++) for (let u = Math.max(0, Math.ceil((b.x0 - x0) / size - 0.5)); u < nx && x0 + (u + 0.5) * size < b.x1; u++) f(v * nx + u, x0 + (u + 0.5) * size, z0 + (v + 0.5) * size) }
  for (const f of floors) each(f, (i, x, z) => { const h = height(f, x, z); if (h > y[i] && h > level.sea) y[i] = h })
  rafts.forEach((r, n) => each({ x0: r.x - r.half_x, x1: r.x + r.half_x, z0: r.z - r.half_z, z1: r.z + r.half_z }, i => { if (r.y > y[i]) { y[i] = r.y; raft[i] = n + 1 } }))
  gates.forEach((g, n) => each(g, i => { gate[i] = n + 1 }))
  // Rivals hop over anything low, such as the middle of a spinning bar.
  for (const r of rounds) { const far = r.r + 0.45; each({ x0: r.x - far, x1: r.x + far, z0: r.z - far, z1: r.z + far }, (i, x, z) => { if (Math.hypot(x - r.x, z - r.z) < far && y[i] < r.top) (r.top - y[i] < 1.5 ? risky : shut)[i] = 1 }) }
  for (const f of fences) {
    const l = Math.hypot(f.x1 - f.x0, f.z1 - f.z0) || 1, ax = (f.x1 - f.x0) / l, az = (f.z1 - f.z0) / l, far = Math.max(0.45, size * 0.75)
    each({ x0: Math.min(f.x0, f.x1) - far, x1: Math.max(f.x0, f.x1) + far, z0: Math.min(f.z0, f.z1) - far, z1: Math.max(f.z0, f.z1) + far }, (i, x, z) => {
      const t = (x - f.x0) * ax + (z - f.z0) * az, off = Math.abs((x - f.x0) * az - (z - f.z0) * ax)
      if (t > -0.2 && t < l + 0.2 && off < far && y[i] < f.y + 1 && y[i] > f.y - 0.6) shut[i] = 1
    })
  }
  for (const s of level.spinners ?? []) each({ x0: s.x - s.half, x1: s.x + s.half, z0: s.z - s.half, z1: s.z + s.half }, i => { risky[i] = 1 })
  const at = (x, z) => { const u = Math.floor((x - x0) / size), v = Math.floor((z - z0) / size); return u < 0 || v < 0 || u >= nx || v >= nz ? -1 : v * nx + u }
  return { size, nx, nz, n, y, raft, gate, shut, risky, X, Z, at, room: room(nx, nz, size, y, shut, raft) }
}

/** How far each square is from the nearest edge, wall or fence, up to a few metres. */
function room(nx, nz, size, y, shut, raft) {
  const out = new Float32Array(nx * nz).fill(9)
  for (let v = 0, i = 0; v < nz; v++) for (let u = 0; u < nx; u++, i++) {
    if (y[i] === NONE || shut[i]) { out[i] = 0; continue }
    for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = u + du, b = v + dv, k = b * nx + a; if (a < 0 || b < 0 || a >= nx || b >= nz || y[k] === NONE || shut[k] || Math.abs(y[k] - y[i]) > 0.6 || raft[k] !== raft[i]) { out[i] = size / 2; break } }
  }
  const D = size * Math.SQRT2
  for (let i = 0; i < nx * nz; i++) { const u = i % nx; if (u) out[i] = Math.min(out[i], out[i - 1] + size); if (i >= nx) { out[i] = Math.min(out[i], out[i - nx] + size); if (u) out[i] = Math.min(out[i], out[i - nx - 1] + D); if (u < nx - 1) out[i] = Math.min(out[i], out[i - nx + 1] + D) } }
  for (let i = nx * nz - 1; i >= 0; i--) { const u = i % nx; if (u < nx - 1) out[i] = Math.min(out[i], out[i + 1] + size); if (i < nx * (nz - 1)) { out[i] = Math.min(out[i], out[i + nx] + size); if (u < nx - 1) out[i] = Math.min(out[i], out[i + nx + 1] + D); if (u) out[i] = Math.min(out[i], out[i + nx - 1] + D) } }
  return out
}
