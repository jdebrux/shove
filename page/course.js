// Draws everything a racer can touch, from the same numbers the rules use. Nothing here MUST be solid only to the eye.
import * as T from 'three'
import { M, PI, bright, glossy, lit } from './kit.js'

/** Pink and white rock means danger. Nothing else in the world may use it. */
const rock = s => M('rockA', 'twist', { b: 'rockB', s, gloss: 1, glow: 1 })
const RAFTS = ['teal', 'yellow', 'blue']

const BESIDE = [[-1, 0], [1, 0], [0, -1], [0, 1]]

export function buildCourse(k, site, place) {
  const { root, put, group, ball, cyl, caps, cube, ring, turn, solid, rod, n } = k, { level, sea } = site
  const box = (b, y0, y1, m, inset = 0) => put(root, cube(b.x1 - b.x0 - inset * 2, y1 - y0, b.z1 - b.z0 - inset * 2), m, (b.x0 + b.x1) / 2, (y0 + y1) / 2, (b.z0 + b.z1) / 2)
  const under = (x, z, y) => site.ground(x, z, y) ?? site.floor

  for (const b of level.blocks) {
    const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2
    if (b.look === 'Wall') place.wall(k, b, under(x, z, b.y))
    else if (b.look === 'Huts') huts(b, under(x, z, b.y))
    else {
      const low = beside(b); if (low !== null) box(b, low, b.y - 1, M('side', place.side), 0.25)
      // Planks lie on top of the ground they join, or the two would flicker.
      box(b, b.y - 0.4, b.y + (place.top && b.look === 'Deck' ? 0.02 : 0), place.top?.(b) ?? (b.look === 'Path' ? place.path ?? M('wood', place.deck) : M('deck', place.deck, place.trim ? { b: place.trim } : {}))); box(b, b.y - 1, b.y - 0.4, M('side', place.side), 0.25)
      place.under(k, b, site.floor)
      if (b.look === 'Deck') lamps(b)
    }
  }

  /** The lowest ground right beside a block, if it is a step down that racers could run into. A gap drawn under it would look like a way through. */
  function beside(b) {
    let low = null
    for (const [dx, dz] of BESIDE) for (let t = 0.5; t < (dx ? b.z1 - b.z0 : b.x1 - b.x0); t++) {
      const y = site.ground(dx ? (dx > 0 ? b.x1 : b.x0) + dx * 0.3 : b.x0 + t, dz ? (dz > 0 ? b.z1 : b.z0) + dz * 0.3 : b.z0 + t)
      if (y !== null && b.y - y > 1 && b.y - y < 7) low = Math.min(low ?? y, y)
    }
    return low
  }

  /** Fills a block with a row of huts that face the track. */
  function huts(b, y) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, sideways = w > d, long = sideways ? w : d, deep = sideways ? d : w, count = Math.max(1, Math.round(long / 3.05)), wide = long / count
    const front = [-1, 1].map(s => site.offRoute(x + (sideways ? 0 : s * deep / 2), z + (sideways ? s * deep / 2 : 0))), s = front[0] < front[1] ? -1 : 1
    for (let i = 0; i < count; i++) { const t = (i + 0.5) * wide - long / 2; place.hut(k, group(root, x + (sideways ? t : 0), y, z + (sideways ? 0 : t), 0, sideways ? (s > 0 ? 0 : PI) : s * PI / 2), i, wide, deep, b.y - y) }
  }

  /** Lamps stand just off the long edges of a deck, away from anything that joins it, and clear of anyone on a rope. */
  function lamps(b) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0, sideways = w > d, long = sideways ? w : d; if (long < 8) return
    for (const s of [-1, 1]) for (let t = s > 0 ? 6 : 12; t < long - 3; t += 24) {
      const at = out => sideways ? [b.x0 + t, (s > 0 ? b.z1 : b.z0) + s * out] : [(s > 0 ? b.x1 : b.x0) + s * out, b.z1 - t], [x, z] = at(0.4), next = site.ground(...at(1)), curve = level.curves.some(c => { const [u, v] = c.turned ? [z, x] : [x, z]; return (u - c.at) * c.side > -1 && Math.abs(u - c.at) < c.reach + 1 && v > c.from - 1 && v < c.to + 1 })
      if (curve || level.hooks.some(h => Math.hypot(h.x - x, h.z - z) < 9) || next !== null && next > b.y - 3 || site.offRoute(x, z) < 3.5) continue
      if (place.lamp) { place.lamp(k, group(root, x, b.y, z, 0, sideways ? PI / 2 : 0)); continue }
      put(root, cube(0.8, 0.4, 0.8), M('navy'), x, b.y - 0.21, z); put(root, turn([[0.34, 0], [0.3, 0.25], [0.12, 0.5], [0.1, 0.9], [0.075, 5]], 14), M('navy'), x, b.y, z)
      const g = group(root, x, b.y, z, 0, sideways ? PI / 2 : 0); rod(g, [-0.75, 4.6, 0], [0.75, 4.6, 0], 0.055, M('navy'))
      for (const i of [-1, 0, 1]) { put(g, ball(0.27, 20), lit('lamp'), i * 0.75, i ? 4.98 : 5.35, 0); put(g, k.cone(0.17, 0.2, 12), M('navy'), i * 0.75, i ? 5.3 : 5.68, 0) }
    }
  }

  for (const r of level.ramps) {
    const [u0, u1, v0, v1] = r.turned ? [r.x0, r.x1, r.z0, r.z1] : [r.z0, r.z1, r.x0, r.x1], up = r.y1 > r.y0 ? '+' : '-', low = Math.min(r.y0, r.y1), floor = under((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, low + 0.3), y = low - floor > 3 ? low - 0.5 : floor
    /** A slice of the ramp from `a` to `b` across it, raised by `lift`. */
    const slice = (a, b, lift, m) => { const g = solid([[u0, y + (lift && 0.02)], [u1, y + (lift && 0.02)], [u1, r.y1 + lift], [u0, r.y0 + lift]].map(([u, h]) => [r.turned ? u : -u, h]), b - a); if (r.turned) g.translate(0, 0, a); else { g.rotateY(PI / 2); g.translate(a, 0, 0) } put(root, g, m) }
    slice(v0 + 0.1, v1 - 0.1, 0, place.ramp?.(r, `chev${up}${r.turned ? 'x' : 'z'}`) ?? M('yellow', `chev${up}${r.turned ? 'x' : 'z'}`, { b: 'cream', s: (v0 + v1) / 2 || 1e-3 }))
    for (const v of [v0 + 0.1, v1 - 0.1]) slice(v - 0.13, v + 0.13, 0.12, M('navy'))
  }

  for (const c of level.curves) {
    const g = new T.PlaneGeometry(1, 1, n(28, 9), 1), p = g.attributes.position, uv = g.attributes.uv, R = c.radius, top = Math.asin(c.reach / R), at = (a, along) => { const u = c.at + c.side * Math.sin(a) * R, y = R - Math.cos(a) * R + 0.01; return c.turned ? [along, y, u] : [u, y, along] }
    for (let i = 0; i < p.count; i++) { const a = (p.getX(i) + 0.5) * top, l = (p.getY(i) + 0.5) * (c.to - c.from); p.setXYZ(i, ...at(a, c.to - l)); uv.setXY(i, a * R, l) }
    g.computeVertexNormals(); put(root, g, M('waveA', place.curve, { b: 'waveB', both: 1 })); rod(root, at(top, c.from), at(top, c.to), 0.16, M('cream'))
  }

  for (const r of level.rails) {
    const l = Math.hypot(r.x1 - r.x0, r.z1 - r.z0), count = Math.max(1, Math.round(l / 3)), p = (i, h) => [r.x0 + (r.x1 - r.x0) * i / count, r.y + h, r.z0 + (r.z1 - r.z0) * i / count]
    for (let i = 0; i <= count; i++) { rod(root, p(i, 0), p(i, 1.05), 0.07, M('cream')); put(root, ball(0.13, 12), M('cream'), ...p(i, 1.14)) }
    for (const h of [0.5, 1]) rod(root, p(0, h), p(count, h), 0.045, M('cream'))
  }

  for (const p of level.posts) (p.look === 'Treat' ? place.treat : place.keep)(k, p, under(p.x, p.z, p.top))

  // Arrows move along a belt as fast as it does. They keep to its top, so its edges are only trimmed.
  for (const b of level.belts) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0, [across, long] = b.turned ? [d, w] : [w, d], x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, g = new T.PlaneGeometry(across, long), uv = g.attributes.uv, way = Math.sign(b.push), p = group(root, x, b.y, z, 0, b.turned ? (way > 0 ? -PI / 2 : PI / 2) : way > 0 ? PI : 0)
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - 0.5) * across, uv.getY(i) * long)
    put(p, g.rotateX(-PI / 2), M('navy', 'belt', { b: 'yellow', s: Math.abs(b.push) }), 0, 0.02, 0)
    for (const s of [-1, 1]) { put(p, cube(0.24, 0.1, long), M('teal'), s * (across / 2 - 0.12), 0.05, 0); put(p, cyl(0.07, 0.07, across, 12), M('cream'), 0, 0.02, s * (long / 2 - 0.07), 0, 0, PI / 2) }
  }

  // The start, the save points and the finish are drawn across whatever deck the route crosses there.
  const flat = (a, deep, ahead, m, h) => put(root, new T.PlaneGeometry(a.wide, deep).rotateX(-PI / 2), m, a.x + h.x * ahead, a.y + 0.015, a.z + h.z * ahead, 0, a.turn), checks = s => M('cream', 'check', { b: 'navy', s })
  level.route.forEach((p, i) => {
    const h = site.heading(i), a = site.across(p, h); if (site.ground(p.x, p.z) === null) return
    if (i === 0) flat(site.across({ x: p.x + h.x * 3.5, z: p.z + h.z * 3.5 }, h), 1.6, 0, checks(0.8), h)
    else if (i === level.finish) {
      flat(a, 1.6, 0, checks(0.8), h); const g = group(root, a.x, a.y, a.z, 0, a.turn), w = a.wide / 2 + 0.4
      for (const s of [-1, 1]) { put(g, cube(1.5, 0.4, 1.5), M('navy'), s * w, -0.21, 0); put(g, turn([[0.7, 0], [0.6, 0.4], [0.36, 0.7], [0.34, 6.2], [0.55, 6.5], [0.55, 6.8]], 20), M('navy'), s * w, 0, 0); put(g, ball(0.6), glossy('yellow'), s * w, 7.3, 0) }
      put(g, cube(w * 2 - 0.6, 1.7, 0.3), checks(0.85), 0, 5.4, 0)
    } else if (p.save && i < level.finish) flat(a, 0.5, 0, M('yellow'), h)
  })

  // Arrows float over sharp corners, higher than anyone can jump. `mile` is how far along the way each one is.
  const arrows = []; let last = null, mile = 0
  level.route.forEach((p, i) => {
    if (!i || i >= level.finish) return
    mile += Math.hypot(p.x - level.route[i - 1].x, p.z - level.route[i - 1].z)
    const from = site.heading(i - 1), to = site.heading(i), y = site.ground(p.x, p.z)
    if (from.x * to.x + from.z * to.z > 0.72 || y === null || last && Math.hypot(last.x - p.x, last.z - p.z) < 7 || level.hooks.some(h => Math.hypot(h.x - p.x, h.z - p.z) < 5)) return
    last = p; const g = group(root, p.x, y + 4.7, p.z, 0, Math.atan2(-to.z, to.x)), arrow = (s, deep, m) => put(g, solid([[-1.6, -0.38], [0.2, -0.38], [0.2, -1.05], [1.7, 0], [0.2, 1.05], [0.2, 0.38], [-1.6, 0.38]].map(([x, y]) => [x + Math.sign(x) * s, y + Math.sign(y) * s * 0.9]), deep), m, 0, 0, -deep / 2)
    arrow(0.2, 0.3, M('navy')); arrow(0, 0.4, bright('yellow')); g.userData.mile = mile; arrows.push(g)
  })

  // Moving parts. The page moves these, and the rules say where.
  const rafts = level.rafts.map((r, i) => {
    const g = group(root, r.x, r.y, r.z), count = Math.max(1, Math.round(r.half_x * 2)), wide = r.half_x * 2 / count, tube = Math.min(0.42, wide * 0.5), c = RAFTS[i % 3], long = Math.max(0.1, r.half_z * 2 - tube * 2)
    for (let j = 0; j < count; j++) put(g, caps(tube, long), glossy(j % 2 ? 'cream' : c), (j + 0.5) * wide - r.half_x, -tube, 0, PI / 2)
    put(g, caps(tube * 1.1, Math.max(0.1, r.half_x * 2 - tube * 2.2)), glossy(c), 0, -tube * 1.1 + 0.06, -r.half_z + tube, 0, 0, PI / 2); return g
  })
  const spinners = level.spinners.map(s => {
    const y = under(s.x, s.z, s.top), h = s.top + 0.2 - y; put(root, turn([[0, h], [0.55, h], [0.9, h - 0.1], [0.95, h * 0.5], [0.95, 0]]), M('navy'), s.x, y, s.z)
    const bar = group(root, s.x, s.top - 0.2, s.z, 0, s.angle, PI / 2), end = s.half - 0.1; put(bar, cyl(0.34, 0.34, end * 2, 24), rock(5 * end / 6.6))
    for (const e of [-1, 1]) put(bar, ball(0.34, 20), lit('rockB'), 0, e * end, 0, 0, 0, 0, 1, 0.3, 1)
    put(bar, ball(0.62), glossy('yellow'), 0.2, 0, 0); return bar
  })
  const rollers = level.rollers.map(r => {
    const g = group(root, r.x, r.y + r.radius, r.z, 0, r.turned ? -PI / 2 : 0), drum = group(g); put(drum, cyl(r.radius, r.radius, r.half * 2, 28), rock(1.5), 0, 0, 0, PI / 2)
    for (const s of [-1, 1]) { put(drum, cyl(r.radius * 0.7, r.radius * 0.7, 0.06, 24), lit('rockB'), 0, 0, s * (r.half + 0.01), PI / 2); put(drum, cube(r.radius * 0.22, r.radius, 0.05), M('rockA'), 0, 0, s * (r.half + 0.05)) }
    return drum
  })

  const poppers = level.poppers.map(p => {
    const g = group(root, p.x, p.y, p.z), r = p.radius, h = p.high
    put(root, ring(r + 0.22, 0.07, 36), rock(9), p.x, p.y + 0.02, p.z, PI / 2); put(root, cyl(r + 0.1, r + 0.1, 0.02, 36), M('navy'), p.x, p.y + 0.012, p.z)
    put(g, cyl(r, r, h, 32), rock(2.5), 0, -h / 2, 0); put(g, cyl(r * 0.72, r * 0.72, 0.04, 28), lit('rockB'), 0, 0.005, 0); put(g, ball(0.22, 14), lit('rockA'), 0, 0.02, 0, 0, 0, 0, 1, 0.4, 1)
    Object.assign(g.userData, { y: p.y, high: h }); return g
  })

  // Hooks hang from small balloons, so nothing solid has to hold them up.
  for (const h of level.hooks) {
    const g = group(root, h.x, h.y, h.z); put(g, ring(0.42, 0.11, 26), lit('yellow')); if (place.hook) { place.hook(k, g); continue } k.rod(g, [0, 0.42, 0], [0, 1.5, 0], 0.04, M('navy')); put(g, turn([[0.16, 1.5], [0.5, 1.95], [1.05, 2.9], [0.95, 3.7], [0, 4.15]], 24), M('teal', 'gore', { b: 'cream', s: 5 })); put(g, cube(0.36, 0.22, 0.36), M('navy'), 0, 1.5, 0)
  }

  for (const p of level.props) {
    const g = group(root, p.x, 0, p.z, 0, p.turn); g.scale.setScalar(p.size)
    if (p.kind === 'Arch') { g.position.y = under(p.x, p.z); put(g, ring(6.8, 0.5, 60, PI), glossy('yellow')); for (let i = 0; i <= 12; i++) { const a = PI * i / 12; put(g, ball(0.32, 16), lit('lamp'), Math.cos(a) * 6.8, Math.sin(a) * 6.8, 0.52) } }
    else { g.position.y = site.floor; (p.kind === 'Tower' ? place.tower : place.wheel)(k, g) }
  }
  return { rafts, spinners, rollers, poppers, arrows }
}
