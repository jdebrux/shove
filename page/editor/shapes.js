// How each shape of part is moved, sized and turned. Nothing here knows what a part is for.
// Every function returns a new part and leaves the old one alone, so that undo can keep both.
const PI = Math.PI
/** Keeps numbers short, so that saved courses and links stay small. */
export const tidy = v => Math.round(v * 1000) / 1000 + 0
export const snap = (v, step) => tidy(Math.round(v / step) * step)
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
/** A quarter turn clockwise, seen from above. */
const spin = (x, z, cx, cz) => ({ x: tidy(cx - (z - cz)), z: tidy(cz + (x - cx)) })
const spot = (p, cx, cz) => ({ ...p, ...spin(p.x, p.z, cx, cz) })
const further = (angle, by = PI) => tidy(((angle + by) % (2 * PI) + 2 * PI) % (2 * PI))

/** Where a flat box ends up after a quarter turn. */
function spinBox(p, cx, cz) { const a = spin(p.x0, p.z1, cx, cz), b = spin(p.x1, p.z0, cx, cz); return { ...p, x0: a.x, x1: b.x, z0: a.z, z1: b.z } }
/** Moves one side of a box, and keeps it at least `least` across. */
function pull(p, side, to, least) {
  const far = { x0: 'x1', x1: 'x0', z0: 'z1', z1: 'z0' }[side], v = to[side[0]]
  return { ...p, [side]: tidy(side.endsWith('0') ? Math.min(v, p[far] - least) : Math.max(v, p[far] + least)) }
}
/** Where the handle for a side goes. */
export function grip(shape, p, side) {
  if (side === 'a') return { x: p.x0, z: p.z0 }; if (side === 'b') return { x: p.x1, z: p.z1 }; if (p[side]?.x !== undefined) return p[side]
  const b = shape.box(p); return side[0] === 'x' ? { x: b[side], z: (b.z0 + b.z1) / 2 } : { x: (b.x0 + b.x1) / 2, z: b[side] }
}

/**
 * A shape says how to work with a part.
 * - `box(p)`: the space it takes up. `move(p, dx, dz)`, `lift(p, dy)` and `turn(p, cx, cz)`: change it.
 * - `sides`: which sides can be pulled, and `size(p, side, to, least)`: pulls one to a spot.
 * - `drag(p, a, b)`: sizes a new one from a drag on the grid. A shape with none is put down with a tap.
 */
export const BOX = {
  box: p => ({ x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1, y0: p.y - 1, y1: p.y }),
  move: (p, dx, dz) => ({ ...p, x0: tidy(p.x0 + dx), x1: tidy(p.x1 + dx), z0: tidy(p.z0 + dz), z1: tidy(p.z1 + dz) }),
  lift: (p, dy) => ({ ...p, y: tidy(p.y + dy) }), turn: spinBox,
  sides: () => ['x0', 'x1', 'z0', 'z1'], size: pull,
  drag: (p, a, b) => ({ ...p, x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) }),
}
/** A box that is higher at one end. */
export const SLOPE = {
  ...BOX,
  box: p => ({ x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1, y0: Math.min(p.y0, p.y1), y1: Math.max(p.y0, p.y1) }),
  lift: (p, dy) => ({ ...p, y0: tidy(p.y0 + dy), y1: tidy(p.y1 + dy) }),
  turn: (p, cx, cz) => p.turned ? { ...spinBox(p, cx, cz), turned: false } : { ...spinBox(p, cx, cz), y0: p.y1, y1: p.y0, turned: true },
}
/** A moving belt. It carries along z, or along x once it is turned. */
export const BELT = { ...BOX, box: p => ({ x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1, y0: p.y, y1: p.y + 0.15 }), turn: (p, cx, cz) => ({ ...spinBox(p, cx, cz), turned: !p.turned, push: p.turned ? p.push : -p.push }) }
/** A barrier with a pad on each side of it. */
export const GATE = {
  ...BOX,
  box: p => ({ x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1, y0: p.y, y1: p.y + (p.high ?? 2.9) }),
  move: (p, dx, dz) => ({ ...BOX.move(p, dx, dz), opens: { x: tidy(p.opens.x + dx), z: tidy(p.opens.z + dz) }, bolts: { x: tidy(p.bolts.x + dx), z: tidy(p.bolts.z + dz) } }),
  turn: (p, cx, cz) => ({ ...spinBox(p, cx, cz), opens: spot(p.opens, cx, cz), bolts: spot(p.bolts, cx, cz) }),
  sides: p => [...(p.x1 - p.x0 > p.z1 - p.z0 ? ['x0', 'x1'] : ['z0', 'z1']), 'opens', 'bolts'],
  size: (p, side, to, least) => side === 'opens' || side === 'bolts' ? { ...p, [side]: { x: tidy(to.x), z: tidy(to.z) } } : pull(p, side, to, least),
}
delete GATE.drag
/** Something round. `wide(p)` is its radius, and `tall(p)` how far it reaches down and up from its height, which `up` names. */
export const round = (wide, up, tall) => ({
  box: p => { const r = wide(p), [low, high] = tall(p); return { x0: p.x - r, x1: p.x + r, z0: p.z - r, z1: p.z + r, y0: (up ? p[up] : 0) + low, y1: (up ? p[up] : 0) + high } },
  move: (p, dx, dz) => ({ ...p, x: tidy(p.x + dx), z: tidy(p.z + dz) }), lift: (p, dy) => up ? { ...p, [up]: tidy(p[up] + dy) } : p,
  turn: (p, cx, cz) => ({ ...spot(p, cx, cz), ...('angle' in p && { angle: further(p.angle, -PI / 2) }), ...('turn' in p && { turn: further(p.turn, -PI / 2) }) }), sides: () => [],
})
/** Something that drifts to and fro. `wide(p)` is half its size across the way it drifts, then along it. */
const drifts = (wide, tall) => ({
  ...round(() => 0, 'y', tall),
  box: p => { const [across, along] = wide(p), [low, high] = tall(p), hx = p.turned ? across : along, hz = p.turned ? along : across; return { x0: p.x - hx, x1: p.x + hx, z0: p.z - hz, z1: p.z + hz, y0: p.y + low, y1: p.y + high } },
})
const drift = p => ({ turned: !p.turned, ...((p.turned || p.phase) && { phase: p.turned ? further(p.phase ?? 0) : p.phase }) })
export const RAFT = {
  ...drifts(p => p.turned ? [p.half_x, p.half_z] : [p.half_z, p.half_x], () => [-0.9, 0]),
  turn: (p, cx, cz) => ({ ...spot(p, cx, cz), half_x: p.half_z, half_z: p.half_x, ...drift(p) }),
  sides: () => ['x0', 'x1', 'z0', 'z1'],
  /** Both sides move, so that it stays centred on the way it drifts. */
  size: (p, side, to, least) => side[0] === 'x' ? { ...p, half_x: tidy(Math.max(least / 2, Math.abs(to.x - p.x))) } : { ...p, half_z: tidy(Math.max(least / 2, Math.abs(to.z - p.z))) },
}
export const BARREL = { ...drifts(p => [p.half, p.radius], p => [0, p.radius * 2]), turn: (p, cx, cz) => ({ ...spot(p, cx, cz), ...drift(p) }) }
/** A fence between two points. Its ends can be pulled anywhere. */
export const LINE = {
  box: p => ({ x0: Math.min(p.x0, p.x1) - 0.1, x1: Math.max(p.x0, p.x1) + 0.1, z0: Math.min(p.z0, p.z1) - 0.1, z1: Math.max(p.z0, p.z1) + 0.1, y0: p.y, y1: p.y + 1.1 }),
  move: BOX.move, lift: BOX.lift,
  turn: (p, cx, cz) => { const a = spin(p.x0, p.z0, cx, cz), b = spin(p.x1, p.z1, cx, cz); return { ...p, x0: a.x, z0: a.z, x1: b.x, z1: b.z } },
  sides: () => ['a', 'b'],
  size(p, end, to, least) { const [x, z, u, v] = end === 'a' ? ['x0', 'z0', 'x1', 'z1'] : ['x1', 'z1', 'x0', 'z0']; return Math.hypot(to.x - p[u], to.z - p[v]) < least ? p : { ...p, [x]: tidy(to.x), [z]: tidy(to.z) } },
  drag(p, a, b) { const flat = Math.abs(a.x - b.x) > Math.abs(a.z - b.z); return { ...p, x0: a.x, z0: a.z, x1: flat ? b.x : a.x, z1: flat ? a.z : b.z } },
}
/** A curved wall, which rises to one side and runs along the other. */
export const CURL = {
  box(p) { const far = p.at + p.side * p.reach, u = [Math.min(p.at, far), Math.max(p.at, far)], y1 = p.radius - Math.sqrt(Math.max(0, p.radius ** 2 - p.reach ** 2)); return p.turned ? { x0: p.from, x1: p.to, z0: u[0], z1: u[1], y0: 0, y1 } : { x0: u[0], x1: u[1], z0: p.from, z1: p.to, y0: 0, y1 } },
  move: (p, dx, dz) => { const [u, v] = p.turned ? [dz, dx] : [dx, dz]; return { ...p, at: tidy(p.at + u), from: tidy(p.from + v), to: tidy(p.to + v) } },
  lift: p => p,
  turn(p, cx, cz) {
    // The edge it rises from is a line, so one spot on it says where the line goes.
    const a = spin(...(p.turned ? [p.from, p.at] : [p.at, p.from]), cx, cz), b = spin(...(p.turned ? [p.to, p.at] : [p.at, p.to]), cx, cz)
    return p.turned ? { ...p, at: a.x, side: -p.side, from: a.z, to: b.z, turned: false } : { ...p, at: a.z, from: b.x, to: a.x, turned: true }
  },
  sides: p => p.turned ? ['x0', 'x1'] : ['z0', 'z1'],
  size: (p, side, to, least) => side.endsWith('0') ? { ...p, from: tidy(Math.min(to[side[0]], p.to - least)) } : { ...p, to: tidy(Math.max(to[side[0]], p.from + least)) },
}
