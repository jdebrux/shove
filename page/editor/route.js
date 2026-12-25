// Works out the way round a course: from the start, through each save point, to the finish. Rivals follow it.
import { NONE, chart } from './ground.js'
import { clamp, tidy } from './shapes.js'

// How rivals move, from rules/race.blood. The slowest of them runs at RUN.
const RUN = 8.46, JUMP = 9, RISING = 24, FALLING = 32.4
/** How steep a slope can be before rivals start to hop up it, and how high a ledge they can hop onto. */
const STEEP = 0.55, HOP = 1.6
/** The widest gap rivals can jump, to ground `up` metres higher, taking off up a slope. The checks race them over gaps to prove it. */
export function reach(up, slope = 0) {
  const vy = Math.min(13, JUMP + slope * RUN), fall = vy * vy / (2 * RISING) - up + 0.45
  return fall <= 0 ? 0 : Math.max(0, RUN * (vy / RISING + Math.sqrt(2 * fall / FALLING)) - 0.6)
}
/** They aim at a spot 4.5 metres ahead, so a turn any closer than this to a landing makes them turn in the air, and fall short. */
const AIM = 5
/** They need longer to line up with a raft, and take a shorter jump on the way round a gate. */
const RAFT_GAP = 4, DETOUR_GAP = 2.8
const WAYS = Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)])

/** Finds the easiest way between two squares. Returns the squares on it, or only what could be reached. */
function search(map, from, to, { shutGates = false, most = Infinity } = {}) {
  const { n, nx, size, y, raft, gate, shut, risky, room, X, Z, at } = map, cost = new Float32Array(n).fill(Infinity), back = new Int32Array(n).fill(-1), leapt = new Uint8Array(n), done = new Uint8Array(n)
  const tx = X(to), tz = Z(to), guess = i => Math.hypot(X(i) - tx, Z(i) - tz) * 0.98, heap = [], keys = []
  const push = (i, k) => { let a = heap.length; heap.push(i); keys.push(k); while (a) { const b = (a - 1) >> 1; if (keys[b] <= k) break; heap[a] = heap[b]; keys[a] = keys[b]; a = b } heap[a] = i; keys[a] = k }
  const pop = () => { const top = heap[0], i = heap.pop(), k = keys.pop(), l = heap.length; if (l) { let a = 0; for (;;) { let b = a * 2 + 1; if (b >= l) break; if (b + 1 < l && keys[b + 1] < keys[b]) b++; if (keys[b] >= k) break; heap[a] = heap[b]; keys[a] = keys[b]; a = b } heap[a] = i; keys[a] = k } return top }
  const closed = i => shut[i] || shutGates && gate[i]
  const go = (i, j, c, leap) => { c += cost[i]; if (c < cost[j]) { cost[j] = c; back[j] = i; leapt[j] = leap; push(j, c + guess(j)) } }
  /** How far it is to the side of the ground at a square, looking across a direction. */
  const beside = (i, dx, dz) => { let least = 3; for (const s of [-1, 1]) for (let d = size; d < least; d += size) { const k = at(X(i) - dz * s * d, Z(i) + dx * s * d); if (k < 0 || shut[k] || Math.abs(y[k] - y[i]) > 0.7 || raft[k] !== raft[i]) { least = d; break } } return least }
  function leaps(i) {
    const x = X(i), z = Z(i), h0 = y[i]
    for (const [dx, dz] of WAYS) {
      const edge = at(x + dx * size * 1.1, z + dz * size * 1.1); if (edge < 0 || y[edge] >= h0 - 0.9 && raft[edge] === raft[i]) continue
      const behind = at(x - dx, z - dz), rise = behind >= 0 && y[behind] > NONE && raft[behind] === raft[i] ? Math.max(0, h0 - y[behind]) : 0, slope = rise > STEEP ? 0 : rise
      let low = false
      for (let s = size; s < 13; s += size) {
        const j = at(x + dx * s, z + dz * s); if (j < 0) break
        if (y[j] === NONE) continue
        if (closed(j) || y[j] > h0 + 2) break
        const up = y[j] - h0, far = reach(up, slope), gap = s - size, rafts = raft[i] || raft[j]; if (up < -1.5 && low) continue
        if (gap <= Math.min(far - 0.1, most, rafts ? RAFT_GAP : 99)) {
          // They come down at the end of a full jump, however short the gap was, so there has to be ground there too.
          const land = at(x + dx * Math.max(s, far), z + dz * Math.max(s, far)), short = !raft[j] && (land < 0 || Math.abs(y[land] - y[j]) > 0.8 || shut[land])
          go(i, j, s * 1.3 + 4 + 27 * Math.max(0, gap / far - 0.7) + 5 * (1 - beside(i, dx, dz) / 3) ** 2 + 5 * (1 - beside(j, dx, dz) / 3) ** 2 + (short ? 8 : 0) + (rise > STEEP ? 5 : 0), 1)
        }
        if (up < -1.5) low = true; else break
      }
    }
  }
  cost[from] = 0; push(from, guess(from))
  while (heap.length) {
    const i = pop(); if (done[i]) continue; done[i] = 1; if (i === to) break
    const u = i % nx, v = i / nx | 0; let edge = false
    for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) {
      if (!du && !dv || u + du < 0 || v + dv < 0 || u + du >= nx || v + dv >= map.nz) continue
      const j = i + dv * nx + du, up = y[j] - y[i]; if (up < -0.9 || raft[j] !== raft[i]) edge = true
      if (up < -1 || up > HOP || closed(j) || done[j]) continue
      if (du && dv) { const a = i + du, b = i + dv * nx; if (closed(a) || closed(b) || y[a] - y[i] > HOP || y[b] - y[i] > HOP) continue }
      go(i, j, size * (du && dv ? Math.SQRT2 : 1) * weight(map, j) + (up > 0.5 + size * 0.4 ? hop(up) : 0) + (raft[j] !== raft[i] ? 2 : 0), 0)
    }
    if (edge) leaps(i)
  }
  if (!done[to]) return { done }
  const path = []; for (let i = to; i >= 0; i = back[i]) path.push(i)
  return { path: path.reverse(), leapt, cost }
}
/** High hops often fail, above all at a slant, so a long walk round is better. */
const hop = up => 3 + 40 * Math.max(0, up - 0.6)
/** The middle of the ground is easiest, and beside a moving bar is harder. */
const weight = (map, i) => { const k = Math.max(0, 2.5 - map.room[i]) / 2.5; return (1 + 2.5 * k * k) * (map.risky[i] ? 1.25 : 1) }

/** What it costs to walk straight from one spot to another, or Infinity if something is in the way. */
function straight(map, a, b, shutGates) {
  const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(l / map.size)); let sum = 0, last = map.at(a.x, a.z); if (last < 0) return Infinity
  for (let k = 1; k <= n; k++) {
    const i = map.at(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n)
    if (i < 0 || map.y[i] === NONE || map.shut[i] || shutGates && map.gate[i] || map.raft[i] !== map.raft[last] || Math.abs(map.y[i] - map.y[last]) > 0.75) return Infinity
    sum += l / n * weight(map, i); last = i
  }
  return sum
}

/** Pulls the walk between two leaps tight, so that a few points say it all. */
function pulled(map, found, cells, shutGates) {
  const at = i => ({ x: map.X(i), z: map.Z(i) }), out = [at(cells[0])]
  for (let i = 0; i < cells.length - 1;) {
    let j = Math.min(cells.length - 1, i + 80)
    for (; j > i + 1; j -= Math.max(1, (j - i) >> 3)) if (straight(map, at(cells[i]), at(cells[j]), shutGates) <= (found.cost[cells[j]] - found.cost[cells[i]]) * 1.04 + 0.2) break
    out.push(at(cells[j])); i = j
  }
  return out
}
/** Rivals run wide at corners, so sharp ones are cut. */
function rounded(map, points, shutGates) {
  const out = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i], a = out.at(-1), b = points[i + 1], la = Math.hypot(p.x - a.x, p.z - a.z), lb = Math.hypot(b.x - p.x, b.z - p.z)
    if (la < 0.7 || lb < 0.7) { if (la >= 0.7) out.push(p); continue }
    const turn = ((p.x - a.x) * (b.x - p.x) + (p.z - a.z) * (b.z - p.z)) / la / lb, cut = Math.min(2.5, la * 0.45, lb * 0.45)
    const from = { x: p.x + (a.x - p.x) * cut / la, z: p.z + (a.z - p.z) * cut / la }, to = { x: p.x + (b.x - p.x) * cut / lb, z: p.z + (b.z - p.z) * cut / lb }
    if (turn < 0.8 && !p.keep && cut > 0.6 && straight(map, from, to, shutGates) < Infinity) out.push(from, to); else out.push(p)
  }
  out.push(points.at(-1)); return out
}

/** Turns squares into points, with a straight run up to every leap and away from it. */
function shaped(map, found, { shutGates = false } = {}) {
  const at = i => ({ x: map.X(i), z: map.Z(i) }), { path, leapt } = found, runs = [[path[0]]]
  for (const i of path.slice(1)) leapt[i] ? runs.push([i]) : runs.at(-1).push(i)
  const out = [], rafts = run => map.raft[run[0]]
  runs.forEach((run, n) => {
    const first = at(run[0]), last = at(run.at(-1)), raft = map.raft[run[0]], before = runs[n - 1], after = runs[n + 1]
    // Rivals find rafts by themselves. All they need is a line through the middle.
    if (raft && before && after) { const r = map.level.rafts[raft - 1]; out.push({ x: r.x, z: r.z, keep: true, raft: true }); return }
    const line = pulled(map, found, run, shutGates)
    /** How long a run-up MUST be: from before the foot of any ramp, so that nobody misses it. */
    const foot = (p, q) => { const l = Math.hypot(q.x - p.x, q.z - p.z) || 1, y = d => { const i = map.at(p.x + (p.x - q.x) / l * d, p.z + (p.z - q.z) / l * d); return i < 0 ? NONE : map.y[i] }; let d = 0; while (d < 14 && y(d + 1) > NONE && y(d) - y(d + 1) > 0.08) d++; return Math.max(4, d + 2.5) }
    /** The spot `most` metres from an end, straight on from a leap, or as far as there is room. */
    const on = (p, q, most) => { const l = Math.hypot(q.x - p.x, q.z - p.z) || 1; for (let d = most; d >= 1; d -= 0.5) { const s = { x: p.x + (p.x - q.x) / l * d, z: p.z + (p.z - q.z) / l * d, keep: true }; if (straight(map, p, s, shutGates) < Infinity) return s } return null }
    let run_up = after && on(last, at(after[0]), foot(last, at(after[0]))), run_off = before && on(first, at(before.at(-1)), AIM)
    // Neither may go past the other end of this piece of ground, or rivals would turn back.
    const along = (p, q) => (p.x - q.x) * (last.x - first.x) + (p.z - q.z) * (last.z - first.z), long = along(last, first)
    if (run_off && along(run_off, first) > long * 0.8) run_off = null; if (run_up && along(run_up, first) < long * 0.2) run_up = null
    let middle = line.slice(1, -1)
    if (run_up) while (middle.length && (Math.hypot(middle.at(-1).x - last.x, middle.at(-1).z - last.z) < Math.hypot(run_up.x - last.x, run_up.z - last.z) + 0.5 && straight(map, middle.at(-2) ?? run_off ?? first, run_up, shutGates) < Infinity)) middle.pop()
    if (run_off) while (middle.length && (Math.hypot(middle[0].x - first.x, middle[0].z - first.z) < AIM + 0.5 && straight(map, run_off, middle[1] ?? run_up ?? last, shutGates) < Infinity)) middle.shift()
    let points = [first, run_off, ...middle, run_up, last].filter(Boolean)
    // On a short piece of ground the two would cross over, so rivals just run from one side to the other.
    if (run_off && run_up && !middle.length && along(run_up, run_off) <= 0) points = [first, last]
    if (run.length === 1) points = [first]
    if (before) points[0] = { ...points[0], keep: true, land: true, edge: rafts(before) ? 0.2 : 0.5 }; if (after) points[points.length - 1] = { ...points.at(-1), keep: true, edge: rafts(after) ? 0.2 : 0.5 }
    out.push(...rounded(map, points, shutGates))
  })
  return out
}

/** How far each side of a spot is clear, looking along the route. */
function clear(map, p, dx, dz) {
  const i = map.at(p.x, p.z); if (i < 0 || map.y[i] === NONE) return 0
  let least = 8; for (const s of [-1, 1]) { let last = i; for (let d = map.size; d < least; d += map.size) { const k = map.at(p.x - dz * s * d, p.z + dx * s * d); if (k < 0 || map.shut[k] || map.raft[k] !== map.raft[i] || !(Math.abs(map.y[k] - map.y[last]) <= 0.6)) { least = d - map.size / 2; break } last = k } }
  return least
}

/**
 * Plans a course. `steps` are the places racers have to go through, in order: `{ kind, x, z }`, from the start to the finish.
 * Returns the `route`, which of its points is the `finish`, and the `detours`. Then what is wrong: `breaks`, where there is no way on,
 * and `gates`, which have no way round. `owner[i]` is the step that point `i` belongs to or comes after.
 */
export function plan(level, steps) {
  const map = chart(level), breaks = [], points = []
  if (map) map.level = level
  const cell = p => map ? map.at(p.x, p.z) : -1, firm = i => i >= 0 && map.y[i] > NONE
  for (let k = 0; k < steps.length; k++) {
    const s = steps[k], next = steps[k + 1], here = { x: s.x, z: s.z, save: s.kind === 'save' || s.kind === 'start', step: k, keep: true }; points.push(here)
    if (!next) break
    // A step just after a landing MUST NOT turn them either, so the way goes straight on past it for a little.
    const n = points.findLastIndex(p => p.land), land = points[n], past = land && AIM - Math.hypot(s.x - land.x, s.z - land.z); let first = s
    if (past > 1 && points.length - n < 5) { const o = points[n - 1], l = Math.hypot(s.x - o.x, s.z - o.z) || 1; for (let d = past; d > 1; d -= 0.5) { const p = { x: s.x + (s.x - o.x) / l * d, z: s.z + (s.z - o.z) / l * d }; if (straight(map, s, p) < Infinity) { points.push({ ...p, step: k, keep: true }); first = p; break } } }
    const a = cell(first), b = cell(next); if (!firm(a) || !firm(b)) continue
    const found = search(map, a, b)
    if (!found.path) { breaks.push({ from: k, to: k + 1, ...explain(map, found.done, b) }); continue }
    points.push(...shaped(map, found).slice(1, -1).map(p => ({ ...p, step: k })))
  }
  // Rivals slow down after the finish, so the route goes on past it.
  const end = points.at(-1), before = points.at(-2), l = Math.hypot(end.x - before.x, end.z - before.z) || 1, dx = (end.x - before.x) / l, dz = (end.z - before.z) / l
  let on = 1.5; while (map && on < 8 && firm(cell({ x: end.x + dx * (on + 1), z: end.z + dz * (on + 1) })) && !map.shut[cell({ x: end.x + dx * (on + 1), z: end.z + dz * (on + 1) })]) on += 0.5
  points.push({ x: end.x + dx * on, z: end.z + dz * on, step: steps.length - 1, keep: true })
  const spread = measured(map, split(points)), finish = spread.findIndex(p => p.end)
  const route = spread.map(p => ({ x: tidy(p.x), z: tidy(p.z), ...(p.wide < 1 && { wide: p.wide }), ...(p.save && { save: true }) })), owner = spread.map(p => p.step)
  const gates = [], detours = []
  ;(level.gates ?? []).forEach((g, n) => { const r = map && past(map, route, finish, g, n); if (r?.points) detours.push({ gear: 'None', from: r.from, points: r.points }); if (r?.why) gates.push({ gate: n, why: r.why }) })
  return { route, finish, detours, breaks, gates, owner, map }

  /** Adds points to long stretches, so that the width can change along them. Points MUST NOT be too close, or the rules refuse them. */
  function split(list) {
    const out = []
    list.forEach((p, i) => {
      const a = out.at(-1), mark = { ...p, end: i === list.length - 2 }; if (!a) { out.push(mark); return }
      const d = Math.hypot(p.x - a.x, p.z - a.z)
      if (d < 0.7) { if (mark.save || mark.end || i === list.length - 1) { if (!a.save) out.pop(); else { mark.x = a.x + dx * 0.7; mark.z = a.z + dz * 0.7 } out.push(mark) } return }
      const n = Math.max(1, Math.round(d / 7)); for (let k = 1; k < n; k++) out.push({ x: a.x + (p.x - a.x) * k / n, z: a.z + (p.z - a.z) * k / n, step: a.step }); out.push(mark)
    })
    return out
  }
}

/** Says how far rivals can spread out at each point: as far as there is ground all the way to the points beside it. */
function measured(map, points) {
  const least = points.map(() => 8)
  if (map) for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l
    for (let d = 0; d <= l; d += 1) { const c = clear(map, { x: a.x + dx * d, z: a.z + dz * d }, dx, dz); if (c === 0) continue; if (d < l * 0.6 || l < 3) least[i] = Math.min(least[i], c); if (d > l * 0.4 || l < 3) least[i + 1] = Math.min(least[i + 1], c) }
  }
  points.forEach((p, i) => { least[i] = Math.min(least[i], cornering(points, i) + 0.5) })
  // In the air they cannot spread out or close up, so both sides of a leap get the width of the narrower one.
  points.forEach((p, i) => { if (p.edge && points[i + 1]?.edge) least[i] = least[i + 1] = Math.min(least[i], least[i + 1]) })
  return points.map((p, i) => ({ ...p, wide: p.raft ? 0.2 : clamp(Math.floor((least[i] - 0.5) / 6.4 * 20) / 20, 0, p.edge ?? 1) }))
}
/**
 * How far from the line rivals can run past a point. They aim 4.5 metres ahead in their own lane, so on the inside of a sharp corner
 * that spot can be right beside them, and they would wait there for ever.
 */
function cornering(points, i) {
  const way = k => { const a = points[k], b = points[k + 1]; return Math.atan2(b.z - a.z, b.x - a.x) }, apart = (a, b) => Math.hypot(points[a].x - points[b].x, points[a].z - points[b].z)
  let lo = i, hi = i, back = 0, on = 0; while (lo > 0 && back < 3) back += apart(lo, --lo); while (hi < points.length - 1 && on < 3) on += apart(hi, ++hi)
  let turn = 0, most = 0; for (let k = lo + 1; k < hi; k++) { const d = way(k) - way(k - 1); turn += Math.atan2(Math.sin(d), Math.cos(d)); most = Math.max(most, Math.abs(turn)) }
  return most < 0.2 ? Infinity : 1.6 / Math.tan(Math.min(most, 3) / 2)
}

/** The way round a gate that is held shut. */
function past(map, route, finish, g, n) {
  const across = g.x1 - g.x0 > g.z1 - g.z0, mid = { x: (g.x0 + g.x1) / 2, z: (g.z0 + g.z1) / 2 }, way = across ? { x: 0, z: Math.sign(g.bolts.z - g.opens.z) } : { x: Math.sign(g.bolts.x - g.opens.x), z: 0 }
  const over = p => (p.x - mid.x) * way.x + (p.z - mid.z) * way.z, inside = p => across ? p.x > g.x0 && p.x < g.x1 : p.z > g.z0 && p.z < g.z1
  for (let i = 0; i < finish; i++) {
    const a = route[i], b = route[i + 1], oa = over(a), ob = over(b); if (oa * ob > 0 || oa === ob) continue
    const t = oa / (oa - ob), hit = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }; if (!inside(hit)) continue
    if (oa > 0) return { why: 'backwards' }
    /** Walks along the route from the gate, `far` metres one way or the other. */
    const along = (far, dir) => { let p = hit, k = dir < 0 ? i : i + 1; for (;;) { const q = route[k]; if (!q) return { ...p, k }; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d >= far) return { x: p.x + (q.x - p.x) * far / d, z: p.z + (q.z - p.z) * far / d, k }; far -= d; p = q; k += dir } }
    const firm = (far, dir) => { for (let d = far; d > 0.8; d -= 0.5) { const p = along(d, dir), c = map.at(p.x, p.z); if (c >= 0 && map.y[c] > NONE && !map.shut[c] && !map.gate[c] && !map.raft[c]) return { ...p, c } } }
    const from = firm(4, -1), to = firm(5, 1); if (!from || !to) return { why: 'stuck' }
    const found = search(map, from.c, to.c, { shutGates: true, most: DETOUR_GAP }); if (!found.path) return { why: 'stuck' }
    return { from: clamp(from.k, 0, route.length - 2), points: shaped(map, found, { shutGates: true }).map(p => ({ x: tidy(p.x), z: tidy(p.z) })) }
  }
  return { why: 'missed' }
}

/** Why there is no way to a square: what is nearest to it that can be reached, and what lies between. */
function explain(map, done, goal) {
  const { n, nx, y, X, Z, shut, size, at } = map, near = new Uint8Array(n), list = [goal]; near[goal] = 1
  while (list.length) { const i = list.pop(); for (const j of [i - 1, i + 1, i - nx, i + nx]) if (j >= 0 && j < n && !near[j] && !done[j] && !shut[j] && Math.abs(y[j] - y[i]) < 0.8) { near[j] = 1; list.push(j) } }
  const rim = set => { const all = []; for (let i = 0; i < n; i++) if (set[i] && [i - 1, i + 1, i - nx, i + nx].some(j => j < 0 || j >= n || !set[j])) all.push(i); const skip = Math.ceil(all.length / 700); return all.filter((_, k) => k % skip === 0) }
  let best = Infinity, from = 0, to = 0; const a = rim(done), b = rim(near)
  for (const i of a) for (const j of b) { const d = Math.hypot(X(i) - X(j), Z(i) - Z(j)) + Math.max(0, y[j] - y[i]) * 0.5; if (d < best) { best = d; from = i; to = j } }
  const gap = Math.max(0, Math.hypot(X(from) - X(to), Z(from) - Z(to)) - size), up = y[to] - y[from], mid = { x: tidy((X(from) + X(to)) / 2), z: tidy((Z(from) + Z(to)) / 2) }
  let blocked = false; for (let t = 0; t <= 1; t += 0.05) { const i = at(X(from) + (X(to) - X(from)) * t, Z(from) + (Z(to) - Z(from)) * t); if (i >= 0 && shut[i]) blocked = true }
  return { ...mid, gap, up, most: reach(up), why: blocked && gap < 3 ? 'blocked' : gap < 1.2 && up > HOP ? 'high' : 'wide', a: { x: X(from), z: Z(from) }, b: { x: X(to), z: Z(to) } }
}
