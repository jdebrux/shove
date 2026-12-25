// The pests. They share the racers' joints, but none of their outlines: a tail, a pair of horns, and a pot with a lid.
import { M, PI, bright, glossy } from './kit.js'
import { MIND } from './island.js'

/** Builds one body for each lair, and what moves it. */
export function pestBodies(k, lairs, part) {
  const { put, group, ball, cyl, cone, caps, box, ring, turn, rod } = k
  function rig(hip) { const g = part(), j = { hip, arms: [], legs: [] }; j.b = group(g, 0, hip, 0); g.userData = j; g.rotation.order = 'YXZ'; return { g, j, b: j.b } }
  const eyes = (h, x, y, z, r, look = 0.5) => { for (const s of [-1, 1]) { put(h, ball(r, 16), glossy('white'), s * x, y, z); put(h, ball(r * look, 10), glossy('black'), s * x * 0.9, y, z + r * 0.72) } }
  const limbs = (r, list, x, y, thick, u, skin, end) => { for (const s of [-1, 1]) { const a = group(list === r.j.legs ? r.g : r.b, s * x, y, 0), f = group(a, 0, -u, 0); put(a, cyl(thick * 1.1, thick, u, 12), glossy(skin), 0, -u / 2, 0); put(f, ball(thick, 10), glossy(skin)); put(f, cyl(thick, thick * 0.9, u, 12), glossy(skin), 0, -u / 2, 0); end(group(f, 0, -u, 0), s); list.push([a, f]) } }

  /** A long tail, round ears, and arms down to its knees. */
  function monkey() {
    const r = rig(0.56), { b, j } = r
    put(b, turn([[0, -0.2], [0.24, -0.14], [0.31, 0.1], [0.25, 0.42], [0.12, 0.58]], 22), glossy('side')); put(b, ball(0.23, 18), glossy('puff2'), 0, 0.12, 0.13, 0, 0, 0, 0.9, 1.15, 0.7); put(b, ring(0.21, 0.08, 20), glossy('blue'), 0, 0.52, 0.02, PI / 2 - 0.15); put(b, cone(0.16, 0.34, 4), glossy('blue'), 0, 0.36, 0.24, PI - 0.2)
    const h = j.h = group(b, 0, 0.86, 0.04); put(h, ball(0.34, 26), glossy('side'), 0, 0, 0, 0, 0, 0, 1.05, 0.98, 1); for (const s of [-1, 1]) { put(h, ball(0.2, 18), glossy('side'), s * 0.42, 0.06, -0.02, 0, 0, 0, 0.5, 1, 1); put(h, ball(0.14, 14), glossy('puff2'), s * 0.46, 0.06, 0.03, 0, 0, 0, 0.5, 1, 1) }
    put(h, ball(0.25, 20), glossy('puff2'), 0, -0.1, 0.2, 0, 0, 0, 1.08, 0.72, 0.75); eyes(h, 0.12, 0.09, 0.27, 0.1); put(h, ring(0.13, 0.03, 16, PI), glossy('black'), 0, -0.07, 0.37, 0, 0, PI); for (const [x, y] of [[0, 0.36], [-0.08, 0.33], [0.08, 0.33]]) put(h, cone(0.05, 0.22, 8), glossy('side'), x, y, -0.02, 0, 0, -x * 4)
    // The tail curls up behind it, higher than its head.
    let last = [0, -0.05, -0.22]; for (let i = 1; i <= 12; i++) { const a = i / 12, next = [Math.sin(a * 5) * 0.12, a < 0.6 ? a * 1.5 : 0.9 + Math.sin((a - 0.6) * 6) * 0.34, -0.3 - Math.sin(Math.min(1, a * 1.6) * PI / 2) * 0.5 + (a > 0.6 ? (1 - Math.cos((a - 0.6) * 6)) * 0.22 : 0)]; rod(b, last, next, 0.065 - a * 0.02, glossy('side')); last = next }
    limbs(r, j.arms, 0.3, 0.46, 0.075, 0.4, 'side', g => put(g, ball(0.13, 14), glossy('puff2'), 0, -0.04, 0)); limbs(r, j.legs, 0.15, 0.56, 0.08, 0.27, 'side', g => put(g, ball(0.14, 14), glossy('puff2'), 0, 0.04, 0.09, 0, 0, 0, 0.9, 0.5, 1.6)); return r
  }
  /** Round as a cloud, with horns wider than its body. */
  function goat() {
    const r = rig(0.42), { b, j } = r
    for (const [x, y, z, s] of [[0, 0.34, 0, 0.5], [0.34, 0.2, 0.1, 0.3], [-0.34, 0.2, 0.1, 0.3], [0.28, 0.56, -0.12, 0.3], [-0.28, 0.56, -0.12, 0.3], [0, 0.12, -0.28, 0.34], [0, 0.6, 0.12, 0.32], [0, 0.1, 0.28, 0.3]]) put(b, ball(s, 18), glossy('stone'), x, y, z)
    const h = j.h = group(b, 0, 0.84, 0.36); put(h, ball(0.3, 22), glossy('navy'), 0, 0, 0, 0.35, 0, 0, 0.92, 1, 1.25); put(h, ball(0.17, 16), glossy('cream'), 0, -0.13, 0.3, 0, 0, 0, 1.05, 0.75, 0.9); eyes(h, 0.15, 0.11, 0.21, 0.1, 0.45); put(h, cone(0.1, 0.36, 10), glossy('cream'), 0, -0.38, 0.22, PI + 0.2)
    for (const s of [-1, 1]) { put(h, ring(0.34, 0.1, 22, PI * 1.35), glossy('beak'), s * 0.46, 0.18, -0.08, 0, s > 0 ? 0 : PI, -0.5); put(h, ball(0.12, 12), glossy('navy'), s * 0.33, -0.02, -0.04, 0, 0, s * 0.5, 1.5, 0.5, 0.8) }
    put(h, ball(0.2, 14), glossy('stone'), 0, 0.27, 0.02)
    const hoof = g => put(g, cyl(0.12, 0.15, 0.14, 12), glossy('black'), 0, 0.05, 0.02); limbs(r, j.arms, 0.42, 0.36, 0.09, 0.2, 'navy', hoof); limbs(r, j.legs, 0.24, 0.42, 0.1, 0.2, 'navy', hoof); return r
  }
  /** Most of the time it is just a pot. */
  function pot() {
    const r = rig(0.24), { b, j } = r
    put(b, turn([[0.34, -0.16], [0.5, -0.05], [0.7, 0.3], [0.62, 0.68], [0.42, 0.88], [0.44, 0.96]], 26), glossy('cone')); put(b, turn([[0.705, 0.18], [0.735, 0.3], [0.715, 0.42]], 26), glossy('teal')); put(b, ball(0.4, 18), glossy('black'), 0, 0.72, 0, 0, 0, 0, 1, 0.55, 1)
    const h = j.h = group(b, 0, 0.98, 0), lid = group(h); put(lid, turn([[0.5, -0.02], [0.5, 0.06], [0.3, 0.16], [0.06, 0.2], [0.1, 0.3], [0, 0.34]], 24), glossy('cone')); put(lid, ring(0.47, 0.04, 24), glossy('teal'), 0, 0.02, 0, PI / 2)
    const peep = group(h); for (const s of [-1, 1]) { put(peep, ball(0.13, 14), bright('yellow'), s * 0.17, 0.08, 0.16); put(peep, ball(0.06, 10), glossy('black'), s * 0.16, 0.08, 0.27) } Object.assign(j, { lid, peep })
    limbs(r, j.arms, 0.6, 0.5, 0.06, 0.22, 'crab2', g => { for (const z of [-1, 1]) put(g, cone(0.09, 0.34, 10), glossy('crab2'), 0, -0.12, z * 0.08, PI + z * 0.2) }); limbs(r, j.legs, 0.24, 0.24, 0.06, 0.12, 'crab2', g => put(g, ball(0.09, 10), glossy('crab2'), 0, 0, 0.04, 0, 0, 0, 1, 0.6, 1.5)); return r
  }

  return lairs.map(l => {
    const { g, j } = { Monkey: monkey, Goat: goat, Pot: pot }[l.kind](), tall = { Monkey: 2.1, Goat: 1.95, Pot: 1.9 }[l.kind]
    const hey = part(); put(hey, cone(0.17, 0.62, 10), bright('yellow'), 0, 0.42, 0, PI); put(hey, ball(0.13, 12), bright('yellow'), 0, 0, 0)
    const stars = part(); for (let i = 0; i < 4; i++) put(stars, k.facets(ball(0.11, 4)), bright('yellow'), Math.cos(i * PI / 2) * 0.55, 0, Math.sin(i * PI / 2) * 0.55)
    let lift = 0
    return {
      draw(p, time, dt, lens, calm) {
        const { pose, mind } = p, at = pose.at; pose.apply(g, calm); if (g.position.distanceTo(lens.position) < 1.6) g.visible = false
        const up = g.visible && (mind === MIND.NOTICE || mind === MIND.LEAP && p.kind === 'Pot'), dizzy = g.visible && mind === MIND.DIZZY
        hey.visible = up; if (up) { hey.position.set(at.x, at.y + tall + 0.35 + (calm ? 0 : Math.abs(Math.sin(time * 14)) * 0.12), at.z); hey.quaternion.copy(lens.quaternion); hey.scale.setScalar(Math.max(1, hey.position.distanceTo(lens.position) / 10)) }
        stars.visible = dizzy; if (dizzy) { stars.position.set(at.x, at.y + tall - 0.1, at.z); stars.rotation.y = time * 5 }
        if (p.kind === 'Goat') j.h.rotation.x += mind === MIND.NOTICE || mind === MIND.LEAP ? 0.7 : 0
        if (p.kind === 'Monkey' && mind === MIND.CARRY) j.arms.forEach(([a], i) => a.rotation.set(-2.9, 0, i ? -0.2 : 0.2))
        if (p.kind === 'Pot') {
          const open = mind === MIND.REST || mind === MIND.HOME ? 0 : mind === MIND.WATCH ? 0.34 : 0.6; lift += (open - lift) * Math.min(1, dt * 12)
          j.lid.position.y = lift; j.lid.rotation.z = lift * 0.5; j.peep.visible = lift > 0.06; j.peep.position.y = Math.min(0, lift - 0.34)
          const hiding = mind === MIND.REST || mind === MIND.WATCH; j.arms.forEach(([a]) => a.visible = !hiding); j.legs.forEach(([a]) => a.visible = !hiding); if (hiding) j.b.position.y = 0.17
        }
      },
    }
  })
}
