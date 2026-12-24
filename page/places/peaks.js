// Islands of rock among snowy mountains.
import * as T from 'three'
import { M, PI, bright, glossy, lit } from '../kit.js'
import { balloon, everyStep, hut, pine } from './shared.js'

const HUTS = ['red', 'wood', 'blue', 'red', 'wood', 'teal', 'red', 'wood', 'blue', 'red']

export default {
  id: 'peaks', name: 'Mountains', scheme: 'frost', deck: 'boards', side: 'planks', curve: 'wave',

  under(k, b, floor) {
    const { put, root, cyl, rod, facets, rnd } = k, tall = Math.max(1, b.y - 0.9 - floor + 4)
    // The rock stays inside the deck's edges, or it would look like a ledge to land on.
    const wide = Math.min(b.x1 - b.x0, b.z1 - b.z0)
    everyStep(b, 9, wide * 0.46, at => { const h = b.y - floor + 24; put(root, facets(cyl(wide * 0.38, wide * 0.6, h, 9)), M('stone'), ...at(rnd() * wide * 0.08 - wide * 0.04, b.y - 1.2 - h / 2), 0, rnd() * 3, 0) })
    everyStep(b, 6, 1.5, (at, across) => { const e = across / 2 - 0.8; for (const s of [-1, 1]) put(root, cyl(0.26, 0.3, tall, 12), M('post'), ...at(s * e, b.y - 0.9 - tall / 2)); rod(root, at(-e, b.y - 1), at(e, b.y - 5.6), 0.1, M('post')) })
  },

  /** A wall of cut snow. */
  wall(k, b, y) {
    const { put, root, cube, box } = k, w = b.x1 - b.x0, d = b.z1 - b.z0, h = b.y - y, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, sideways = w > d, count = Math.max(1, Math.round(Math.max(w, d) / 1.9)), rows = Math.max(1, Math.round(h / 0.95))
    put(root, cube(w - 0.1, h - 0.05, d - 0.1), M('wall2'), x, y + h / 2, z)
    for (let j = 0; j < rows; j++) for (let i = 0; i < count; i++) put(root, box(sideways ? w / count - 0.08 : w, h / rows - 0.06, sideways ? d : d / count - 0.08, 0.14), M('cliff'), x + (sideways ? ((i + 0.5) / count - 0.5) * w : 0), y + (j + 0.5) * h / rows + 0.02, z + (sideways ? 0 : ((i + 0.5) / count - 0.5) * d))
  },

  /** A snowdrift with a marker pole. */
  keep(k, p, y) { const { put, root, turn, rod } = k, r = p.radius, h = p.top - y; put(root, turn([[r * 1.1, 0], [r * 1.05, h * 0.5], [r, h * 0.86], [r * 0.6, h], [0, h + 0.05]]), M('cliff'), p.x, y, p.z); rod(root, [p.x, p.top, p.z], [p.x, p.top + 1.6, p.z], 0.06, M('red')) },

  /** A snowy pine in a tub. */
  treat(k, p, y) {
    const { put, root, cyl, cone } = k, r = p.radius, h = p.top - y; put(root, cyl(r * 0.8, r * 0.65, h * 0.2, 20), M('red'), p.x, y + h * 0.1, p.z)
    for (let i = 0; i < 4; i++) { const w = r * (1.12 - i * 0.22), t = h * 0.3; put(root, cone(w, t, 16), M('pine'), p.x, y + h * (0.33 + i * 0.16), p.z); put(root, cone(w * 0.62, t * 0.45, 16), M('cliff'), p.x, y + h * (0.33 + i * 0.16) + t * 0.31, p.z) }
  },

  /** A wooden cabin with snow on its roof. */
  hut(k, g, i, wide, deep, tall) {
    const c = HUTS[i % HUTS.length], { front } = hut(k, g, i, wide, deep, tall, { walls: M(c, 'planks'), gable: M(c), roof: M('cliff'), thick: 0.34, over: 0.2 })
    k.put(g, k.cube(1, 1.9, 0.12), M('navy'), 0, 0.95, front + 0.03); k.put(g, k.ball(0.2, 12), lit('lamp'), 0, 2.35, front + 0.12)
  },

  /** A giant snowman on a rock. */
  tower(k, p) {
    const { put, group, facets, cyl, ball, cone, rod, ring } = k, g = group(p, 0, 1, 0); put(g, facets(cyl(6, 8, 14, 9)), M('stone'), 0, -5, 0)
    for (const [r, y] of [[5, 6], [3.7, 13], [2.6, 18]]) put(g, ball(r, 36), glossy('cliff'), 0, y, 0); put(g, cone(0.5, 3, 16), M('beak'), 1.2, 18, 2.9, PI / 2, 0, -0.4)
    for (const s of [-1, 1]) { put(g, ball(0.34, 14), M('black'), s * 0.9 + 0.8, 19, 2.2); rod(g, [s * 3.2, 14, 0], [s * 7.6, 17, 1], 0.22, M('post')) }
    put(g, ring(2.7, 0.6, 30), M('red'), 0, 15.7, 0, PI / 2 + 0.08); put(g, cyl(3, 3, 0.4, 28), M('navy'), 0, 20.1, 0); put(g, cyl(1.9, 2, 2.8, 28), M('navy'), 0, 21.6, 0); put(g, cyl(2.04, 2.06, 0.7, 28), M('red'), 0, 20.7, 0)
  },

  /** A great hot-air balloon. */
  wheel(k, g) { balloon(k, g, 0, 26, 0, 4, 'red', 'cream') },

  around(k, site, far) {
    const { put, group, root, facets, cyl, cube, turn, rod, box, solid, rnd } = k, up = site.floor + 6
    { // The lodge past the finish.
      const at = site.beyond(34), g = group(root, at.x, site.floor + 5, at.z, 0, at.turn); put(g, facets(cyl(24, 30, 24, 9)), M('stone'), 0, -12.6, 0); put(g, solid([[-17, 0], [17, 0], [0, 24]], 20), M('red', 'planks'), 0, 0, -10)
      for (const s of [-1, 1]) put(g, cube(31.5, 1.3, 24), M('cliff'), s * 8.9, 12.2, 0, 0, 0, -s * 0.955); for (const [y, c] of [[1.5, 5], [6, 3], [10.5, 2]]) for (let i = 0; i < c; i++) put(g, cube(2.6, 3, 0.4), bright('win'), (i - (c - 1) / 2) * 4.4, y + 1.6, 10.1)
    }
    for (const [x, z, r, y, trees] of [[-26, 34, 6, -2, 4], [-38, 8, 9, 1, 6], [-24, -48, 7, -1, 5], [30, -40, 8, 0, 5], [32, 64, 8, -1, 5], [48, 0, 10, 4, 6], [-44, 66, 9, 2, 5], [-52, -34, 11, 5, 7], [24, -74, 6, -2, 4], [-22, -82, 6, 0, 4], [70, -60, 10, 2, 6], [74, 50, 9, 0, 6]]) {
      const p = site.spot(x, z, r * 1.5 + 3); put(root, facets(cyl(r, r * 1.5, 26, 9)), M('stone'), p.x, up + y - 13.4, p.z, 0, rnd() * 3, 0); put(root, turn([[r * 1.12, -0.7], [r * 1.1, 0.1], [r * 0.7, 0.8], [0, 1.1]], 20), M('cliff'), p.x, up + y, p.z)
      for (let i = 0; i < trees; i++) { const a = i * 2.4 + x, d = r * 0.62 * Math.sqrt((i + 0.4) / trees); pine(k, root, p.x + Math.cos(a) * d, up + y + 0.5, p.z + Math.sin(a) * d, 1.1 + rnd() * 1.1) }
    }
    for (const [x, z, r, h] of [[-150, -186, 70, 92], [-80, -226, 74, 118], [-10, -256, 64, 86], [66, -236, 78, 126], [150, -196, 74, 96], [-210, -76, 70, 84], [205, -66, 74, 90], [-190, 84, 70, 80], [190, 104, 74, 92], [60, 254, 80, 90], [-70, 264, 86, 100]]) {
      const a = rnd() * 3; put(far, facets(new T.ConeGeometry(r, h, 7)), M('stone'), x, h / 2 - 12, z, 0, a, 0); put(far, facets(new T.ConeGeometry(r * 0.5, h * 0.5, 7)), M('cliff'), x, h * 0.755 - 11.4, z, 0, a, 0, 1.04, 1, 1.04)
    }
    { // A cable car.
      const line = site.flank(16), top = [-1, -0.2, 0.6, 1.5].map((t, i) => { const p = line(t * (site.half + 20)), y = up + 17 + i * 5; rod(root, [p.x, up - 12, p.z], [p.x, y, p.z], 0.6, M('navy')); put(root, cube(6, 0.7, 0.9), M('navy'), p.x, y, p.z, 0, site.along); return [p.x, y, p.z] }), c = Math.cos(site.along) * 2.7, s = Math.sin(site.along) * 2.7
      for (let i = 0; i < 3; i++) for (const e of [-1, 1]) {
        const a = [top[i][0] + e * c, top[i][1], top[i][2] - e * s], b = [top[i + 1][0] + e * c, top[i + 1][1], top[i + 1][2] - e * s], t = e > 0 ? 0.35 : 0.7, m = a.map((v, j) => v + (b[j] - v) * t), turned = Math.atan2(b[0] - a[0], b[2] - a[2]); rod(root, a, b, 0.07, M('navy'))
        rod(root, m, [m[0], m[1] - 2, m[2]], 0.08, M('navy')); put(root, box(2.6, 2.6, 3.4, 0.5), M(e > 0 ? 'red' : 'yellow'), m[0], m[1] - 3.2, m[2], 0, turned); put(root, box(2.7, 0.9, 2.6, 0.1), bright('win'), m[0], m[1] - 2.9, m[2], 0, turned)
      }
    }
    for (const [x, y, z, s, a, b] of [[-46, 30, -66, 2, 'red', 'cream'], [26, 40, -106, 1.6, 'yellow', 'red'], [-70, 44, 4, 2.2, 'teal', 'cream']]) { const p = site.spot(x, z, 8); balloon(k, root, p.x, up + y, p.z, s, a, b) }
  },
}
