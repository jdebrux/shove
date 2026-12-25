// Makes thousands of random changes to courses, the way the editor does. No change may lose anything, or make a level that harms the rules.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { rules } from '../course.mjs'
import { Made, added, from, lifted, moved, named, part, removed, row, stepsOf, swap, turned } from '../../page/editor/made.js'
import { KEYS, PARTS } from '../../page/editor/parts.js'
import { NONE, groundAt, solids } from '../../page/editor/ground.js'
import { problems } from '../../page/editor/problems.js'
import { SETS, empty, example, extended, laid } from '../../page/editor/sets.js'
import { bytesOf, vet } from '../../page/editor/share.js'
import { grip } from '../../page/editor/shapes.js'

const load = await rules(), CHANGES = +process.argv[2] || 120
let n = +process.argv[3] || 11; const roll = () => (n = n * 48271 % 2147483647) / 2147483647, any = list => list[roll() * list.length | 0], half = (a, b) => Math.round((a + roll() * (b - a)) * 2) / 2
/** The course the rules make of a level, or null if they refuse it. A trap is neither, and fails the check. */
const accepted = level => { try { return load.bytes(bytesOf(level)) } catch (e) { assert.match(e.message, /could not be loaded/, `the rules broke: ${e.message}`); return null } }

/** One change, of any kind the editor can make. */
function change(made) {
  const { level } = made, all = KEYS.flatMap(k => (level[k] ?? []).map((_, i) => named(k, i))).filter(id => row(level, id)), ids = roll() < 0.75 ? [any(all)] : [any(all), any(all)], [id] = ids, r = row(level, id), p = part(level, id), near = any(stepsOf(level)), at = { x: near.x + half(-25, 25), y: any([0, 0, 0, 3, -2]), z: near.z + half(-25, 25) }
  switch (roll() * 11 | 0) {
    case 0: case 1: { const r = any(PARTS.filter(r => !r.only)); return added(level, [[r.key, r.make(at)]]).level }
    case 2: return moved(level, ids, half(-6, 6), half(-6, 6))
    case 3: return lifted(level, ids, half(-3, 3))
    case 4: return turned(level, ids)
    case 5: return removed(level, ids)
    case 6: { const side = any(r.shape.sides(p)); if (!side) return level; const g = grip(r.shape, p, side); return swap(level, { [id]: r.shape.size(p, side, { x: g.x + half(-9, 9), z: g.z + half(-9, 9) }, 1) }) }
    case 7: { const a = any(r.asks); if (!a) return level; return swap(level, { [id]: a.act ? a.act(p) : a.choices ? a.set(p, any(a.choices)[1]) : a.set(p, Math.min(a.max, Math.max(a.min, a.get(p) + any([-1, 1]) * a.step))) }) }
    case 8: return added(level, laid(any(SETS), { ...at, turn: roll() * 4 | 0 })).level
    case 9: return extended(level, any(SETS)).level
    default: { const w = any(problems(level).filter(w => w.fix)); return w?.fix.make(level) ?? level }
  }
}

// Things from a newer game, or made by hand, which the editor knows nothing about.
const strange = { trampolines: [{ x: 1, z: 2, bounce: 'high', more: [null, { a: 1 }] }], weather: { rain: true }, note: '<b>hello</b>' }
const starts = [['empty', () => empty()], ['example', () => example()], ...['pier', 'station'].map(id => [id, () => JSON.parse(fs.readFileSync(`levels/${id}.json`))])]
let changes = 0, played = 0, refused = 0, spots = 0, tooBig = 0
for (let round = 0; round < 24; round++) {
  const [name, make] = starts[round % 6 < 2 ? round % 6 : round % 12 === 4 ? 2 : round % 12 === 10 ? 3 : 1], first = { ...make(), ...strange }
  // These rules refuse a kind of prop they do not know, but the editor MUST keep it for a game that does.
  const unknown = round % 6 === 5, odd = { kind: unknown ? 'Statue' : 'Arch', x: 3, z: 4, turn: 0, size: 1, made: 'of brass' }; first.props = [odd, ...first.props ?? []]
  const was = structuredClone(first), made = new Made(first), start = made.level, seen = [made.level], many = name === 'station' ? CHANGES / 6 : CHANGES
  for (let i = 0; i < many; i++) {
    // Undoing part of the way and going on from there is where a history goes wrong.
    if (roll() < 0.06) { const back = Math.min(made.past.length, 1 + roll() * 4 | 0); for (let k = 0; k < back; k++) { made.undo(); seen.pop() } assert.equal(made.level, seen.at(-1)) }
    // People mostly take back what broke their course, so most courses here stay fit to race.
    if (roll() < 0.8 && problems(made.level).some(w => w.stop) && made.undo() !== null) seen.pop()
    const next = change(made); if (next === made.level) continue
    if (!made.change(next, [])) { tooBig++; continue }
    const { level } = made; changes++; seen.push(level)
    for (const k in strange) assert.deepEqual(level[k], strange[k], `${k} was lost`)
    if (unknown) assert.ok(level.props.includes(odd), 'a part that has no row was lost')
    assert.deepEqual(vet(bytesOf(level)), JSON.parse(JSON.stringify({ place: 'pier', colours: 'day', ...level })), 'a saved course comes back as it was')
    const stop = problems(level).filter(w => w.stop), course = accepted(level)
    if (unknown) { assert.equal(course, null); continue }
    if (!stop.length) assert.ok(course, `${name} ${round}.${i}: the rules refuse a course that has no problems: ${JSON.stringify(level)}`)
    if (!course) { refused++; continue }
    if (!stop.length) { played++; const s = stepsOf(level), at = any(s); assert.ok(accepted(from(level, { x: at.x + half(-9, 9), z: at.z + half(-9, 9) })), 'a test can start anywhere') }
    // What the editor takes for ground MUST be what the rules take for ground.
    const race = course.start({ seed: 1, people: 0, total: 6 }), { rounds } = solids(level); if (i % 4 === 0) for (let k = 0; k < 40; k++) {
      const s = any(level.route), x = s.x + roll() * 30 - 15, z = s.z + roll() * 30 - 15
      if (rounds.some(p => Math.hypot(p.x - x, p.z - z) < p.r + 0.1) || (level.rafts ?? []).some(p => Math.abs(p.x - x) < p.half_x + Math.abs(p.swing) + 1 && Math.abs(p.z - z) < p.half_z + Math.abs(p.swing) + 1) || (level.gates ?? []).some(g => x > g.x0 - 1 && x < g.x1 + 1 && z > g.z0 - 1 && z < g.z1 + 1)) continue
      const theirs = race.floor(x, z), ours = groundAt(level, x, z); spots++; assert.ok(ours === NONE ? theirs <= level.sea : Math.abs(ours - theirs) < 0.01, `ground at ${x}, ${z}: ${ours} here, ${theirs} in the rules`)
    }
    for (let k = 0; k < 30; k++) race.step(); race.close()
  }
  while (made.redo() !== null); const last = made.level; let back = 0; while (made.undo() !== null) back++
  assert.equal(made.level, start); assert.deepEqual(made.level, { ...was, steps: stepsOf(was) }, 'undoing everything gives back the first course'); assert.deepEqual(first, was, 'nothing is changed in place')
  while (made.redo() !== null) back--; assert.equal(back, 0); assert.equal(made.level, last)
}
// Taking away all that can be taken away leaves what the editor does not know, wherever it was in its list.
const mixed = { ...example(), ...strange }; mixed.props = [{ kind: 'Arch', x: 0, z: 0 }, { kind: 'Statue', x: 1, z: 1 }, { kind: 'Tower', x: 9, z: 0 }]; mixed.blocks = [{ look: 'Glass', x0: 0, x1: 1, z0: 0, z1: 1, y: 9 }, ...mixed.blocks]
const bare = removed(mixed, KEYS.flatMap(k => (mixed[k] ?? []).map((_, i) => named(k, i)))); assert.deepEqual([bare.props, bare.blocks], [[mixed.props[1]], [mixed.blocks[0]]]); assert.deepEqual(stepsOf(bare).map(s => s.kind), ['start', 'finish']); for (const k in strange) assert.deepEqual(bare[k], strange[k])
// A course can be too big to race, and a change can be too big to make.
const posts = many => Array.from({ length: many }, (_, i) => ({ x: i % 40 * 3 - 60, z: 60 + (i / 40 | 0) * 3, radius: 1, top: 1 })), full = new Made(example())
assert.ok(full.change({ ...full.level, posts: posts(1990) })); assert.ok(problems(full.level).some(w => w.stop && /too many pieces/.test(w.text))); assert.equal(accepted(full.level), null)
const kept = full.level; assert.equal(full.change({ ...kept, posts: posts(2100) }), false); assert.equal(full.level, kept); assert.equal(full.past.length, 1)
assert.ok(changes > CHANGES * 10 && played > changes / 6 && refused > 0 && spots > changes, `too little was tried: ${JSON.stringify({ changes, played, refused, spots })}`)
console.log(`ok   editor: ${changes} random changes, ${played} of them fit to race, ${refused} refused and explained, ${tooBig} too big, ground compared at ${spots} spots`)
