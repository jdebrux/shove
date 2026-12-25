// Racing friends, in several real windows at once.
import assert from 'node:assert/strict'
import { PHONE, SIZES, at, flaws, go, open, ready } from '../browser.mjs'
import { host, slow, until, wait } from '../online.mjs'

const SMALL = { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }
const panel = page => page.waitForSelector('#online-room:not([hidden])', { timeout: 8000 })
const code = async page => (await page.textContent('#online-shown')).replace(' ', '')
const people = page => page.$$eval('#online-people li:not(.rival)', all => all.map(l => [...l.querySelectorAll('b, small')].map(e => e.textContent).join(', ')))
const racing = page => page.waitForFunction(() => shove.playing && shove.race.known !== undefined && !shove.race.catching, null, { timeout: 10000 })
/** Plays as a rival would, but by way of the controls, so that everything a key press goes through is used. */
const pilot = page => page.evaluate(() => {
  const { controls } = shove, { rules } = shove.load; let brain, on, w = 0
  controls.direction = () => { const { race, me } = shove; if (on !== race) { on = race; brain = shove.course.start({ seed: 1, people: 6, total: 6 }) } w = rules.net_think(brain.handle, race.handle, me); return { x: ((w & 255) - 128) / 127, z: ((w >> 8 & 255) - 128) / 127 } }
  controls.presses = () => ({ jump: w >> 16 & 1, shove: w >> 17 & 1, back: w >> 18 & 1, left: w >> 19 & 1, right: w >> 20 & 1 })
})
const state = page => page.evaluate(() => { const { race, me } = shove; race.truth.read(); return { me, known: race.known, over: race.over, print: race.truth.print(), finish: race.truth.racers.map(r => r.finish.toFixed(2)), signal: race.signal } })
/** Makes a room in one window and joins it from the others, by its link. */
async function meet(url, count, options = SMALL) {
  const all = [await open(options, '', url)], [{ page }] = all
  await page.click('[data-mode=online]'); await page.click('#online-make'); await panel(page); const room = await code(page)
  for (let i = 1; i < count; i++) all.push(await open(options, '#room=' + room, url))
  await Promise.all(all.map(w => panel(w.page))); await until('everyone to be seen', async () => (await Promise.all(all.map(w => people(w.page)))).every(p => p.length === count))
  return { all, pages: all.map(w => w.page), room }
}
/** Waits for the race to end in every window, and checks that they all saw the same one. */
async function same(pages) {
  await Promise.all(pages.map(p => p.waitForFunction(() => shove.race.over, null, { timeout: 110000 })))
  const ends = await Promise.all(pages.map(state)); for (const e of ends) { assert.equal(e.print, ends[0].print, 'every window saw the same race'); assert.deepEqual(e.finish, ends[0].finish) }
  return ends
}

export default {
  /** Two windows make and join a room, race, and agree on every number. */
  async online() {
    const server = await host()
    try {
      const { all, pages: [a, b] } = await meet(server.url, 2)
      assert.deepEqual(await people(a), ['Gull (you), Picks the course', 'Crab']); assert.deepEqual(await people(b), ['Gull, Picks the course', 'Crab (you)'])
      assert.equal(await a.locator('#online-people .rival').count(), 4, 'rivals fill the empty places'); assert.ok(await b.isDisabled('#online-go'), 'only the first person in can start'); assert.ok(await b.isHidden('#online-change'), 'or pick the course'); assert.match(await a.textContent('#online-news'), /The crab joined/)
      assert.equal(await b.textContent('#online-news'), 'You are in with the gull. The gull starts the race.'); assert.equal(await b.$eval('#online-go', e => getComputedStyle(e).opacity), '1', 'words on a button that waits can be read')
      await b.click('#online-bring button >> nth=1'); await all[0].snap('online-room'); await all[1].snap('online-guest')
      await a.click('#online-go'); await Promise.all([a, b].map(p => racing(p).then(() => pilot(p)))); await go(a)
      assert.equal(await a.evaluate(() => shove.race.racers[1].gear[0]), 2, 'people race with what they picked')
      // Nobody can stop a race that others are in.
      const tick = await a.evaluate(() => shove.race.tick); await a.click('#pause'); assert.equal(await a.textContent('#paused-title'), 'Still racing'); assert.ok(await a.isHidden('#afresh')); await a.waitForFunction(t => shove.race.tick > t + 10, tick); await a.click('#carry')
      await a.waitForFunction(() => shove.race.racers[0].along > 30, null, { timeout: 45000 }); await all[0].snap('online-race-gull'); await all[1].snap('online-race-crab')
      assert.ok(await b.isVisible('#progress')); assert.equal(await b.evaluate(() => [...document.querySelectorAll('#progress svg:not(.flag)')].findIndex(m => m.classList.contains('me'))), 1, 'the line marks this player')
      const ends = await same([a, b]); assert.deepEqual(ends.map(e => e.me), [0, 1]); await wait(300); await all[0].snap('online-end'); console.log('  ', await b.textContent('#place'), '·', await b.textContent('#sum'))
      assert.match(await a.textContent('#place'), /^You came [1-6](st|nd|rd|th)$/)
      // The room stays together for another race.
      assert.ok(await b.isHidden('#again')); await a.click('#again'); await Promise.all([a, b].map(p => p.waitForFunction(() => shove.playing && !shove.race.over && shove.race.countdown > 0, null, { timeout: 5000 })))
      for (const w of all) assert.deepEqual(w.wrong, [])
    } finally { await server.stop() }
  },
  /** A slow, uneven network with pauses: the same race for everyone, and the player's own keys still work at once. */
  async delays() {
    const road = await slow()
    try {
      Object.assign(road, { delay: 45, jitter: 30 })
      const { all, pages: [a, b] } = await meet(road.url, 2)
      await a.click('#online-go'); await Promise.all([a, b].map(racing)); await go(a)
      // From the key going down to the racer moving, counted in ticks of the race on show.
      const late = await a.evaluate(() => new Promise(done => { const { race } = shove, { step } = race; let from = 0, z = 0; race.step = () => { step(); if (!from) return; if (race.racers[0].z < z - 0.004) { race.step = step; done(race.tick - from) } }; setTimeout(() => { z = race.racers[0].z; from = race.tick; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })) }, 300) }))
      await a.evaluate(() => dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }))); assert.ok(late <= 2, `a key press showed after ${late} ticks`)
      await Promise.all([a, b].map(pilot)); await wait(1500); road.delay = 700; await wait(900); road.delay = 45; await wait(2500)
      const lead = await a.evaluate(() => [shove.race.lead, shove.race.signal, shove.race.back]); console.log('  ', `a key shows after ${late} tick, guessing ${lead[0]} ticks ahead, going back took ${lead[2].ms.toFixed(2)} ms, signal ${lead[1]}`)
      await same([a, b]); for (const w of all) assert.deepEqual(w.wrong, [])
    } finally { await road.stop() }
  },
  /** Reloading, and losing the network, both lead back to the same seat. A rival stands in. When the leader goes, the next person leads. */
  async dropouts() {
    const road = await slow()
    try {
      const { all, pages: [a, b, c] } = await meet(road.url, 3)
      await a.click('#online-go'); await Promise.all([a, b, c].map(racing)); await go(b); await wait(700)
      const was = await state(b), first = await b.evaluate(() => sessionStorage.shoveSeat); assert.ok(first, 'the seat is remembered')
      await b.reload(); await ready(b); await racing(b); const now = await state(b)
      assert.equal(now.me, was.me); assert.ok(now.known > was.known, 'it caught up'); await until('the crab to be welcomed back', async () => /The crab is back/.test(await a.textContent('#online-news')))
      await Promise.all([a, b, c].map(pilot)); await wait(500)
      // Every connection breaks, and stays broken for a while.
      road.blocked = true; road.cut(); await b.waitForFunction(() => shove.race.signal === 'lost', null, { timeout: 5000 }); assert.equal(await b.textContent('#online-signal'), 'Reconnecting'); await all[1].snap('online-lost'); await wait(1200); road.blocked = false
      await Promise.all([a, b, c].map(p => p.waitForFunction(() => shove.race.signal === 'good', null, { timeout: 15000 }))); assert.equal((await state(b)).me, 1)
      // The leader goes back to the room, then leaves it altogether.
      await a.click('#pause'); assert.equal(await a.textContent('#leave'), 'Back to the room'); await a.click('#leave'); await panel(a); assert.equal(await a.textContent('#online-go'), 'Join in'); await a.click('#online-leave'); await a.waitForSelector('#online-door:not([hidden])'); assert.equal(await a.evaluate(() => sessionStorage.shoveSeat), undefined)
      await until('the crab to lead', async () => /The gull left\. You pick the course now\./.test(await b.textContent('#online-news'))); assert.match(await c.textContent('#online-news'), /The crab picks the course now/)
      await same([b, c]); assert.ok(await b.isVisible('#again')); assert.ok(await c.isHidden('#again'))
      await b.click('#change'); await b.click('#online-change'); await at(b, 'courses'); await b.click('[data-course=toys]'); await at(b, 'friends'); await c.click('#change'); await c.waitForFunction(() => shove.pick.course === 'toys'); assert.match(await c.textContent('#online-track'), /^Toy Factory/); await b.click('#online-go'); await racing(c); assert.equal(await c.evaluate(() => shove.course.level.name), 'Toy Factory')
      assert.ok(await c.evaluate(() => shove.race.poppers.length === shove.view.poppers.length && shove.race.poppers.every(p => p.now >= 0 && p.was >= 0)), 'poppers are drawn from the race'); await wait(600); await all[2].snap('online-toys')
      // A broken connection is reported by the browser itself, and nothing else may be.
      for (const w of all) assert.deepEqual(w.wrong.filter(m => !/WebSocket/.test(m)), [])
    } finally { await road.stop() }
  },
  /** Wrong codes, no server at all, and a room that fits every screen. */
  async doors() {
    const { page, wrong, snap } = await open(SMALL), said = text => page.waitForFunction(t => document.getElementById('online-news').textContent.includes(t), text, { timeout: 9000 })
    // This page comes from a plain file server, like a preview would.
    await page.click('[data-mode=online]'); await page.click('#online-make'); await said('no race server here'); await snap('online-nowhere'); assert.ok(await page.isEnabled('#online-make')); assert.ok(await page.$eval('#online-code', e => e.offsetHeight) >= 44, 'the styles are served')
    await page.click('.back >> visible=true'); await page.click('[data-mode=race]'); await page.click('[data-course=pier]'); await page.click('#play'); await go(page); await page.keyboard.press('Escape'); assert.deepEqual(wrong.filter(m => !/WebSocket/.test(m)), [])
    const server = await host()
    try {
      const { page, wrong, snap } = await open(SMALL, '#room=ABCDEFGH', server.url), said = text => page.waitForFunction(t => document.getElementById('online-news').textContent.includes(t), text, { timeout: 9000 })
      await said('No room has that code'); await page.fill('#online-code', 'abc'); await page.keyboard.press('Enter'); await said('A code has 8 letters')
      // Typing must not reach the rest of the page, where letters are shortcuts.
      const place = await page.evaluate(() => shove.pick.place); await page.fill('#online-code', ''); await page.type('#online-code', 'ttttTTTT'); assert.equal(await page.evaluate(() => shove.pick.place), place); await page.keyboard.press('Enter'); await said('No room has that code'); await snap('online-wrong')
      // A slow computer may draw its first frame long after the room has let a guest in, and the guest still has to wait.
      const { pages: [, guest] } = await meet(server.url, 2); await guest.addInitScript(() => { const real = requestAnimationFrame.bind(globalThis), from = performance.now(); globalThis.requestAnimationFrame = f => setTimeout(() => real(f), Math.max(0, 1500 - (performance.now() - from))) })
      await guest.reload(); await ready(guest); await wait(100); assert.equal(await guest.textContent('#online-go'), 'Waiting for the gull'); assert.ok(await guest.isDisabled('#online-go'), 'a guest cannot start, however late the first frame is')
      await page.evaluate(() => { location.hash = '#room=<b>nonsense</b>' }); await wait(100); assert.deepEqual(wrong, [])
      await Promise.all(SIZES.map(async ([width, height]) => {
        const { page, snap } = await open({ ...PHONE, viewport: { width, height } }, '', server.url), size = `${width}x${height}`
        await page.tap('[data-mode=online]'); assert.deepEqual(await flaws(page), [], `the way in at ${size}`); await page.tap('#online-make'); await panel(page); assert.deepEqual(await flaws(page), [], `the room at ${size}`); assert.ok(await page.evaluate(() => [...document.querySelectorAll('#online-room img')].every(i => i.naturalWidth)), 'the race server knows what a picture is'); await page.$eval('#menu', e => { e.scrollTop = 0 }); await snap(`online-${size}`)
        await page.tap('#online-change'); await at(page, 'courses'); assert.deepEqual(await flaws(page), [], `picking a course at ${size}`); await page.tap('.back >> visible=true'); await at(page, 'friends')
        if (width === 390) { await page.tap('#online-go'); await racing(page); await go(page); await wait(400); await snap('online-phone'); assert.deepEqual(await flaws(page), [], 'a race on a phone')
          // The badge for a weak connection MUST fit too.
          await page.evaluate(() => Object.defineProperty(shove.race, 'signal', { get: () => 'weak', set() {} })); await page.waitForSelector('#online-signal:not([hidden])'); await snap('online-weak')
          assert.deepEqual(await page.evaluate(() => { const s = document.getElementById('online-signal').getBoundingClientRect(); return [...document.querySelectorAll('#pause, #news, #progress, #gear .slot, #touch button')].filter(e => { const r = e.getBoundingClientRect(); return e.checkVisibility({ visibilityProperty: true }) && r.right > s.left && s.right > r.left && r.bottom > s.top && s.bottom > r.top }).map(e => e.id || e.className) }), [], 'the weak connection badge covers nothing') }
      }))
    } finally { await server.stop() }
  },
}
