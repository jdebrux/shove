// What a hit looks like: bodies that freeze, tumble, lie flat and roll out, a flash where it lands, and a ring under whoever a shove would go for.
import * as T from 'three'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
/** Seconds to get up at the end of a knockdown, and seconds a roll-out takes. ROLL MUST match rules/fight.blood. */
const RISE = 0.2, ROLL = 0.35

export function buildHits(scene) {
  const root = new T.Group(); scene.add(root)
  const flat = (colour, opacity = 1) => new T.MeshBasicMaterial({ color: colour, transparent: opacity < 1, opacity, depthWrite: opacity === 1, side: T.DoubleSide })
  const mesh = (geometry, material) => { const m = new T.Mesh(geometry, material); m.visible = false; root.add(m); return m }
  const ring = mesh(new T.TorusGeometry(0.85, 0.07, 8, 36).rotateX(Math.PI / 2), flat('#2350d8'))
  const flashes = Array.from({ length: 10 }, () => ({ left: 0, size: 1, m: mesh(new T.TorusGeometry(0.6, 0.11, 6, 28), flat('#ffffff', 0.9)) }))
  const spin = []
  let next = 0, last = 0, passed = 0

  return {
    root,
    flash(x, y, z, size) { const f = flashes[next = (next + 1) % flashes.length]; Object.assign(f, { left: 1, size }); f.m.position.set(x, y, z) },

    /** MUST be called once a frame, before the bodies. `time` stands still while the game is paused, and so do they. */
    frame(time, lens, aim) {
      passed = clamp(time - last, 0, 0.1); last = time
      ring.visible = !!aim; if (aim) ring.position.set(aim.x, aim.y + 0.08, aim.z)
      for (const f of flashes) { f.m.visible = f.left > 0; if (!f.m.visible) continue; f.left -= passed * 6; f.m.quaternion.copy(lens.quaternion); f.m.scale.setScalar(f.size * (1.9 - f.left)); f.m.material.opacity = Math.max(0, f.left) }
    },

    /** Turns a body that `Pose.apply` has just placed. */
    body(g, pose, r, i, time) {
      const flying = r.floored && r.stun > 0 && !r.on
      spin[i] = r.stop ? spin[i] ?? 0 : flying ? (spin[i] ?? 0) + passed * (4 + Math.hypot(r.vx, r.vz) * 0.45) : 0
      // A tumble when thrown, and a forward roll on getting out of it, both about the middle of the body.
      const turn = r.rolling > 0 ? (1 - r.rolling / ROLL) * Math.PI * 2 : flying ? -spin[i] : 0
      if (turn) {
        const off = 0.7 * Math.sin(turn)
        g.rotation.x = turn; g.position.y += 0.7 * (1 - Math.cos(turn)); g.position.x -= Math.sin(pose.at.face) * off; g.position.z -= Math.cos(pose.at.face) * off
      }
      if (r.live > 0) g.rotation.x += 0.4
      // Flat on their back while floored, and up over the last moment.
      const down = r.floored && r.stun > 0 && r.on ? clamp(r.stun / RISE, 0, 1) : 0
      if (down) { g.rotation.x += (-Math.PI / 2 - g.rotation.x) * down; g.position.y += 0.45 * down }
      // Both sides of a hit squash and shudder while they are frozen.
      if (r.stop) { g.scale.x *= 1.16; g.scale.y *= 0.86; g.scale.z *= 1.16; g.position.x += Math.floor(time * 60) % 2 ? 0.07 : -0.07 }
    },
  }
}
