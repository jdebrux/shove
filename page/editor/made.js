// A course being made: its parts, the way round it, and every change so far. Levels are never changed in place, so undo only has to step back.
import { floorAt } from './ground.js'
import { KEYS, rowOf } from './parts.js'
import { plan } from './route.js'
import { fits } from './share.js'
import { clamp, tidy } from './shapes.js'

/** A part is named by its list and its place in it, such as `blocks:3`. */
export const named = (key, i) => `${key}:${i}`
export const split = id => { const at = id.indexOf(':'); return [id.slice(0, at), +id.slice(at + 1)] }
export const part = (level, id) => { const [key, i] = split(id); return level[key]?.[i] }
export const row = (level, id) => { const p = part(level, id); return p && rowOf(split(id)[0], p) }

const KINDS = ['start', 'save', 'bend', 'finish'], MOST_STEPS = 200
/** The places racers go through. A course that was not made here has none, so they come from its route. */
export function stepsOf(level) {
  const s = level.steps, spot = p => p && KINDS.includes(p.kind) && Math.abs(p.x) < 5000 && Math.abs(p.z) < 5000
  if (Array.isArray(s) && s.length > 1 && s.length <= MOST_STEPS && s.every(spot) && s.every((p, i) => (p.kind === 'start') === (i === 0) && (p.kind === 'finish') === (i === s.length - 1))) return s
  return level.route.slice(0, level.finish + 1).flatMap((p, i) => i === 0 || i === level.finish || p.save ? [{ kind: i === 0 ? 'start' : i === level.finish ? 'finish' : 'save', x: p.x, z: p.z }] : [])
}

/** The leg of a route that passes nearest to a spot, and how far off it is. */
export function nearestLeg(route, p, last = route.length - 1) {
  let best = { off: Infinity, leg: 0, x: p.x, z: p.z }
  for (let i = 0; i < last; i++) {
    const a = route[i], b = route[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, t = clamp(((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / l / l, 0, 1), x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, off = Math.hypot(p.x - x, p.z - z)
    if (off < best.off) best = { off, leg: i, x, z, t }
  }
  return best
}

const plans = new WeakMap()
/** The way round a level, worked out once. */
export function planOf(level) { if (!plans.has(level)) plans.set(level, plan(level, stepsOf(level))); return plans.get(level) }
/** Gives a level the route its steps need. Ways round that need gear were made by hand, so they are kept. */
export function routed(level) {
  const steps = stepsOf(level), made = plan(level, steps), out = { ...level, steps, route: made.route, finish: made.finish }
  const kept = (level.detours ?? []).filter(d => d.gear !== 'None').map(d => { const at = level.route[d.from]; return { ...d, from: at ? nearestLeg(made.route, at).leg : 0 } }), all = [...kept, ...made.detours]
  if (all.length) out.detours = all; else delete out.detours
  plans.set(out, made); return out
}

/** Swaps some parts for others. `to` maps names to parts. */
export function swap(level, to) {
  const out = { ...level }
  for (const [id, p] of Object.entries(to)) { const [key, i] = split(id); if (out[key] === level[key]) out[key] = [...level[key] ?? []]; out[key][i] = p }
  return out
}
/** Everything standing on some floors, which goes where they go. */
function riders(level, ids) {
  const floors = new Set(ids.filter(id => { const r = row(level, id); return r?.floor && !r.sits }).map(id => part(level, id))), out = []; if (!floors.size) return out
  for (const key of KEYS) (level[key] ?? []).forEach((p, i) => {
    const r = rowOf(key, p), id = named(key, i); if (!r || !(r.sits || key === 'steps') || ids.includes(id)) return
    const b = r.shape.box(p), on = floorAt(level, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); if (on && floors.has(on.part)) out.push(id)
  })
  return out
}
const middle = (r, p) => { const b = r.shape.box(p); return { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 } }

/** Moves parts, with whatever stands on them. Anything that stands on the ground stays on it when it gets to a higher or lower floor. */
export function moved(level, ids, dx, dz) {
  const all = [...ids, ...riders(level, ids)], still = new Set(all.map(id => part(level, id))), to = {}
  for (const id of all) {
    const r = row(level, id), p = part(level, id); if (!r) continue
    let q = r.shape.move(p, dx, dz)
    if (r.sits && ids.length === 1 && id === ids[0]) { const a = middle(r, p), was = floorAt(level, a.x, a.z, still)?.y, now = floorAt(level, a.x + dx, a.z + dz, still)?.y; if (was !== undefined && now !== undefined) q = r.shape.lift(q, now - was) }
    to[id] = q
  }
  return swap(level, to)
}
export function lifted(level, ids, dy) { const to = {}; for (const id of [...ids, ...riders(level, ids)]) { const r = row(level, id); if (r) to[id] = r.shape.lift(part(level, id), dy) } return swap(level, to) }
/** The middle of some parts, on the half-metre grid, so that turning four times brings them back. */
export function centre(level, ids) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
  for (const id of ids) { const b = row(level, id)?.shape.box(part(level, id)); if (b) { x0 = Math.min(x0, b.x0); x1 = Math.max(x1, b.x1); z0 = Math.min(z0, b.z0); z1 = Math.max(z1, b.z1) } }
  return { x: Math.round(x0 + x1) / 2, z: Math.round(z0 + z1) / 2, x0, x1, z0, z1 }
}
export function turned(level, ids) { const c = centre(level, ids), to = {}; for (const id of [...ids, ...riders(level, ids)]) { const r = row(level, id); if (r) to[id] = r.shape.turn(part(level, id), c.x, c.z) } return swap(level, to) }

/** Adds parts, given as `[list, part]`. Returns the level and their names. A new step goes in where the way round passes nearest to it. */
export function added(level, list) {
  const out = { ...level }, ids = []
  for (const [key, p] of list) {
    if (key === 'steps') { const steps = stepsOf(out), route = planOf(level), i = clamp((route.owner[nearestLeg(route.route, p, route.finish).leg] ?? 0) + 1, 1, steps.length - 1); out.steps = steps.toSpliced(i, 0, p); ids.push(named(key, i)); continue }
    out[key] = [...out[key] ?? [], p]; ids.push(named(key, out[key].length - 1))
  }
  return { level: out, ids }
}
/** Takes parts away. The start and the finish always stay. */
export function removed(level, ids) {
  const gone = new Set(ids.filter(id => row(level, id) && !row(level, id).only)), out = { ...level }
  for (const key of KEYS) if (level[key]?.some((_, i) => gone.has(named(key, i)))) out[key] = level[key].filter((_, i) => !gone.has(named(key, i)))
  return out
}

const MOST_UNDO = 400
/** The course as it is now, and as it was. Undo also brings back what was picked. */
export class Made {
  constructor(level) { const steps = stepsOf(level); this.level = level.steps === steps ? level : { ...level, steps }; this.picked = []; this.past = []; this.next = [] }
  get edited() { return this.past.length > 0 }
  /** Makes a change that can be undone. `level` MUST be a new one. Returns false, and changes nothing, if the course could not be opened again. */
  change(level, picked = this.picked, what = 'That') {
    const next = routed(level); if (!fits(next)) return false
    this.past.push({ level: this.level, picked: this.picked, what }); if (this.past.length > MOST_UNDO) this.past.shift()
    this.next = []; this.level = next; this.pick(picked); return true
  }
  pick(ids) { this.picked = ids.filter(id => row(this.level, id)) }
  swapTo(from, to) { const s = from.pop(); if (!s) return null; to.push({ level: this.level, picked: this.picked, what: s.what }); this.level = s.level; this.picked = s.picked; return s.what }
  undo() { return this.swapTo(this.past, this.next) }
  redo() { return this.swapTo(this.next, this.past) }
}

/** The level that starts a test at a spot: the way round, cut short so that it begins nearby. */
export function from(level, spot) {
  const { route, finish } = level, near = nearestLeg(route, spot, finish); let k = near.leg
  // The end of one leg is the start of the next, and racers need some way ahead of them.
  if (Math.hypot(route[k + 1].x - near.x, route[k + 1].z - near.z) < 0.6 && k + 1 < finish) { k++; near.x = route[k].x; near.z = route[k].z }
  const firm = p => !!floorAt(level, p.x, p.z)
  // They stand a step behind it and a step to the side, so there has to be floor there too.
  const good = p => { const b = route[k + 1], l = Math.hypot(b.x - p.x, b.z - p.z); if (l < 0.6) return false; const dx = (b.x - p.x) / l, dz = (b.z - p.z) / l; return firm(p) && firm({ x: p.x - dz - dx * 1.6, z: p.z + dx - dz * 1.6 }) }
  let at = { x: tidy(near.x), z: tidy(near.z) }; while (!good(at) && k > 0) { k--; at = route[k + 1]; if (!good(at)) at = route[k] }
  if (k === 0 && !good(at)) return level
  return { ...level, route: [{ ...route[k], x: at.x, z: at.z, save: true }, ...route.slice(k + 1)], finish: finish - k, detours: (level.detours ?? []).filter(d => d.from >= k).map(d => ({ ...d, from: d.from - k })) }
}
