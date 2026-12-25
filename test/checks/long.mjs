// The long courses, raced from start to finish with a picture of every stretch.
import assert from 'node:assert/strict'
import { PHONE, go, open } from '../browser.mjs'

/** Rides along a course on autopilot. It skips most of each stretch, then plays up to each spot at full speed. */
async function tour(course, spots, options) {
  const { page, wrong, snap } = await open(options, '#' + course)
  await page.evaluate(() => { globalThis.seed = 3 }); await page.click('#play'); await go(page); await page.evaluate(() => shove.race.auto(0, true))
  const pick = await page.evaluate(() => ({ ...shove.pick })), name = (options ? 'phone-' : '') + course
  assert.equal(pick.course, course); assert.equal(pick.place, course, 'it opens in its own place')
  let was = -1
  for (const [stretch, at] of spots) {
    await page.evaluate(m => { const { race, chase } = shove, me = race.racers[0]; for (let i = 0; i < 18000 && me.along < m - 5 && !me.finish; i++) race.step(); chase.cut(me.face, me.y) }, at)
    await page.waitForFunction(m => shove.race.racers[0].along > m || shove.race.racers[0].finish, at, { timeout: 30000 }); await snap(`${name}-${stretch}`)
    // The line at the side MUST show where everyone is.
    const line = await page.evaluate(() => { const box = document.getElementById('progress'), r = box.getBoundingClientRect(), all = [...box.querySelectorAll('svg:not(.flag)')].map(s => { const b = s.getBoundingClientRect(); return { x: b.x, right: b.right, y: b.y + b.height / 2 } }); return { seen: box.checkVisibility(), me: (r.bottom - all[0].y) / r.height, all, low: r.bottom, high: r.top, true: shove.race.racers[0].along } })
    assert.ok(line.seen && line.all.length === 6 && line.me > was, `the line moves on at ${stretch}`); assert.ok(line.all.every(m => m.x >= 0 && m.right < (options ? 200 : 260) && m.y > line.high - 4 && m.y < line.low + 4), 'everyone is on it'); was = line.me
  }
  await page.waitForSelector('#end:not([hidden])', { timeout: 60000 }); await page.waitForTimeout(300); await snap(name + '-end')
  const seconds = +/^([\d.]+) seconds/.exec(await page.textContent('#sum'))[1]; assert.ok(seconds > 80 && seconds < 200, `${seconds} s`)
  await page.click('#change'); assert.ok(await page.evaluate(() => document.getElementById('progress').hidden)); assert.deepEqual(wrong, [])
}
const STATION = [['docks', 34], ['sleds', 190], ['airlock', 262], ['wall', 300], ['swing', 360], ['loop', 455], ['sails', 525], ['slope', 668], ['belts', 795], ['pistons', 822], ['spoke', 912], ['stairs', 1040]]

export default {
  station: () => tour('station', STATION),
  'phone-station': () => tour('station', STATION.filter((_, i) => i % 3 === 0), PHONE),
  /** Falling in space is not a splash, and there is no sea to land in. */
  async adrift() {
    const { page, wrong, snap } = await open(undefined, '#station'); await page.click('#play'); await go(page)
    const big = () => page.textContent('#big')
    await page.evaluate(() => { const { race } = shove, me = race.racers[0]; for (let i = 0; i < 900 && me.out <= 0; i++) { race.wish(0, 0, -1, {}); race.step() } })
    await page.waitForFunction(() => document.getElementById('big').textContent === 'Adrift!', null, { timeout: 3000 }); await snap('adrift'); assert.equal(await big(), 'Adrift!'); assert.deepEqual(wrong, [])
  },
}
