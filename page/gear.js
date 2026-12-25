// Draws gear: on backs, loose on the ground, laid across gaps, and on the end of a rope.
import * as T from 'three'
import { M, PI, bright, kit } from './kit.js'

export const GEAR = {
  1: { name: 'Plank', id: 'plank', about: 'Bridges gaps and climbs walls. Press again to lift it.' },
  2: { name: 'Grapple', id: 'grapple', about: 'Swings you up to hooks, and hauls rivals back.' },
}
// Where gear sits on each racer's back: height, and how far behind. The order MUST match cast.js.
const BACKS = [[0.5, -0.62], [0.55, -0.74], [0.75, -0.76], [0.35, -0.74], [0.42, -0.52], [0.62, -0.88]]
const UP = new T.Vector3(0, 1, 0), DASHES = 9

export function buildGear(q, cast) {
  const k = kit(q), { root, put, group, cube, cyl, cone, ring, ball } = k, moving = [], part = (p = root) => { const g = group(p); g.visible = false; moving.push(g); return g }
  const wood = M('wood'), trim = M('yellow'), dark = M('navy')
  // Nothing here is glossy, because glossy things in front of the player are cut away.
  const model = {
    1(g, size = 1) { put(g, cube(0.36 * size, 1.5 * size, 0.09 * size), wood); for (const s of [-1, 1]) { put(g, cube(0.4 * size, 0.2 * size, 0.12 * size), trim, 0, s * 0.62 * size, 0); put(g, cube(0.4 * size, 0.05 * size, 0.12 * size), dark, 0, s * 0.28 * size, 0) } },
    2(g, size = 1) { for (const [n, c] of [[0, M('teal')], [1, M('cream')], [2, M('teal')]]) put(g, ring(0.26 * size, 0.05 * size, 24), c, 0, -0.2 * size, (n - 1) * 0.085 * size); claw(g, 0, 0.42 * size, 0, size) },
  }
  /** Four prongs that curl back down from the top of a short shaft. */
  function claw(g, x, y, z, size) {
    put(g, cyl(0.05 * size, 0.05 * size, 0.6 * size, 8), dark, x, y, z); put(g, ring(0.09 * size, 0.035 * size, 14), dark, x, y - 0.36 * size, z)
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, c = Math.cos(a), s = Math.sin(a); put(g, ring(0.15 * size, 0.045 * size, 22, PI), trim, x + c * 0.15 * size, y + 0.28 * size, z + s * 0.15 * size, 0, -a, 0); put(g, cone(0.075 * size, 0.2 * size, 8), trim, x + c * 0.3 * size, y + 0.19 * size, z + s * 0.3 * size, PI) }
  }

  const count = cast.racers.length, packs = [], ropes = []
  for (let i = 0; i < count; i++) {
    packs.push([0, 1].map(() => { const holder = group(root), kinds = { 1: part(holder), 2: part(holder) }; for (const n of [1, 2]) model[n](kinds[n]); return { holder, kinds } }))
    const line = part(), end = part(); put(line, cyl(0.045, 0.045, 1, 8), M('cream')); claw(end, 0, 0, 0, 1.3); ropes.push({ line, end })
  }
  const loose = Array.from({ length: count }, () => { const all = { 1: part(), 2: part() }; for (const n of [1, 2]) { model[n](all[n], 1.15); put(all[n], ring(0.75, 0.05, 28), bright('yellow'), 0, -0.72, 0, PI / 2) } return all })
  const planks = Array.from({ length: count }, () => { const g = part(); put(g, cube(1.5, 0.12, 1), wood, 0, 0, 0.5); for (const s of [-1, 1]) put(g, cube(0.12, 0.2, 1), trim, s * 0.74, 0.01, 0.5); return g })
  // Markers for the player: what each slot would do now, and where their own gear has gone.
  const ghost = part(); for (const s of [-1, 1]) for (let i = 0; i < DASHES; i++) put(ghost, cube(0.13, 0.06, 0.55 / DASHES), bright('yellow'), s * 0.74, 0.12, (i + 0.5) / DASHES)
  const aim = part(); put(aim, ring(0.62, 0.08, 30), bright('yellow')); for (let i = 0; i < 4; i++) { const a = i * PI / 2; put(aim, cube(0.14, 0.42, 0.1), bright('yellow'), Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0, 0, 0, a + PI / 2) }
  const arrow = part(); put(arrow, cone(0.34, 0.6, 4), bright('yellow'), 0, 0, 0, PI); put(arrow, cube(0.2, 0.4, 0.2), bright('yellow'), 0, 0.45, 0)
  k.bake(moving)
  packs.forEach((pair, i) => pair.forEach(({ holder }, n) => { const [y, z] = BACKS[i]; holder.position.set(n ? 0.1 : -0.1, y, z - n * 0.12); holder.rotation.z = n ? -0.5 : 0.5; cast.racers[i].userData.b.add(holder) }))

  const a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), seen = new Map()
  const lay = (g, p, grown = 1) => { a.set(p.x0, p.y0 + 0.02, p.z0); b.set(p.x1, p.y1 + 0.02, p.z1); g.position.copy(a); g.lookAt(b); g.scale.set(1, 1, Math.max(0.01, a.distanceTo(b) * grown)); g.visible = true }
  return {
    root,
    /** `hint` is what the player's slots would do now, or nothing when they are not racing. */
    draw(race, poses, lens, hint, me, time, t) {
      race.racers.forEach((r, i) => {
        packs[i].forEach(({ kinds }, n) => { for (const g of [1, 2]) kinds[g].visible = r.gear[n] === g && !r.own })
        const { line, end } = ropes[i]; line.visible = end.visible = !!r.rope
        if (r.rope) {
          const p = poses[i].at; a.set(p.x + Math.sin(p.face) * 0.4, p.y + (r.on ? 1.2 : 1.9), p.z + Math.cos(p.face) * 0.4); b.set(r.ropeX, r.ropeY, r.ropeZ); d.copy(b).sub(a); const long = Math.max(0.01, d.length())
          line.position.copy(a).addScaledVector(d, 0.5); line.quaternion.setFromUnitVectors(UP, d.normalize()); line.scale.set(1, long, 1); end.position.copy(b); end.quaternion.copy(line.quaternion)
        }
      })
      for (const l of loose) l[1].visible = l[2].visible = false
      let mine = null
      for (const g of race.loose) {
        // Each racer brings one piece, so who brought it is enough to tell pieces apart.
        const was = seen.get(g.owner), o = loose[g.owner][g.kind], from = was?.tick === race.tick - 1 || was?.tick === race.tick ? was : g
        if (!g.kind) continue
        const x = from.x + (g.x - from.x) * t, y = from.y + (g.y - from.y) * t, z = from.z + (g.z - from.z) * t
        o.visible = true; o.position.set(x, y + 0.85 + Math.sin(time * 4 + g.owner) * 0.08, z); o.rotation.y = time * 2.2; if (g.owner === me) mine = { x, y: y + 2.1, z }
      }
      planks.forEach((g, i) => { const p = race.planks[i]; g.visible = false; if (p) lay(g, p, Math.min(1, (14 - p.left) * 7 + 0.1)) })
      ghost.visible = aim.visible = arrow.visible = false
      for (const h of hint ?? []) {
        if (h.kind === 1) lay(ghost, { x0: h.x, y0: h.y, z0: h.z, x1: h.x1, y1: h.y1, z1: h.z1 })
        if (h.kind > 1) { aim.visible = true; aim.position.set(h.x, h.y + (h.kind === 3 ? 1 : 0), h.z); aim.quaternion.copy(lens.quaternion); aim.rotateZ(time); aim.scale.setScalar(Math.max(1, aim.position.distanceTo(lens.position) / 11)) }
      }
      if (hint) {
        const thief = race.racers.findIndex((r, i) => i !== me && r.gear.some((g, n) => g && r.owner[n] === me)); if (thief >= 0 && poses[thief].seen) { const p = poses[thief].at; mine = { x: p.x, y: p.y + 3.1, z: p.z } }
        if (mine) { arrow.visible = true; arrow.position.set(mine.x, mine.y + Math.abs(Math.sin(time * 5)) * 0.35, mine.z); arrow.scale.setScalar(Math.max(1, arrow.position.distanceTo(lens.position) / 12)); arrow.rotation.y = time * 3 }
      }
    },
    /** Called once a tick, before the race moves on. */
    remember(race) { for (const g of race.loose) seen.set(g.owner, { x: g.x, y: g.y, z: g.z, tick: race.tick }) },
  }
}
