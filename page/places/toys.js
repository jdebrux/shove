// A toy factory. Everyone is toy-sized, and whoever falls lands in a ball pit.
import { M, PI, bright, glossy, lit } from '../kit.js'

const PAINT = ['red', 'blue', 'yellow', 'teal', 'pink']
/** A painted wooden block with a shape on every face. */
const brick = i => M(PAINT[i % 5], 'block', { b: 'cream', s: 1 + i % 4 })

/** A robot about 6 m tall that faces +z. `built` runs from 1, only legs, to 4, finished. */
function robot(k, g, c, trim, built = 4, arms = 0) {
  const { put, box, cube, cyl, ball, rod, group } = k
  for (const s of [-1, 1]) { put(g, box(1, 0.6, 1.5, 0.2), M('navy'), s * 0.72, 0.3, 0.15); put(g, cyl(0.3, 0.3, 1, 16), M('cream'), s * 0.72, 1, 0) }
  if (built > 1) { put(g, box(2.7, 2.2, 1.8, 0.3), M(c), 0, 2.5, 0); put(g, box(1.7, 1.1, 0.2, 0.1), M('cream'), 0, 2.65, 0.88); [-0.5, 0, 0.5].forEach((x, i) => put(g, ball(0.17, 14), lit(PAINT[(i + 1) % 5]), x, 2.8, 1)); put(g, cube(1.2, 0.14, 0.1), M('navy'), 0, 2.35, 0.97) }
  if (built > 2) for (const s of [-1, 1]) { const a = group(g, s * 1.42, 3.2, 0, 0, 0, s * (0.24 + arms)); put(a, ball(0.42, 18), M('navy')); put(a, cyl(0.26, 0.26, 1.7, 16), M('cream'), 0, -0.9, 0); put(a, box(0.7, 0.8, 0.8, 0.2), M(trim), 0, -1.95, 0) }
  if (built > 3) {
    put(g, cyl(0.4, 0.4, 0.4, 18), M('navy'), 0, 3.75, 0); put(g, box(2.2, 1.6, 1.7, 0.36), M(c), 0, 4.7, 0); put(g, box(1.8, 0.86, 0.2, 0.1), M('navy'), 0, 4.8, 0.83); rod(g, [0, 5.4, 0], [0, 6.1, 0], 0.07, M('navy')); put(g, ball(0.24, 16), lit('yellow'), 0, 6.2, 0)
    for (const s of [-1, 1]) { put(g, ball(0.26, 18), lit('win'), s * 0.46, 4.82, 0.86, 0, 0, 0, 1, 1, 0.5); put(g, cyl(0.42, 0.42, 0.3, 20), M(trim), s * 1.2, 4.7, 0, 0, 0, PI / 2) } put(g, cube(0.8, 0.12, 0.1), M('cream'), 0, 4.17, 0.85)
  }
}

/** Wooden rings on a peg, `size` metres across at the bottom. */
function rings(k, g, size, count) {
  const { put, ring, cyl, ball } = k, t = size * 0.13; put(g, cyl(size * 0.5, size * 0.54, t, 40), M('cream'), 0, t / 2, 0); put(g, cyl(t * 0.6, t * 0.6, t * 2 * count + t, 18), M('cream'), 0, t * count + t, 0)
  for (let i = 0; i < count; i++) put(g, ring(size * (0.38 - i * 0.24 / count), t, 44), glossy(PAINT[i % 5]), 0, t * (2 + i * 1.86), 0, PI / 2); put(g, ball(t * 1.25, 26), glossy('red'), 0, t * (2.4 + count * 1.86), 0)
}

function crayon(k, g, r, tall, c) {
  const { put, cyl } = k; put(g, cyl(r, r, tall, 26), M(c), 0, tall / 2, 0); put(g, cyl(r * 1.02, r * 1.02, tall * 0.56, 26), M('cream'), 0, tall * 0.45, 0); for (const t of [0.24, 0.66]) put(g, cyl(r * 1.04, r * 1.04, tall * 0.035, 26), M('navy'), 0, tall * t, 0)
  put(g, cyl(r * 0.86, r * 0.94, r * 0.5, 26), M(c), 0, tall + r * 0.25, 0); put(g, cyl(r * 0.24, r * 0.7, r * 1.7, 26), M(c), 0, tall + r * 1.3, 0)
}

function duck(k, g) {
  const { put, ball, cone, turn } = k; put(g, turn([[0, -2.4], [3.4, -1.7], [4.6, 0], [3.6, 1.5], [0, 1.9]], 40), glossy('yellow'), 0, 1.6, 0, 0, 0, 0, 1, 1, 1.3); put(g, cone(1.7, 3.4, 24), glossy('yellow'), 0, 3.4, -5, -0.75)
  put(g, ball(2.6, 36), glossy('yellow'), 0, 5.6, 2.8); put(g, ball(1, 24), M('beak'), 0, 5.3, 5.4, 0.1, 0, 0, 1.35, 0.42, 1.1); for (const s of [-1, 1]) { put(g, ball(0.42, 18), M('black'), s * 1.25, 6.3, 4.9); put(g, ball(0.15, 10), bright('cream'), s * 1.15, 6.5, 5.25); put(g, ball(2.2, 26), glossy('yellow'), s * 3.5, 2.3, -0.8, 0, 0, s * -0.2, 0.42, 0.8, 1.35) }
}

/** A bear that sits facing +z, about 20 m tall. */
function bear(k, g) {
  const { put, ball, ring } = k, fur = M('walrus'), pale = M('walrus2')
  put(g, ball(6.4, 44), fur, 0, 5.4, 0, 0, 0, 0, 1, 1.06, 0.9); put(g, ball(4.4, 36), pale, 0, 5, 2.5, 0, 0, 0, 1, 1.05, 0.82); put(g, ball(4.9, 44), fur, 0, 14, 0.6, 0, 0, 0, 1.08, 0.96, 0.96); put(g, ball(2.2, 30), pale, 0, 12.9, 4.5, 0, 0, 0, 1.15, 0.85, 0.8); put(g, ball(0.8, 20), M('black'), 0, 13.8, 6.1, 0, 0, 0, 1.2, 0.8, 0.7)
  for (const s of [-1, 1]) {
    put(g, ball(1.9, 28), fur, s * 4, 17.8, 0.4, 0, 0, 0, 1, 1, 0.6); put(g, ball(1.15, 24), pale, s * 4, 17.8, 1.2, 0, 0, 0, 1, 1, 0.5); put(g, ball(0.55, 18), M('black'), s * 1.9, 15, 4.9); put(g, ball(0.2, 10), bright('cream'), s * 1.75, 15.25, 5.4)
    put(g, ball(2.1, 28), fur, s * 6.2, 7.2, 2.2, 0.5, 0, s * 0.5, 0.95, 1.9, 0.95); put(g, ball(2.5, 30), fur, s * 4, 2, 5.6, 0, s * 0.3, 0, 1, 1, 1.7); put(g, ball(1.6, 26), pale, s * 5.1, 2.3, 9.3, 0, s * 0.3, 0, 1, 1, 0.4)
    put(g, ball(1.5, 24), M('red'), s * 1.9, 9.5, 5, 0, 0, s * 0.3, 1.25, 0.8, 0.55)
  }
  put(g, ball(0.8, 20), M('yellow'), 0, 9.5, 5.4); put(g, ring(3.9, 0.5, 40), M('red'), 0, 9.6, 0.9, PI / 2)
}

/** An engine or a wagon that runs along +z. Its wheels stand on y 0. */
function carriage(k, g, i) {
  const { put, box, cyl, ball, cube, ring } = k; put(g, cube(4, 0.8, 8.4), M('navy'), 0, 1.7, 0); for (const s of [-1, 1]) for (const z of [-2.6, 0, 2.6]) { put(g, cyl(1.1, 1.1, 0.5, 26), M('red'), s * 1.9, 1.1, z, 0, 0, PI / 2); put(g, cyl(0.45, 0.45, 0.56, 18), M('yellow'), s * 1.92, 1.1, z, 0, 0, PI / 2) }
  if (i) { put(g, box(4.2, 2.6, 7.8, 0.3), M(PAINT[i % 5]), 0, 3.3, 0); put(g, cube(4.3, 0.5, 7.9), M('cream'), 0, 4.3, 0); for (const [x, y, z, r] of [[0, 5.6, -2, 0.2], [0.2, 5.6, 1.4, -0.3], [0, 7.8, -0.4, 0.6]]) put(g, cube(2.3, 2.3, 2.3), brick(i * 3 + Math.round(y + z)), x, y, z, 0, r); return }
  put(g, cyl(1.8, 1.8, 5, 34), glossy('blue'), 0, 3.8, 1.6, PI / 2); for (const z of [0, 2]) put(g, cyl(1.86, 1.86, 0.4, 34), M('yellow'), 0, 3.8, z, PI / 2); put(g, cyl(1.5, 1.5, 0.3, 30), M('cream'), 0, 3.8, 4.1, PI / 2); put(g, box(4, 5, 3, 0.3), M('red'), 0, 4.6, -2.6); put(g, box(4.8, 0.6, 3.8, 0.25), M('yellow'), 0, 7.3, -2.6)
  for (const s of [-1, 1]) { put(g, cube(0.1, 1.6, 1.6), bright('win'), s * 2.02, 5.4, -2.6); put(g, ball(0.32, 16), M('black'), s * 0.6, 4.2, 4.25) } put(g, ring(0.7, 0.1, 24, PI), M('black'), 0, 3.6, 4.3, 0, 0, PI); put(g, cyl(0.95, 0.55, 2, 24), M('navy'), 0, 6.3, 2.8); put(g, ball(0.6, 20), M('yellow'), 0, 5.6, 0.6)
}

export default {
  id: 'toys', name: 'Toy factory', scheme: 'playroom', deck: 'mat', trim: 'wood', path: M('path', 'studs'), side: 'tiles', curve: 'slash', sea: M('blue', 'balls', { b: 'yellow' }), fall: { word: 'Plop!', sound: 'plop' },

  /** Every deck stands on stacks of blocks. */
  under(k, b, floor) {
    const { put, root, cube, rnd } = k, w = b.x1 - b.x0, d = b.z1 - b.z0, sideways = w > d, long = sideways ? w : d, across = sideways ? d : w, size = Math.min(2.6, across * 0.42), count = Math.max(1, Math.round(long / 9)), top = b.y - 0.5, rows = Math.ceil((top - floor) / size)
    for (let i = 0; i < count; i++) for (const s of across > 7 ? [-1, 1] : [0]) for (let j = 0; j < rows; j++) {
      const t = ((i + 0.5) / count - 0.5) * (long - 0.6), o = s * (across / 2 - size * 0.62); put(root, cube(size, size, size), brick(i * 2 + j * 3 + (s > 0 ? 1 : 0)), (b.x0 + b.x1) / 2 + (sideways ? t : o), top - (j + 0.5) * size, (b.z0 + b.z1) / 2 + (sideways ? o : t), 0, j ? (rnd() - 0.5) * 0.3 : 0)
    }
  },

  /** A row of blocks. */
  wall(k, b, y) {
    const { put, root, cube } = k, w = b.x1 - b.x0, d = b.z1 - b.z0, h = b.y - y, sideways = w > d, count = Math.max(1, Math.round(Math.max(w, d) / Math.max(1.6, h > 2.4 ? h / 2 : h))), rows = h > 2.4 ? 2 : 1, x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2
    for (let j = 0; j < rows; j++) for (let i = 0; i < count; i++) { const t = (i + 0.5) / count - 0.5; put(root, cube(sideways ? w / count - 0.05 : w, h / rows - 0.03, sideways ? d : d / count - 0.05), brick(i * 3 + j * 2), x + (sideways ? t * w : 0), y + (j + 0.5) * h / rows, z + (sideways ? 0 : t * d)) }
  },

  /** A crayon with a worn tip. */
  keep(k, p, y) {
    const { put, root, cyl } = k, r = p.radius, h = p.top - y, body = h - r * 0.6; put(root, cyl(r, r, body, 30), M('red'), p.x, y + body / 2, p.z); put(root, cyl(r * 0.5, r * 0.92, r * 0.6, 30), M('red'), p.x, p.top - r * 0.3, p.z)
    put(root, cyl(r + 0.03, r + 0.03, body * 0.6, 30), M('cream'), p.x, y + body * 0.46, p.z); for (const t of [0.2, 0.72]) put(root, cyl(r + 0.05, r + 0.05, body * 0.05, 30), M('navy'), p.x, y + body * t, p.z)
  },

  /** A stack of drums. */
  treat(k, p, y) {
    const { put, root, cyl, ball } = k, r = p.radius, h = p.top - y - r * 0.4, count = Math.max(2, Math.round(h / (r * 1.3))), tall = h / count
    for (let i = 0; i < count; i++) { put(root, cyl(r, r, tall, 30), M(PAINT[i % 5]), p.x, y + (i + 0.5) * tall, p.z); for (const s of [0.06, 0.94]) put(root, cyl(r + 0.04, r + 0.04, tall * 0.12, 30), M('cream'), p.x, y + (i + s) * tall, p.z) } put(root, ball(r * 0.6, 24), glossy('yellow'), p.x, p.top - r * 0.55, p.z)
  },

  /** A robot in its box. The front is open, but only a little way in, because the whole box is solid. */
  hut(k, g, i, wide, deep, tall) {
    const { put, cube, solid, group } = k, w = wide - 0.16, c = M(PAINT[i % 5]), low = tall * 0.14, high = tall * 0.2, back = deep - 0.4, front = deep / 2 - 0.2, size = Math.min((tall - low - high) / 6.6, w * 0.2), r = group(g, 0, low, front - 0.02)
    put(g, cube(w, tall, back), M('cream', 'stripe', { b: 'win', s: 0.35 }), 0, tall / 2, -0.2); put(g, cube(w, low, 0.4), c, 0, low / 2, front); put(g, cube(w, high, 0.4), c, 0, tall - high / 2, front); for (const s of [-1, 1]) put(g, cube(w * 0.13, tall, 0.4), c, s * w * 0.435, tall / 2, front)
    put(g, cube(w * 0.5, high * 0.4, 0.06), M('cream'), 0, tall - high / 2, deep / 2); put(g, solid([[-w * 0.3, 0], [w * 0.3, 0], [w * 0.22, 0.6], [-w * 0.22, 0.6]], 0.12), c, 0, tall, -0.06); r.scale.set(size, size, 0.19); robot(k, r, PAINT[(i + 1) % 5], PAINT[(i + 3) % 5])
  },

  /** A lollipop. */
  lamp(k, g) { const { put, cyl, rod, ring, cube } = k; put(g, cube(0.8, 0.4, 0.8), M('navy'), 0, -0.21, 0); rod(g, [0, 0, 0], [0, 4.2, 0], 0.09, M('cream')); put(g, cyl(0.8, 0.8, 0.26, 28), lit('lamp'), 0, 4.8, 0, PI / 2); put(g, ring(0.8, 0.14, 28), M('teal'), 0, 4.8, 0); put(g, ring(0.42, 0.07, 24), M('teal'), 0, 4.8, 0, 0, 0, 0, 1, 1, 2.6) },

  /** A bunch of balloons that holds its ring up. */
  hook(k, g) {
    const { put, turn, rod, cone } = k; for (const [x, y, z, c] of [[-1.05, 3.2, 0.2, 'red'], [1.05, 3.3, 0.1, 'blue'], [0, 4.5, -0.3, 'yellow']]) { rod(g, [0, 0.42, 0], [x, y - 1, z], 0.035, M('navy')); put(g, turn([[0, -1.25], [0.7, -0.6], [1, 0.25], [0.7, 0.95], [0, 1.2]], 28), glossy(c), x, y, z); put(g, cone(0.17, 0.26, 12), M(c), x, y - 1.26, z) }
  },

  /** Rings on a peg, as tall as a house. */
  tower(k, p) { rings(k, k.group(p, 0, -1, 0), 15, 6) },

  /** A great clockwork wheel with its key. */
  wheel(k, p) {
    const { put, group, cyl, cube, ring, rod, box } = k, g = group(p, 0, 15, 0), R = 16; put(g, ring(R - 1.6, 1.9, 60), M('red')); put(g, cyl(4, 4, 3, 36), M('cream'), 0, 0, 0, PI / 2); put(g, cyl(2.6, 2.6, 4, 30), M('blue'), 0, 0, 0, PI / 2)
    for (let i = 0; i < 16; i++) { const a = i * PI / 8; put(g, box(2.8, 3, 2.8, 0.4), M('yellow'), Math.cos(a) * (R + 0.7), Math.sin(a) * (R + 0.7), 0, 0, 0, a) } for (let i = 0; i < 6; i++) { const a = i * PI / 3; rod(g, [Math.cos(a) * 3, Math.sin(a) * 3, 0], [Math.cos(a) * (R - 2), Math.sin(a) * (R - 2), 0], 0.9, M('teal')) }
    put(g, cyl(0.8, 0.8, 5, 20), M('yellow'), 0, 0, 4, PI / 2); for (const s of [-1, 1]) put(g, ring(1.7, 0.55, 30), M('yellow'), s * 2, 0, 7); for (const s of [-1, 1]) rod(g, [0, 0, s * 1.4], [s * 7, -24, s * 2.6], 0.9, M('navy')); put(g, cube(1, 1, 1), M('navy'))
  },

  around(k, site, far) {
    const { put, group, root, ball, cube, box, cyl, ring, rod, turn, rnd } = k, up = site.floor
    { // Past the finish, a robot as tall as a tower climbs out of its box, seen from all the way round.
      const at = site.beyond(26), g = group(root, at.x, up - 2, at.z, 0, at.turn); put(g, cube(34, 17, 26), M('blue', 'block', { b: 'yellow', s: 4 }), 0, 8.5, -4); put(g, cube(36, 2.4, 28), M('cream'), 0, 16.6, -4)
      const r = group(g, 0, 9, -4); r.scale.setScalar(8.6); robot(k, r, 'red', 'yellow', 4, 2.25); for (const s of [-1, 1]) { const lid = group(g, s * 17.4, 17, -4, 0, 0, s * -0.5); put(lid, cube(12, 1, 26), M('yellow'), s * 6, 0, 0) }
    }
    { // The line, on the right of the course: robots go by, each with a little more done.
      const line = site.flank(15), long = 1.9 * site.half, a = line(-long / 2), b = line(long / 2), g = group(root, (a.x + b.x) / 2, up, (a.z + b.z) / 2, 0, site.along), count = Math.round(long / 13)
      put(g, box(9, 1.6, long, 0.5), M('navy'), 0, 6.2, 0); put(g, cube(7.4, 0.2, long), M('post', 'stripe', { b: 'navy', s: 3 }), 0, 7.05, 0); for (const s of [-1, 1]) put(g, cube(0.6, 1, long), M('yellow'), s * 4.4, 7, 0)
      for (let i = 0; i < count; i++) {
        const z = ((i + 0.5) / count - 0.5) * long, stage = 1 + Math.floor(i / count * 4), r = group(g, 0, 7.1, z, 0, -PI / 2); r.scale.setScalar(1.5); robot(k, r, PAINT[i % 5], PAINT[(i + 2) % 5], stage); for (const s of [-1, 1]) put(g, cyl(0.8, 0.8, 7, 14), M('cream'), s * 3, 2.8, z)
        if (i % 3 === 1) { for (const s of [-1, 1]) rod(g, [s * 6.6, 0, z + 6.5], [s * 6.6, 25, z + 6.5], 0.7, M('teal')); put(g, box(15.4, 2, 2.4, 0.4), M('teal'), 0, 25, z + 6.5); rod(g, [0, 24, z + 6.5], [0, 20.4, z + 6.5], 0.4, M('navy')); put(g, ball(1.3, 24), glossy('red'), 0, 20, z + 6.5); for (const s of [-1, 1]) put(g, ring(1.5, 0.3, 20, PI * 0.8), M('navy'), s * 1.2, 18.4, z + 6.5, 0, 0, s > 0 ? -PI / 2.6 : PI / 1.6) }
      }
    }
    { // The train, on the other side. It runs on blocks.
      const line = site.flank(20), long = 1.9 * site.half, flip = p => ({ x: 2 * site.centre.x - p.x, z: 2 * site.centre.z - p.z }), a = flip(line(-long / 2)), b = flip(line(long / 2)), g = group(root, (a.x + b.x) / 2, up, (a.z + b.z) / 2, 0, site.along)
      put(g, cube(5.6, 0.8, long), M('wood'), 0, 9.6, 0); for (const s of [-1, 1]) put(g, cube(0.5, 0.5, long), M('post'), s * 1.9, 10.2, 0); for (let i = 0; i * 9 < long; i++) for (let j = 0; j < 2; j++) put(g, cube(4.8, 4.8, 4.8), brick(i + j * 2), 0, 6.8 - j * 4.8, (i + 0.5) * 9 - long / 2, 0, j * 0.1)
      for (let i = 0; i < 6; i++) carriage(k, group(g, 0, 10.4, long * 0.16 - i * 9.6), i)
    }
    // Toys that float in the balls near the course.
    const near = (x, z, need, turnBy, size) => { const p = site.spot(x, z, need), g = group(root, p.x, up, p.z, 0, turnBy); g.scale.setScalar(size); return g }
    duck(k, near(-26, 44, 11, 0.5, 1.2)); duck(k, near(30, -92, 13, -2.2, 1.6)); put(near(-34, -96, 13, 0.4, 1), ball(8, 44), M('red', 'gore', { b: 'cream', s: 4 }), 0, 4, 0, 0.3, 0, 0.4)
    { const g = near(-8, 74, 11, 0.6, 1); for (const [x, y, z, r, i] of [[-3.6, 2, 0, 0.1, 0], [3.4, 2, 1, -0.2, 1], [-0.4, 8.6, 0.4, 0.4, 7]]) put(g, cube(6.6, 6.6, 6.6), brick(i), x, y, z, 0, r) }
    { const g = near(12, -96, 9, 0, 1); put(g, turn([[0, -3], [0.9, -1.4], [6, 3], [5.4, 5.4], [1.4, 6.6], [0.9, 9], [0, 9.6]], 44), M('teal', 'bands', { b: 'yellow', s: 4 }), 0, 1, 0, 0.16, 0, 0.12) }
    // Real balls lie on top of the drawn ones close to the course.
    let i = 0; for (const { at } of site.beside(9, 20, 40)) { if (i++ > 260) break; const p = at(10 + rnd() * 16); if (site.room(p.x, p.z) > 1) put(root, ball(0.95, 12), M(['blue', 'yellow', 'cream', 'teal'][i % 4]), p.x, up + rnd() * 0.5, p.z) }
    // All round the edge stand toys as big as hills, and one bear who watches.
    { const g = group(far, -118, -8, -176, 0, 0.55); g.scale.setScalar(4.3); bear(k, g) }
    for (let i = 0; i < 30; i++) {
      const a = i * PI / 15 + 0.1, r = 214 + (i * 7 % 5) * 9, x = Math.sin(a) * r, z = -Math.cos(a) * r; if (Math.hypot(x + 118, z + 176) < 62) continue
      const g = group(far, x, -8, z, 0, -a); if (i % 3 === 0) for (let j = 0; j < 3; j++) crayon(k, group(g, (j - 1) * 13, 0, (j % 2) * 9), 5.4, 34 + ((i + j * 5) * 13 % 7) * 5, PAINT[(i + j) % 5])
      else if (i % 3 === 1) for (let j = 0, y = 0, s = 24 - i % 4 * 2; j < 2 + i % 2; j++, y += s, s -= 5) put(g, cube(s, s, s), brick(i + j * 3), (j % 2) * 3, y + s / 2, 0, 0, 0.3 + j * 0.5)
      else rings(k, g, 38, 4 + i % 3)
    }
  },
}
