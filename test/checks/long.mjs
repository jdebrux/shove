// The long courses, raced from start to finish with a picture of every stretch.
import assert from 'node:assert/strict'
import { PHONE, at, go, open } from '../browser.mjs'

/** Rides along a course on autopilot. It skips most of each stretch, then plays up to each spot at full speed. */
async function tour(course, spots, options) {
  const { page, wrong, snap } = await open(options, '#' + course)
  await page.evaluate(() => { globalThis.seed = 3 }); await page.click('#play'); await go(page); await page.evaluate(() => shove.race.auto(0, true))
  const pick = await page.evaluate(() => ({ ...shove.pick })), name = (options ? 'phone-' : '') + course
  assert.equal(pick.course, course); assert.equal(pick.place, course, 'it opens in its own place')
  let was = -1
  for (const [stretch, mile] of spots) {
    await page.evaluate(m => { const { race, chase } = shove, me = race.racers[0]; for (let i = 0; i < 18000 && me.along < m - 5 && !me.finish; i++) race.step(); chase.cut(me.face, me.y) }, mile)
    await page.waitForFunction(m => shove.race.racers[0].along > m || shove.race.racers[0].finish, mile, { timeout: 30000 }); await snap(`${name}-${stretch}`)
    // What springs out of the floor MUST be drawn where the rules have it.
    if (/pistons|stamps/.test(stretch)) {
      const seen = await page.evaluate(async () => { const { view, race } = shove, tops = []; let worst = 0; for (let i = 0; i < 90; i++) { await new Promise(requestAnimationFrame); view.poppers.forEach((g, k) => { const up = (g.position.y - g.userData.y) / g.userData.high; tops.push(up); const { was, now } = race.poppers[k]; worst = Math.max(worst, Math.min(was, now) - up, up - Math.max(was, now)) }) } return { worst, low: Math.min(...tops), high: Math.max(...tops) } })
      assert.ok(seen.worst < 0.05 && seen.low < 0.05 && seen.high > 0.95, `poppers are drawn where they are: ${JSON.stringify(seen)}`)
    }
    // One arrow at a time, over the first corner still ahead.
    const arrows = await page.evaluate(() => { const { view, race } = shove; return { up: view.arrows.filter(g => g.visible).map(g => g.userData.mile), all: view.arrows.map(g => g.userData.mile), at: race.racers[0].along } })
    assert.ok(arrows.all.length > 2 && arrows.up.length < 2 && arrows.up[0] === arrows.all.find(m => m > arrows.at - 3), `one arrow at ${stretch}: ${JSON.stringify(arrows)}`)
    // The line at the side MUST show where everyone is.
    const line = await page.evaluate(() => { const box = document.getElementById('progress'), r = box.getBoundingClientRect(), all = [...box.querySelectorAll('svg:not(.flag)')].map(s => { const b = s.getBoundingClientRect(); return { x: b.x, right: b.right, y: b.y + b.height / 2 } }); return { seen: box.checkVisibility(), me: (r.bottom - all[0].y) / r.height, all, low: r.bottom, high: r.top, true: shove.race.racers[0].along } })
    assert.ok(line.seen && line.all.length === 6 && line.me > was, `the line moves on at ${stretch}`); assert.ok(line.all.every(m => m.x >= 0 && m.right < (options ? 200 : 260) && m.y > line.high - 4 && m.y < line.low + 4), 'everyone is on it'); was = line.me
  }
  await page.evaluate(() => { const { race } = shove, me = race.racers[0], { long } = document.getElementById('progress'); for (let i = 0; i < 18000 && me.along < long - 8; i++) race.step() })
  await page.waitForSelector('#end:not([hidden])', { timeout: 60000 }); await page.waitForTimeout(300); await snap(name + '-end')
  assert.equal(await page.locator('#progress').isVisible(), false, 'the line makes room for the result')
  const seconds = +/^([\d.]+) seconds/.exec(await page.textContent('#sum'))[1]; assert.ok(seconds > 80 && seconds < 200, `${seconds} s`)
  await page.click('#change'); await at(page, 'courses'); assert.ok(await page.evaluate(() => document.getElementById('progress').hidden)); assert.deepEqual(wrong, [])
}
const STATION = [['docks', 34], ['sleds', 190], ['airlock', 262], ['wall', 300], ['swing', 360], ['loop', 455], ['sails', 525], ['slope', 668], ['belts', 795], ['pistons', 822], ['spoke', 912], ['stairs', 1040]]

const TOYS = [['tins', 32], ['hole', 100], ['corner', 170], ['gate', 250], ['bricks', 292], ['belt', 365], ['crossing', 490], ['trains', 512], ['track', 575], ['stamps', 715], ['arm', 770], ['back', 850], ['steps', 980], ['lid', 1060]]

/** Runs off the start of a course. Each place has its own word for that. */
async function off(course, word, x, z) {
  const { page, wrong, snap } = await open(undefined, '#' + course); await page.click('#play'); await go(page)
  await page.evaluate(([x, z]) => { const { race } = shove, me = race.racers[0]; for (let i = 0; i < 900 && me.out <= 0; i++) { race.wish(0, x, z, {}); race.step() } }, [x, z])
  await page.waitForFunction(w => document.getElementById('big').textContent === w, word, { timeout: 3000 }); await snap('off-' + course); assert.deepEqual(wrong, [])
}

export default {
  station: () => tour('station', STATION),
  'phone-station': () => tour('station', STATION.filter((_, i) => i % 3 === 0), PHONE),
  toys: () => tour('toys', TOYS),
  'phone-toys': () => tour('toys', TOYS.filter((_, i) => i % 3 === 1), PHONE),
  /** Falling in space is not a splash, and neither is falling in a ball pit. */
  'off-station': () => off('station', 'Adrift!', 0, -1),
  'off-toys': () => off('toys', 'Plop!', -1, 0),
}
