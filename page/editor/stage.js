// Draws a course from above, with the same pieces a race is drawn with, and finds what is under a finger.
import * as T from 'three'
import { buildCourse } from '../course.js'
import { buildGates } from '../gates.js'
import { M, PI, kit } from '../kit.js'
import { PLACES } from '../world.js'
import { SCHEMES, applyScheme } from '../looks.js'
import { survey } from '../site.js'
import { floorAt } from './ground.js'
import { KEYS, rowOf } from './parts.js'
import { named, part, row } from './made.js'
import { clamp } from './shapes.js'

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const FLAT = { glslVersion: T.GLSL3, transparent: true, depthWrite: false }
const GRID = new T.ShaderMaterial({ ...FLAT, uniforms: { mid: { value: new T.Vector3() }, far: { value: 60 } },
  vertexShader: 'out vec3 w; void main(){ vec4 p = modelMatrix*vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }',
  fragmentShader: 'uniform vec3 mid; uniform float far; in vec3 w; out vec4 c; float l(float v, float s){ float a = v/s, f = fwidth(a); return (1. - smoothstep(f*.6, f*1.5, abs(fract(a + .5) - .5)))*(1. - smoothstep(.12, .35, f)); } void main(){ float a = max(max(l(w.x, 1.), l(w.z, 1.))*.16, max(l(w.x, 5.), l(w.z, 5.))*.4); c = vec4(.11, .16, .42, a*(1. - smoothstep(far*.6, far, distance(w, mid)))); }' })
// Edges are as wide on screen from near or far. `kind` 1 is dashed, for the space something sweeps.
const EDGES = () => new T.ShaderMaterial({ ...FLAT, side: T.DoubleSide, depthTest: false, uniforms: { size: { value: new T.Vector3(1, 1, 1) }, ink: { value: new T.Color() }, kind: { value: 0 } },
  vertexShader: 'uniform vec3 size; out vec3 p; void main(){ p = position*size; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
  fragmentShader: 'uniform vec3 size, ink; uniform float kind; in vec3 p; out vec4 c; void main(){ vec3 d = size*.5 - abs(p); float a = max(min(d.x, d.y), min(max(d.x, d.y), d.z)), w = length(vec2(dFdx(p.x) + dFdx(p.y) + dFdx(p.z), dFdy(p.x) + dFdy(p.y) + dFdy(p.z))); float e = 1. - smoothstep(w*1.6, w*2.6, a); if (kind > .5) e *= step(.45, fract((p.x + p.y + p.z)*.9)); c = vec4(ink, max(e, .13*(1. - kind))); }' })
const WAY = new T.ShaderMaterial({ ...FLAT, side: T.DoubleSide, depthTest: false, uniforms: { t: { value: 0 } },
  vertexShader: 'out vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
  fragmentShader: 'uniform float t; in vec2 u; out vec4 c; void main(){ float s = fract((u.x + abs(u.y - .5)*1.2)/2.2 - t), w = fwidth(s); float a = smoothstep(.5 - w, .5 + w, s); float rim = step(.42, abs(u.y - .5)); c = vec4(mix(mix(vec3(.137, .314, .847), vec3(1.), a), vec3(.086, .188, .498), rim), .92); }' })

export class Stage {
  constructor(game) {
    this.game = game; this.lens = new T.PerspectiveCamera(42, 1.6, 0.5, 2000); this.scene = game.screen.scene
    this.eye = { x: 0, y: 0, z: 0, yaw: 0, tilt: 0.95, far: 48 }; this.goal = { ...this.eye }; this.pad = { left: 0, right: 0, top: 0, bottom: 0 }
    this.root = new T.Group(); this.root.visible = false; this.scene.add(this.root); this.time = 0; this.view = null; this.wanted = null; this.ray = new T.Raycaster(); this.v = new T.Vector3()
    this.grid = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), GRID); this.grid.renderOrder = 5
    this.way = new T.Mesh(new T.BufferGeometry(), WAY); this.way.renderOrder = 6; this.way.frustumCulled = false
    this.boxes = []; this.root.add(this.grid, this.way)
    // Every list a level can have, so that the drawing code never meets one that is missing.
    this.bare = null
  }

  /** Fills in everything a level may leave out, the way the rules do. */
  filled(level) {
    const out = { ...this.bare, ...level }
    for (const key of KEYS) if (Array.isArray(out[key])) out[key] = out[key].map(p => { const bare = rowOf(key, p)?.bare; return bare ? { ...bare, ...p } : p })
    out.route = level.route.map(p => ({ wide: 1, save: false, ...p }))
    // There is always something to measure, even on a course with no floor yet.
    if (!out.blocks.length && !out.rafts.length) out.blocks = [{ x0: -1, x1: 1, z0: -1, z1: 1, y: out.sea - 60, look: 'Path' }]
    return out
  }
  build(level, placeId, q, sea = true) {
    const full = this.filled(level), k = kit(q), site = survey(full), place = PLACES.find(p => p.id === placeId) ?? PLACES[0]
    const c = buildCourse(k, site, place), gates = buildGates(k, site)
    if (sea && !place.space) k.put(k.root, new T.PlaneGeometry(3000, 3000), place.sea ?? M('sea', 'sea', { b: 'sea2' }), site.centre.x, site.floor, site.centre.z, -PI / 2)
    k.bake([...c.rafts, ...c.spinners, ...c.rollers, ...c.poppers, ...c.arrows, ...gates.flatMap(g => g.parts)])
    c.arrows.forEach(a => a.visible = false)
    // Marks over the pads belong to a race.
    gates.forEach(g => { const [here, held] = g.parts.slice(-2); here.visible = held.visible = false; g.parts[1].children.forEach(o => { if (o.isGroup) o.visible = false }) })
    return { ...c, gates, full, root: k.root, space: !!place.space, dispose() { k.root.traverse(o => o.geometry?.dispose()); k.root.removeFromParent() } }
  }

  /** Says what to draw. `rough` is for things that change on every frame. */
  show(level, look, rough = false) { this.wanted = { level, look, rough } }
  enter(on) { this.root.visible = on; const { cast, view } = this.game; cast.root.visible = !on; if (view) view.root.visible = !on; if (on) this.scheme = null }
  redraw() {
    const { level, look, rough } = this.wanted, q = rough ? 0.4 : this.game.detail; this.wanted = null
    const next = this.build(level, look.place, q); this.view?.dispose(); this.view = next; this.root.add(next.root)
    const key = look.scheme + next.space; if (this.scheme !== key) { this.scheme = key; applyScheme(SCHEMES.find(s => s.id === look.scheme) ?? SCHEMES[0], next.space) }
  }

  /** Draws the way round, over everything. */
  route(level) {
    const pos = [], uv = [], idx = []; let mile = 0, last = null
    const { route, finish } = level, high = (x, z) => { const f = floorAt(level, x, z); if (f) return f.y; const r = (level.rafts ?? []).find(r => Math.abs(r.x - x) < r.half_x && Math.abs(r.z - z) < r.half_z); return r ? r.y : null }
    for (let i = 0; i < finish; i++) {
      const a = route[i], b = route[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / l, dz = (b.z - a.z) / l, n = Math.max(1, Math.round(l / 1.2))
      for (let k = i ? 1 : 0; k <= n; k++) {
        const x = a.x + dx * l * k / n, z = a.z + dz * l * k / n, y = high(x, z) ?? last ?? 0, at = pos.length / 3; last = y
        for (const s of [-1, 1]) { pos.push(x - dz * s * 0.42, y + 0.12, z + dx * s * 0.42); uv.push(mile + l * k / n, s > 0 ? 1 : 0) }
        if (at) idx.push(at - 2, at - 1, at, at, at - 1, at + 1)
      }
      mile += l
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); this.way.geometry.dispose(); this.way.geometry = g
  }

  /** Draws boxes round things. Each is `{ box, ink, dashed }`. */
  outline(list) {
    while (this.boxes.length < list.length) { const m = new T.Mesh(new T.BoxGeometry(1, 1, 1), EDGES()); m.renderOrder = 7; this.boxes.push(m); this.root.add(m) }
    this.boxes.forEach((m, i) => {
      const o = list[i]; m.visible = !!o; if (!o) return
      const { x0, x1, y0, y1, z0, z1 } = o.box, e = 0.06; m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.scale.set(x1 - x0 + e, Math.max(0.1, y1 - y0) + e, z1 - z0 + e)
      m.material.uniforms.size.value.copy(m.scale); m.material.uniforms.ink.value.set(o.ink ?? '#ffc93a').convertLinearToSRGB(); m.material.uniforms.kind.value = o.dashed ? 1 : 0
    })
  }

  // The camera looks at a spot on the course, from a distance and an angle.
  aim() {
    const { eye, lens, pad } = this, c = Math.cos(eye.tilt), w = innerWidth, h = innerHeight
    lens.aspect = w / h; lens.position.set(eye.x + Math.sin(eye.yaw) * c * eye.far, eye.y + Math.sin(eye.tilt) * eye.far, eye.z + Math.cos(eye.yaw) * c * eye.far)
    lens.up.set(-Math.sin(eye.yaw), eye.tilt > 1.55 ? 0 : 1, -Math.cos(eye.yaw)); if (eye.tilt <= 1.55) lens.up.set(0, 1, 0)
    lens.near = Math.max(0.5, eye.far / 60); lens.far = eye.far * 8 + 400; lens.lookAt(eye.x, eye.y, eye.z)
    lens.setViewOffset(w, h, (pad.right - pad.left) / 2, (pad.bottom - pad.top) / 2, w, h); lens.updateMatrixWorld()
  }
  /** Changes where the camera is going. Anything left out stays. */
  look(to, now = calm) {
    const g = this.goal; Object.assign(g, to); g.far = clamp(g.far, 9, 260); g.tilt = clamp(g.tilt, 0.3, 1.56); for (const k of ['x', 'z']) g[k] = clamp(g[k], -4900, 4900)
    if (now) Object.assign(this.eye, g)
  }
  /** Shows a whole box, or as much of a very long one as makes sense. */
  fit(b, now) {
    const { eye, goal, pad } = this, was = { ...eye }, corners = [b.x0, b.x1].flatMap(x => [b.z0, b.z1].map(z => [x, z])); goal.x = (b.x0 + b.x1) / 2; goal.z = (b.z0 + b.z1) / 2
    // Things at the back look smaller, so the distance is found by trying some.
    let far = 14; for (; far < 260; far *= 1.06) { Object.assign(eye, goal, { far }); this.aim(); if (corners.every(([x, z]) => { const p = this.onScreen(x, goal.y, z); return !p.behind && p.x > pad.left + 14 && p.x < innerWidth - pad.right - 14 && p.y > pad.top + 24 && p.y < innerHeight - pad.bottom - 14 })) break }
    Object.assign(eye, was); this.look({ far }, now)
  }
  frame(dt) {
    const { eye, goal } = this, k = calm ? 1 : 1 - Math.exp(-14 * dt); goal.yaw += Math.round((eye.yaw - goal.yaw) / (2 * PI)) * 2 * PI
    for (const n in eye) eye[n] += (goal[n] - eye[n]) * (Math.abs(goal[n] - eye[n]) < 1e-4 ? 1 : k)
    if (!calm) this.time += dt; if (this.wanted) this.redraw(); this.aim(); this.animate()
    this.grid.position.set(Math.round(eye.x), this.level + 0.04, Math.round(eye.z)); this.grid.scale.setScalar(eye.far * 6); GRID.uniforms.mid.value.set(eye.x, this.level, eye.z); GRID.uniforms.far.value = eye.far * 2.4; WAY.uniforms.t.value = this.time * 0.7 % 1
    this.game.screen.draw(this.lens, eye.x, eye.z, null, this.time)
  }
  /** The height of the grid. */
  level = 0
  animate() {
    const v = this.view, t = this.time; if (!v) return; const { full } = v
    full.rafts.forEach((p, i) => { const d = rowOf('rafts', p).drift(p, t); v.rafts[i].position.set(p.x + d.x, p.y, p.z + d.z) })
    full.rollers.forEach((p, i) => { const d = Math.sin(t * p.rate + p.phase) * p.swing; v.rollers[i].position.x = d; v.rollers[i].rotation.z = -d / p.radius })
    full.spinners.forEach((p, i) => v.spinners[i].rotation.set(0, p.angle + t * p.rate, PI / 2))
    full.poppers.forEach((p, i) => { const s = Math.sin(t * p.rate + p.phase), up = s > 0.5 ? Math.min(1, 0.1 + (s - 0.5) * 4) : Math.max(0.1, 0); v.poppers[i].position.y = p.y + up * p.high })
  }

  // Finding things.
  at(x, y) { this.ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, this.lens); return this.ray.ray }
  /** The spot under a finger, at a height. */
  spot(x, y, h = this.level) { const { origin: o, direction: d } = this.at(x, y), t = (h - o.y) / Math.min(-0.02, d.y); return { x: o.x + d.x * t, z: o.z + d.z * t } }
  /** The part under a finger, and the spot on it. */
  hit(x, y, level) {
    const { origin: o, direction: d } = this.at(x, y); let best = Infinity, id = null
    for (const key of KEYS) (level[key] ?? []).forEach((p, i) => {
      const r = rowOf(key, p); if (!r || key === 'steps') return
      const b = this.box(level, named(key, i)); let lo = 0, hi = Infinity
      for (const [a, u, v] of [['x', b.x0, b.x1], ['y', b.y0, Math.max(b.y1, b.y0 + 0.1)], ['z', b.z0, b.z1]]) { const s = (u - o[a]) / d[a], e = (v - o[a]) / d[a]; lo = Math.max(lo, Math.min(s, e)); hi = Math.min(hi, Math.max(s, e)) }
      // Things on a floor win over the floor itself.
      const near = lo - (r.floor && !r.sits ? 0 : 0.5); if (lo <= hi && near < best) { best = near; id = named(key, i) }
    })
    return { id, ...(id ? { x: o.x + d.x * best, z: o.z + d.z * best } : this.spot(x, y)) }
  }
  /** The space a part takes up, with its feet on the ground if it has no height of its own. */
  box(level, id) {
    const p = part(level, id), r = row(level, id), b = r.shape.box(p); if (r.key !== 'steps' && r.key !== 'props') return b
    const y = floorAt(level, p.x, p.z)?.y ?? (r.id === 'arch' ? 0 : level.sea); return { ...b, y0: b.y0 + y, y1: b.y1 + y }
  }
  /** Where a spot on the course is on the screen. `behind` is true if it cannot be seen. */
  onScreen(x, y, z) { const v = this.v.set(x, y, z).project(this.lens); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, behind: v.z > 1 } }

  /** Draws small pictures, each from a level of its own. Returns a canvas for each. */
  pictures(levels, look, size = 112) {
    const { screen } = this.game, real = screen.scene, scene = new T.Scene(), lens = new T.PerspectiveCamera(24, 1, 0.5, 400), view = screen.gl.domElement; scene.background = new T.Color('#9fd8f5').convertLinearToSRGB(); screen.scene = scene
    applyScheme(SCHEMES.find(s => s.id === look.scheme) ?? SCHEMES[0], false)
    const out = levels.map(({ level, box }) => {
      const v = this.build(level, look.place, 0.7, false); scene.add(v.root); lens.aspect = view.width / view.height
      const x = (box.x0 + box.x1) / 2, y = (box.y0 + box.y1) / 2, z = (box.z0 + box.z1) / 2, r = Math.hypot(box.x1 - box.x0, box.y1 - box.y0, box.z1 - box.z0) / 2, far = Math.max(3, r) / Math.sin(12 * PI / 180) * 0.92 / Math.min(1, lens.aspect); lens.position.set(x + far * 0.4, y + far * 0.62, z + far * 0.67); lens.lookAt(x, y, z); lens.updateProjectionMatrix()
      screen.draw(lens, x, z, null, 0)
      const c = Object.assign(document.createElement('canvas'), { width: size, height: size }), side = Math.min(view.width, view.height); c.getContext('2d').drawImage(view, (view.width - side) / 2, (view.height - side) / 2, side, side, 0, 0, size, size); v.dispose(); return c
    })
    screen.scene = real; this.scheme = null; return out
  }
}
