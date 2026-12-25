// A space station. There is no sea: whoever falls drifts off among the planets.
import * as T from 'three'
import { M, PI, bright, glossy, lit } from '../kit.js'

const PODS = ['red', 'yellow', 'teal', 'blue', 'pink']

/** A round window with a rim, facing +z. */
const porthole = (k, g, r, x, y, z) => { k.put(g, k.cyl(r * 1.3, r * 1.3, 0.16, 22), M('navy'), x, y, z, PI / 2); k.put(g, k.cyl(r, r, 0.2, 22), bright('win'), x, y, z + 0.02, PI / 2) }

/** A shuttle that points along -z, about 16 m long. */
function shuttle(k, p, x, y, z, turn, size, c) {
  const { put, group, turn: lathe, cube, solid, cyl } = k, g = group(p, x, y, z, 0, turn); g.scale.setScalar(size)
  put(g, lathe([[1.5, 0], [2.1, 1], [2.3, 5], [2.2, 10], [1.3, 13.6], [0, 15.2]]), M('cream'), 0, 0, 7, -PI / 2); put(g, lathe([[2.36, 0], [2.4, 1], [2.36, 2]], 32), M(c), 0, 0, 2.6, -PI / 2); put(g, lathe([[2.27, 0], [1.36, 3.7], [0, 5.3]]), M(c), 0, 0, -2.95, -PI / 2)
  for (const s of [-1, 1]) { const wing = solid([[0, 0], [5.4, 0], [5.4, 1.6], [0, 6.6]], 0.4); put(g, wing, M(c), s * 1.6, -0.5, 6.6, -PI / 2, 0, 0, s, 1, 1); put(g, cyl(0.7, 0.9, 1.6, 20), M('navy'), s * 1, 0, 7.6, PI / 2); put(g, cyl(0.6, 0.6, 0.1, 20), lit('yellow'), s * 1, 0, 8.45, PI / 2) }
  put(g, solid([[0, 0], [4.4, 0], [4.4, 3.4], [3.2, 3.4]], 0.4), M(c), 0.2, 1.8, 6.4, 0, -PI / 2 + PI); for (const t of [-1, 0, 1]) put(g, cube(0.5, 0.9, 1), bright('win'), 0, 2.05, t * 1.5 + 0.5, 0.05)
}

/** A truss with solar panels on both sides, `long` metres tall. */
function sails(k, g, long, c) {
  const { put, cube, rod } = k; rod(g, [0, -8, 0], [0, long, 0], 0.4, M('cream'))
  for (let y = 4; y < long - 2; y += 6.4) for (const s of [-1, 1]) { put(g, cube(9, 5.4, 0.3), M(c), s * 6.2, y, 0); for (const [w, h, x, v] of [[9.3, 0.25, 0, 2.7], [9.3, 0.25, 0, -2.7], [9, 0.14, 0, 0.9], [9, 0.14, 0, -0.9], [0.14, 5.4, 1.5, 0], [0.14, 5.4, -1.5, 0]]) put(g, cube(w, h, 0.42), M('cream'), s * 6.2 + x, y + v, 0) }
}

export default {
  id: 'station', name: 'Space station', scheme: 'orbit', deck: 'hull', trim: 'foam', path: M('wall2', 'solar', { b: 'cream' }), side: 'plain', curve: 'slash', space: true, fall: { word: 'Adrift!', sound: 'drift' },

  /** Each deck lies on a round module with ribs and lit windows. */
  under(k, b) {
    const { put, root, cyl, ball, cube } = k, w = b.x1 - b.x0, d = b.z1 - b.z0, sideways = w > d, long = sideways ? w : d, across = sideways ? d : w, r = Math.min(3.4, across * 0.36), x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, y = b.y - 0.7 - r, half = long / 2 - r * 0.7, at = (t, out, up = 0) => sideways ? [x + t, y + up, z + out] : [x + out, y + up, z + t], lie = sideways ? [0, 0, PI / 2] : [PI / 2, 0, 0], c = M(b.look === 'Path' ? 'teal' : 'post')
    put(root, cyl(r, r, half * 2, 30), M('cliff'), ...at(0, 0), ...lie); for (const s of [-1, 1]) put(root, ball(r, 30), c, ...at(s * half, 0), 0, 0, 0, sideways ? 0.6 : 1, 1, sideways ? 1 : 0.6)
    const ribs = Math.max(1, Math.round(half / 3.5)); for (let i = 0; i <= ribs; i++) put(root, cyl(r + 0.22, r + 0.22, 0.6, 30), c, ...at((i / ribs - 0.5) * half * 2, 0), ...lie)
    if (r > 1.8) for (let i = 0; i < ribs; i++) for (const s of [-1, 1]) for (const o of [-0.9, 0.9]) put(root, cube(sideways ? 0.9 : 0.3, 0.9, sideways ? 0.3 : 0.9), bright('win'), ...at(((i + 0.5) / ribs - 0.5) * half * 2 + o, s * (r - 0.05)))
  },

  /** A stack of cargo cases. */
  wall(k, b, y) {
    const { put, root, cube, box } = k, w = b.x1 - b.x0, d = b.z1 - b.z0, h = b.y - y, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, sideways = w > d, count = Math.max(1, Math.round(Math.max(w, d) / 2.2)), rows = Math.max(1, Math.round(h / 1.5))
    put(root, cube(w - 0.12, h, d - 0.12), M('navy'), x, y + h / 2, z)
    for (let j = 0; j < rows; j++) for (let i = 0; i < count; i++) put(root, box(sideways ? w / count - 0.1 : w, h / rows - 0.1, sideways ? d : d / count - 0.1, 0.12), M(PODS[(i + j * 2) % 5]), x + (sideways ? ((i + 0.5) / count - 0.5) * w : 0), y + (j + 0.5) * h / rows, z + (sideways ? 0 : ((i + 0.5) / count - 0.5) * d))
  },

  /** A fuel tank. */
  keep(k, p, y) {
    const { put, root, cyl, turn, ring } = k, r = p.radius, h = p.top - y
    put(root, cyl(r, r, h - r * 0.5, 30), glossy('cream'), p.x, y + (h - r * 0.5) / 2, p.z); put(root, turn([[r, 0], [r * 0.82, r * 0.32], [0, r * 0.5]]), glossy('red'), p.x, p.top - r * 0.5, p.z)
    for (const t of [0.16, 0.74]) put(root, cyl(r + 0.03, r + 0.03, h * 0.12, 30), M('red'), p.x, y + h * t, p.z); put(root, ring(r + 0.02, 0.09, 30), M('navy'), p.x, y + 0.09, p.z, PI / 2)
  },

  /** A glowing beacon. */
  treat(k, p, y) {
    const { put, root, cyl, ball, ring } = k, r = p.radius, h = p.top - y
    put(root, cyl(r, r, 0.7, 28), M('navy'), p.x, y + 0.35, p.z); put(root, cyl(r * 0.9, r * 0.9, h - 1.6, 28), lit('teal'), p.x, y + h / 2, p.z); put(root, cyl(r, r, 0.7, 28), M('navy'), p.x, p.top - 0.75, p.z); put(root, ball(r * 0.7, 24), lit('yellow'), p.x, p.top - 0.5, p.z)
    for (const t of [0.3, 0.5, 0.7]) put(root, ring(r * 0.94, 0.09, 30), M('cream'), p.x, y + h * t, p.z, PI / 2)
  },

  /** A sleeping pod. */
  hut(k, g, i, wide, deep, tall) {
    const { put, box, cube } = k, w = wide - 0.16, c = PODS[i % 5], h = tall + (i * 7 % 3) * 0.2
    put(g, box(w, h, deep, 0.5), M('cream'), 0, h / 2, 0); put(g, box(w + 0.05, h * 0.3, deep + 0.05, 0.2), M(c), 0, h * 0.2, 0); put(g, cube(w * 0.6, 0.3, 0.5), M('navy'), 0, h - 0.1, 0); porthole(k, g, Math.min(0.62, w * 0.24), 0, h * 0.64, deep / 2 + 0.02)
  },

  lamp(k, g) { const { put, cyl, ball, rod } = k; put(g, k.cube(0.8, 0.4, 0.8), M('navy'), 0, -0.21, 0); rod(g, [0, 0, 0], [0, 4.6, 0], 0.09, M('cream')); put(g, cyl(0.42, 0.2, 0.3, 20), M('navy'), 0, 4.6, 0); put(g, ball(0.42, 20), lit('lamp'), 0, 5, 0) },

  /** A little drone that holds its ring up. */
  hook(k, g) {
    const { put, ball, cube, rod, ring } = k; rod(g, [0, 0.42, 0], [0, 1.6, 0], 0.05, M('navy')); put(g, ball(0.85, 26), glossy('cream'), 0, 2.35, 0); put(g, ring(0.86, 0.1, 30), M('teal'), 0, 2.35, 0, PI / 2); put(g, ball(0.42, 20), lit('teal'), 0, 2.35, 0.55)
    for (const s of [-1, 1]) { rod(g, [s * 0.8, 2.35, 0], [s * 1.5, 2.35, 0], 0.07, M('navy')); put(g, cube(1.9, 0.08, 1.2), M('blue'), s * 2.4, 2.35, 0, 0.35); put(g, cube(0.08, 0.12, 1.24), M('cream'), s * 2.4, 2.35, 0, 0.35) }
    rod(g, [0, 3.1, 0], [0, 3.9, 0], 0.04, M('navy')); put(g, ball(0.13, 12), lit('red'), 0, 3.95, 0)
  },

  /** A rocket, ready to go. */
  tower(k, p) {
    const { put, group, turn, cyl, ball, ring, solid, rod } = k, g = group(p, 0, 2, 0)
    put(g, turn([[2.6, 0], [3.7, 3], [4.4, 9], [4.1, 16], [2.6, 23], [0, 28]], 40), M('cream')); put(g, turn([[3.07, 0], [1.9, 3.4], [0, 6.4]], 40), M('red'), 0, 21.7, 0); for (const y of [6.4, 7.6]) put(g, ring(4.26 + (y - 6) * 0.03, 0.28, 44), M('teal'), 0, y, 0, PI / 2)
    for (let i = 0; i < 4; i++) { const f = group(g, 0, 0, 0, 0, i * PI / 2 + PI / 4); put(f, solid([[3, 7], [7.4, 1], [7.4, -3.4], [3, 0.6]], 0.7), M('red'), 0, 0, -0.35); const w = group(g, 0, 0, 0, 0, i * PI / 2); porthole(k, w, 1.15, 0, 14.4, 4.24); porthole(k, w, 0.75, 0, 18.4, 3.75) }
    put(g, turn([[1.6, 1], [2.2, -1], [2.6, -2.2], [2.2, -2.2], [0, -1]], 30), M('navy')); put(g, cyl(1.9, 0.3, 5, 24), lit('yellow'), 0, -4.4, 0); put(g, cyl(1.1, 0.1, 3.4, 20), lit('cream'), 0, -3.6, 0); rod(g, [0, 28, 0], [0, 31, 0], 0.12, M('navy')); put(g, ball(0.4, 14), lit('red'), 0, 31, 0)
  },

  /** A great wheel that people live in. */
  wheel(k, p) {
    const { put, group, ring, cyl, ball, rod, cube } = k, g = group(p, 0, 15, 0, 0.32), R = 18
    put(g, ring(R, 2.1, 72), M('cream')); put(g, ring(R + 1.9, 0.5, 72), M('red')); put(g, ring(R - 1.95, 0.34, 72), M('teal')); put(g, ball(4, 36), M('cream')); put(g, cyl(4.15, 4.15, 1, 36), M('red'), 0, 0, 0, PI / 2); put(g, cyl(1.4, 1.4, 11, 26), M('navy'), 0, 0, 0, PI / 2); for (const s of [-1, 1]) put(g, ball(1.5, 22), lit('yellow'), 0, 0, s * 5.6)
    for (let i = 0; i < 6; i++) { const a = i * PI / 3 + 0.3; rod(g, [Math.cos(a) * 3.6, Math.sin(a) * 3.6, 0], [Math.cos(a) * (R - 1.8), Math.sin(a) * (R - 1.8), 0], 0.7, M('post')) }
    for (let i = 0; i < 36; i++) { const a = i * PI / 18; for (const s of [-1, 1]) put(g, cube(1.5, 0.9, 0.2), bright('win'), Math.cos(a) * R, Math.sin(a) * R, s * 2.05, 0, 0, a + PI / 2) }
  },

  around(k, site, far) {
    const { put, group, root, ball, cyl, cube, turn, ring, rod, facets, rnd, n } = k, up = site.floor + 6
    { // The core, past the finish: a round hall with a tall mast, seen from all the way round.
      const at = site.beyond(36), g = group(root, at.x, up + 10, at.z, 0, at.turn)
      put(g, ball(15, 56), M('cream')); put(g, cyl(15.5, 15.5, 2.4, 56), M('red'), 0, 0, 0); for (const y of [5, -5]) for (let i = 0; i < 24; i++) { const a = i * PI / 12, r = 14.2; put(g, cube(2.2, 1.8, 0.7), bright('win'), Math.sin(a) * r, y, Math.cos(a) * r, 0, a) }
      put(g, ring(25, 1.5, 84), M('teal'), 0, 0, 0, PI / 2 + 0.16); put(g, ring(25, 0.6, 84), bright('yellow'), 0, 1.45, 0, PI / 2 + 0.16); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.5; rod(g, [Math.cos(a) * 14, -Math.sin(a) * 2.2, Math.sin(a) * 14], [Math.cos(a) * 24.6, -Math.sin(a) * 3.9, Math.sin(a) * 24.6], 0.6, M('post')) }
      put(g, turn([[6, 0], [4, 3], [2.4, 8], [1.7, 24], [0.9, 38], [0, 50]], 30), M('yellow'), 0, 13.6, 0); for (const [y, r] of [[24, 5.4], [34, 3.8], [43, 2.5]]) { put(g, cyl(r, r * 0.7, 1.1, 34), M('cream'), 0, y, 0); put(g, ring(r, 0.34, 34), lit('teal'), 0, y + 0.4, 0, PI / 2) } put(g, ball(1.5, 24), lit('red'), 0, 64, 0)
    }
    // Ships docked round the course, and solar sails along one side.
    for (const [x, z, y, s, c, t] of [[-34, 40, -1, 1.2, 'red', 0.5], [34, 16, 2, 1.5, 'yellow', -0.7], [-40, -26, 4, 1.7, 'teal', 2.5], [40, -52, -2, 1.3, 'blue', 0.3], [-30, -84, 3, 1.4, 'pink', -1], [58, 58, 5, 1.8, 'red', 2]]) { const p = site.spot(x, z, 15); shuttle(k, root, p.x, up + y, p.z, t + site.along, s, c) }
    { const line = site.flank(17); for (let i = 0; i < 5; i++) { const p = line((i / 4 - 0.5) * 1.7 * site.half); sails(k, group(root, p.x, up - 4, p.z, 0, site.along + 0.5), 28, i % 2 ? 'wall2' : 'blue') } }
    // Rocks that drift underneath, so that anyone can see how far down it goes.
    const rock = (g, r, x, y, z) => put(g, facets(new T.IcosahedronGeometry(r, 1)), M('stone'), x, y, z, rnd() * 3, rnd() * 3, 0, 1, 0.7 + rnd() * 0.3, 0.8 + rnd() * 0.4)
    let i = 0; for (const { at } of site.beside(17, 30, 60)) { if (i++ > 130) break; const p = at(rnd() * 46 - 10); rock(root, 0.8 + rnd() * 2.2, p.x, site.floor - 7 - rnd() * 30, p.z) }
    // Planets, and a ring that goes right round everything.
    const rings = (g, r, colours) => colours.forEach((c, i) => put(g, new T.RingGeometry(r * (1.34 + i * 0.22), r * (1.52 + i * 0.22), n(110, 40)), M(c, 'plain', { both: 1 }), 0, 0, 0, PI / 2))
    const planet = (x, y, z, r, a, b, s, tilt, bands) => { const g = group(far, x, y, z, tilt, 0, tilt * 0.8); put(g, ball(r, 80), M(a, 'bands', { b, s })); if (bands) rings(g, r, bands) }
    planet(-96, 74, -214, 44, 'cone', 'yellow', 5, 0.42, ['cream', 'pink', 'yellow']); planet(150, 46, -190, 20, 'teal', 'grass', 3, 0.3); planet(214, 96, -40, 13, 'pink', 'cream', 4, 0.2); planet(-216, 30, 30, 26, 'pink', 'red', 4, -0.4, ['cream', 'teal']); planet(80, 60, 226, 30, 'blue', 'teal', 3, 0.5); planet(-90, 90, 210, 15, 'yellow', 'cone', 3, 0.1)
    planet(-150, -190, -90, 120, 'blue', 'teal', 4, 0.6)
    const great = group(far, 0, 14, 0, 0.17, 0.5); put(great, ring(196, 1.6, 200), M('cream'), 0, 0, 0, PI / 2)
    for (let i = 0; i < 60; i++) { const a = i * PI / 30, g = group(great, Math.cos(a) * 196, 0, -Math.sin(a) * 196, 0, a); put(g, cube(7, 5.4, i % 5 ? 8 : 13), M(i % 5 ? 'cliff' : PODS[i / 5 % 5], 'windows', { b: 'win', s: i })); if (i % 5 === 0) { rod(g, [0, 2, 0], [0, 13, 0], 0.4, M('cream')); put(g, ball(1.1, 14), lit('red'), 0, 13, 0) } }
  },
}
