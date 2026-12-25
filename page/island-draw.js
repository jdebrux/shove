// Draws what a trip adds to an island: loot, shells, pests, and the boat home.
import { M, PI, bright, glossy, kit } from './kit.js'
import { AT, BOARDING } from './island.js'
import { QUIRKS } from './island-names.js'
import { pestBodies } from './island-pests.js'

const TINTS = ['teal', 'blue', 'red', 'yellow', 'cream'], RARE = ['cream', 'teal', 'yellow', 'blue']

/** One piece of loot. Its quirk changes its shape, so that nobody has to tell colours apart. */
export function lootModel(k, g, { gear, quirk, seed }, size = 1) {
  const { put, group, cube, cyl, ring, cone, ball } = k, cursed = quirk === 'Cursed', trim = M(cursed ? 'yellow' : TINTS[seed % 5]), body = M(cursed ? 'navy' : quirk === 'Slick' ? 'win' : 'wood'), dark = M('navy'), o = group(g); o.scale.setScalar(size)
  if (gear === 'Plank') {
    const long = quirk === 'Long' ? 2.1 : 1.5; put(o, cube(0.4, long, 0.1), body); for (const s of [-1, 1]) { put(o, cube(0.46, 0.2, 0.14), trim, 0, s * (long / 2 - 0.13), 0); put(o, cube(0.45, 0.05, 0.13), dark, 0, s * (long / 2 - 0.42), 0) }
    if (quirk === 'Long') put(o, cube(0.5, 0.3, 0.18), dark)
    if (quirk === 'Slick') for (const [x, y] of [[-0.12, 0.2], [0.1, -0.1], [-0.05, -0.4]]) { put(o, ball(0.09, 10), M('foam'), x, y, 0.06); put(o, cube(0.07, 0.24, 0.05), M('foam'), x, y - 0.13, 0.05) }
  } else {
    const loops = quirk === 'Stretchy' ? 5 : 3; for (let i = 0; i < loops; i++) put(o, ring(quirk === 'Stretchy' ? 0.2 + (i % 2) * 0.1 : 0.26, 0.05, 20), i % 2 ? M('cream') : cursed ? dark : trim, 0, quirk === 'Stretchy' ? -0.55 + i * 0.13 : -0.2, quirk === 'Stretchy' ? 0 : (i - 1) * 0.085, quirk === 'Stretchy' ? PI / 2 : 0)
    put(o, cyl(0.05, 0.05, 0.6, 8), dark, 0, 0.42, 0)
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, c = Math.cos(a), s = Math.sin(a); put(o, ring(0.15, 0.045, 18, PI), quirk === 'Sticky' ? M('grass') : M('yellow'), c * 0.15, 0.7, s * 0.15, 0, -a, 0); put(o, cone(0.075, 0.2, 8), quirk === 'Sticky' ? M('grass') : M('yellow'), c * 0.3, 0.61, s * 0.3, PI) }
    if (quirk === 'Sticky') for (const [x, y, z, r] of [[0.28, 0.42, 0.1, 0.13], [-0.25, 0.5, -0.12, 0.16], [0.05, 0.82, 0, 0.2], [-0.2, 0.05, 0.12, 0.12]]) put(o, ball(r, 12), M('grass'), x, y, z)
  }
  if (cursed) for (const s of [-1, 1]) { put(o, cone(0.09, 0.3, 8), M('yellow'), s * 0.2, gear === 'Plank' ? 0.88 : 1.02, 0, 0, 0, -s * 0.4); put(o, ball(0.08, 10), bright('yellow'), s * 0.1, 0.12, 0.1) }
  if (quirk === 'Loyal') { put(o, ball(0.12, 12), M('red'), 0, 0.05, 0.1); for (const s of [-1, 1]) put(o, cone(0.16, 0.34, 10), M('red'), s * 0.2, 0.05, 0.1, 0, 0, s * PI / 2) }
}

/** Everything a trip needs drawn. `back` is the part of the player's body that carries things. */
export function buildTrip(q, trip, back) {
  const k = kit(q), { root, put, group, cube, cyl, ring, ball, cone, turn, rod, solid } = k, { island } = trip, moving = [], part = (p = root, ...at) => { const g = group(p, ...at); moving.push(g); return g }

  // Loot spins over a ring. The stranger it is, the taller the marks above it, so that it can be seen from far off.
  const loot = island.finds.map(f => {
    const g = part(), strange = QUIRKS[f.quirk].strange, spin = group(g); lootModel(k, spin, f, 1.2); put(g, ring(0.8, 0.06, 28), bright(RARE[strange]), 0, -0.88, 0, PI / 2)
    const marks = group(g); for (let i = 0; i < 1 + strange * 2; i++) put(marks, k.facets(ball(0.26 - i * 0.02, 4)), bright(RARE[strange]), 0, 1.9 + i * 0.9, 0, 0, 0, 0, 0.7, 1.3, 0.7)
    const worn = group(back); worn.visible = false; moving.push(worn); lootModel(k, worn, f); return { g, spin, marks, worn }
  })
  // A piece from the stash is worn instead of the ordinary one.
  const own = trip.own && group(back, -0.1, 0.5, -0.64, 0, 0, 0.5); if (own) { moving.push(own); lootModel(k, own, trip.own) }
  const fan = solid([[0, -0.28], [0.3, 0.02], [0.27, 0.2], [0.12, 0.3], [0, 0.27], [-0.12, 0.3], [-0.27, 0.2], [-0.3, 0.02]], 0.1), shells = part()
  island.shells.forEach((d, i) => put(shells, fan, bright('lamp'), d.x, d.y + 0.62, d.z, 0, i * 0.7, 0))
  const spilt = Array.from({ length: 24 }, () => { const g = part(); put(g, fan, bright('lamp'), 0, 0.4, 0); return g })

  // Nests are drawn where the rules put loot that has been carried off.
  for (const l of island.lairs) if (l.kind === 'Monkey') { put(root, ring(1.05, 0.2, 20), M('wood'), l.x, l.y + 0.1, l.z, PI / 2); put(root, ring(0.95, 0.16, 18), M('cone'), l.x, l.y + 0.26, l.z, PI / 2, 0, 0.3) }

  const { boat: home } = island, boat = part(root, 3.9, 0, home.z + 0.4)
  put(boat, turn([[0, -0.5], [0.8, -0.1], [1.05, 0.55], [1.12, 0.75]], 20), M('red'), 0, 0, 0, 0, 0, 0, 1, 1, 2.5); put(boat, turn([[1.1, 0.66], [1.18, 0.8], [1.02, 0.84]], 20), M('cream'), 0, 0, 0, 0, 0, 0, 1, 1, 2.5); put(boat, cube(1.5, 0.12, 0.6), M('wood'), 0, 0.5, -0.8)
  rod(boat, [0, 0, 0.3], [0, 7.6, 0.3], 0.1, M('post')); put(boat, k.sheet([[0.1, 1.4], [0.1, 7], [2.7, 1.6]]), M('yellow', 'plain', { both: 1 }), 0, 0, 0.3, 0, PI / 2); put(boat, k.sheet([[-0.1, 1.4], [-0.1, 6], [-1.6, 1.6]]), M('cream', 'plain', { both: 1 }), 0, 0, 0.3, 0, PI / 2)
  // A balloon on a long string says where home is from anywhere.
  const float = part(root, home.x, 0, home.z); put(float, ball(1.5, 28), M('yellow', 'gore', { b: 'cream', s: 6 }), 0, 13.5, 0, 0, 0, 0, 1, 1.15, 1); put(float, cone(0.3, 0.4, 12), M('yellow'), 0, 11.7, 0); rod(float, [0, 3.2, 0], [0, 11.6, 0], 0.03, M('navy'))
  put(root, ring(1.6, 0.07, 40), bright('yellow'), home.x, home.y + 0.05, home.z, PI / 2); const fill = part(root, home.x, home.y + 0.04, home.z); put(fill, cyl(1.55, 1.55, 0.03, 40), bright('yellow'))

  const bodies = pestBodies(k, island.lairs, part); k.bake(moving)
  const mesh = shells.children[0], size = mesh ? mesh.geometry.attributes.position.count / island.shells.length : 0, gone = new Set()

  const at = (g, p, t, up) => g.position.set(p.was.x + (p.x - p.was.x) * t, p.was.y + (p.y - p.was.y) * t + up, p.was.z + (p.z - p.was.z) * t)
  return {
    root,
    draw(trip, t, time, dt, lens, calm) {
      const water = trip.water.was + (trip.water.now - trip.water.was) * t, haul = trip.haul
      trip.pieces.forEach((p, i) => {
        const l = loot[i], n = haul.indexOf(p), out = p.at === AT.LYING || p.at === AT.NEST || p.at === AT.LOOSE, by = p.at === AT.HELD ? trip.pests.find(q => q.who === p.by) : null
        l.g.visible = out || !!by; l.worn.visible = n >= 0; l.spin.rotation.y = time * 1.6 + i; l.marks.visible = out; l.marks.position.y = Math.sin(time * 2 + i) * 0.12
        if (n >= 0) { l.worn.position.set((n - 1) * 0.16, 0.72 + n * 0.3, -0.82 - n * 0.2); l.worn.rotation.set(-0.15, 0, [-0.95, 0.75, 1.5][n]) }
        if (by) { const b = by.pose.at; l.g.position.set(b.x, b.y + 2.5 + Math.abs(Math.sin(time * 9)) * 0.15, b.z) } else if (out) at(l.g, p, t, 0.95)
      })
      if (own) own.visible = trip.racers[0].gear[0] > 0
      trip.shells.forEach((there, i) => { if (!there && !gone.has(i)) { gone.add(i); const a = mesh.geometry.attributes.position; a.array.fill(-999, i * size * 3, (i + 1) * size * 3); a.needsUpdate = true } })
      spilt.forEach((g, i) => { const s = trip.spilt[i]; g.visible = !!s; if (s) { g.position.set(s.x, s.y, s.z); g.rotation.y = time * 5 + i } })
      bodies.forEach((b, i) => b.draw(trip.pests[i], time, dt, lens, calm))
      boat.position.y = water + 0.1 + (calm ? 0 : Math.sin(time * 1.3) * 0.08); boat.rotation.z = calm ? 0 : Math.sin(time * 0.9) * 0.05; float.position.y = Math.max(home.y, water) + (calm ? 0 : Math.sin(time * 0.7) * 0.3)
      fill.visible = trip.boat > 0; fill.scale.set(Math.max(0.02, trip.boat / BOARDING), 1, Math.max(0.02, trip.boat / BOARDING))
    },
    dispose() { for (const worn of [...loot.map(l => l.worn), ...own ? [own] : []]) { worn.traverse(o => o.geometry?.dispose()); worn.removeFromParent() } root.traverse(o => o.geometry?.dispose()); root.removeFromParent() },
  }
}
