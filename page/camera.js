// The chase camera. On a course it turns with the way round, never with the keys, or holding one would circle.
import * as T from 'three'
import { wrap } from './race.js'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k, dt) => 1 - Math.exp(-k * dt)
/** Three ways to follow. Players can also set each number by hand. */
export const VIEWS = [{ id: 'close', name: 'Close', dist: 4.2, high: 1.6, wide: 62 }, { id: 'normal', name: 'Normal', dist: 5.6, high: 2.2, wide: 66 }, { id: 'far', name: 'Far', dist: 9, high: 4.4, wide: 66 }]
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const { dist, high, wide } = VIEWS[1], DEFAULT = { dist, high, wide, swing: !calm }

/** Which way the route runs from `along` metres into it to a little further on, which rounds off its corners. */
function ahead(route, along) {
  const spot = far => {
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1], b = route[i], long = Math.hypot(b.x - a.x, b.z - a.z)
      if (far <= long || i === route.length - 1) return [a.x + (b.x - a.x) * far / long, a.z + (b.z - a.z) * far / long]
      far -= long
    }
  }
  const [x, z] = spot(along + 1), [u, v] = spot(along + 11)
  return Math.atan2(u - x, v - z)
}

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
  cut(yaw, y = 0) { Object.assign(this, { yaw, y, level: y, spin: 0, kick: 0 }) }
  /** Centres the picture in the top left `w` by `h` pixels of the window, which is what the menu leaves free. `back` above 1 shows more around it. */
  aim(w, h, back = 1) { this.lens.setViewOffset(innerWidth, innerHeight, (innerWidth - back * w) / 2, (innerHeight - back * h) / 2, innerWidth * back, innerHeight * back) }
  get heading() { return this.yaw + this.spin }

  /** `route` is the course's way round, or null where there is none and the camera follows the racer instead. */
  follow(r, pose, race, dt, dragging, route) {
    const { set, lens, look } = this, p = pose.at, speed = Math.hypot(r.vx, r.vz)
    // It MUST stay put while the racer does.
    if (route && speed > 1) this.yaw += Math.sin(wrap(ahead(route, r.along) - this.yaw)) * 2.5 * dt
    else if (!route && speed > 1 && r.stun <= 0) this.yaw += Math.sin(wrap(Math.atan2(r.vx, r.vz) - this.yaw)) * Math.min(1, speed / 8) * 2 * dt
    if (!dragging) this.spin *= 1 - ease(0.8, dt)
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
