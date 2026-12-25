// The chase camera. It turns to follow the run, and hangs low when the racer jumps.
import * as T from 'three'
import { wrap } from './race.js'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k, dt) => 1 - Math.exp(-k * dt)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
/** Three ways to follow. Players can also set each number by hand. */
export const VIEWS = [{ id: 'close', name: 'Close', dist: 4.2, high: 1.6, wide: 62 }, { id: 'normal', name: 'Normal', dist: 5.6, high: 2.2, wide: 66 }, { id: 'far', name: 'Far', dist: 9, high: 4.4, wide: 66 }]
const { dist, high, wide } = VIEWS[1], DEFAULT = { dist, high, wide, swing: !calm }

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
  cut(yaw, y = 0) { Object.assign(this, { yaw, y, spin: 0, air: 0, roll: 0, kick: 0 }) }
  /** Centres the picture in the top left `w` by `h` pixels of the window, which is what the menu leaves free. `back` above 1 shows more around it. */
  aim(w, h, back = 1) { this.lens.setViewOffset(innerWidth, innerHeight, (innerWidth - back * w) / 2, (innerHeight - back * h) / 2, innerWidth * back, innerHeight * back) }
  get heading() { return this.yaw + this.spin }

  follow(r, pose, race, dt, dragging) {
    const { set, lens, look } = this, p = pose.at, speed = Math.hypot(r.vx, r.vz)
    if (speed > 1 && r.stun <= 0) this.yaw += Math.sin(wrap(Math.atan2(r.vx, r.vz) - this.yaw)) * Math.min(1, speed / 8) * 2 * dt
    if (!dragging) this.spin *= 1 - ease(0.8, dt)
    const up = r.on || r.out > 0 ? 0 : 1, fx = Math.sin(this.heading), fz = Math.cos(this.heading)
    this.air += (up - this.air) * ease(up ? 3 : 6, dt)
    this.y += (Math.max(p.y, this.sea + 2.4) - this.y) * ease(set.swing ? (up ? 2.6 : 9) : 7, dt)
    const far = set.dist + (set.swing ? speed * 0.07 : 0), x = p.x - fx * far, z = p.z - fz * far
    lens.position.set(x, Math.max(this.y + set.high - (set.swing ? this.air * 1.5 : 0), Math.max(race.floor(x, z), this.sea + 0.2) + 0.45), z)
    look.set(p.x + fx * 3.2, this.y + (p.y - this.y) * 0.7 + 1.35, p.z + fz * 3.2); lens.lookAt(look)
    this.roll += ((set.swing ? pose.tilt * 0.16 : 0) - this.roll) * ease(5, dt); lens.rotateZ(this.roll)
    this.kick += ((set.swing ? clamp(speed / 9, 0, 1.3) * 5 : 0) - this.kick) * ease(4, dt)
    // Tall screens need a wider lens to see the same width of level.
    lens.fov = set.wide + this.kick + (lens.aspect < 1 ? 12 : 0); lens.updateProjectionMatrix()
  }
}
