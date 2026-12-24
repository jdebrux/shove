// Tools for building shapes out of code. Nothing here knows about the game.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { material, TOKENS } from './looks.js'

export const PI = Math.PI
const surfaces = {}, UP = new T.Vector3(0, 1, 0), token = Object.fromEntries(TOKENS.map((k, i) => [k, i]))
/** A surface: a colour name, a pattern, and the pattern's second colour and size. */
export const M = (a, kind = 'plain', o = {}) => surfaces[a + kind + JSON.stringify(o)] ||= { a, b: o.b || a, s: o.s || 1, kind, air: !!o.air, both: !!o.both, gloss: !!o.gloss, glow: !!o.glow }
export const glossy = a => M(a, 'plain', { gloss: 1 }), bright = a => M(a, 'plain', { glow: 1 }), lit = a => M(a, 'plain', { gloss: 1, glow: 1 })

/** `q` scales how many facets curves get. Everything made with one kit ends up under its `root`. */
export function kit(q) {
  const root = new T.Group(), n = (v, min) => Math.max(min, Math.round(v * q)); let seed = 5
  const put = (p, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const o = new T.Mesh(g); o.userData.m = m; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); p.add(o); return o }
  const group = (p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); p.add(g); return g }
  const cyl = (a, b, h, s = 28) => new T.CylinderGeometry(a, b, h, n(s, 6)), cube = (x, y, z) => new T.BoxGeometry(x, y, z)
  const shape = pts => new T.Shape(pts.map(p => new T.Vector2(...p)))
  return {
    q, n, root, put, group, cyl, cube, shape,
    /** The same numbers every time, so a course always looks the same. */
    rnd: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    ball: (r, s = 30) => new T.SphereGeometry(r, n(s, 7), n(s * 0.7, 5)), cone: (r, h, s = 20) => new T.ConeGeometry(r, h, n(s, 5)), caps: (r, h) => new T.CapsuleGeometry(r, h, n(8, 2), n(20, 7)),
    box: (x, y, z, r = 0.05) => q < 0.6 ? cube(x, y, z) : new RoundedBoxGeometry(x, y, z, 3, Math.min(r, x / 2.1, y / 2.1, z / 2.1)), ring: (r, t, s = 30, arc = PI * 2) => new T.TorusGeometry(r, t, n(12, 5), n(s, 9), arc),
    solid: (pts, depth) => new T.ExtrudeGeometry(shape(pts), { depth, bevelEnabled: false }), sheet: pts => new T.ShapeGeometry(shape(pts)),
    /** A turned shape from a smooth outline of [radius, height] points. */
    turn: (pts, s = 32) => new T.LatheGeometry(new T.SplineCurve(pts.map(p => new T.Vector2(...p))).getPoints(n(28, 7)).map(p => p.set(Math.max(0, p.x), p.y)), n(s, 8)),
    facets: g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g },
    rod(p, a, b, r, m) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), o = put(p, cyl(r, r, d.length(), 10), m, ...A.clone().add(B).multiplyScalar(0.5).toArray()); o.quaternion.setFromUnitVectors(UP, d.normalize()); return o },
    bake: moving => bake(root, moving),
  }
}

/** Joins shapes, so there is one thing to draw per moving part and kind of surface. */
function bake(root, moving) {
  const done = new Map()
  function plainCopy(mesh, matrix) {
    let g = done.get(mesh.geometry)
    if (!g) { g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.morphAttributes = {}; g.clearGroups(); done.set(mesh.geometry, g) }
    g = g.clone().applyMatrix4(matrix); const m = mesh.userData.m, count = g.attributes.position.count
    for (const [k, v] of [['ta', token[m.a]], ['tb', token[m.b]], ['ts', m.s]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(count).fill(v), 1))
    return g
  }
  function join(target, list) {
    const by = new Map()
    for (const [mesh, matrix] of list) { const { kind, air, both, gloss, glow } = mesh.userData.m, k = [kind, air, both, gloss, glow].join(); by.has(k) || by.set(k, []); by.get(k).push([mesh, matrix]) }
    for (const same of by.values()) {
      const { kind, air, both, gloss, glow } = same[0][0].userData.m, o = new T.Mesh(mergeGeometries(same.map(([mesh, matrix]) => plainCopy(mesh, matrix))), material(kind, { air, both, gloss, glow }))
      // Layer 1 is what casts shadows.
      if (!air && kind !== 'sea') o.layers.enable(1)
      target.add(o)
    }
  }
  root.updateMatrixWorld(true)
  const still = [], walk = o => { if (moving.includes(o)) return; if (o.isMesh) still.push([o, o.matrixWorld]); o.children.forEach(walk) }
  walk(root); join(root, still); still.forEach(([o]) => o.removeFromParent())
  for (const g of moving) {
    const parts = []; g.traverse(o => !o.isMesh && parts.push(o))
    for (const p of parts) { const own = p.children.filter(c => c.isMesh); own.forEach(m => { m.updateMatrix(); p.remove(m) }); if (own.length) join(p, own.map(m => [m, m.matrix])) }
  }
}
