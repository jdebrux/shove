// Island trips, from landing to the stash.
import assert from 'node:assert/strict'
import { PHONE, open } from '../browser.mjs'

/** Sets off with a plank for the island in the address. A guide MAY play. */
const go = (page, guide = null) => page.evaluate(guide => { document.querySelector('[data-bring="1"]').click(); document.getElementById('play').click(); shove.race.guide = guide }, guide)
/** Plays on at full speed, as the page would, until the clock or a cue. Returns the cues that were heard. */
const run = (page, ticks, until = -1) => page.evaluate(([ticks, until]) => {
  const t = shove.race, heard = []
  while (t.tick < ticks && !t.over) { t.step(); for (const e of t.events) { shove.mode.hear(e); if (e.cue >= 40) heard.push(e.cue) } shove.mode.tick(); if (heard.at(-1) === until) break }
  return { heard, secs: t.secs, haul: t.haul.map(l => l.i), over: t.over, news: document.getElementById('news').textContent }
}, [ticks, until])
const saved = page => page.evaluate(() => JSON.parse(localStorage.shoveStash ?? 'null')), text = (page, at) => page.textContent(at)

export default {
  /** The whole loop by keyboard: land, pick something up, get in the boat, and still have it after a reload. */
  async trip() {
    const { page, wrong, snap } = await open(undefined, '#trip=3.1')
    assert.match(await text(page, '#stash summary'), /0 pieces, 0 shells/); assert.equal(await page.locator('#offers button').count(), 3)
    await go(page); assert.match(await text(page, '#news'), /^Grab what you can carry/); await snap('trip-land')
    /** Walks to a spot by keyboard. The page presses the keys itself, because a slow answer from outside walks right off the jetty. */
    const steer = async (x, z, near = 1) => assert.ok(await page.evaluate(([x, z, near]) => new Promise(done => {
      const down = new Set(), press = (code, on) => { if (down.has(code) === on) return; on ? down.add(code) : down.delete(code); dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true })) }, end = performance.now() + 15000
      const look = () => {
        const m = shove.race.racers[0], h = shove.chase.heading, dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz), f = (Math.sin(h) * dx + Math.cos(h) * dz) / d, s = (Math.sin(h) * dz - Math.cos(h) * dx) / d, here = d < near || shove.race.over, late = performance.now() > end
        for (const [code, on] of [['KeyW', f > 0.38], ['KeyS', f < -0.38], ['KeyD', s > 0.38], ['KeyA', s < -0.38]]) press(code, on && !here && !late)
        here || late ? done(!!here) : requestAnimationFrame(look)
      }
      look()
    }), [x, z, near]), `walks to ${x},${z}`)
    const { find, boat } = await page.evaluate(() => ({ find: shove.race.pieces[0], boat: shove.race.island.boat }))
    await steer(0, 6, 1); await steer(find.x, find.z); await page.waitForFunction(() => shove.race.haul.length === 1); await snap('trip-haul')
    assert.equal(await page.locator('.slot-loot:not([data-has=""])').count(), 1); assert.equal(await saved(page), null, 'nothing is saved yet')
    await steer(0, 4, 0.8); await steer(0, 12, 0.8); await steer(boat.x, boat.z, 1.2); await page.waitForSelector('#end:not([hidden])', { timeout: 6000 }); await snap('trip-home')
    assert.equal(await text(page, '#place'), 'Home and dry!'); assert.match(await text(page, '#sum'), /^You brought home .+ \((ordinary|odd|strange|very strange)\)/)
    const stash = await saved(page); assert.equal(stash.loot.length, 1); assert.equal(stash.hauls, 1); assert.equal(stash.loot[0].seed, find.seed)
    await page.click('#again'); await page.waitForFunction(() => !document.getElementById('intro').hidden); assert.match(await text(page, '#stash summary'), /1 piece/)
    await page.reload(); await page.waitForFunction(() => !document.getElementById('play').disabled); await page.click('[data-mode="trip"]'); assert.deepEqual(await saved(page), stash)
    await page.click('#stash summary'); assert.match(await text(page, '#stash li'), /Ordinary/); assert.match(await text(page, '#stash .fair'), /wake up at the fair/); assert.match(await text(page, '#trip-open'), /1 more trip to open/)
    // It can be brought along and shown, and it is still in the stash.
    await page.click('#stash li button'); await page.click('#play'); assert.equal(await page.evaluate(() => shove.race.racers[0].own.id), 1); assert.deepEqual(await saved(page), stash); assert.deepEqual(wrong, [])
  },
  /** Robbed by a pest, won back, and banked. A guide plays, because pests do not wait for a check. */
  async robbed() {
    // Whether a guide wins a piece back depends on the island, so a few of them get a turn.
    let won = false
    for (const at of ['3.1', '6.1', '11.1', '16.1']) {
      const { page, wrong, snap } = await open(undefined, `#trip=${at}`); await go(page, 2)
      const lost = await run(page, 9e3, 43); if (lost.heard.at(-1) !== 43) { await page.close(); continue }
      assert.match(lost.news, / has .+! Shove it to get it back\.$/); await page.waitForTimeout(120); const took = await page.evaluate(() => { const t = shove.race, q = t.pests.find(q => q.holds); return { piece: q.holds - 1, at: t.pieces[q.holds - 1].at, haul: t.haul.map(l => l.i) } }); await snap('trip-robbed')
      assert.equal(took.at, 2); assert.ok(!took.haul.includes(took.piece)); const end = await run(page, 9e3); assert.equal(end.over, 1); await page.waitForSelector('#end:not([hidden])')
      const stash = await saved(page); assert.equal(stash.loot.length, end.haul.length); assert.equal(new Set(stash.loot.map(l => l.id)).size, stash.loot.length); assert.deepEqual(wrong, []); await page.close(); if (won = end.haul.includes(took.piece)) break
    }
    assert.ok(won, 'a stolen piece is won back and brought home')
  },
  /** The last tide takes the haul, and never the stash or the gear. */
  async tide() {
    const { page, wrong, snap } = await open(undefined, '#trip=3.1')
    const own = { version: 1, coins: 7, next: 2, hauls: 1, loot: [{ id: 1, gear: 'Grapple', quirk: 'Stretchy', seed: 5 }] }; await page.evaluate(own => { localStorage.shoveStash = JSON.stringify(own) }, own); await page.reload(); await page.waitForFunction(() => !document.getElementById('play').disabled)
    await page.click('#stash summary'); await page.click('#stash li button'); await page.evaluate(() => { document.getElementById('play').click(); shove.race.guide = 10 }); await run(page, 9e3, 41); await page.evaluate(() => { shove.race.guide = null; shove.race.wish(0, 0, 0, {}) })
    const { heard, over } = await run(page, 2e4); assert.equal(heard.filter(c => c === 46).length, 3, 'three warnings'); assert.equal(heard.filter(c => c === 47).length, 3, 'three tides'); assert.equal(over, 2)
    await page.waitForSelector('#end:not([hidden])'); await snap('trip-tide'); assert.equal(await text(page, '#place'), 'The tide got you'); assert.match(await text(page, '#sum'), /^The sea took .+\. Your grapple is safe\.$/); assert.deepEqual(await saved(page), own); assert.deepEqual(wrong, [])
  },
  /** Loot that another tab brought home in the meantime is kept. */
  async 'two-tabs'() {
    const { page, wrong } = await open(undefined, '#trip=3.1'), other = { version: 1, coins: 5, next: 3, hauls: 4, loot: [{ id: 2, gear: 'Grapple', quirk: 'Sticky', seed: 77 }] }
    await go(page, 0); await page.evaluate(other => { localStorage.shoveStash = JSON.stringify(other) }, other); const { over, haul } = await run(page, 9e3), stash = await saved(page)
    assert.equal(over, 1); assert.ok(haul.length); assert.deepEqual(stash.loot[0], other.loot[0]); assert.equal(stash.loot.length, 1 + haul.length); assert.equal(stash.hauls, 5); assert.deepEqual(wrong, [])
  },
  /** A stash that cannot be read is kept, and whatever is whole in it is saved. */
  async 'broken-stash'() {
    const { page, wrong, snap } = await open(), again = async v => { await page.evaluate(v => { localStorage.shoveStash = v }, v); await page.reload(); await page.waitForFunction(() => !document.getElementById('play').disabled); await page.click('[data-mode="trip"]') }
    const bad = '{"version":1,"coins":12,"next":4,"hauls":2,"loot":[{"id":1,"gear":"Plank","quirk":"Slick","seed":9},{"id":2,"gear":"Gra'; await again(bad)
    assert.match(await text(page, '#trip-news'), /\S/); assert.ok(await page.isVisible('#trip-news')); await snap('trip-broken'); assert.equal(await page.evaluate(() => localStorage['shoveStash.broken']), bad); assert.equal((await saved(page)).loot.length, 1); assert.equal((await saved(page)).coins, 12)
    // A second one MUST NOT take the place of the first.
    await again('[[['); assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('shoveStash.')).map(k => localStorage[k]).sort()), ['[[[', bad].sort()); await page.click('#play'); assert.equal(await page.evaluate(() => shove.race.over), 0); assert.deepEqual(wrong, [])
  },
  /** What is drawn MUST be what is solid, at every height of the tide, and an island MUST be quick to build. */
  async isles() {
    const { page, wrong } = await open(undefined, '#trip=1.1'), found = await page.evaluate(async () => {
      const T = await import('three'), { makeIsland } = await import('./island.js'), out = [], seen = new Set(), down = new T.Vector3(0, -1, 0), ray = new T.Ray(new T.Vector3(), down), to = new T.Vector3()
      for (let seed = 1, hard = 1; seen.size < 9 && seed < 60; seed++, hard = hard % 5 + 1) {
        const start = performance.now(), course = makeIsland(seed, hard), kind = `${course.island.shape} ${course.island.mood}`; if (seen.has(kind)) continue; seen.add(kind)
        shove.enter(course, `isle-${seed}-${hard}`); const t = course.trip(1); shove.show(t); await new Promise(requestAnimationFrame); const took = performance.now() - start, bad = [], { view } = shove, { level } = course; let n = seed * 77 + 1, spots = 0, gaps = 0; const roll = () => (n = n * 48271 % 2147483647) / 2147483647
        for (const high of [0, 1, 2]) {
          if (high) while (t.secs < course.island.rises[high - 1] + 10.2 && !t.over) t.step()
          t.draw(1); view.root.updateMatrixWorld(true); const water = t.water.now, moving = new Set([...view.rafts, ...view.spinners, ...view.rollers, ...view.poppers, ...view.gates.flatMap(g => g.parts), view.tide]), cells = new Map(), key = v => Math.floor(v / 4)
          if (Math.abs(new T.Box3().setFromObject(view.tide).max.y - water) > 0.4) bad.push(`the sea is drawn at ${new T.Box3().setFromObject(view.tide).max.y.toFixed(2)} and is at ${water.toFixed(2)}`)
          view.root.traverse(o => {
            let up = o; while (up) { if (moving.has(up) || !up.visible) return; up = up.parent } if (!o.isMesh) return
            const p = o.geometry.attributes.position, v = i => new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld), index = o.geometry.index, count = index?.count ?? p.count
            for (let i = 0; i < count; i += 3) { const tri = [0, 1, 2].map(j => v(index ? index.getX(i + j) : i + j)), xs = tri.map(a => a.x), zs = tri.map(a => a.z); if (Math.min(...xs) > 130 || Math.max(...xs) < -130 || Math.min(...zs) > 50 || Math.max(...zs) < -190) continue; for (let x = key(Math.max(-130, Math.min(...xs))); x <= key(Math.min(130, Math.max(...xs))); x++) for (let z = key(Math.max(-190, Math.min(...zs))); z <= key(Math.min(50, Math.max(...zs))); z++) { const k = x + ',' + z; cells.has(k) || cells.set(k, []); cells.get(k).push([...tri, o.material.side !== T.DoubleSide]) } }
          })
          const hit = (x, y, z) => { ray.origin.set(x, y, z); let best = -99; for (const tri of cells.get(key(x) + ',' + key(z)) ?? []) if (ray.intersectTriangle(...tri, to)) best = Math.max(best, to.y); return best }
          for (let i = 0; i < 900; i++) {
            const g = course.island.grounds[roll() * course.island.grounds.length | 0], x = g.x + (roll() - 0.5) * 40, z = g.z + (roll() - 0.5) * 40, y = t.floor(x, z)
            // The arch over the jetty stands in the sea on either side of it.
            if (Math.abs(z - 13) < 2 && Math.abs(x) < 6 || [...level.posts, ...level.spinners].some(p => Math.hypot(p.x - x, p.z - z) < (p.radius ?? 0.95) + 0.5) || level.rafts.some(r => Math.abs(r.x - x) < r.half_x + r.swing + 0.5 && Math.abs(r.z - z) < r.half_z + r.swing + 0.5) || level.rails?.some(r => Math.abs((r.x0 + r.x1) / 2 - x) < Math.abs(r.x1 - r.x0) / 2 + 0.4 && Math.abs((r.z0 + r.z1) / 2 - z) < Math.abs(r.z1 - r.z0) / 2 + 0.4)) continue
            if ([[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4], [0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]].some(([dx, dz]) => Math.abs(t.floor(x + dx, z + dz) - y) > 0.4)) continue
            const where = `${x.toFixed(1)},${z.toFixed(1)} at tide ${high}`
            if (y > water) { spots++; const drawn = hit(x, y + 1.5, z); if (Math.abs(drawn - y) > 0.2) bad.push(`ground at ${where} is ${y.toFixed(2)} but drawn at ${drawn.toFixed(2)}`) }
            else if (y < water - 0.5) { gaps++; const drawn = hit(x, water + 5, z); if (drawn > water + 0.1) bad.push(`the sea at ${where} has something drawn ${(drawn - water).toFixed(2)} m over it`) }
          }
        }
        out.push({ where: `island ${seed}.${hard}, ${kind}`, spots, gaps, took, bad })
      }
      return out
    })
    for (const f of found) { console.log(`   ${f.where}: ${f.spots} spots of ground and ${f.gaps} of sea checked, ready in ${f.took.toFixed(0)} ms`); f.bad.slice(0, 5).forEach(b => console.log('     ', b)) }
    assert.deepEqual(found.filter(f => f.bad.length || f.spots < 100 || f.gaps < 100).map(f => f.where), []); assert.ok(found.length > 6); const slow = found.map(f => f.took).sort((a, b) => a - b); assert.ok(slow[slow.length >> 1] < 500, 'an island is ready in half a second'); assert.deepEqual(wrong, [])
  },
  /** Everything on the menu, in a trip and at the end MUST be whole, on top and big enough to press. */
  async 'trip-layout'() {
    await Promise.all([[360, 640], [390, 844], [667, 375], [844, 390], [820, 1180], [1280, 720]].map(async ([width, height]) => {
      const { page } = await open({ ...PHONE, viewport: { width, height } }, '#trip=26.1'), at = `at ${width}x${height}`
      const hidden = () => page.$$eval('button, summary, #news:not(:empty), #trip-hud', all => all.filter(b => b.checkVisibility()).filter(b => {
        const s = b.closest('#intro'); if (s) b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); if (!r.width) return false
        return b.scrollWidth > b.clientWidth + 1 || r.left < 0 || r.right > innerWidth + 1 || b.matches('button') && r.height < 43.5 || [[0.12, 0.5], [0.88, 0.5], [0.5, 0.12], [0.5, 0.88]].some(([x, y]) => { const top = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); return !top || top !== b && !b.contains(top) && !(['news', 'trip-hud'].includes(b.id) && top.id === 'view') })
      }).map(b => b.id || b.textContent))
      const apart = () => page.evaluate(() => { const [a, b] = ['news', 'trip-hud'].map(id => document.getElementById(id).getBoundingClientRect()); return a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top })
      await page.evaluate(() => { localStorage.shoveStash = JSON.stringify({ version: 1, coins: 212, next: 9, hauls: 5, loot: [['Plank', 'Long', 5], ['Grapple', 'Sticky', 88], ['Plank', 'Cursed', 123]].map(([gear, quirk, seed], i) => ({ id: i + 1, gear, quirk, seed })) }) }); await page.reload(); await page.waitForFunction(() => !document.getElementById('play').disabled)
      await page.click('#stash summary'); assert.deepEqual(await hidden(), [], `menu ${at}`)
      await go(page, 2); await run(page, 9e3, 43); await page.evaluate(() => shove.tell('Goats never move out of the way. Dodge round the end, or shove one off.', '', 9)); assert.deepEqual(await hidden(), [], `trip ${at}`); assert.ok(await apart(), `the words cover the tide ${at}`)
      await run(page, 9e3); await page.waitForSelector('#end:not([hidden])'); assert.deepEqual(await hidden(), [], `end ${at}`); await page.close()
    }))
  },
}
