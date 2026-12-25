// The camera behind the menu. It watches the rivals from one place for a few seconds, then from another.
import * as T from 'three'

const ease = (k, dt) => 1 - Math.exp(-k * dt)
/** Seconds a shot lasts, and how soon a fall can end one. */
const LONG = 6, SOONEST = 1.5
/** Metres behind the runner (less than nothing is in front), above and to one side, the lens, and radians a second round them. */
const SHOTS = [
  { back: -8, high: 2.8, side: 2.5, wide: 52, turn: 0 },
  { back: 9, high: 5, side: -3, wide: 60, turn: 0 },
  { back: 2, high: 3.4, side: 6, wide: 54, turn: 0 },
  { back: 8, high: 12, side: 8, wide: 55, turn: 0.1 },
]

/** Which way the course runs, this far along it. */
function heading(route, along) {
  let far = 0, yaw = Math.PI
  for (let i = 1; i < route.length && far <= Math.max(0, along); i++) { const dx = route[i].x - route[i - 1].x, dz = route[i].z - route[i - 1].z; far += Math.hypot(dx, dz); yaw = Math.atan2(dx, dz) }
  return yaw
}
const running = r => r.out <= 0 && !r.finish
/** The runner with the most company, so that there is something to see. */
function busiest(racers) {
  let best = 0, most = -1
  racers.forEach((r, i) => { const near = racers.filter(o => running(o) && Math.hypot(o.x - r.x, o.z - r.z) < 10).length; if (running(r) && near > most) { most = near; best = i } })
  return best
}

export class Film {
  constructor() { this.cut(); this.shot = -1; this.goal = new T.Vector3(); this.look = new T.Vector3(); this.seen = new T.Vector3() }
  /** The next frame starts a new shot. */
  cut() { this.left = 0; this.who = 0; this.first = true }

  /** Moves the lens, and returns the spot it looks at. */
  follow(lens, race, poses, level, dt) {
    this.left -= dt
    const fresh = this.left <= 0 || !race.racers[this.who] || !running(race.racers[this.who]) && this.left < LONG - SOONEST
    // An island trip starts under an arch, so its first shot MUST be the high one.
    if (fresh) { this.left = LONG; this.shot = this.first && race.island ? SHOTS.length - 1 : (this.shot + 1) % SHOTS.length; this.first = false; this.who = busiest(race.racers); this.yaw = heading(level.route, race.racers[this.who].along); this.round = 0 }
    const s = SHOTS[this.shot], p = poses[this.who].at, yaw = this.yaw + (this.round += s.turn * dt), fx = Math.sin(yaw), fz = Math.cos(yaw)
    const x = p.x - fx * s.back + fz * s.side, z = p.z - fz * s.back - fx * s.side, ground = Math.max(p.y, level.sea + 1)
    let y = ground + s.high
    // Anything solid between the lens and the runner lifts the lens over it.
    for (let t = 0; t < 0.8; t += 0.2) y = Math.max(y, (race.floor(x + (p.x - x) * t, z + (p.z - z) * t) + 0.8 - (ground + 1) * t) / (1 - t))
    this.goal.set(x, y, z); this.seen.set(p.x + fx * 1.5, ground + 0.9, p.z + fz * 1.5)
    if (fresh) { lens.position.copy(this.goal); this.look.copy(this.seen) } else { lens.position.lerp(this.goal, ease(5, dt)); this.look.lerp(this.seen, ease(8, dt)) }
    lens.lookAt(this.look)
    // Tall screens need a wider lens to see the same width of level.
    lens.fov = s.wide + (lens.aspect < 1 ? 14 : 0); lens.updateProjectionMatrix()
    return this.look
  }
}
