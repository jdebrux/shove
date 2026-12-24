// Measures a level, so scenery can find its own place around any course.
const inside = (b, x, z) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1

export function survey(level) {
  const { blocks, route, sea } = level
  const rafts = level.rafts.map(r => { const x = r.half_x + (r.turned ? 0 : r.swing), z = r.half_z + (r.turned ? r.swing : 0); return { x0: r.x - x, x1: r.x + x, z0: r.z - z, z1: r.z + z } })
  const solid = [...blocks, ...rafts], low = k => Math.min(...solid.map(b => b[k])), high = k => Math.max(...solid.map(b => b[k]))
  const x0 = low('x0'), x1 = high('x1'), z0 = low('z0'), z1 = high('z1'), centre = { x: (x0 + x1) / 2, z: (z0 + z1) / 2 }, half = Math.hypot(x1 - x0, z1 - z0) / 2
  const first = route[0], last = route.at(-1), floor = sea - 0.6

  /** The way the route runs at a point. */
  const heading = i => { const a = route[Math.min(i, route.length - 2)], b = route[Math.min(i, route.length - 2) + 1], l = Math.hypot(b.x - a.x, b.z - a.z); return { x: (b.x - a.x) / l, z: (b.z - a.z) / l } }
  /** The highest block under a spot, below `under`, or null over open sea. */
  const block = (x, z, under = Infinity) => blocks.reduce((best, b) => inside(b, x, z) && b.y < under && b.y > (best?.y ?? -Infinity) ? b : best, null)
  const ground = (x, z, under) => block(x, z, under)?.y ?? null
  /** How far a spot is from the way round. */
  const offRoute = (x, z) => Math.min(...route.slice(1).map((b, i) => { const a = route[i], h = heading(i), t = Math.min(Math.hypot(b.x - a.x, b.z - a.z), Math.max(0, (x - a.x) * h.x + (z - a.z) * h.z)); return Math.hypot(x - a.x - h.x * t, z - a.z - h.z * t) }))
  const PROPS = { Arch: 8, Tower: 9, Wheel: 20 }
  /** How much open space there is around a spot. */
  const room = (x, z) => Math.min(offRoute(x, z), ...level.props.map(p => Math.hypot(p.x - x, p.z - z) - PROPS[p.kind] * p.size), ...solid.map(b => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1))))

  // Backdrops are designed looking down -z, for a course about 140 m long. This turns and stretches them to fit.
  const along = Math.hypot(last.x - first.x, last.z - first.z) > 1 ? Math.atan2(first.x - last.x, first.z - last.z) : 0, big = Math.max(1, half / 75), far = Math.max(1, (half + 155) / 230)
  /** Turns a designed spot into a real one, moved outwards until it has `need` metres of room. */
  function spot(x, z, need) {
    const c = Math.cos(along), s = Math.sin(along), dx = (x * c + z * s) * big, dz = (z * c - x * s) * big, l = Math.hypot(dx, dz) || 1
    for (let t = 0; ; t += 4) { const p = { x: centre.x + dx + dx / l * t, z: centre.z + dz + dz / l * t }; if (t > 400 || room(p.x, p.z) >= need) return p }
  }
  /** A straight line running past the whole course on its right, `out` metres clear. `t` is metres along it from the middle. */
  function flank(out) {
    const c = Math.cos(along), s = Math.sin(along), side = Math.max(...solid.flatMap(b => [b.x0, b.x1].flatMap(x => [b.z0, b.z1].map(z => (x - centre.x) * c - (z - centre.z) * s)))) + out
    return t => ({ x: centre.x + side * c - t * s, z: centre.z - side * s - t * c })
  }
  /** Straight on past the finish, clear of everything. Faces back down the course. */
  function beyond(need) { const h = heading(route.length - 2); for (let t = 0; ; t += 2) { const x = last.x + h.x * t, z = last.z + h.z * t; if (t > 400 || room(x, z) >= need) return { x, z, turn: Math.atan2(-h.x, -h.z) } } }
  /** Spots beside the route every `step` metres, carrying on past both ends. `side` is -1 or 1. */
  function* beside(step, before, after) {
    const pts = [{ x: first.x - heading(0).x * before, z: first.z - heading(0).z * before }, ...route, { x: last.x + heading(route.length).x * after, z: last.z + heading(route.length).z * after }]
    let carry = 0
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.z - a.z), hx = (b.x - a.x) / l, hz = (b.z - a.z) / l
      for (; carry < l; carry += step) for (const side of [-1, 1]) yield { at: out => ({ x: a.x + hx * carry - hz * out * side, z: a.z + hz * carry + hx * out * side }), side }
      carry -= l
    }
  }
  /** The width of the deck across the route at a point: the middle, the way across, and how far it reaches. */
  function across(p, h) {
    const y = ground(p.x, p.z), reach = s => { let t = 0; while (t < 20 && ground(p.x - h.z * s * (t + 0.25), p.z + h.x * s * (t + 0.25)) === y) t += 0.25; return t }, right = reach(1), left = reach(-1), m = (right - left) / 2
    return { x: p.x - h.z * m, z: p.z + h.x * m, y: y ?? sea, wide: right + left, turn: Math.atan2(-h.x, -h.z) }
  }
  return { level, sea, floor, centre, half, far, along, heading, block, ground, offRoute, room, spot, flank, beyond, beside, across }
}
