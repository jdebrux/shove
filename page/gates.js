// Draws gates: a barrier that rises out of the ground, a pad on each side, and marks that say what the pads do.
import { M, PI, bright } from './kit.js'

const PAD = 1.25, HOLDS = 4

export function buildGates(k, site) {
  const { root, put, group, cube, cyl, cone, ring, solid } = k
  return site.level.gates.map(g => {
    const w = g.x1 - g.x0, d = g.z1 - g.z0, long = Math.max(w, d), thick = Math.min(w, d), sideways = d > w, x = (g.x0 + g.x1) / 2, z = (g.z0 + g.z1) / 2, turn = sideways ? PI / 2 : 0
    const nx = sideways ? Math.sign(g.bolts.x - g.opens.x) : 0, nz = sideways ? 0 : Math.sign(g.bolts.z - g.opens.z), parts = [], part = (...at) => { const p = group(root, ...at); parts.push(p); return p }
    /** A padlock, `s` metres wide. */
    const lock = (p, s, m) => { put(p, cube(s, s * 0.8, s * 0.4), m); put(p, ring(s * 0.3, s * 0.09, 20, PI), M('cream'), 0, s * 0.4, 0); for (const f of [-1, 1]) put(p, cube(s * 0.16, s * 0.34, 0.04), M('cream'), 0, -s * 0.02, f * s * 0.2) }

    // The slot it rises from is only drawn where there is ground, so it never looks like somewhere to stand.
    const firm = []; for (let i = 0; i <= long * 4; i++) { const u = (i / (long * 4) - 0.5) * long, y = site.ground(x + (sideways ? 0 : u), z + (sideways ? u : 0)); if (y !== null && Math.abs(y - g.y) < 0.1) firm.push(u) }
    if (firm.length) { const from = firm[0], to = firm.at(-1); put(group(root, x, g.y, z, 0, sideways ? -turn : 0), cube(to - from, 0.04, thick), M('navy'), (from + to) / 2, 0, 0) }

    const fence = part(x, g.y, z, 0, turn), count = Math.max(2, Math.round(long / 0.8)), tall = g.high
    for (let i = 0; i <= count; i++) put(fence, cube(0.15, tall - 0.2, 0.15), M('navy'), (i / count - 0.5) * (long - 0.15), (tall - 0.2) / 2, 0)
    put(fence, cube(long, 0.34, thick), bright('yellow'), 0, tall - 0.17, 0); put(fence, cube(long, 0.14, 0.22), bright('yellow'), 0, tall * 0.45, 0)
    const locks = [-0.25, 0, 0.25].map(at => { const l = group(fence, at * long, tall * 0.5, 0); lock(l, 1.3, M('red')); return l })

    /** A pad, with a stripe on the ground that leads to the gate it works. */
    const pad = (p, colour) => {
      const y = site.ground(p.x, p.z) ?? g.y, to = sideways ? [x - Math.sign(x - p.x) * thick / 2, p.z] : [p.x, z - Math.sign(z - p.z) * thick / 2], run = Math.hypot(to[0] - p.x, to[1] - p.z)
      put(root, cube(sideways ? run : 0.3, 0.02, sideways ? 0.3 : run), M(colour), (p.x + to[0]) / 2, y + 0.012, (p.z + to[1]) / 2)
      put(root, cyl(PAD, PAD + 0.06, 0.06, 40), M('navy'), p.x, y + 0.03, p.z)
      const button = part(p.x, y, p.z, 0, Math.atan2(nx, nz)); put(button, cyl(1, 1.06, 0.14, 40), M(colour), 0, 0.11, 0); return { button, y }
    }
    const front = pad(g.opens, 'teal'), back = pad(g.bolts, 'red')
    put(front.button, solid([[0, 0.8], [0.68, 0.05], [0.27, 0.05], [0.27, -0.7], [-0.27, -0.7], [-0.27, 0.05], [-0.68, 0.05]], 0.03), M('cream'), 0, 0.21, 0, PI / 2)
    { const icon = group(back.button, 0, 0.18, 0, PI / 2, 0, PI); put(icon, cube(0.8, 0.62, 0.05), M('cream'), 0, -0.2, 0); put(icon, ring(0.26, 0.08, 20, PI), M('cream'), 0, 0.1, 0) }
    const timer = part(g.bolts.x, back.y + 0.12, g.bolts.z); put(timer, ring(PAD + 0.25, 0.09, 44), bright('yellow'), 0, 0, 0, PI / 2)
    const here = part(); put(here, cone(0.42, 0.7, 4), bright('teal'), 0, 0, 0, PI); put(here, cube(0.24, 0.5, 0.24), bright('teal'), 0, 0.55, 0)
    const held = part(); lock(held, 0.9, bright('red'))
    let spent = 0, last = null

    return {
      parts, fence,
      /** How far a spot is past the gate. Less than nothing is in front of it. */
      past: p => (p.x - x) * nx + (p.z - z) * nz,
      /** `me` is the player's number, or nothing when they are not racing. */
      draw(gate, race, poses, me, lens, time, t) {
        const up = gate.was + (gate.now - gate.was) * t, mine = me === null ? null : poses[me].at, far = mine ? this.past(mine) : 0, off = mine ? Math.hypot(mine.x - x, mine.z - z) : 99, bolted = gate.holder >= 0, someone = race.racers.some((r, i) => i !== me && !r.finish && r.out <= 0 && this.past(r) < 0 && this.past(r) > -30)
        if (last !== race) { last = race; spent = 0 } if (bolted && gate.holder === me) spent = HOLDS - gate.left
        fence.visible = up > 0.001; fence.scale.y = Math.max(0.001, up); locks.forEach(l => l.visible = bolted)
        front.button.position.y = front.y - (gate.opener >= 0 ? 0.09 : 0); back.button.position.y = back.y - (bolted ? 0.09 : 0)
        timer.visible = bolted; timer.scale.setScalar(Math.max(0.05, gate.left / HOLDS)); timer.scale.y = 1
        const float = (o, px, py, pz) => { o.position.set(px, py + Math.abs(Math.sin(time * 4)) * 0.3, pz); o.scale.setScalar(Math.max(1, o.position.distanceTo(lens.position) / 12)) }
        here.visible = far < -0.3 && off < 24 && up > 0.2 && !bolted && gate.opener < 0; if (here.visible) { float(here, g.opens.x, front.y + 2.6, g.opens.z); here.rotation.y = time * 2 }
        // Over whoever is holding it, or over the pad when the player could hold it against someone.
        const who = bolted && gate.holder !== me ? poses[gate.holder].at : null, offer = !bolted && far > 0.3 && far < 10 && off < 14 && someone && spent < HOLDS
        held.visible = !!mine && (offer || !!who && off < 30); if (held.visible) { who ? float(held, who.x, who.y + 3.3, who.z) : float(held, g.bolts.x, back.y + 1.8, g.bolts.z); held.quaternion.copy(lens.quaternion) }
      },
    }
  })
}
