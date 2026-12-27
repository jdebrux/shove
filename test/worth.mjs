// `node test/worth.mjs LEVEL RACES`: what gear is worth on a long course, how often it changes hands, and how close races end.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'

const [file = 'levels/station.json', races = 60] = process.argv.slice(2), level = JSON.parse(fs.readFileSync(file)), { route, finish } = level
const lines = execFileSync('build/race', ['worth', file, String(races)], { encoding: 'utf8', maxBuffer: 1 << 28 }).trim().split('\n').map(l => l.split(' '))
if (!lines.some(l => l[0] === 'pack')) throw Error(lines.join(' ').replaceAll(',', ' '))
const mid = (a, at = 0.5) => [...a].sort((x, y) => x - y)[Math.floor(a.length * at)] ?? NaN, mean = a => a.reduce((x, y) => x + y, 0) / a.length, s = (v, n = 1) => v.toFixed(n), bad = []
const must = (ok, text) => ok || bad.push(text)
console.log(`${file}, ${races} races of each kind, in seconds`)

// Alone, then in a crowd: with the gear all the way, losing it for good two thirds or a third of the way round, and never having it.
const PLANS = [['100', 'kept'], ['67', 'lost at 2/3'], ['33', 'lost at 1/3'], ['0', 'without']], times = (kind, gear, plan) => lines.filter(l => l[0] === kind && l[1] === gear && l[2] === plan).map(l => +l[4] / 60 || Infinity)
for (const gear of ['plank', 'grapple']) for (const kind of ['alone', 'crowd']) {
  const [kept, late, early, never] = PLANS.map(([p]) => mid(times(kind, gear, p))), all = PLANS.flatMap(([p]) => times(kind, gear, p))
  console.log(`  ${gear}, ${kind}: ` + PLANS.map(([, name], i) => `${name} ${s([kept, late, early, never][i])}`).join(', '))
  must(all.every(Number.isFinite), `${all.filter(t => !Number.isFinite(t)).length} never finished ${kind} with a ${gear}`)
  // The courses are short for this running speed, so these are under the two to three minutes a long course SHOULD take.
  if (kind === 'alone') { must(never - kept >= 7 && never - kept <= 18, `a ${gear} is worth ${s(never - kept)} s, not 7 to 18`); must(early - kept >= 3.5, `losing a ${gear} early costs only ${s(early - kept)} s`) }
  must(kept > 60 && never < 140, `${kind} with a ${gear} takes ${s(kept)} to ${s(never)} s, not 60 to 140`)
}

// Whole races between a person who plays like a good rival, and five rivals.
const packs = lines.filter(l => l[0] === 'pack').map(l => { const [who, gear, falls, cost] = l.slice(2).join(' ').split(';').map(p => p.trim().split(' ').filter(Boolean)); return { times: who.filter(w => w.includes('/')).map(w => +w.split('/')[0] / 60 || Infinity), gear: gear.map(Number), falls: falls.map(Number), cost: cost.map(c => c / 60) } })
const gaps = packs.map(p => p.times.toSorted((a, b) => a - b).map((t, _, a) => t - a[0])), cost = packs.flatMap(p => p.cost), total = i => packs.reduce((n, p) => n + p.gear[i], 0)
console.log(`  first home ${s(mid(packs.map(p => Math.min(...p.times))))}, then ${[1, 2, 3, 4, 5].map(i => '+' + s(mid(gaps.map(g => g[i])))).join(' ')}. The person came ${s(mean(packs.map(p => 1 + p.times.filter(t => t < p.times[0]).length)))} on average, ${s(mid(packs.map(p => Math.min(...p.times.slice(1).map(t => Math.abs(t - p.times[0]))))))} s from the nearest rival`)
console.log(`  gear changes hands ${s(total(0) / packs.length)} times a race, and is won back ${s(total(1) / packs.length)} times, ${s(total(2) / 60 / total(1), 0)} s later on average`)
console.log(`  ${s(packs.flatMap(p => p.falls).length / packs.length / 6)} falls each. Half cost under ${s(mid(cost))} s, 9 in 10 under ${s(mid(cost, 0.9))}, and the worst ${s(Math.max(...cost))}`)
must(packs.every(p => p.times.every(Number.isFinite)), 'someone never finished a whole race'); must(mid(cost, 0.95) < 15, 'falls cost too much'); must(total(1) > 0, 'nobody ever got their gear back')

// Where on the course people fall, and what each way round saves over running it.
const miles = [0]; route.slice(1).forEach((p, i) => miles.push(miles[i] + Math.hypot(p.x - route[i].x, p.z - route[i].z)))
const long = miles[finish], tenths = Array(10).fill(0); packs.flatMap(p => p.falls).forEach(f => tenths[Math.min(9, Math.floor(f / long * 10))]++)
const nearest = (p, from) => route.slice(1).reduce((best, q, i) => { if (i < from) return best; const a = route[i], l = miles[i + 1] - miles[i], t = Math.max(0, Math.min(l, ((p.x - a.x) * (q.x - a.x) + (p.z - a.z) * (q.z - a.z)) / l)), d = Math.hypot(a.x + (q.x - a.x) * t / l - p.x, a.z + (q.z - a.z) * t / l - p.z); return d < best[0] - 1e-3 ? [d, miles[i] + t] : best }, [Infinity, 0])[1]
const share = t => `${Math.round(t / long * 100)}%`, saves = level.detours.filter(d => d.gear !== 'None').map(d => { let l = 0, p = route[d.from]; for (const q of d.points) { l += Math.hypot(q.x - p.x, q.z - p.z); p = q } return `${d.gear} at ${share(miles[d.from])} ${s((nearest(p, d.from) - miles[d.from] - l) / 13.5)}` })
let apart = 0, last = 0; route.forEach((p, i) => { if (p.save && i < finish) { apart = Math.max(apart, miles[i] - last); last = miles[i] } })
console.log(`  falls in each tenth of the way: ${tenths.join(' ')}. ${Math.round(long)} m long, with save points up to ${Math.round(apart)} m apart`)
console.log(`  seconds each way saves at a run: ${saves.join(', ')}`)
must(apart < 110, `save points are ${Math.round(apart)} m apart`)
bad.forEach(b => console.log('  WRONG:', b)); process.exit(bad.length ? 1 : 0)
