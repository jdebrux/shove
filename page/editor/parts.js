// Every part a course can have, and everything the editor needs to know about it.
import { BARREL, BELT, BOX, CURL, GATE, LINE, RAFT, SLOPE, round, tidy } from './shapes.js'

/**
 * To add a part, add a row. Its picture is drawn from `make`, so it needs no artwork. A part with no row is kept, but cannot be changed.
 * - `id`, `name`, `about`: `about` says what it does, in a few words. `tab`: where it is in the palette.
 * - `key`: the list it lives in. `is(p)`: which entries of that list are this part, if there is more than one kind.
 * - `shape`: how it is moved and sized, from shapes.js. `make(at)`: a new one at a spot whose ground is `at.y`.
 * - `sits`: true if it stands on the ground, and so moves up and down with it.
 * - `asks`: its settings, in plain words. Use `count`, `pick` or `own` below.
 * - `floor(p)`: the ground it makes, as boxes whose `y` is a height or a function. `stops(p)`: what racers cannot go through.
 * - `bare`: what the rules take for anything left out of a part. `flat`: true if it needs one flat floor under all of it.
 * - `drift(p, t)`: how far it has moved by a time, so that the editor can show it. `reach(p)`: the space it sweeps.
 */
export const TABS = [{ id: 'sets', name: 'Ready-made' }, { id: 'ground', name: 'Ground' }, { id: 'danger', name: 'Dangers' }, { id: 'things', name: 'Extras' }, { id: 'way', name: 'Start and finish' }]

/** A number with a smaller and a bigger button. `from` measures it from the ground under the part. */
const count = (ask, key, min, max, step, o = {}) => ({ ask, min, max, step, unit: 'm', get: p => p[key] * (o.twice ? 2 : 1), set: (p, v) => ({ ...p, [key]: tidy(v / (o.twice ? 2 : 1)) }), ...o })
/** A few choices, each with a word for it. */
const pick = (ask, key, choices, o = {}) => ({ ask, choices, get: p => p[key] ?? choices[0][1], set: (p, v) => ({ ...p, [key]: v }), ...o })
/** Something the part can do to itself, as a button. */
const own = (ask, act) => ({ ask, act })
const tall = (ask, key, min, max, step = 0.5) => count(ask, key, min, max, step, { from: true })

/** The way a part turns or drifts is the sign of its speed, so choosing a speed keeps it. */
const speed = (...words) => pick('How fast', 'rate', words, { get: p => Math.abs(p.rate), set: (p, v) => ({ ...p, rate: p.rate < 0 ? -v : v }) })
/** Moving parts that start together are dull, and easier to run past. */
const turns = pick('When it goes', 'phase', [['First', 0], ['Second', 2.1], ['Third', 4.2]])
const ways = (side, along) => pick('Which way it goes', 'turned', [[side, false], [along, true]])
const sway = (p, t) => { const d = Math.sin(t * p.rate + (p.phase ?? 0)) * p.swing; return p.turned ? { x: 0, z: d } : { x: d, z: 0 } }
const sweep = shape => p => { const b = shape.box(p), s = Math.abs(p.swing); return p.turned ? { ...b, z0: b.z0 - s, z1: b.z1 + s } : { ...b, x0: b.x0 - s, x1: b.x1 + s } }

const looks = look => ({ key: 'blocks', bare: { look: 'Deck' }, is: p => (p.look ?? 'Deck') === look, shape: BOX, floor: p => [p] })
const around = (at, x, z) => ({ x0: tidy(at.x - x), x1: tidy(at.x + x), z0: tidy(at.z - z), z1: tidy(at.z + z) })
const pillar = look => ({ key: 'posts', bare: { look: 'Keep' }, tab: 'things', is: p => (p.look ?? 'Keep') === look, shape: round(p => p.radius, 'top', p => [-3, 0]), sits: true, make: at => ({ x: at.x, z: at.z, radius: 1.2, top: at.y + 3, look }), asks: [count('How wide', 'radius', 1, 6, 0.5, { twice: true }), tall('How tall', 'top', 1, 10)], stops: p => ({ rounds: [{ x: p.x, z: p.z, r: p.radius, top: p.top }] }) })
const scenery = (kind, reach, high) => ({ key: 'props', bare: { turn: 0, size: 1 }, tab: 'things', is: p => p.kind === kind, shape: round(p => reach * (p.size ?? 1), '', p => [0, high * (p.size ?? 1)]), make: at => ({ kind, x: at.x, z: at.z, turn: 0, size: 1 }), asks: [pick('How big', 'size', [['Normal', 1], ['Small', 0.6], ['Big', 1.5]])] })

export const PARTS = [
  { ...looks('Deck'), id: 'deck', tab: 'ground', name: 'Floor', about: 'Flat ground to run on.', make: at => ({ ...around(at, 6, 6), y: at.y }), asks: [] },
  { ...looks('Path'), id: 'path', tab: 'ground', name: 'Path', about: 'A plain, narrow floor. Good for a way round.', make: at => ({ ...around(at, 2, 4), y: at.y, look: 'Path' }), asks: [] },
  { id: 'ramp', tab: 'ground', key: 'ramps', bare: { turned: false }, name: 'Ramp', about: 'A slope. Racers jump further off the top of one.', shape: SLOPE, sits: true, make: at => ({ ...around(at, 3, 3), y0: at.y + 2, y1: at.y }), asks: [
    { ask: 'How steep', min: 0.5, max: 8, step: 0.5, unit: 'm up', get: p => Math.abs(p.y1 - p.y0), set: (p, v) => p.y0 > p.y1 ? { ...p, y0: tidy(p.y1 + v) } : { ...p, y1: tidy(p.y0 + v) } }],
    floor: p => [{ ...p, y: (x, z) => p.y0 + (p.y1 - p.y0) * (p.turned ? (x - p.x0) / (p.x1 - p.x0) : (z - p.z0) / (p.z1 - p.z0)) }] },
  { id: 'raft', tab: 'ground', key: 'rafts', bare: { phase: 0, turned: false }, name: 'Raft', about: 'Drifts to and fro. Racers ride on it.', shape: RAFT, make: at => ({ x: at.x, z: at.z, y: at.y, half_x: 2.5, half_z: 2, swing: 3.5, rate: 0.75 }), asks: [
    speed(['Slow', 0.5], ['Steady', 0.75], ['Quick', 1.1], ['Fast', 1.5]), count('How far it drifts', 'swing', 0, 10, 0.5), ways('Side to side', 'Up and down the course'), turns], drift: sway, reach: sweep(RAFT) },
  { id: 'belt', tab: 'ground', key: 'belts', bare: { turned: false }, name: 'Moving belt', about: 'Carries whoever stands on it, with them or against them.', shape: BELT, sits: true, flat: true, make: at => ({ ...around(at, 2.5, 4), y: at.y, push: -4 }), asks: [
    pick('How fast', 'push', [['Slow', 2], ['Steady', 4], ['Fast', 6]], { get: p => Math.abs(p.push), set: (p, v) => ({ ...p, push: p.push < 0 ? -v : v }) }), own('Send it the other way', p => ({ ...p, push: -p.push }))] },
  { id: 'curve', tab: 'ground', key: 'curves', bare: { turned: false }, name: 'Curved wall', about: 'A wall to run up. It starts from floor at height 0.', shape: CURL, make: at => ({ at: at.x, side: 1, radius: 4.6, reach: 4.48, from: tidy(at.z - 5), to: tidy(at.z + 5) }), asks: [],
    floor: p => [{ ...CURL.box(p), y: (x, z) => p.radius - Math.sqrt(p.radius ** 2 - ((p.turned ? z : x) - p.at) ** 2) }],
    stops: p => { const d = p.reach - 0.18, u = p.at + d * p.side, y = p.radius - Math.sqrt(p.radius ** 2 - d * d); return { fences: [p.turned ? { x0: p.from, z0: u, x1: p.to, z1: u, y } : { x0: u, z0: p.from, x1: u, z1: p.to, y }] } } },

  { id: 'spinner', tab: 'danger', key: 'spinners', bare: { angle: 0 }, name: 'Spinning bar', about: 'Goes round and knocks racers over. They jump it.', shape: round(p => p.half, 'top', () => [-1, 0.2]), sits: true, make: at => ({ x: at.x, z: at.z, top: at.y + 1, half: 5, rate: 1.2, angle: 0 }), asks: [
    speed(['Slow', 0.8], ['Steady', 1.2], ['Quick', 1.7], ['Fast', 2.3]), count('How long', 'half', 4, 20, 1, { twice: true }), pick('Which way it turns', 'rate', [['Clockwise', -1], ['Anticlockwise', 1]], { get: p => Math.sign(p.rate), set: (p, v) => ({ ...p, rate: Math.abs(p.rate) * v }) }), tall('How high off the ground', 'top', 0.5, 1.5, 0.25)],
    stops: p => ({ rounds: [{ x: p.x, z: p.z, r: 0.95, top: p.top + 0.2 }] }) },
  { id: 'roller', tab: 'danger', key: 'rollers', bare: { phase: 0, turned: false }, name: 'Rolling barrel', about: 'Rolls to and fro and knocks racers over.', shape: BARREL, sits: true, make: at => ({ x: at.x, z: at.z, y: at.y, radius: 0.72, half: 1, swing: 4, rate: 0.9 }), asks: [
    speed(['Slow', 0.6], ['Steady', 0.9], ['Quick', 1.3], ['Fast', 1.8]), count('How far it rolls', 'swing', 0.5, 12, 0.5), count('How long the barrel is', 'half', 1, 8, 0.5, { twice: true }), ways('Side to side', 'Up and down the course'), turns], drift: sway, reach: sweep(BARREL) },
  { id: 'popper', tab: 'danger', key: 'poppers', bare: { phase: 0, high: 1.7 }, name: 'Popper', about: 'Jumps out of the floor and knocks racers over.', shape: round(p => p.radius, 'y', p => [-0.1, p.high ?? 1.7]), sits: true, flat: true, make: at => ({ x: at.x, z: at.z, y: at.y, radius: 0.9, rate: 2.2 }), asks: [
    speed(['Slow', 1.5], ['Steady', 2.2], ['Quick', 3], ['Fast', 4]), count('How wide', 'radius', 1, 5, 0.2, { twice: true }), turns] },
  { id: 'gate', tab: 'danger', key: 'gates', bare: { high: 2.9 }, name: 'Gate', about: 'Opens while someone stands on the pad in front. It needs a way round.', shape: GATE, sits: true, make: at => ({ ...around(at, 6, 0.3), y: at.y, opens: { x: tidy(at.x + 3), z: tidy(at.z + 4) }, bolts: { x: tidy(at.x - 3), z: tidy(at.z - 4) } }), asks: [
    pick('How tall', 'high', [['A plank gets over it', 2.9], ['Too tall for a plank', 4.5]]), own('Swap the two sides', p => ({ ...p, opens: p.bolts, bolts: p.opens }))] },

  { ...looks('Wall'), id: 'wall', tab: 'things', name: 'Wall', about: 'Too tall to jump, so racers go round it.', sits: true, make: at => ({ ...around(at, 3, 0.5), y: at.y + 2.5, look: 'Wall' }), asks: [tall('How tall', 'y', 0.5, 10)] },
  { ...looks('Huts'), id: 'huts', tab: 'things', name: 'Row of huts', about: 'A long wall made of little houses.', sits: true, make: at => ({ ...around(at, 6, 1.5), y: at.y + 3, look: 'Huts' }), asks: [tall('How tall', 'y', 2, 10)] },
  { id: 'rail', tab: 'things', key: 'rails', name: 'Fence', about: 'Stops racers falling off, unless they are shoved.', shape: LINE, sits: true, make: at => ({ x0: tidy(at.x - 3), z0: at.z, x1: tidy(at.x + 3), z1: at.z, y: at.y }), asks: [], stops: p => ({ fences: [p] }) },
  { ...pillar('Keep'), id: 'keep', name: 'Pillar', about: 'Something round to run around.' },
  { ...pillar('Treat'), id: 'treat', name: 'Big treat', about: 'A pillar with a surprise look. It changes with the place.' },
  { id: 'hook', tab: 'things', key: 'hooks', name: 'Grapple hook', about: 'Racers with a grapple can swing up to it.', shape: round(() => 1, 'y', () => [-0.5, 4]), sits: true, make: at => ({ x: at.x, y: at.y + 8, z: at.z }), asks: [tall('How high up', 'y', 3, 14)] },
  { ...scenery('Arch', 7, 7.5), id: 'arch', name: 'Arch', about: 'Decoration to run under. Nobody can touch it.' },
  { ...scenery('Tower', 4, 27), id: 'tower', name: 'Tower', about: 'Decoration for beside the course.' },
  { ...scenery('Wheel', 18, 33), id: 'wheel', name: 'Big wheel', about: 'Decoration for beside the course.' },
]

/** Places racers go through, in order. They live in `steps`, which the rules ignore, and the route is worked out from them. */
const step = (kind, o) => ({ id: kind, tab: 'way', key: 'steps', is: p => p.kind === kind, shape: round(() => 1, '', () => [0, 3]), make: at => ({ kind, x: at.x, z: at.z }), asks: [], ...o })
PARTS.push(
  step('start', { name: 'Start', about: 'Racers line up here. It needs floor all round it.', only: true }),
  step('save', { name: 'Save point', about: 'Racers who fall come back to the last one they passed.' }),
  step('bend', { name: 'Go this way', about: 'Makes the way round pass through a spot.' }),
  step('finish', { name: 'Finish', about: 'The first racer here wins.', only: true }),
)

/** The lists that the table knows. */
export const KEYS = [...new Set(PARTS.map(r => r.key))]
export const rowOf = (key, p) => PARTS.find(r => r.key === key && (!r.is || r.is(p)))
export const rowById = id => PARTS.find(r => r.id === id)
