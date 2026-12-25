// What the page draws, and how it fits on every screen.
import assert from 'node:assert/strict'
import { PHONE, SHARP, SIZES, alone, at, flaws, go, open } from '../browser.mjs'

export default {
  /** What a racer sees MUST be what the rules make solid, on every course in every place. */
  async match() {
    const { page, wrong } = await open()
    const found = await page.evaluate(async () => {
      const T = await import('three'), list = await (await fetch('levels.json')).json(), out = [], ray = new T.Raycaster(), down = new T.Vector3(0, -1, 0), scenes = {}
      for (const { id } of list) for (const place of [...document.querySelectorAll('[data-place]')].map(b => b.dataset.place).filter(Boolean)) {
        await shove.travel(id, { place }); const { level } = shove.course, { view, race } = shove, moving = new Set([...view.rafts, ...view.spinners, ...view.rollers, ...view.poppers, ...view.gates.flatMap(g => g.parts)]), where = `${id} in ${place}`, bad = []
        view.root.updateMatrixWorld(true)
        const still = []; view.root.traverse(o => { let up = o; while (up && !moving.has(up)) up = up.parent; if (o.isMesh && !up) still.push(o) })
        // Triangles by 4 m square, because these scenes are too big to try every one against every ray.
        const cells = new Map(), key = v => Math.floor(v / 4), x0 = Math.min(...level.blocks.map(b => b.x0)) - 12, x1 = Math.max(...level.blocks.map(b => b.x1)) + 12, z0 = Math.min(...level.blocks.map(b => b.z0)) - 12, z1 = Math.max(...level.blocks.map(b => b.z1)) + 12
        for (const o of still) {
          const p = o.geometry.attributes.position, v = i => new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld), both = o.material.side === T.DoubleSide, index = o.geometry.index, count = index?.count ?? p.count
          for (let i = 0; i < count; i += 3) {
            const [a, b, c] = [0, 1, 2].map(j => v(index ? index.getX(i + j) : i + j)), l = Math.max(x0, Math.min(a.x, b.x, c.x)), r = Math.min(x1, Math.max(a.x, b.x, c.x)), n = Math.max(z0, Math.min(a.z, b.z, c.z)), f = Math.min(z1, Math.max(a.z, b.z, c.z))
            for (let x = key(l); x <= key(r); x++) for (let z = key(n); z <= key(f); z++) { const k = x + ',' + z; cells.has(k) || cells.set(k, []); cells.get(k).push([a, b, c, !both]) }
          }
        }
        const to = new T.Vector3(), hit = (from, way, far) => {
          ray.set(new T.Vector3(...from), way); let best = Infinity; const [ex, ez] = [from[0] + way.x * far, from[2] + way.z * far]
          for (let x = key(Math.min(from[0], ex)); x <= key(Math.max(from[0], ex)); x++) for (let z = key(Math.min(from[2], ez)); z <= key(Math.max(from[2], ez)); z++) for (const t of cells.get(x + ',' + z) ?? []) if (ray.ray.intersectTriangle(...t, to)) best = Math.min(best, to.distanceTo(ray.ray.origin))
          return best <= far ? best : Infinity
        }
        let n = 7; const roll = () => (n = n * 48271 % 2147483647) / 2147483647
        let ground = 0, gaps = 0
        for (let i = 0; i < 4000 && ground + gaps < 260; i++) {
          const leg = roll() * (level.route.length - 1) | 0, a = level.route[leg], b = level.route[leg + 1], t = roll(), x = a.x + (b.x - a.x) * t + (roll() - 0.5) * 16, z = a.z + (b.z - a.z) * t + (roll() - 0.5) * 16
          if ([...level.posts, ...level.spinners].some(p => Math.hypot(p.x - x, p.z - z) < (p.radius ?? 0.95) + 0.5) || level.rafts.some(r => Math.abs(r.x - x) < r.half_x + r.swing + 0.5 && Math.abs(r.z - z) < r.half_z + r.swing + 0.5)) continue
          if (level.rails.some(r => { const l = Math.hypot(r.x1 - r.x0, r.z1 - r.z0), u = Math.max(0, Math.min(l, ((x - r.x0) * (r.x1 - r.x0) + (z - r.z0) * (r.z1 - r.z0)) / l)); return Math.hypot(r.x0 + (r.x1 - r.x0) * u / l - x, r.z0 + (r.z1 - r.z0) * u / l - z) < 0.3 })) continue
          const y = race.floor(x, z), near = [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4], [0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]].map(([dx, dz]) => race.floor(x + dx, z + dz)); if (near.some(v => Math.abs(v - y) > 0.4)) continue
          if (y > level.sea) { ground++; const drawn = y + 1.5 - hit([x, y + 1.5, z], down, 60); if (Math.abs(drawn - y) > 0.2) bad.push(`ground at ${x.toFixed(1)},${z.toFixed(1)} is ${y.toFixed(2)} but drawn at ${drawn.toFixed(2)}`) }
          else { gaps++; const drawn = level.sea + 5.4 - hit([x, level.sea + 5.4, z], down, 60); if (drawn > level.sea + 1) bad.push(`the gap at ${x.toFixed(1)},${z.toFixed(1)} has something drawn at ${drawn.toFixed(2)}`) }
        }
        for (const p of level.posts) for (let i = 0; i < 8; i++) {
          const c = Math.cos(i * Math.PI / 4), s = Math.sin(i * Math.PI / 4), out = p.radius + 1, y = race.floor(p.x + c * out, p.z + s * out); if (y < level.sea) continue
          const d = hit([p.x + c * out, y + 0.7, p.z + s * out], new T.Vector3(-c, 0, -s), 9) - 1; if (Math.abs(d) > 0.35) bad.push(`the post at ${p.x},${p.z} is drawn ${d.toFixed(2)} m from its edge`)
        }
        // Beside a step too tall to walk up there MUST be something to see, all the way down to the lower ground.
        let steps = 0
        for (const b of level.blocks) for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) for (const t of [0.2, 0.5, 0.8]) {
          if (b.look === 'Huts' || b.look === 'Wall') continue
          const x = dx ? (dx > 0 ? b.x1 : b.x0) : b.x0 + (b.x1 - b.x0) * t, z = dz ? (dz > 0 ? b.z1 : b.z0) : b.z0 + (b.z1 - b.z0) * t, low = race.floor(x + dx * 0.6, z + dz * 0.6), high = race.floor(x - dx * 0.3, z - dz * 0.3)
          if (high !== b.y && Math.abs(high - b.y) > 0.01 || low < level.sea || high - low < 1.3 || high - low > 6 || Math.abs(race.floor(x + dx * 1.2, z + dz * 1.2) - low) > 0.6 || level.gates.some(g => x > g.x0 - 2 && x < g.x1 + 2 && z > g.z0 - 2 && z < g.z1 + 2)) continue
          steps++; const d = hit([x + dx, low + 0.6, z + dz], new T.Vector3(-dx, 0, -dz), 4) - 1; if (Math.abs(d) > 0.4) bad.push(`the step at ${x.toFixed(1)},${z.toFixed(1)} is drawn ${d.toFixed(2)} m from its edge`)
        }
        for (const [i, p] of level.poppers.entries()) {
          const g = view.poppers[i], was = [g.visible, g.position.y]; g.visible = true; g.position.y = p.y + p.high; const b = new T.Box3().setFromObject(g); [g.visible, g.position.y] = was
          if (Math.abs(b.max.y - p.y - p.high) > 0.12 || Math.abs(b.min.y - p.y) > 0.05 || Math.abs(b.min.x - p.x + p.radius) > 0.05 || Math.abs(b.max.z - p.z - p.radius) > 0.05) bad.push(`the popper at ${p.x},${p.z} is the wrong size`)
        }
        for (const b of level.belts) for (const [x, z] of [[b.x0 + 0.5, b.z0 + 0.5], [b.x1 - 0.5, b.z1 - 0.5]]) { const drawn = b.y + 1 - hit([x, b.y + 1, z], down, 3); if (Math.abs(drawn - b.y) > 0.15) bad.push(`the belt at ${x},${z} is drawn at ${drawn.toFixed(2)}`) }
        for (const g of view.spinners.concat(view.rollers, view.rafts)) { const at = g.getWorldPosition(new T.Vector3()); if (!Number.isFinite(at.x + at.y + at.z)) bad.push('a moving part is nowhere') }
        out.push({ where, ground, gaps, steps, bad })
      }
      return out
    })
    for (const f of found) { console.log(`   ${f.where}: ${f.ground} spots of ground, ${f.gaps} gaps and ${f.steps} steps checked`); f.bad.slice(0, 6).forEach(b => console.log('     ', b)) }
    assert.deepEqual(found.filter(f => f.bad.length || f.ground < 100).map(f => f.where), []); assert.deepEqual(wrong, [])
  },
  /** Everything on every screen MUST be whole, on top, big enough to press and easy to read, whatever the size. */
  async layout() {
    await Promise.all(SIZES.map(async ([width, height]) => {
      const { page, wrong, snap } = await open({ ...PHONE, viewport: { width, height } }), size = `${width}x${height}`, fine = async state => assert.deepEqual(await flaws(page), [], `${state} at ${size}`)
      await fine('home'); assert.ok(await page.evaluate(() => { const m = document.getElementById('menu'); return m.scrollHeight <= m.clientHeight }), `home fits ${size}`); await snap(`home-${size}`); await page.tap('#settings'); await page.tap('#menu summary >> visible=true'); await fine('settings'); await page.tap('.back >> visible=true')
      await page.tap('[data-mode=race]'); await fine('courses'); await snap(`courses-${size}`); await page.tap('[data-course=pier]'); await at(page, 'ready'); await fine('getting ready'); await snap(`ready-${size}`)
      await page.tap('#play'); await go(page); await page.evaluate(() => shove.tell('The pufferfish is holding the gate shut! Go round it, over it, or haul them off.', 'bad', 60)); await fine('a race')
      await page.tap('#pause'); await fine('paused'); await page.tap('#tweak'); await fine('settings over a race'); await page.tap('.back >> visible=true'); await page.tap('#carry')
      // Runs on to just before the finish, then crosses it in the ordinary way.
      await page.evaluate(() => { const { race, course: { level: { route, finish } } } = shove, me = race.racers[0]; let long = -5; for (let i = 1; i <= finish; i++) long += Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z); race.auto(0, true); for (let i = 0; i < 5400 && me.along < long; i++) race.step() })
      await page.waitForSelector('#end:not([hidden])', { timeout: 20000 }); await fine('the result'); await snap(`end-${size}`); assert.deepEqual(wrong, []); await page.close()
    }))
  },
  async phone() {
    const { page, wrong, snap, me } = await open(PHONE, '#pier'), cdp = await page.context().newCDPSession(page), touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    await snap('phone-intro'); await page.tap('#play'); await alone(page); await go(page); const a = await me()
    await touch('touchStart', { x: 100, y: 600, id: 1 }); await touch('touchMove', { x: 100, y: 540, id: 1 }); await page.waitForTimeout(700)
    await touch('touchStart', { x: 100, y: 540, id: 1 }, { x: 330, y: 700, id: 2 }); await page.waitForFunction(() => !shove.race.racers[0].on, null, { timeout: 1500 }); await snap('phone')
    await touch('touchEnd'); assert.ok((await me()).z < a.z - 3, 'the stick runs forward'); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); assert.deepEqual(wrong, [])
  },
  /** With less motion, nothing swings, and nobody runs behind the menu. */
  async calm() {
    const { page } = await open({ reducedMotion: 'reduce' }), now = () => page.evaluate(() => [shove.chase.set.swing, shove.race.racers.map(r => r.along), shove.chase.lens.position.toArray()])
    const a = await now(); await page.waitForTimeout(4500); assert.equal(a[0], false); assert.deepEqual(await now(), a)
  },
  async cost() {
    for (const at of ['#pier', '#switchback', '#station', '#toys']) {
      const { page } = await open(SHARP, at); await page.click('#play'); await page.evaluate(() => shove.race.auto(0, true)); await go(page)
      const [mid, slow] = await page.evaluate(() => new Promise(d => { const t = []; let l = performance.now(); const f = n => { t.push(n - l); l = n; t.length < 300 ? requestAnimationFrame(f) : d((t.splice(0, 5), t.sort((a, b) => a - b), [t[t.length >> 1], t[t.length * 0.95 | 0]])) }; requestAnimationFrame(f) }))
      const rules = await page.evaluate(() => { const t = performance.now(); for (let i = 0; i < 2000; i++) shove.race.step(); return (performance.now() - t) / 2 })
      console.log(`   ${at} frame ${mid.toFixed(1)} ms, 95% under ${slow.toFixed(1)} ms, rules ${rules.toFixed(1)} µs a tick, scale ${await page.evaluate(() => shove.screen.scale)}`)
      await page.close()
    }
  },
}
