// Rooftops, high over a city.
import { M, PI, bright } from '../kit.js'
import { wheel } from './shared.js'

const windows = (c, s) => M(c, 'windows', { b: 'win', s })

/** A tower of shrinking storeys with a spire. */
function spire(k, g, storeys, tip) {
  const { put, cube, turn } = k
  for (const [w, h, y] of storeys) { put(g, cube(w, h, w), windows('wall2', y || 0.5), 0, y + h / 2, 0); put(g, cube(w + 1, 0.9, w + 1), bright('yellow'), 0, y + h, 0) }
  const [w, h, y] = storeys.at(-1), s = w / 8; put(g, turn([[4.4 * s, 0], [3.6 * s, 3 * s], [1.4 * s, 7 * s], [0.4 * s, 14 * s], [0, tip]]), M('teal'), 0, y + h + 0.4, 0)
}

export default {
  id: 'city', name: 'Rooftops', scheme: 'night', deck: 'tiles', side: 'plain', curve: 'slash',

  under(k, b) {
    const { put, root, cube } = k, w = b.x1 - b.x0, d = b.z1 - b.z0, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2
    put(root, cube(w - 0.5, 60, d - 0.5), windows(b.look === 'Path' ? 'wall2' : 'wall', d), x, b.y - 31, z); put(root, cube(w - 0.1, 0.5, d - 0.1), bright('yellow'), x, b.y - 1.3, z)
  },

  /** A run of roof vents. */
  wall(k, b, y) {
    const { put, root, cube, cyl } = k, w = b.x1 - b.x0, d = b.z1 - b.z0, h = b.y - y, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, sideways = w > d, count = Math.max(1, Math.round(Math.max(w, d) / 2.5)), r = Math.min(0.85, h * 0.36)
    put(root, cube(w, h, d), M('teal'), x, y + h / 2, z); put(root, cube(w + 0.12, 0.25, d + 0.12), M('navy'), x, y + 0.125, z); put(root, cube(w + 0.12, 0.18, d + 0.12), bright('yellow'), x, b.y - 0.16, z)
    for (let i = 0; i < count; i++) for (const s of [-1, 1]) {
      const t = ((i + 0.5) / count - 0.5) * Math.max(w, d), at = out => sideways ? [x + t, y + h * 0.5, z + s * (d / 2 + out)] : [x + s * (w / 2 + out), y + h * 0.5, z + t]
      put(root, cyl(r, r, 0.08, 26), M('navy'), ...at(0.02), sideways ? PI / 2 : 0, 0, sideways ? 0 : PI / 2); for (const a of [0, 1.05, 2.1]) put(root, cube(sideways ? 0.2 : 0.05, r * 1.7, sideways ? 0.05 : 0.2), M('cream'), ...at(0.07), sideways ? 0 : a, 0, sideways ? a : 0)
    }
  },

  /** A water tank. */
  keep(k, p, y) {
    const { put, root, cyl, cone, ring, rod } = k, r = p.radius, h = p.top - y - 0.4
    for (const s of [-1, 1]) for (const j of [-1, 1]) rod(root, [p.x + s * r * 0.6, y, p.z + j * r * 0.6], [p.x + s * r * 0.6, y + 0.5, p.z + j * r * 0.6], 0.12, M('navy'))
    put(root, cyl(r, r, h - 0.5, 26), M('side', 'gore', { b: 'wood', s: 14 }), p.x, y + 0.5 + (h - 0.5) / 2, p.z); for (const t of [0.25, 0.75]) put(root, ring(r + 0.02, 0.06, 30), M('navy'), p.x, y + 0.5 + (h - 0.5) * t, p.z, PI / 2); put(root, cone(r * 1.15, 0.5, 26), M('red'), p.x, p.top - 0.15, p.z)
  },

  /** A glowing advertising column. */
  treat(k, p, y) {
    const { put, root, cyl, turn, ball } = k, r = p.radius, h = p.top - y
    put(root, cyl(r * 1.05, r * 1.1, 0.4, 26), M('navy'), p.x, y + 0.2, p.z); put(root, cyl(r * 0.92, r * 0.92, h - 1.4, 26), M('pink', 'gore', { b: 'yellow', s: 6, glow: 1 }), p.x, y + (h - 1) / 2, p.z)
    for (const t of [0.12, 0.45, 0.78]) put(root, cyl(r, r, 0.22, 26), M('navy'), p.x, y + h * t, p.z); put(root, turn([[r * 1.2, 0], [r * 1.1, 0.25], [r * 0.5, 0.75], [0, 1]]), M('navy'), p.x, p.top - 1.05, p.z); put(root, ball(0.22, 14), bright('red'), p.x, p.top, p.z)
  },

  /** Air conditioners and the odd water tank. */
  hut(k, g, i, wide, deep, tall) {
    const { put, box, cyl, cone, cube } = k, w = wide - 0.15
    if (i % 3 === 1) { const r = Math.min(w, deep) / 2; for (const s of [-1, 1]) put(g, cube(0.2, 0.6, deep * 0.6), M('navy'), s * r * 0.7, 0.3, 0); put(g, cyl(r, r, tall - 1, 26), M('side', 'gore', { b: 'wood', s: 14 }), 0, 0.6 + (tall - 1) / 2, 0); put(g, cone(r * 1.15, 1, 26), M('red'), 0, tall + 0.1, 0); return }
    const h = tall + (i % 2) * 0.35, r = Math.min(0.95, w * 0.36); put(g, box(w, h, deep, 0.1), M(i % 2 ? 'teal' : 'blue'), 0, h / 2, 0); put(g, cyl(r, r, 0.12, 26), M('navy'), 0, h / 2, deep / 2 + 0.02, PI / 2); for (const a of [0, 1.05, 2.1]) put(g, cube(0.26, r * 1.8, 0.08), M('cream'), 0, h / 2, deep / 2 + 0.1, 0, 0, a)
  },

  tower(k, g) { spire(k, g, [[11, 12, 0], [8, 9, 12], [5, 7, 21], [3, 5, 28]], 8) },
  wheel,

  around(k, site, far) {
    const { put, group, root, cube, rod, ball, box, rnd } = k, up = site.floor + 6
    const end = site.beyond(38); spire(k, group(root, end.x, up - 8, end.z, 0, end.turn), [[30, 26, 0], [22, 18, 26], [14, 14, 44], [8, 9, 58]], 19)
    function tower(p, x, y, z, w, h, c, dice) {
      put(p, cube(w, h + 30, w), windows(c, x + z), x, y + h / 2 - 21, z); put(p, cube(w + 0.6, 0.8, w + 0.6), M('navy'), x, y + h - 6, z)
      if (dice > 0.55) { put(p, cube(w * 0.62, h * 0.3, w * 0.62), windows(c, z), x, y + h * 1.15 - 6, z); if (dice > 0.8) { rod(p, [x, y + h * 1.3 - 6, z], [x, y + h * 1.3 + 4, z], 0.2, M('navy')); put(p, ball(0.6, 12), bright('red'), x, y + h * 1.3 + 4.2, z) } }
      else if (dice < 0.2) put(p, cube(w + 0.4, 0.7, w + 0.4), bright(dice < 0.1 ? 'pink' : 'teal'), x, y + h - 9, z)
    }
    // Streets of towers follow the route, and never crowd it.
    const built = []; let i = 0
    for (const { at } of site.beside(8.8, 45, 160)) {
      const close = i++ % 4 < 2, w = 9 + rnd() * 8, h = (close ? 7 : 20) + rnd() * 24, { x, z } = at(close ? 30 + rnd() * 14 : 56 + rnd() * 60), c = rnd() < 0.5 ? 'wall' : 'wall2', dice = rnd()
      if (built.length >= 240 || site.room(x, z) < w * 0.75 + 12 || Math.hypot(x - end.x, z - end.z) < 24 + w || built.some(b => Math.max(Math.abs(b.x - x), Math.abs(b.z - z)) < (b.w + w) / 2 + 1)) continue
      built.push({ x, z, w }); tower(root, x, up, z, w, h, c, dice)
    }
    for (let i = 0; i < 54; i++) { const a = i / 54 * PI * 2, r = 195 + rnd() * 35; tower(far, Math.sin(a) * r, 0, -Math.cos(a) * r, 11 + rnd() * 6, 26 + rnd() * 40, i % 2 ? 'wall' : 'wall2', rnd()) }
    for (const [x, y, z, s, c] of [[-34, 27, -26, 1, 'red'], [44, 36, -76, 1.5, 'yellow']]) {
      const p = site.spot(x, z, 14), g = group(root, p.x, up + y, p.z, 0, 0.5); g.scale.setScalar(s); put(g, ball(3, 34), M(c, 'gore', { b: 'cream', s: 5 }), 0, 0, 0, 0, 0, PI / 2, 1, 2.6, 1); put(g, box(3.4, 1, 1.2, 0.3), M('navy'), 0.6, -3.3, 0)
      for (const a of [0, 1, 2, 3]) put(g, cube(2, 2.4, 0.2), M('navy'), -7, Math.cos(a * PI / 2) * 1.9, Math.sin(a * PI / 2) * 1.9, a * PI / 2)
    }
  },
}
