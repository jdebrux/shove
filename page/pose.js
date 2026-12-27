// Moves a racer's body. Every joint chases a target, so changes of state blend.
import { wrap } from './race.js'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k, dt) => 1 - Math.exp(-k * dt)
const SIZE = 1.06

// Each pose is: hip height, lean, twist, (spare), head turn, then three angles for each arm and two for each leg.
const SHOVE = [0.86, 0.7, 0, 0, 0, -2.1, -0.08, -0.1, -2.1, 0.08, -0.1, -1, 0.9, 0.7, 0.35]
// Arms flung out and back before a shove, over whatever the legs are doing. They MUST show from behind. FOLLOW MUST match rules/fight.blood.
const FOLLOW = 0.28, drawn = p => [p[0] - 0.06, -0.12, 0.35, p[3], p[4], 0.7, -1.75, -0.9, 0.7, 1.75, -0.9, ...p.slice(11)]
const RISE = [0.92, 0.4, 0, 0, 0, -2.5, -0.5, -0.5, 0.6, 0.9, -0.7, -1.6, 1.7, 0.1, 1.1]
const FALL = [0.92, 0.15, 0, 0, 0, -1.4, -1.3, -0.3, -1.4, 1.3, -0.3, -0.9, 0.8, -0.3, 0.5]
// Hanging from a rope, and holding one that has caught somebody.
const HANG = [0.92, 0.1, 0, 0, -0.3, -2.9, 0.12, -0.1, -2.9, -0.12, -0.1, 0.5, 0.6, -0.1, 0.9]
const HAUL = [0.8, -0.25, 0.2, 0, 0, -1.7, 0.1, -0.5, -1.5, -0.1, -0.9, -0.9, 0.7, 0.5, 0.4]
// Leaning back, one leg out in front.
const SLIDE = [0.42, -0.75, 0.15, 0, 0, 0.9, -0.7, -0.4, 0.5, 0.9, -0.6, -1.45, 0.15, -1, 1.6]
const flail = time => { const f = Math.sin(time * 26) * 0.5; return [0.92, -0.35, 0, 0, 0, f - 1, -1.7, -0.4, -f - 1, 1.7, -0.4, -1.1 + f, 0.7, -0.7 - f, 0.9] }
const run = (phase, k) => {
  const s = Math.sin(phase), c = Math.cos(phase), arm = -0.35 - 1.05 * k, knee = c => 0.12 + k * (0.2 + 1.15 * Math.max(0, c))
  return [0.88 + Math.abs(c) * 0.07 * k, 0.06 + 0.36 * k, s * 0.16 * k, 0, 0, s * 1.05 * k, -0.28, arm, -s * 1.05 * k, 0.28, arm, (-s * 0.98 - 0.12) * k, knee(c), (s * 0.98 - 0.12) * k, knee(-c)]
}

export class Pose {
  constructor(n) { this.phase = n; this.joints = run(0, 0); this.wall = 0; this.tilt = 0; this.pitch = 0; this.squash = 0; this.at = { x: 0, y: 0, z: 0, face: 0 } }

  /** `t` is how far we are from the last tick to this one, from 0 to 1. */
  advance(r, t, dt, time) {
    const speed = Math.hypot(r.vx, r.vz), k = Math.min(1, speed / 8), turned = wrap(r.face - r.was.face) * 60
    for (const a of ['x', 'y', 'z']) this.at[a] = r.was[a] + (r[a] - r.was[a]) * t
    this.at.face = r.was.face + wrap(r.face - r.was.face) * t
    this.tilt += (clamp(turned * 0.075 * k, -0.5, 0.5) - this.tilt) * ease(9, dt)
    this.phase += speed * dt * 1.75
    this.squash = Math.max(0, this.squash - dt * 4)
    // A wall is run like ground, with the body leant out from it.
    const footed = r.on || r.wall !== 0 && r.stun <= 0
    this.wall += ((r.stun > 0 ? 0 : r.wall) - this.wall) * ease(14, dt)
    const goal = r.stun > 0 ? flail(time) : r.rope ? (r.on ? HAUL : HANG) : r.swing > FOLLOW ? drawn(run(this.phase, k)) : r.swing > 0 ? SHOVE : r.sliding && r.on ? SLIDE : !footed ? (r.vy > 0 ? RISE : FALL) : run(this.phase, k)
    const pull = ease(footed && r.stun <= 0 ? 24 : 16, dt)
    this.joints = this.joints.map((v, i) => v + (goal[i] - v) * pull)
    this.pitch += ((r.stun > 0 ? -0.85 : footed ? 0 : clamp(-r.vy * 0.022, -0.3, 0.3)) - this.pitch) * ease(12, dt)
    this.seen = r.out <= 0 && !(r.safe > 0.9 && r.stun <= 0 && Math.floor(time * 14) % 2)
  }

  apply(g, calm) {
    const { b: body, h: head, arms, legs, hip } = g.userData, p = this.joints, y = p[0] * hip / 0.92, q = this.squash * (calm ? 0.12 : 0.26)
    g.visible = this.seen; g.position.set(this.at.x, this.at.y, this.at.z); g.rotation.set(this.pitch, this.at.face, this.wall * 0.45 - this.tilt)
    g.scale.set(SIZE * (1 + q * 0.5), SIZE * (1 - q), SIZE * (1 + q * 0.5))
    body.position.y = y; body.rotation.set(p[1], p[2], 0); head.rotation.set(-p[1] * 0.8, p[4], 0)
    arms.forEach(([upper, fore], n) => { upper.rotation.set(p[5 + n * 3], 0, p[6 + n * 3]); fore.rotation.x = p[7 + n * 3] })
    legs.forEach(([thigh, shin], n) => { thigh.position.y = y; thigh.rotation.x = p[11 + n * 2]; shin.rotation.x = p[12 + n * 2] })
  }
}
