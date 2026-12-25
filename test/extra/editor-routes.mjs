// Works out the way round many courses, and races rivals round them. Every rival MUST finish every one.
import assert from 'node:assert/strict'
import { rules } from '../course.mjs'
import { planOf, routed, stepsOf } from '../../page/editor/made.js'
import { KEYS, rowOf } from '../../page/editor/parts.js'
import { reach } from '../../page/editor/route.js'
import { problems } from '../../page/editor/problems.js'
import { SETS, empty, extended, setById, tail } from '../../page/editor/sets.js'
import { bytesOf } from '../../page/editor/share.js'

const load = await rules(), CHAINS = +process.argv[2] || 24
let n = +process.argv[3] || 5; const roll = () => (n = n * 48271 % 2147483647) / 2147483647
const length = ({ route, finish }) => { let l = 0; for (let i = 1; i <= finish; i++) l += Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z); return l }
/** Races rivals round a level. Returns how many finished, how many times they fell, and where the others were. */
function race(level, races = 2, seconds = 60 + length(level) / 2.5) {
  const course = load.bytes(bytesOf(level)); let done = 0, falls = 0; const lost = []
  for (let k = 0; k < races; k++) {
    const r = course.start({ seed: 1 + roll() * 1e6 | 0, people: 0, total: 6 }); for (let i = 0; i < seconds * 60 && !r.racers.every(m => m.finish); i++) r.step()
    for (const m of r.racers) { falls += m.falls; m.finish ? done++ : lost.push(`${m.x.toFixed(0)},${m.z.toFixed(0)}`) } r.close()
  }
  return { done, falls, lost, all: races * 6 }
}
const fine = (level, what, races) => { const stop = problems(level).filter(w => w.stop); assert.deepEqual(stop, [], what); const r = race(level, races); assert.equal(r.done, r.all, `${what}: rivals stopped at ${r.lost.join(' ')} in ${JSON.stringify(level)}`); return r }

// Gaps as wide as the editor allows. Anything it calls a gap that can be jumped MUST be one that they do jump.
let gaps = 0
for (const up of [-3, -1.5, -0.5, 0, 0.5, 1]) for (const slope of [0, 0.25, 0.4]) {
  const wide = Math.floor((reach(up, slope) - 0.15) * 2) / 2, high = slope * 8, edge = -20; if (wide < 1) continue
  const level = routed({ ...empty(), blocks: [{ x0: -7, x1: 7, z0: edge, z1: 8, y: 0 }, { x0: -7, x1: 7, z0: edge - wide - 20, z1: edge - wide, y: high + up }], ...(slope && { ramps: [{ x0: -7, x1: 7, z0: edge, z1: edge + 8, y0: high, y1: 0 }] }), steps: [{ kind: 'start', x: 0, z: 3 }, { kind: 'finish', x: 0, z: edge - wide - 15 }] })
  const r = fine(level, `a gap of ${wide} m, ${up} m up, off a slope of ${slope}`, 3); assert.ok(r.falls <= r.all, `a gap of ${wide} m, ${up} m up, off a slope of ${slope}: ${r.falls} falls`); gaps++
}

// Each ready-made piece, then pieces joined on to each other at random, up to courses longer than any in the game.
const join = ids => ids.reduce((l, id) => routed(extended(l, setById(id)).level), empty())
for (const s of SETS) fine(join([s.id, 'straight']), s.name)
for (const [ids, way] of [[['right', 'jump'], 1], [['left', 'bar'], 3], [['right', 'right', 'straight'], 2], [['right', 'left', 'up'], 0]]) assert.equal(tail(join(ids)).turn, way, `${ids} goes the right way`)
const boxes = l => KEYS.flatMap(k => (k === 'steps' ? [] : l[k] ?? []).map(p => ({ p, b: rowOf(k, p).reach?.(p) ?? rowOf(k, p).shape.box(p) })))
/** Whether the last piece lies over or under an earlier one, which nobody would build. The one just before it MAY touch it. */
const crossed = (next, before, last) => { const old = new Set(before.map(o => o.p)), late = new Set(last.map(o => o.p)); return boxes(next).some(({ p, b }) => !old.has(p) && before.some(({ p: q, b: a }) => !late.has(q) && a.x0 < b.x1 + 1 && a.x1 > b.x0 - 1 && a.z0 < b.z1 + 1 && a.z1 > b.z0 - 1)) }
let longest = 0, far = 0, fell = 0, raced = 0
for (let k = 0; k < CHAINS; k++) {
  const many = k % 4 === 3 ? 30 : 3 + roll() * 6 | 0; let level = empty(), last = boxes(level); const ids = []
  for (let tries = 0; ids.length < many && tries < many * 4; tries++) { const s = SETS[roll() * SETS.length | 0], next = routed(extended(level, s).level); const now = boxes(level); if (crossed(next, now, last)) continue; const old = new Set(now.map(o => o.p)); level = next; last = boxes(next).filter(o => !old.has(o.p)); ids.push(s.id) }
  const r = fine(level, ids.join(', ')), l = length(level); longest = Math.max(longest, l); if (l > 400) far++; fell += r.falls; raced += r.all
}
assert.ok(far >= CHAINS / 8, 'long courses were tried too')

// What the buttons beside a problem do MUST put it right.
const gap = routed({ ...empty(), blocks: [...empty().blocks, { x0: -7, x1: 7, z0: -50, z1: -26, y: 0 }], steps: [{ kind: 'start', x: 0, z: 3 }, { kind: 'finish', x: 0, z: -45 }] })
const gate = o => routed({ ...empty(), blocks: [{ x0: -6, x1: 6, z0: -40, z1: 8, y: 0 }], gates: [{ x0: -6, x1: 6, z0: -15.3, z1: -14.7, y: 0, opens: { x: 2, z: -10 }, bolts: { x: -2, z: -20 }, ...o }], steps: [{ kind: 'start', x: 0, z: 3 }, { kind: 'finish', x: 0, z: -35 }] })
const sunk = routed({ ...empty(), blocks: [{ x0: -7, x1: 7, z0: -30, z1: 8, y: -6 }] })
const backwards = gate({ opens: { x: 2, z: -20 }, bolts: { x: -2, z: -10 } })
for (const [name, broken] of [['Fill the gap', gap], ['Make a way round', gate()], ['Turn it round', backwards], ['Lower the water', sunk]]) {
  let level = broken, tries = 0; assert.ok(problems(level).some(w => w.fix?.name === name), `${name} is offered`)
  // Turning a gate round can show that it needs a way round as well.
  for (let w; (w = problems(level).find(w => w.fix)); tries++) { assert.ok(tries < 3, `${name} never ends`); level = routed(w.fix.make(level)) }
  fine(level, name)
}
assert.equal(planOf(gate()).detours.length, 0); assert.ok(stepsOf(gap).length === 2)

// A page can load and race levels all day.
const { memory } = load.rules, level = join(['jump', 'gated', 'bar']), turn = () => { for (let i = 0; i < 1500; i++) load.bytes(bytesOf(level)).start({ seed: i, people: 1, total: 6 }).close() }
turn(); const size = memory.buffer.byteLength; turn(); assert.equal(memory.buffer.byteLength, size, 'loading levels again and again uses no more memory')
console.log(`ok   editor routes: ${gaps} gaps at their widest, ${CHAINS} courses up to ${longest | 0} m, ${raced} rivals all finished with ${fell} falls`)
