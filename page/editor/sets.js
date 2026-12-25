// Ready-made pieces of course, and the courses that people start from.
import { rowById, rowOf } from './parts.js'
import { added, routed, stepsOf } from './made.js'
import { floorAt } from './ground.js'
import { tidy } from './shapes.js'

/**
 * To add a piece, add a row. It is drawn looking down on it, running up the page: `z` goes from 0, where racers come in, to less than nothing.
 * `parts` are `[id, changes]`, with ids from parts.js. `out` is where racers leave it, and `turn` how many quarter turns clockwise they have made by then.
 */
const deck = (x0, x1, z0, z1, y = 0) => ['deck', { x0, x1, z0, z1, y }], fence = (x, z0, z1, y = 0) => ['rail', { x0: x, z0, x1: x, z1, y }], save = z => ['save', { x: 0, z }]
export const SETS = [
  { id: 'straight', name: 'Straight', about: 'A plain floor to run along.', parts: [deck(-6, 6, -14, 0)], out: { z: -14 } },
  { id: 'jump', name: 'Jump', about: 'A ramp, a gap, and somewhere to land.', parts: [deck(-6, 6, -9, 0), ['ramp', { x0: -6, x1: 6, z0: -9, z1: -5, y0: 1.5, y1: 0 }], deck(-6, 6, -26, -14), save(-19)], out: { z: -26 } },
  { id: 'bar', name: 'Spinning bar', about: 'A bar that goes round, for everyone to jump.', parts: [deck(-7, 7, -20, 0), ['spinner', { x: 0, z: -9, top: 1, half: 6 }], fence(-6.8, -20, 0), fence(6.8, -20, 0), save(-17)], out: { z: -20 } },
  { id: 'rafts', name: 'Rafts across a gap', about: 'Three rafts that drift from side to side.', parts: [deck(-6, 6, -6, 0), ['raft', { x: 0, z: -10.5, phase: 0 }], ['raft', { x: 0, z: -17, phase: 2.1 }], ['raft', { x: 0, z: -23.5, phase: 4.2 }], deck(-6, 6, -40, -28), save(-32)], out: { z: -40 } },
  { id: 'gated', name: 'Gate with a way round', about: 'One racer opens it. The slow path goes past it.', parts: [deck(-6, 6, -24, 0), ['path', { x0: 6, x1: 9.5, z0: -20, z1: -4, y: 0 }], ['gate', { x0: -6, x1: 6, z0: -12.3, z1: -11.7, y: 0, opens: { x: -2.5, z: -8 }, bolts: { x: 3, z: -16 } }], save(-20)], out: { z: -24 } },
  { id: 'barrels', name: 'Barrel run', about: 'Two barrels that roll to and fro.', parts: [deck(-6, 6, -22, 0), ['roller', { x: 0, z: -7, phase: 0 }], ['roller', { x: 0, z: -14, phase: 3.14 }], fence(-5.8, -22, 0), fence(5.8, -22, 0)], out: { z: -22 } },
  // Any nearer the edge, and a rival can be thrown off by the same one every time round.
  { id: 'poppers', name: 'Popping floor', about: 'Drums that jump out of the ground.', parts: [deck(-6, 6, -20, 0), ['popper', { x: -2, z: -6 }], ['popper', { x: 2, z: -7, phase: 2 }], ['popper', { x: 0, z: -11, phase: 4 }], ['popper', { x: -2, z: -15, phase: 3 }], ['popper', { x: 2, z: -15, phase: 1 }], fence(-5.8, -20, 0), fence(5.8, -20, 0)], out: { z: -20 } },
  { id: 'belts', name: 'Moving belts', about: 'One belt helps, and the other holds them back.', parts: [deck(-6, 6, -20, 0), ['belt', { x0: -5, x1: -0.5, z0: -16, z1: -4, push: 4 }], ['belt', { x0: 0.5, x1: 5, z0: -16, z1: -4, push: -4 }], save(-18)], out: { z: -20 } },
  { id: 'up', name: 'Up a level', about: 'A slope to a higher floor.', parts: [deck(-6, 6, -6, 0), ['ramp', { x0: -6, x1: 6, z0: -12, z1: -6, y0: 3, y1: 0 }], deck(-6, 6, -22, -12, 3)], out: { z: -22, y: 3 } },
  { id: 'down', name: 'Drop down', about: 'A long way down to a lower floor.', parts: [deck(-6, 6, -6, 0), deck(-6, 6, -24, -9, -3), save(-16)], out: { z: -24, y: -3 } },
  { id: 'right', name: 'Turn right', about: 'Sends the course to the right.', parts: [deck(-6, 6, -14, 0), deck(6, 14, -14, -2), ['bend', { x: 1, z: -7 }]], out: { x: 14, z: -8, turn: 1 } },
  { id: 'left', name: 'Turn left', about: 'Sends the course to the left.', parts: [deck(-6, 6, -14, 0), deck(-14, -6, -14, -2), ['bend', { x: -1, z: -7 }]], out: { x: -14, z: -8, turn: 3 } },
]
export const setById = id => SETS.find(s => s.id === id)

/** Where the course ends now: the far edge of the floor under the finish, the way it runs there, and how high it is. */
export function tail(level) {
  const steps = stepsOf(level), end = steps.at(-1), { route, finish } = level, leg = route[finish - 1] ?? route[0], floor = floorAt(level, end.x, end.z), dx = end.x - leg.x, dz = end.z - leg.z
  const turn = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : dz > 0 ? 2 : 0; if (!floor) return { x: end.x, y: 0, z: end.z, turn }
  const b = rowOf('blocks', floor.part)?.shape.box(floor.part) ?? { x0: end.x, x1: end.x, z0: end.z, z1: end.z }, { x: ex, z: ez } = end
  return { y: floor.y, turn, ...[{ x: ex, z: b.z0 }, { x: b.x1, z: ez }, { x: ex, z: b.z1 }, { x: b.x0, z: ez }][turn] }
}

/** The parts of a piece, put down at a spot. */
export function laid(set, at) {
  return set.parts.map(([id, o]) => { const r = rowById(id); let p = { ...r.make({ x: 0, y: 0, z: 0 }), ...o }; for (let i = 0; i < at.turn; i++) p = r.shape.turn(p, 0, 0); return [r.key, r.shape.lift(r.shape.move(p, at.x, at.z), at.y)] })
}
function exit(set, at) { let { x = 0, z, y = 0, turn = 0 } = set.out; for (let i = 0; i < at.turn; i++) [x, z] = [-z, x]; return { x: at.x + x, z: at.z + z, y: at.y + y, turn: (at.turn + turn) % 4 } }
const AHEAD = [[0, -1], [1, 0], [0, 1], [-1, 0]]

/** Joins a piece on to the end of a course, and moves the finish to the end of it. The old finish becomes a save point. */
export function extended(level, set) {
  const at = tail(level), steps = stepsOf(level), old = steps.at(-1), way = exit(set, at), [dx, dz] = AHEAD[way.turn], parts = laid(set, at), saves = parts.filter(([key]) => key === 'steps').map(([, p]) => p), before = steps.at(-2)
  // Save points close together are no use to anyone.
  const keep = Math.hypot(before.x - old.x, before.z - old.z) > 12 && set.id !== 'straight' ? [{ ...old, kind: 'save' }] : []
  const { level: next, ids } = added({ ...level, steps: undefined }, parts.filter(([key]) => key !== 'steps'))
  // The finish stands back from the edge, so that everyone has room to stop.
  const end = { kind: 'finish', x: tidy(way.x - dx * 4), z: tidy(way.z - dz * 4) }
  // Going down again and again would end up under the water.
  return { level: { ...next, sea: tidy(Math.min(next.sea, way.y - 3)), steps: [...steps.slice(0, -1), ...keep, ...saves.filter(s => Math.hypot(s.x - end.x, s.z - end.z) > 6), end] }, ids }
}

const first = { name: 'My course', place: 'pier', colours: 'day', sea: -5.4 }
/** The least a course can be: one floor, with a start and a finish. */
export const empty = (name = first.name) => routed({ ...first, name, blocks: [{ x0: -7, x1: 7, z0: -14, z1: 8, y: 0, look: 'Deck' }], finish: 1, route: [{ x: 0, z: 0, save: true }, { x: 0, z: -9 }], steps: [{ kind: 'start', x: 0, z: 3 }, { kind: 'finish', x: 0, z: -10 }] })
/** A short course that works, to change into something else. */
export const example = name => ['jump', 'bar'].reduce((l, id) => routed(extended(l, setById(id)).level), empty(name))
