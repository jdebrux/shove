// Gear and gates, used from the keyboard.
import assert from 'node:assert/strict'
import { alone, go, open, ready, url } from '../browser.mjs'

export default {
  /** Gates, worked with the keyboard: open one, get through it, and hold it shut. Then a rival holds it. */
  async gates() {
    const { page, wrong, snap, me } = await open(undefined, '#pier'), text = id => page.textContent('#' + id)
    /** Moves the player to a spot by driving there at full speed. */
    const walk = (x, z) => page.evaluate(([x, z]) => { const { race } = shove, me = race.racers[0]; for (let i = 0; i < 1500; i++) { const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); if (d < 0.5) break; race.wish(0, dx / d * Math.min(1, d / 2), dz / d * Math.min(1, d / 2), {}); race.step() } race.wish(0, 0, 0, {}); for (let i = 0; i < 30; i++) race.step(); return Math.hypot(x - me.x, z - me.z) < 1 }, [x, z])
    /** Moves the player to a spot with the keyboard, pressing whichever key points nearest to it. */
    const steer = async (x, z) => {
      for (let i = 0; i < 60; i++) {
        const key = await page.evaluate(([x, z]) => { const me = shove.race.racers[0], h = shove.chase.heading, dx = x - me.x, dz = z - me.z, f = Math.sin(h) * dx + Math.cos(h) * dz, s = -Math.cos(h) * dx + Math.sin(h) * dz; return Math.hypot(dx, dz) < 0.7 ? '' : Math.abs(f) > Math.abs(s) ? (f > 0 ? 'KeyW' : 'KeyS') : s > 0 ? 'KeyD' : 'KeyA' }, [x, z])
        if (!key) return true; await page.keyboard.down(key); await page.waitForTimeout(70); await page.keyboard.up(key)
      }
    }
    const gate = () => page.evaluate(() => ({ ...shove.race.gates[0], drawn: shove.view.gates[0].fence.visible ? shove.view.gates[0].fence.scale.y : 0 }))
    // Autopilot takes the player over the first jump. Everyone else waits at the start.
    await page.evaluate(() => { globalThis.seed = 2 }); await page.click('#play'); await alone(page); await go(page)
    assert.ok(await page.evaluate(() => { const { race } = shove; race.auto(0, true); for (let i = 0; i < 5400 && race.racers[0].z > -23; i++) race.step(); race.auto(0, false); return race.racers[0].z < -22 }), 'over the first jump')
    assert.ok(await walk(4, -37), 'up to the gate'); await page.waitForFunction(() => /^Stand on the pad/.test(document.getElementById('news').textContent), null, { timeout: 2000 }); await page.waitForTimeout(300); await snap('gate-shut'); assert.equal((await gate()).drawn, 1)
    assert.ok(await walk(6, -38.2), 'onto the front pad'); await page.waitForFunction(() => shove.race.gates[0].now === 0, null, { timeout: 3000 }); await page.waitForTimeout(60); await snap('gate-open'); assert.equal((await gate()).opener, 0); assert.ok((await gate()).drawn < 0.01, 'an open gate is flat')
    assert.ok(await walk(2, -45), 'the player gets through'); assert.ok((await me()).z < -44, 'past the gate')
    // Someone has to be behind the gate for the offer to hold it.
    await page.evaluate(() => { for (let i = 1; i < 6; i++) shove.race.auto(i, true) }); assert.ok(await steer(-5.8, -46.2), 'onto the back pad'); await page.waitForFunction(() => shove.race.gates[0].holder === 0 && document.getElementById('big').textContent > '0', null, { timeout: 2000 }); assert.equal(await text('news'), 'You are holding the gate shut!'); await snap('gate-held')
    await page.waitForFunction(() => shove.race.gates[0].holder !== 0, null, { timeout: 6000 }); assert.deepEqual(wrong, [])
    // Then a race where a rival holds it against the player.
    const seed = await page.evaluate(() => { for (let seed = 1; seed <= 200; seed++) { const race = shove.course.start({ seed, people: 1, total: 6 }); race.equip(0, 1); race.auto(0, true); let found = false; for (let i = 0; i < 1500 && !found; i++) { race.step(); const r = race.racers[0]; found = race.events.some(e => e.cue === 18 && e.who > 0) && r.z < -30 && r.z > -42 && r.on } race.close(); if (found) return seed } })
    assert.ok(seed, 'rivals hold gates'); await page.evaluate(s => { globalThis.seed = s; shove.start(); shove.race.auto(0, true) }, seed)
    await page.waitForFunction(() => /is holding the gate shut!/.test(document.getElementById('news').textContent), null, { timeout: 25000 }); await page.waitForTimeout(250); await snap('gate-bolted'); assert.deepEqual(wrong, [])
  },
  /** Each piece of gear, used with the keyboard at a moment when it has something to do. */
  async gear() {
    await Promise.all([['1', 'Plank', 'Lay it', 1], ['2', 'Grapple', 'Swing up', 2]].map(async ([gear, name, does, kind]) => {
      const { page, wrong, snap } = await open(undefined, '#pier'); await page.click(`#bring [data-gear="${gear}"]`); await page.click('#play')
      await page.waitForFunction(n => document.querySelector('#g-left b').textContent === n, name, { timeout: 4000 }); assert.equal(await page.textContent('#g-right b'), 'Empty')
      // Drives there at full speed and stops everyone. The spot MUST stay usable, so one that a hazard reaches, or that they skid past, will not do.
      const found = await page.evaluate(kind => {
        // Long enough for every hazard to go right round.
        const LAPS = 540
        for (let n = 0; n < 40; n++) {
          const { race } = shove, me = race.racers[0], can = () => race.hint(0)[0].kind === kind && me.on && me.gear[0] && me.stun <= 0
          while (race.countdown > 0) race.step()
          for (let i = 0; i < 3000 && !me.finish; i++) {
            race.auto(0, true); race.step(); if (!can()) continue
            race.racers.forEach((r, i) => { race.auto(i, false); race.wish(i, 0, 0, {}) }); for (let i = 0; i < 60; i++) race.step()
            let still = 0; while (still < LAPS && can()) { race.step(); still++ }
            if (still === LAPS) return true
          }
          shove.start()
        }
      }, kind)
      assert.ok(found, name); await page.waitForFunction(d => document.querySelector('#g-left small').textContent === d, does, { timeout: 2000 }); await page.waitForTimeout(500); await snap('gear-' + name.toLowerCase())
      await page.keyboard.press('KeyQ')
      if (kind === 1) { await page.waitForFunction(() => shove.race.planks.some(p => p.who === 0) && document.querySelector('#g-left small').textContent === 'Pull it up', null, { timeout: 2000 }); await page.keyboard.press('KeyQ'); await page.waitForFunction(() => !shove.race.planks.some(p => p.who === 0), null, { timeout: 2000 }) }
      else { await page.waitForFunction(() => shove.race.racers[0].rope, null, { timeout: 2000 }); await page.waitForTimeout(150); await snap('gear-swing') }
      await page.goto(url + '?again'); await ready(page); assert.equal(await page.getAttribute(`[data-gear="${gear}"]`, 'aria-pressed'), 'true', 'the choice is remembered'); assert.deepEqual(wrong, [])
    }))
  },
  /** Finds a race where the player is robbed early on, then plays that race. */
  async theft() {
    const { page, wrong, snap } = await open(undefined, '#pier')
    const seed = await page.evaluate(() => { let best = [9e9, 0]; for (let seed = 1; seed <= 150; seed++) { const race = shove.course.start({ seed, people: 1, total: 6 }); race.equip(0, 1); race.auto(0, true); for (let i = 0; i < 900; i++) { race.step(); if (race.events.some(e => e.cue === 13 && e.who !== 0 && e.force === 0)) { if (i < best[0]) best = [i, seed]; break } } race.close() } return best[1] })
    assert.ok(seed); await page.evaluate(s => { globalThis.seed = s }, seed); await page.click('#play'); await page.evaluate(() => shove.race.auto(0, true))
    await page.waitForFunction(() => /^The \w+ has your plank/.test(document.getElementById('news').textContent), null, { timeout: 20000 }); await snap('theft')
    assert.ok(await page.evaluate(() => shove.race.racers.some((r, i) => i && r.gear.some((g, n) => g === 1 && r.owner[n] === 0)))); assert.equal(await page.textContent('#g-left b'), 'Empty'); assert.deepEqual(wrong, [])
  },
  /** What is drawn of a gate MUST be as wide, tall and deep as the rules make it. */
  async barrier() {
    const { page, wrong } = await open()
    const bad = await page.evaluate(async () => {
      const T = await import('three'), out = [], list = await (await fetch('levels.json')).json(), frame = () => new Promise(d => requestAnimationFrame(() => requestAnimationFrame(d))); let seen = 0
      for (const { id } of list) for (const place of [...document.querySelectorAll('[data-place]')].map(b => b.dataset.place).filter(Boolean)) {
        await shove.travel(id, { place }); await frame()
        shove.course.level.gates.forEach((g, i) => {
          const v = shove.view.gates[i], poses = shove.poses, lens = shove.chase.lens, show = up => { v.draw({ was: up, now: up, opener: -1, holder: -1, left: 0 }, shove.race, poses, null, lens, 0, 0); v.fence.updateMatrixWorld(true); return new T.Box3().setFromObject(v.fence) }
          const b = show(1), want = [g.x0, g.x1, g.y, g.y + g.high, g.z0, g.z1], got = [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z]; seen++
          want.forEach((w, n) => Math.abs(w - got[n]) > 0.06 && out.push(`${id} in ${place}: side ${n} is ${w} but drawn at ${got[n].toFixed(2)}`))
          show(0); if (v.fence.visible) out.push(`${id}: an open gate is still drawn`)
        })
      }
      return seen ? out : ['no gates were checked']
    })
    assert.deepEqual(bad, []); assert.deepEqual(wrong, [])
  },
}
