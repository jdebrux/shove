// Pieces that more than one place uses.
import { M, PI } from '../kit.js'

/** A big wheel. Its feet go under the sea. */
export function wheel(k, g) {
  const { put, ring, rod, turn, cone, group } = k, w = group(g, 0, 13, 0), R = 18
  for (const r of [R, R - 2.4]) put(w, ring(r, 0.32, 80), M('cream'))
  for (let i = 0; i < 16; i++) { const a = i * PI / 8, x = Math.cos(a) * R, y = Math.sin(a) * R; rod(w, [0, 0, 0], [x, y, 0], 0.13, M('cream')); put(w, turn([[0, 0], [1.1, 0.1], [1.3, 0.9], [1.3, 1.1]], 14), M(['red', 'yellow', 'teal'][i % 3]), x, y - 2.4, 0); put(w, cone(1.5, 0.9, 14), M('cream'), x, y + 0.1, 0) }
  for (const s of [-1, 1]) for (const z of [-1.5, 1.5]) rod(w, [0, 0, z], [s * 9, -21, z * 1.6], 0.55, M('navy'))
}

/** A hut with a pitched roof. `front` faces +z. */
export function hut(k, g, i, wide, deep, tall, { walls, gable, roof, thick, over }) {
  const { put, cube, solid } = k, w = wide - 0.2, h = tall - 0.1 + (i * 7 % 4) * 0.16, rise = 1.5, slope = Math.atan2(rise, w / 2)
  put(g, cube(w, h, deep), walls, 0, h / 2, 0); put(g, solid([[-w / 2, 0], [w / 2, 0], [0, rise]], deep), gable, 0, h, -deep / 2)
  for (const s of [-1, 1]) put(g, cube(Math.hypot(rise, w / 2) + over, thick, deep + 0.6), roof, s * w / 4, h + rise / 2 + thick * 0.3, 0, 0, 0, -s * slope)
  return { h, front: deep / 2 }
}

export function balloon(k, p, x, y, z, size, a, b) {
  const { put, group, turn, cube, rod } = k, g = group(p, x, y, z); g.scale.setScalar(size)
  put(g, turn([[0.5, -3.6], [1.1, -2.6], [2.5, -0.4], [2.6, 1.1], [1.7, 2.6], [0, 3.1]]), M(a, 'gore', { b, s: 6 })); put(g, cube(0.9, 0.7, 0.9), M('post'), 0, -4.8, 0)
  for (const i of [-1, 1]) for (const j of [-1, 1]) rod(g, [i * 0.4, -4.5, j * 0.4], [i * 0.45, -3.5, j * 0.45], 0.03, M('navy'))
}

export function pine(k, p, x, y, z, size) {
  const { put, group, cyl, cone } = k, g = group(p, x, y, z, 0, k.rnd() * 3, 0); g.scale.setScalar(size); put(g, cyl(0.2, 0.28, 1.2, 10), M('post'), 0, 0.6, 0)
  for (let i = 0; i < 4; i++) { const r = 1.5 - i * 0.32, h = 1.6 + i * i * 0.306 + i * 0.75; put(g, cone(r, 1.6, 14), M('pine'), 0, h, 0); put(g, cone(r * 0.6, 0.66, 14), M('cliff'), 0, h + 0.52, 0) }
}

/** Calls `each` with spots along the long side of a block, about `step` metres apart and never within `margin` of an end. */
export function everyStep(b, step, margin, each) {
  const w = b.x1 - b.x0, d = b.z1 - b.z0, sideways = w > d, long = sideways ? w : d, across = sideways ? d : w, clear = Math.max(0, long - margin * 2), count = Math.round(clear / step) + 1
  for (let i = 0; i < count; i++) { const t = count > 1 ? margin + clear * i / (count - 1) : long / 2; each((out, y) => sideways ? [b.x0 + t, y, (b.z0 + b.z1) / 2 + out] : [(b.x0 + b.x1) / 2 + out, y, b.z0 + t], across) }
}
