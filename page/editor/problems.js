// Finds what is wrong with a course, and says so in plain words. `Level.load` still has the last word.
import { floorAt } from './ground.js'
import { KEYS, rowOf } from './parts.js'
import { named, planOf, routed, stepsOf } from './made.js'
import { tidy } from './shapes.js'

/** How many pieces the rules allow. */
const MOST = 2000
const m = v => `${Math.round(v * 2) / 2} m`, HOP = 1.6
const NAME = { start: 'The start', finish: 'The finish', save: 'This save point', bend: 'This “go this way” mark' }
/** Whether a part has one flat floor under all of it, as the rules want for belts and poppers. */
function flat(level, b, y) {
  if (!(level.blocks ?? []).some(f => f.y === y && b.x0 >= f.x0 && b.x1 <= f.x1 && b.z0 >= f.z0 && b.z1 <= f.z1)) return false
  const on = f => b.x1 > f.x0 && b.x0 < f.x1 && b.z1 > f.z0 && b.z0 < f.z1
  return !(level.blocks ?? []).some(f => f.y > y && on(f)) && !(level.ramps ?? []).some(on) && !(level.curves ?? []).some(c => { const d = c.at + c.reach * c.side, u = [Math.min(c.at, d), Math.max(c.at, d)]; return on(c.turned ? { x0: c.from, x1: c.to, z0: u[0], z1: u[1] } : { x0: u[0], x1: u[1], z0: c.from, z1: c.to }) })
}

/** What is wrong, worst first: `{ text, stop, id, x, z, fix }`. `stop` means it cannot be raced until it is put right. `fix` puts it right. */
export function problems(level) {
  const out = [], steps = stepsOf(level), plan = planOf(level), add = (text, at, o = {}) => out.push({ text, x: at.x, z: at.z, stop: true, ...o })
  const wet = f => f && f.y <= level.sea, fix = { name: 'Lower the water', make: drained }, dry = steps.map(s => { const f = floorAt(level, s.x, s.z); return !!f && !wet(f) }), onRaft = p => (level.rafts ?? []).some(r => Math.abs(r.x - p.x) < r.half_x && Math.abs(r.z - p.z) < r.half_z)
  steps.forEach((s, i) => { if (wet(floorAt(level, s.x, s.z))) add(`${NAME[s.kind]} is under the water. Raise the floor, or lower the water.`, s, { id: named('steps', i), fix }); else if (!dry[i]) add(`${NAME[s.kind]} is ${onRaft(s) ? 'on a raft, which moves' : 'over the water'}. Move it on to some floor.`, s, { id: named('steps', i) }) })
  for (let i = 1; i < steps.length; i++) if (Math.hypot(steps[i].x - steps[i - 1].x, steps[i].z - steps[i - 1].z) < 1.5) add(`${NAME[steps[i].kind]} is too close to the one before it.`, steps[i], { id: named('steps', i) })
  for (const b of plan.breaks) {
    const to = NAME[steps[b.to].kind].replace('This', 'the next').replace('The', 'the')
    add(b.why === 'high' ? `This step up is ${m(b.up)}, and racers can only jump ${HOP} m. Put a ramp here.` : b.why === 'blocked' ? `Something blocks the way to ${to}. Make an opening.` : b.up > 1.9 ? `Nobody can jump up ${m(b.up)} across a gap. Lower the far side, or add a ramp.` : `This gap is ${m(b.gap)}, and racers can jump about ${m(Math.max(0, b.most))}. Move the sides closer, or put a raft between them.`, b, {
      ...(b.why === 'wide' && b.gap < 60 && Math.abs(b.up) < 1.5 && { fix: { name: 'Fill the gap', make: l => bridged(l, b) } }) })
  }
  if (!plan.breaks.length) for (const g of plan.gates) {
    const p = level.gates[g.gate], id = named('gates', g.gate), at = { x: (p.x0 + p.x1) / 2, z: (p.z0 + p.z1) / 2 }
    if (g.why === 'stuck') add('A gate can be held shut, so there has to be another way past it.', at, { id, fix: { name: 'Make a way round', sorry: 'There is no room beside this gate. Make some space at one end of it, then try again.', make: l => passed(l, g.gate) } })
    if (g.why === 'backwards') add('This gate faces the wrong way: racers get to the far side first.', at, { id, fix: { name: 'Turn it round', make: l => ({ ...l, gates: l.gates.map((q, i) => i === g.gate ? { ...q, opens: q.bolts, bolts: q.opens } : q) }) } })
    if (g.why === 'missed') add('Racers never need to go through this gate. Put it across their way.', at, { id, stop: false })
  }
  ;(level.gates ?? []).forEach((g, i) => { for (const k of ['opens', 'bolts']) { const p = g[k]; if (!floorAt(level, p.x, p.z) || wet(floorAt(level, p.x, p.z)) || p.x > g.x0 && p.x < g.x1 && p.z > g.z0 && p.z < g.z1) add(`The pad that ${k === 'opens' ? 'opens this gate' : 'holds this gate shut'} needs floor under it.`, p, { id: named('gates', i) }) } })
  for (const key of KEYS) (level[key] ?? []).forEach((p, i) => {
    const r = rowOf(key, p); if (!r) return; const b = r.shape.box(p), at = { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 }, id = named(key, i)
    if (key === 'blocks' && !r.sits && p.y <= level.sea) add(`${r.name}: this is under the water, so nobody can stand on it.`, at, { id, stop: false, fix })
    if (key === 'rafts' && (floorAt(level, p.x, p.z)?.y ?? -Infinity) > p.y) add('Raft: there is a floor on top of this, so nobody can ride it. Move one of them.', at, { id, stop: false })
    if (r.flat && !flat(level, b, p.y)) add(`${r.name}: this needs one flat floor under all of it.`, at, { id })
    else if (r.tab === 'danger' && r.sits && key !== 'gates' && !floorAt(level, at.x, at.z)) add(`${r.name}: there is no floor under this, so nobody will meet it.`, at, { id, stop: false })
  })
  // The points of the way round count too, so a course can be saved and still be too much to race.
  const count = KEYS.reduce((n, k) => n + (k === 'steps' ? 0 : level[k]?.length ?? 0), level.route.length) + (level.detours ?? []).reduce((n, d) => n + 1 + d.points.length, 0)
  if (count > MOST) add('This course has too many pieces to race. Delete some of them.', steps[0])
  // Six racers line up side by side, and people stand a step behind them.
  if (dry[0]) { const [a, b] = level.route, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l; for (const s of [-5, -3, -1, 1, 3, 5]) if (!floorAt(level, a.x - dz * s - dx * 1.6, a.z + dx * s - dz * 1.6)) { add('Some racers will start over the water. Make the floor round the start 12 m wide, with room behind it.', steps[0], { id: 'steps:0', stop: false }); break } }
  return out.sort((a, b) => b.stop - a.stop)
}

/** Lowers the water until every floor is well above it. */
const drained = level => ({ ...level, sea: tidy(Math.min(level.sea, ...level.blocks.filter(p => !rowOf('blocks', p)?.sits).map(p => p.y - 3), ...(level.ramps ?? []).map(p => Math.min(p.y0, p.y1) - 3))) })
/** Puts a path where a gap is. */
function bridged(level, b) {
  const long = Math.abs(b.b.x - b.a.x) > Math.abs(b.b.z - b.a.z), y = Math.min(floorAt(level, b.a.x, b.a.z)?.y ?? 0, floorAt(level, b.b.x, b.b.z)?.y ?? 0), lo = (k, e) => Math.floor(Math.min(b.a[k], b.b[k]) - e), hi = (k, e) => Math.ceil(Math.max(b.a[k], b.b[k]) + e)
  return { ...level, blocks: [...level.blocks ?? [], { x0: lo('x', long ? 1 : 2), x1: hi('x', long ? 1 : 2), z0: lo('z', long ? 2 : 1), z1: hi('z', long ? 2 : 1), y, look: 'Path' }] }
}
/** Puts a path past one end of a gate, on whichever side it works. Returns nothing if neither does. */
function passed(level, n) {
  const g = level.gates[n], across = g.x1 - g.x0 > g.z1 - g.z0, [u0, u1, v0, v1] = across ? ['x0', 'x1', 'z0', 'z1'] : ['z0', 'z1', 'x0', 'x1'], [u, v] = across ? ['x', 'z'] : ['z', 'x']
  const mid = (g[v0] + g[v1]) / 2, at = (a, b) => across ? floorAt(level, a, b) : floorAt(level, b, a)
  for (const side of [1, -1]) for (const wide of [4, 3]) {
    // The floor may go on past the end of the gate, so the path starts where the floor stops.
    let edge = side > 0 ? g[u1] : g[u0]; while (at(edge + side * 0.25, mid) && Math.abs(edge - g[side > 0 ? u1 : u0]) < 30) edge += side * 0.5
    const out = edge + side * wide, p = { y: g.y, look: 'Path' }; p[u0] = tidy(Math.min(edge, out)); p[u1] = tidy(Math.max(edge, out)); p[v0] = tidy(Math.floor(mid - 7)); p[v1] = tidy(Math.ceil(mid + 7))
    // Fences along that side would keep everyone off it.
    const rails = (level.rails ?? []).filter(r => !(Math.abs(r[u + '0'] - edge) < 1 && Math.abs(r[u + '1'] - edge) < 1 && Math.min(r[v + '0'], r[v + '1']) < mid + 7 && Math.max(r[v + '0'], r[v + '1']) > mid - 7)), next = { ...level, blocks: [...level.blocks, p], ...(level.rails && { rails }) }
    if (!planOf(routed(next)).gates.some(x => x.gate === n)) return next
  }
}
