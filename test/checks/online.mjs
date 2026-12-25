// Racing friends, in several real windows at once.
import assert from 'node:assert/strict'
import { PHONE, go, open, ready } from '../browser.mjs'
import { host, slow, until, wait } from '../online.mjs'

const SMALL = { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }
const panel = page => page.waitForSelector('#online-room:not([hidden])', { timeout: 8000 })
const code = async page => (await page.textContent('#online-shown')).replace(' ', '')
const people = page => page.$$eval('#online-people li', all => all.map(l => l.textContent))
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
  await page.click('[data-mode=online]'); await page.click('#play'); await panel(page); const room = await code(page)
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
      assert.deepEqual(await people(a), ['gull (you), chooses the course', 'crab']); assert.deepEqual(await people(b), ['gull, chooses the course', 'crab (you)'])
      assert.ok(await b.isDisabled('#play'), 'only the first person in can start'); assert.match(await a.textContent('#online-news'), /The crab joined/)
      await b.click('#online-bring button >> nth=1'); await all[0].snap('online-room'); await all[1].snap('online-guest')
      await a.click('#play'); await Promise.all([a, b].map(p => racing(p).then(() => pilot(p)))); await go(a)
      assert.equal(await a.evaluate(() => shove.race.racers[1].gear[0]), 2, 'people race with what they picked'); assert.ok(await a.isHidden('#pause'))
      await a.waitForFunction(() => shove.race.racers[0].along > 30, null, { timeout: 45000 }); await all[0].snap('online-race-gull'); await all[1].snap('online-race-crab')
      const ends = await same([a, b]); assert.deepEqual(ends.map(e => e.me), [0, 1]); await wait(300); await all[0].snap('online-end'); console.log('  ', await b.textContent('#place'), '·', await b.textContent('#sum'))
      assert.match(await a.textContent('#place'), /^You came [1-6](st|nd|rd|th)$/)
      // The room stays together for another race.
      assert.ok(await b.isHidden('#again')); await a.click('#again'); await Promise.all([a, b].map(p => p.waitForFunction(() => shove.playing && !shove.race.over && shove.race.countdown > 0, null, { timeout: 5000 })))
      for (const w of all) assert.deepEqual(w.wrong, [])
    } finally { await server.stop() }
  },
}
