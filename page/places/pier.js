// A seaside pier.
import * as T from 'three'
import { M, PI, glossy } from '../kit.js'
import { everyStep, hut, wheel } from './shared.js'

const HUTS = ['red', 'blue', 'yellow', 'teal', 'pink', 'navy', 'yellow', 'red', 'teal', 'blue']

export default {
  id: 'pier', name: 'Pier', scheme: 'day', deck: 'boards', side: 'planks', curve: 'wave',

  /** What holds a deck up. */
  under(k, b, floor) {
    const { put, root, cyl, rod } = k, tall = Math.max(1, b.y - 0.9 - floor + 4)
    everyStep(b, 6, 1.5, (at, across) => { const e = across / 2 - 0.8; for (const s of [-1, 1]) put(root, cyl(0.26, 0.3, tall, 12), M('post'), ...at(s * e, b.y - 0.9 - tall / 2)); rod(root, at(-e, b.y - 1), at(e, b.y - 5.6), 0.1, M('post')) })
  },

  /** A sandcastle wall. */
  wall(k, b, y) {
    const { put, root, cube } = k, w = b.x1 - b.x0, d = b.z1 - b.z0, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2
    put(root, cube(w, b.y - y, d), M('path'), x, (y + b.y) / 2, z)
    const row = (n, f) => { for (let i = 0; i < n; i++) f((i + 0.5) / n - 0.5) }, tooth = (u, v) => put(root, cube(0.42, 0.4, 0.42), M('path'), x + u, b.y + 0.1, z + v)
    row(Math.max(2, Math.round(w)), t => { for (const s of [-1, 1]) tooth(t * w, s * (d / 2 - 0.2)) }); if (d > 3) row(Math.round(d), t => { for (const s of [-1, 1]) tooth(s * (w / 2 - 0.2), t * d) })
  },

  /** A round sandcastle with a flag. */
  keep(k, p, y) {
    const { put, root, cyl, cube, rod, sheet } = k, r = p.radius, h = p.top - y; put(root, cyl(r * 0.92, r * 1.08, h, 26), M('path'), p.x, y + h / 2, p.z)
    for (let i = 0; i < 8; i++) { const a = i * PI / 4 + 0.2; put(root, cube(0.42, 0.4, 0.42), M('path'), p.x + Math.cos(a) * r * 0.76, p.top + 0.1, p.z + Math.sin(a) * r * 0.76, 0, -a, 0) }
    rod(root, [p.x, p.top, p.z], [p.x, p.top + 1.6, p.z], 0.05, M('navy')); put(root, sheet([[0, 0], [1, -0.3], [0, -0.6]]), M('red', 'plain', { both: 1 }), p.x, p.top + 1.6, p.z)
  },

  /** A giant ice cream. */
  treat(k, p, y) {
    const { put, group, root, turn, cube } = k, s = p.radius / 0.96, g = group(root, p.x, y, p.z); g.scale.set(s, (p.top - y) / 4.98, s)
    put(g, turn([[0.5, 0], [0.62, 0.1], [1.05, 2.2], [1.25, 2.3], [1.25, 2.75], [1.1, 2.8]]), M('cone')); put(g, turn([[1.2, 2.7], [1.35, 3], [1.05, 3.35], [1.08, 3.6], [0.75, 3.95], [0.72, 4.15], [0.35, 4.5], [0.05, 4.95], [0, 4.98]]), glossy('cream')); put(g, cube(0.4, 1.9, 0.4), M('post'), 0.62, 4.3, 0.1, 0.12, 0.4, -0.35)
  },

  /** A beach hut. */
  hut(k, g, i, wide, deep, tall) {
    const c = HUTS[i % HUTS.length], { front } = hut(k, g, i, wide, deep, tall, { walls: M(c, 'stripe', { b: 'cream', s: 0.72 }), gable: M('cream'), roof: M(c), thick: 0.14, over: 0.1 })
    k.put(g, k.cube(1, 1.9, 0.12), M(c), 0, 0.95, front + 0.03); k.put(g, k.ball(0.08, 10), M('cream'), 0.32, 0.95, front + 0.12)
  },

  /** A helter-skelter. */
  tower(k, g) {
    const { put, cyl, turn, ball, n } = k
    put(g, cyl(2, 4.2, 21, 32), M('blue', 'twist', { b: 'cream', s: 1.5 }), 0, 10.5, 0); put(g, cyl(2.5, 2.5, 0.4, 28), M('navy'), 0, 21, 0); put(g, cyl(2.1, 2.1, 2, 24), M('cream'), 0, 22, 0); put(g, turn([[2.9, 0], [2.5, 0.5], [1.4, 1.2], [0.5, 2.6], [0.12, 4.2], [0, 4.3]]), M('red'), 0, 23, 0); put(g, ball(0.35, 14), M('yellow'), 0, 27.4, 0)
    const slide = Array.from({ length: 161 }, (_, i) => { const a = i / 160 * PI * 6.5, y = 20 - i / 10, r = 2 + (21 - y) / 21 * 2.2 + 0.75; return new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r) })
    put(g, new T.TubeGeometry(new T.CatmullRomCurve3(slide), n(260, 70), 0.6, n(10, 5)), M('red'))
  },
  wheel,

  around(k, site, far) {
    const { put, group, root, turn, cyl, cube, ball, rod, sheet, n, rnd } = k
    { // The pavilion past the finish.
      const at = site.beyond(36), g = group(root, at.x, site.floor + 5, at.z, 0, at.turn); put(g, cube(64, 1.4, 34), M('side'), 0, -0.6, 0)
      for (let i = -5; i <= 5; i++) put(g, cyl(0.5, 0.5, 7, 10), M('post'), i * 6, -4.5, 16)
      put(g, cube(46, 7, 18), M('cream'), 0, 3.5, 0); for (let i = -7; i <= 7; i++) { put(g, cube(1.6, 3.4, 0.3), M('blue'), i * 3, 2.7, 9.1); put(g, cyl(0.8, 0.8, 0.3, 16), M('blue'), i * 3, 4.4, 9.1, PI / 2) }
      put(g, cube(48, 0.7, 20), M('teal'), 0, 7.2, 0)
      const dome = (x, z, r, y) => { put(g, cyl(r * 0.98, r * 0.98, r * 0.7, 28), M('cream'), x, y + r * 0.35, z); put(g, turn([[r * 1.12, 0], [r * 1.16, r * 0.3], [r * 0.9, r * 0.85], [r * 0.42, r * 1.3], [r * 0.12, r * 1.75], [0.05, r * 2.3], [0, r * 2.32]]), M('teal'), x, y + r * 0.7, z); put(g, ball(r * 0.09, 12), M('yellow'), x, y + r * 3.05, z) }
      dome(0, 0, 8, 7.4); for (const s of [-1, 1]) { dome(s * 20, 5, 3.4, 7.4); dome(s * 11.5, 6, 2.2, 7.4) }
    }
    function cliffs(x0, x1, z, h, d) {
      const top = Array.from({ length: 15 }, (_, i) => new T.Vector2(x0 + (x1 - x0) * i / 14, h * (0.72 + 0.28 * Math.cos(i / 14 * 13 + x0)) * Math.min(1, Math.sin(i / 14 * PI) * 2.6) - 5 * (i % 14 === 0))), curve = new T.SplineCurve(top).getPoints(n(90, 26))
      const face = up => { const s = new T.Shape(); s.moveTo(x0, -8); curve.forEach(p => s.lineTo(p.x, p.y + up)); s.lineTo(x1, -8); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }) }
      put(far, face(0), M('cliff'), 0, 0, z); put(far, face(3.2), M('grass'), 0, 0, z - d * 0.5)
    }
    cliffs(-230, -34, -191, 34, 14); cliffs(70, 230, -216, 26, 14); cliffs(-260, -150, 104, 30, 14); cliffs(90, 240, 150, 28, 14)
    for (const [x, z, s, c] of [[-46, -76, 1.5, 'red'], [-64, -48, 1.1, 'yellow'], [88, -106, 1.7, 'cream'], [30, -26, 1, 'red'], [-40, 84, 1.2, 'teal'], [60, 60, 1.4, 'yellow']]) {
      const at = site.spot(x, z, 12), g = group(root, at.x, site.floor, at.z, 0, rnd() * 0.8 - 0.4); g.scale.setScalar(s)
      put(g, turn([[0, -0.4], [0.8, 0], [1.1, 1]], 16), M('navy'), 0, 0, 0, 0, 0, 0, 2.6, 1, 0.9); rod(g, [0, 1, 0], [0, 9, 0], 0.09, M('post')); for (const [w, h, m] of [[3.6, 7, c], [-2.4, 5.6, 'cream']]) put(g, sheet([[0, 0], [w, 0], [0, h]]), M(m, 'plain', { both: 1 }), w > 0 ? 0.15 : -0.15, 1.5, 0)
    }
  },
}
