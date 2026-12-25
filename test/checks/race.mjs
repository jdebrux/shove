// Racing, the menu, and the courses on it.
import assert from 'node:assert/strict'
import { SHARP, alone, go, open, ready, url } from '../browser.mjs'

export default {
  async finish() {
    const { page, wrong, snap } = await open(SHARP)
    await page.click('#play'); await page.evaluate(() => shove.race.auto(0, true)); await go(page)
    for (const [n, at] of [['ramp', 33], ['bar', 48], ['rafts', 88]]) { await page.waitForFunction(m => shove.race.racers[0].along > m, at, { timeout: 45000 }); await snap(n) }
    await page.waitForSelector('#end:not([hidden])', { timeout: 45000 }); await page.waitForTimeout(400); await snap('end')
    assert.match(await page.textContent('#place'), /^You came [1-6](st|nd|rd|th)$/); console.log('  ', await page.textContent('#place'), '·', await page.textContent('#sum'))
    await page.click('#again'); assert.ok(await page.evaluate(() => shove.race.countdown > 2 && document.getElementById('end').hidden)); assert.deepEqual(wrong, [])
  },
  async second() {
    const { page, wrong, snap } = await open(undefined, '#switchback'); await page.click('#play'); await page.evaluate(() => shove.race.auto(0, true)); await go(page)
    for (const [n, at] of [['walls', 33], ['turn', 60], ['drift', 95], ['last', 160]]) {
      // Skips ahead to just before each spot. `finish` plays a whole race at full length.
      await page.evaluate(m => { for (let i = 0; i < 5400 && shove.race.racers[0].along < m - 4; i++) shove.race.step() }, at)
      await page.waitForFunction(m => shove.race.racers[0].along > m, at, { timeout: 45000 }); await snap('switchback-' + n)
    }
    await page.waitForSelector('#end:not([hidden])', { timeout: 45000 }); await page.click('#change'); assert.ok(await page.isVisible('#intro')); assert.deepEqual(wrong, [])
  },
  async keys() {
    const { page, wrong, snap, me } = await open()
    await page.click('#play'); await alone(page); await page.keyboard.down('KeyW'); await page.waitForTimeout(500)
    const still = await me(); assert.ok(still.countdown > 0 && still.clock === 0); assert.equal(await page.textContent('#big'), '3')
    await go(page); await page.waitForTimeout(700); const ran = await me(); assert.ok(ran.z < still.z - 3, 'W runs forward')
    await page.keyboard.press('Space'); await page.waitForFunction(() => !shove.race.racers[0].on); await page.waitForTimeout(150); await snap('jump')
    await page.waitForFunction(() => shove.race.racers[0].on); await page.keyboard.up('KeyW'); await page.keyboard.press('KeyE'); await page.waitForFunction(() => shove.race.racers[0].swing > 0, null, { timeout: 1000 }); await snap('shove')
    await page.keyboard.press('KeyR'); await page.waitForFunction(() => shove.race.racers[0].safe > 1, null, { timeout: 2000 })
    await page.keyboard.press('KeyP'); const p = await me(); await page.waitForTimeout(300); assert.equal((await me()).tick, p.tick, 'P freezes'); await page.keyboard.press('KeyP')
    await page.waitForTimeout(300); assert.ok((await me()).tick > p.tick); assert.deepEqual(wrong, [])
  },
  async courses() {
    const { page, wrong, snap } = await open(), now = () => page.evaluate(() => ({ ...shove.pick, name: shove.course.level.name, hash: location.hash, racing: document.getElementById('intro').hidden })), names = await page.$$eval('#courses button', b => b.map(x => x.textContent))
    assert.ok(names.length > 1); assert.equal((await now()).name, names[0])
    await page.click('[data-course=switchback]'); await page.waitForFunction(() => shove.pick.course === 'switchback'); await page.waitForTimeout(300); await snap('menu')
    assert.deepEqual(await now(), { course: 'switchback', place: 'city', scheme: 'night', gear: 1, name: 'Switchback', hash: '#switchback', racing: false }, 'a course brings its own place and colours')
    await page.click('#play'); assert.ok((await now()).racing); await page.keyboard.press('Escape'); assert.ok(!(await now()).racing, 'Esc goes back to the menu')
    await page.click('#play'); await page.keyboard.press('KeyP'); await page.click('#menu'); assert.ok(!(await now()).racing); assert.equal(await page.evaluate(() => shove.paused), false, 'leaving a frozen race thaws it')
    await page.goto(url + '?again'); await ready(page); assert.equal((await now()).course, 'switchback', 'the last course is remembered')
    await page.evaluate(() => location.hash = '#pier'); await page.waitForFunction(() => shove.course.level.name === 'Pier Pressure'); assert.equal((await now()).place, 'pier')
    await page.goto(url + '?b#nowhere'); await ready(page); assert.equal((await now()).course, 'pier', 'a link to a missing course still opens one')
    // The last one picked wins, whichever loads first.
    await page.goto(url + '?c#pier'); await ready(page); await page.route('**/switchback.json', async r => { await new Promise(d => setTimeout(d, 600)); r.continue() })
    await page.click('[data-course=switchback]'); await page.click('[data-course=pier]'); await page.waitForTimeout(1100); assert.equal((await now()).course, 'pier'); assert.deepEqual(wrong, [])
  },
  async places() {
    const { page, wrong, snap } = await open(); await page.click('#play'); await page.evaluate(() => shove.race.auto(0, true)); await go(page); await page.waitForTimeout(1500); await page.click('#panel summary')
    for (const id of ['peaks', 'city', 'pier']) { await page.click(`[data-place=${id}]`); await page.waitForTimeout(700); await snap('place-' + id); assert.equal(await page.evaluate(() => shove.pick.place), id) }
    assert.deepEqual(wrong, [])
  },
  async remember() {
    const { page, wrong } = await open(), now = () => page.evaluate(() => [shove.pick.place, shove.pick.scheme, shove.chase.set.dist])
    await page.keyboard.press('KeyT'); await page.keyboard.press('Digit2'); await page.click('#panel summary'); await page.fill('#dist', '9'); assert.deepEqual(await now(), ['city', 'candy', 9])
    await page.reload(); await ready(page); assert.deepEqual(await now(), ['city', 'candy', 9])
    await page.click('#panel summary'); await page.click('#reset'); assert.deepEqual(await now(), ['city', 'candy', 5.6]); assert.deepEqual(wrong, [])
  },
  async demo() {
    const { page, wrong, snap, me } = await open(SHARP), a = await me()
    await page.waitForTimeout(1500); await snap('intro')
    assert.ok((await me()).along > a.along + 5, 'rivals race behind the title'); assert.deepEqual(wrong, [])
  },
}
