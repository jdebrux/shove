// Describes parts in plain words, for the settings and for screen readers.
import { floorAt } from './ground.js'
import { part, row, stepsOf } from './made.js'

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`
const num = v => String(Math.round(v * 100) / 100)
/** Where a spot is, seen from the start. */
export function where(level, x, z) {
  const s = stepsOf(level)[0], dx = Math.round((x - s.x) * 2) / 2, dz = Math.round((s.z - z) * 2) / 2
  if (!dx && !dz) return 'at the start'
  return [dz && `${num(Math.abs(dz))} metres ${dz > 0 ? 'ahead of' : 'behind'} the start`, dx && `${num(Math.abs(dx))} ${dz ? '' : 'metres '}to the ${dx > 0 ? 'right' : 'left'}${dz ? '' : ' of the start'}`].filter(Boolean).join(', ')
}
/** A name for a part. Save points are numbered in the order racers pass them. */
export function title(level, id) {
  const r = row(level, id), p = part(level, id); if (!r) return 'Something'
  if (r.id !== 'save') return r.name
  return `Save point ${stepsOf(level).filter(s => s.kind === 'save').indexOf(p) + 1}`
}
export function describe(level, id) {
  const r = row(level, id), p = part(level, id); if (!r) return ''
  const b = r.shape.box(p), x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, size = r.shape.sides(p).length ? `, ${num(b.x1 - b.x0)} by ${num(b.z1 - b.z0)} metres` : '', high = r.key === 'blocks' || r.key === 'rafts' ? `, height ${num(b.y1)}` : ''
  return `${title(level, id)}${size}${high}, ${where(level, x, z)}`
}
export const under = (level, x, z) => { const f = floorAt(level, x, z); return f ? `Height ${num(f.y)}` : 'Nothing here' }
