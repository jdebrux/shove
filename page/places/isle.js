// Islands in a warm sea. One set of shapes in three moods: sand, jungle and volcano.
import * as T from 'three'
import { M, PI, bright, glossy } from '../kit.js'
import { everyStep } from './shared.js'

// What the ground is made of, from the beach upwards: how high it starts, then its top and its cliff.
const GROUND = {
  sand: [[-9, 'deck', 'side'], [1, 'path', 'side'], [4, 'grass', 'side']],
  jungle: [[-9, 'deck', 'side'], [-0.1, 'grass', 'post'], [6.5, 'pine', 'post']],
  volcano: [[-9, 'post', 'navy'], [-0.1, 'stone', 'navy'], [6.5, 'post', 'navy']],
}

const place = (id, name, scheme) => {
  const rows = GROUND[id], row = y => rows.findLast(r => y > r[0]) ?? rows[0]
  const sized = b => [b.x1 - b.x0, b.z1 - b.z0, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]

  /** A leaf that arches out and droops. Leaves are overhead, so nobody can walk into one. */
  function leaf(k, g, y, long, wide, turned, droop, colour) {
    const n = 5, side = new T.PlaneGeometry(1, 1, n, 1), p = side.attributes.position
    for (let i = 0; i < p.count; i++) { const t = p.getX(i) + 0.5, s = p.getY(i) * 2; p.setXYZ(i, t * long, Math.sin(t * 2.2) * long * 0.2 - t * t * droop, s * wide * Math.sin(Math.min(1, t * 1.25 + 0.12) * PI * 0.92)) }
    side.computeVertexNormals(); k.put(g, side, M(colour, 'plain', { both: 1 }), 0, y, 0, 0, turned, 0)
  }
  function palm(k, x, y, z, tall, r) {
    const { put, root, group, cyl, ball, rnd } = k, g = group(root, x, y, z, 0, rnd() * 6), rings = Math.max(3, Math.round(tall / 0.9))
    for (let i = 0; i < rings; i++) put(g, cyl(r * (0.86 - i / rings * 0.3), r * (1 - i / rings * 0.3), tall / rings, 12), M(i % 2 ? 'post' : 'wood'), 0, (i + 0.5) * tall / rings, 0)
    for (let i = 0; i < 8; i++) leaf(k, g, tall - 0.1, 2.9 + (i % 3) * 0.4, 0.42, i * PI / 4 + (i % 2) * 0.2, 1.6 + (i % 2) * 0.7, i % 2 ? 'pine' : 'grass')
    for (let i = 0; i < 3; i++) put(g, ball(0.2, 12), M('side'), Math.cos(i * 2.1) * 0.3, tall - 0.3, Math.sin(i * 2.1) * 0.3)
  }

  return {
    id, name, scheme, deck: 'boards', side: 'plain', curve: 'wave',
    /** The top of a block. Every height has its own colour, so that how high something is can be seen from far off. */
    top: b => b.look === 'Path' ? M(row(b.y)[1]) : null,
    ramp: (r, kind) => M(row((r.y0 + r.y1) / 2)[1], kind, { b: id === 'volcano' ? 'yellow' : 'cream', s: (r.turned ? r.z0 + r.z1 : r.x0 + r.x1) / 2 || 1e-3 }),

    /** Rock goes down into the sea, in from the edge so that it never looks like a ledge. */
    under(k, b, floor) {
      const { put, root, cube, cyl } = k, [w, d, x, z] = sized(b), cliff = row(b.y)[2]
      if (b.look === 'Deck') { everyStep(b, 5, 1, (at, across) => { for (const s of [-1, 1]) put(root, cyl(0.2, 0.24, b.y - floor + 3, 10), M('post'), ...at(s * (across / 2 - 0.5), (b.y - 0.9 + floor - 3) / 2)) }); return }
      const h = b.y - 0.9 - (floor - 3), bands = Math.max(1, Math.round(h / 2.2))
      for (let i = 0; i < bands; i++) { const inset = 0.42 + (i % 2) * 0.22; put(root, cube(Math.max(0.5, w - inset * 2), h / bands + 0.02, Math.max(0.5, d - inset * 2)), M(i % 2 ? row(b.y)[1] : cliff), x, b.y - 0.9 - (i + 0.5) * h / bands, z) }
    },

    /** An old carved wall. */
    wall(k, b, y) {
      const { put, root, cube } = k, [w, d, x, z] = sized(b), h = b.y - y, sideways = w > d, count = Math.max(1, Math.round(Math.max(w, d) / 1.3))
      put(root, cube(w - 0.04, h, d - 0.04), M('stone'), x, y + h / 2, z)
      for (let i = 0; i < count; i++) { const t = ((i + 0.5) / count - 0.5) * Math.max(w, d), m = M(i % 2 ? 'cliff' : 'cone'); put(root, cube(sideways ? Math.max(w, d) / count - 0.1 : w, h * 0.42, sideways ? d : Math.max(w, d) / count - 0.1), m, x + (sideways ? t : 0), y + h * 0.79, z + (sideways ? 0 : t)) }
    },

    /** A boulder, or a bush with fruit on it. */
    keep(k, p, y) {
      const { put, root, turn, ball, rnd } = k, r = p.radius, h = p.top - y, bush = id !== 'volcano' && r < 1.25
      put(root, turn([[r, 0], [r * 1.02, h * 0.4], [r * 0.9, h * 0.75], [r * 0.5, h * 0.97], [0, h]], bush ? 16 : 9), M(bush ? 'pine' : id === 'volcano' ? 'post' : 'stone'), p.x, y, p.z, 0, rnd() * 6)
      if (bush) for (let i = 0; i < 7; i++) { const a = i * 2.4, t = 0.35 + (i % 4) * 0.17; put(root, ball(0.13, 10), bright(i % 2 ? 'yellow' : 'red'), p.x + Math.cos(a) * r * (1.04 - t * t * 0.45), y + h * t, p.z + Math.sin(a) * r * (1.04 - t * t * 0.45)) }
      else put(root, turn([[r * 0.62, 0], [r * 0.5, 0.12], [0, 0.2]], 9), M(id === 'volcano' ? 'red' : 'grass'), p.x, p.top - 0.16, p.z)
    },

    /** A palm, or a dead tree on a volcano. */
    treat(k, p, y) {
      const { put, root, rod, cyl, ball } = k, tall = p.top - y
      if (id !== 'volcano' || p.radius > 0.6) return palm(k, p.x, y, p.z, tall, p.radius)
      put(root, cyl(p.radius * 0.6, p.radius, tall, 9), M('navy'), p.x, y + tall / 2, p.z)
      for (let i = 0; i < 5; i++) { const a = i * 2.3, from = tall * (0.62 + i * 0.08), end = [p.x + Math.cos(a) * 1.5, y + from + 0.9, p.z + Math.sin(a) * 1.5]; rod(root, [p.x, y + from, p.z], end, 0.09, M('navy')); put(root, ball(0.24, 10), bright('cone'), ...end) }
    },

    /** A hut on stilts, with a roof of leaves. */
    hut(k, g, i, wide, deep, tall) {
      const { put, cube, cone } = k, w = wide - 0.2
      put(g, cube(w, tall, deep), M(i % 2 ? 'wood' : 'cone', 'planks'), 0, tall / 2, 0); put(g, cone(Math.hypot(w, deep) * 0.62, 1.7, 4), M(i % 2 ? 'pine' : 'grass'), 0, tall + 0.8, 0, 0, PI / 4); put(g, cube(1, 1.8, 0.1), M('navy'), 0, 0.9, deep / 2 + 0.02)
    },

    lamp(k, g) { const { put, cyl, cone, ball } = k; put(g, cyl(0.08, 0.1, 3.4, 10), M('post'), 0, 1.5, 0); put(g, cone(0.26, 0.5, 12), M('side'), 0, 3.3, 0, PI); put(g, ball(0.24, 14), bright('yellow'), 0, 3.7, 0, 0, 0, 0, 1, 1.5, 1) },

    /** A stone head, looking out to sea. */
    tower(k, g) {
      const { put, box, cube } = k; put(g, box(8, 20, 7, 1.6), M('stone'), 0, 9, 0); put(g, box(9, 2.4, 4, 0.8), M('stone'), 0, 15, 2.6); put(g, box(2.2, 6, 3, 0.8), M('stone'), 0, 11.4, 4.4); put(g, box(5, 1.2, 2, 0.4), M('post'), 0, 6, 3.4)
      for (const s of [-1, 1]) put(g, cube(1.8, 1, 0.6), M('navy'), s * 2.2, 13.2, 3.5); put(g, box(8.8, 2.4, 7.8, 0.6), M('grass'), 0, 19.6, 0)
    },
    /** An arch of rock standing in the sea. */
    wheel(k, g) { const { put, ring, turn } = k; put(g, ring(12, 3.2, 26, PI), M('stone')); put(g, turn([[4, 0], [3.4, 1], [0, 1.4]], 16), M('grass'), 0, 14.4, 0) },

    /** White water where the sea meets each height of land. A tide moves these, and hides the ones it has covered. */
    shore(k, site, tide) {
      const { put, group } = k, levels = new Map()
      for (const b of site.level.blocks) {
        if (b.look !== 'Path') continue; const y = b.y > 0.5 ? 99 : Math.round(b.y * 10) / 10, [w, d, x, z] = sized(b)
        if (!levels.has(y)) { const g = group(tide); g.userData.y = y; levels.set(y, g) }
        const g = levels.get(y), sheet = (out, up, m) => put(g, new T.PlaneGeometry(w + out * 2, d + out * 2).rotateX(-PI / 2), m, x - tide.position.x, up, z - tide.position.z)
        sheet(2.6, 0.03, M('win', 'plain', { air: 1 })); sheet(0.45, 0.06, M('foam', 'plain', { air: 1 }))
      }
      return [...levels.values()]
    },

    around(k, site, far) {
      const { put, group, root, turn, cyl, facets, rnd, cone, ball } = k, islet = (p, x, y, z, r, h, trees) => {
        put(p, facets(cyl(r * 0.92, r * 1.15, h + 8, 11)), M(rows[1][2]), x, y + (h - 8) / 2, z); put(p, turn([[r, 0], [r * 0.96, 0.5], [r * 0.6, 1.1], [0, 1.5]], 18), M(rows[1][1]), x, y + h - 0.2, z)
        for (let i = 0; i < trees; i++) { const a = i * 2.4 + x, d = r * 0.6 * Math.sqrt((i + 0.4) / trees), g = group(p, x + Math.cos(a) * d, y + h + 0.6, z + Math.sin(a) * d); g.scale.setScalar(1 + rnd() * 0.6); put(g, cyl(0.14, 0.2, 4.4, 8), M('post'), 0, 2.2, 0); for (let j = 0; j < 7; j++) leaf(k, g, 4.3, 2.6, 0.4, j * 0.9, 1.5, j % 2 ? 'pine' : 'grass') }
      }
      for (const [x, z, r, h, trees] of [[-46, 30, 6, 3, 3], [50, 44, 8, 4, 4], [-58, -30, 9, 6, 5], [62, -20, 7, 3, 3], [-40, -86, 8, 5, 4], [44, -92, 10, 7, 5]]) { const p = site.spot(x, z, r * 1.6 + 16); islet(root, p.x, site.floor, p.z, r, h, trees) }
      for (const [x, z, r, h] of [[-150, -190, 40, 14], [-60, -236, 54, 22], [130, -200, 46, 16], [215, -60, 40, 12], [-214, 40, 44, 15], [90, 240, 50, 16]]) { put(far, facets(new T.ConeGeometry(r, h, 9)), M(rows[1][1]), x, h / 2 - 7, z); put(far, facets(new T.ConeGeometry(r * 0.6, h * 1.7, 8)), M(id === 'sand' ? 'grass' : rows[2][1]), x + r * 0.1, h * 0.85 - 7, z) }
      if (id === 'volcano') {
        // The big one smokes.
        const g = group(far, 20, -8, -205); put(g, turn([[70, 0], [46, 24], [26, 52], [15, 76], [11, 80]], 22), M('post')); put(g, turn([[15.4, 75], [11.4, 80.4], [9, 78]], 22), bright('cone')); for (const a of [0.4, 2.2, 3.7, 5.2]) put(g, cone(2.6, 34, 5), bright('cone'), Math.sin(a) * 21, 60, Math.cos(a) * 21, Math.cos(a) * 0.42, 0, -Math.sin(a) * 0.42)
        for (const [x, y, r] of [[0, 92, 12], [9, 108, 16], [26, 126, 21]]) put(g, ball(r, 24), M('stone', 'plain', { air: 1 }), x, y, 0)
      }
    },
  }
}

export const sand = place('sand', 'Desert island', 'day'), jungle = place('jungle', 'Jungle', 'day'), volcano = place('volcano', 'Volcano', 'dusk')
