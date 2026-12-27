// The chase camera. It turns for what the player does, never for the way round.
import * as T from 'three'
import { wrap } from './race.js'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k, dt) => 1 - Math.exp(-k * dt)
/** Three ways to follow. Players can also set each number by hand. */
export const VIEWS = [{ id: 'close', name: 'Close', dist: 4.2, high: 1.6, wide: 62 }, { id: 'normal', name: 'Normal', dist: 5.6, high: 2.2, wide: 66 }, { id: 'far', name: 'Far', dist: 9, high: 4.4, wide: 66 }]
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const { dist, high, wide } = VIEWS[1], DEFAULT = { dist, high, wide, swing: !calm }

/** Radians a second that it comes round while the racer runs 45 degrees across the view. */
const TURN = 1.8

export class Chase {
  /** `sea` is the height of the water. The camera stays above it. */
  constructor() {
    this.sea = 0
    this.set = { ...DEFAULT }
    try { Object.assign(this.set, JSON.parse(localStorage.pierCam || '{}')) } catch {}
    this.lens = new T.PerspectiveCamera(66, 1.6, 0.2, 700); this.look = new T.Vector3(); this.cut(Math.PI)
  }
  save() { try { localStorage.pierCam = JSON.stringify(this.set) } catch {} }
  /** Snaps behind a racer who faces `yaw`. */
  cut(yaw, y = 0) { Object.assign(this, { heading: yaw, y, level: y, looked: 0, safe: 0, kick: 0, trauma: 0, push: 0 }) }
  /** A hit: a shudder and a quick push in. Nothing with camera swing off. */
  jolt(shudder, push) { if (this.set.swing) { this.trauma = Math.min(1, this.trauma + shudder); this.push = Math.max(this.push, push) } }
  /** MUST be called straight after `follow`, which sets the lens afresh. */
  shake(time, dt) {
    const s = this.trauma * this.trauma, wob = n => Math.sin(time * n) * Math.sin(time * n * 2.3 + n), lens = this.lens
    lens.rotateX(wob(47) * 0.035 * s); lens.rotateY(wob(61) * 0.035 * s); lens.rotateZ(wob(53) * 0.05 * s)
    if (this.push) { lens.fov -= this.push * 6; lens.updateProjectionMatrix() }
    this.trauma = Math.max(0, this.trauma - dt * 2.6); this.push = Math.max(0, this.push - dt * 6)
  }
  /** The player turns it by hand. It stays where they leave it. */
  turn(by) { if (by) { this.heading += by; this.looked = 0.5 } }
  /** Centres the picture in the top left `w` by `h` pixels of the window, which is what the menu leaves free. `back` above 1 shows more around it. */
  aim(w, h, back = 1) { this.lens.setViewOffset(innerWidth, innerHeight, (innerWidth - back * w) / 2, (innerHeight - back * h) / 2, innerWidth * back, innerHeight * back) }

  follow(r, pose, race, dt) {
    const { set, lens, look } = this, p = pose.at, speed = Math.hypot(r.vx, r.vz)
    // Only a return to a save point makes a racer this safe. They then face the way on.
    if (r.safe > 2.2 && this.safe <= 2.2) this.heading = r.face
    this.safe = r.safe
    this.looked -= dt
    // It MUST NOT turn for a racer who runs straight to one side, or holding that key would circle.
    const off = wrap(Math.atan2(r.vx, r.vz) - this.heading)
    if (this.looked <= 0 && speed > 1 && r.stun <= 0 && Math.abs(off) < Math.PI / 2) this.heading += Math.sin(2 * off) * Math.min(1, speed / 8) * TURN * dt
    const fx = Math.sin(this.heading), fz = Math.cos(this.heading)
    // The camera MUST NOT rise with an ordinary jump, or the jump barely shows and looks floaty.
    this.level = r.on || r.out > 0 ? p.y : clamp(this.level, p.y - 2.2, p.y)
    this.y += (Math.max(this.level, this.sea + 2.4) - this.y) * ease(9, dt)
    const far = set.dist + (set.swing ? speed * 0.07 : 0), x = p.x - fx * far, z = p.z - fz * far
    lens.position.set(x, Math.max(this.y + set.high, Math.max(race.floor(x, z), this.sea + 0.2) + 0.45), z)
    look.set(p.x + fx * 3.2, this.y + (p.y - this.y) * 0.2 + 1.35, p.z + fz * 3.2); lens.lookAt(look)
    this.kick += ((set.swing ? clamp(speed / 9, 0, 1.3) * 5 : 0) - this.kick) * ease(4, dt)
    // Tall screens need a wider lens to see the same width of level.
    lens.fov = set.wide + this.kick + (lens.aspect < 1 ? 12 : 0); lens.updateProjectionMatrix()
  }
}
