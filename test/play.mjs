// Plays the built page in a real browser. `node test/play.mjs keys,phone` runs only those checks.
// `FREE=1 node test/play.mjs cost` measures frame time, and is best run alone.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import { serve } from './serve.mjs'

const shots = path.resolve(import.meta.dirname, '../build/shots')
fs.mkdirSync(shots, { recursive: true })
const { server, url } = await serve()
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.env.FREE ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [])] })
const PHONE = { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, SHARP = { viewport: { width: 1512, height: 860 }, deviceScaleFactor: 2 }

async function open(options = { viewport: { width: 1280, height: 720 } }) {
  const page = await (await browser.newContext(options)).newPage(), wrong = []
  page.on('pageerror', e => wrong.push(e.message)); page.on('console', m => ['error', 'warning'].includes(m.type()) && wrong.push(m.text().slice(0, 300)))
  await page.goto(url); await ready(page)
  return { page, wrong, snap: n => page.screenshot({ path: `${shots}/${n}.jpg`, type: 'jpeg', quality: 88 }), me: () => page.evaluate(() => ({ ...shove.race.racers[0], clock: shove.race.clock, countdown: shove.race.countdown, tick: shove.race.tick })) }
}
const ready = page => page.waitForFunction(() => !document.getElementById('play').disabled, null, { timeout: 15000 })
const go = page => page.waitForFunction(() => shove.race.clock > 0, null, { timeout: 8000 })

const checks = {
  async demo() {
    const { page, wrong, snap, me } = await open(SHARP), a = await me()
    await page.waitForTimeout(1500); await snap('intro')
    assert.ok((await me()).along > a.along + 5, 'rivals race behind the title'); assert.deepEqual(wrong, [])
  },
  async keys() {
    const { page, wrong, snap, me } = await open()
    await page.click('#play'); await page.keyboard.down('KeyW'); await page.waitForTimeout(500)
    const still = await me(); assert.ok(still.countdown > 0 && still.clock === 0); assert.equal(await page.textContent('#big'), '3')
    await go(page); await page.waitForTimeout(700); const ran = await me(); assert.ok(ran.z < still.z - 3, 'W runs forward')
    await page.keyboard.press('Space'); await page.waitForFunction(() => !shove.race.racers[0].on); await page.waitForTimeout(150); await snap('jump')
    await page.waitForFunction(() => shove.race.racers[0].on); await page.keyboard.press('KeyE'); await page.waitForFunction(() => shove.race.racers[0].swing > 0, null, { timeout: 1000 }); await snap('shove')
    await page.keyboard.up('KeyW'); await page.keyboard.press('KeyR'); await page.waitForFunction(() => shove.race.racers[0].safe > 1, null, { timeout: 2000 })
    await page.keyboard.press('KeyP'); const p = await me(); await page.waitForTimeout(300); assert.equal((await me()).tick, p.tick, 'P freezes'); await page.keyboard.press('KeyP')
    await page.waitForTimeout(300); assert.ok((await me()).tick > p.tick); assert.deepEqual(wrong, [])
  },
  async finish() {
    const { page, wrong, snap } = await open(SHARP)
    await page.click('#play'); await page.evaluate(() => shove.race.auto(0, true)); await go(page)
    for (const [n, at] of [['ramp', 33], ['bar', 48], ['rafts', 88]]) { await page.waitForFunction(m => shove.race.racers[0].along > m, at, { timeout: 45000 }); await snap(n) }
    await page.waitForSelector('#end:not([hidden])', { timeout: 45000 }); await page.waitForTimeout(400); await snap('end')
    assert.match(await page.textContent('#place'), /^You came [1-6](st|nd|rd|th)$/); console.log('  ', await page.textContent('#place'), '·', await page.textContent('#sum'))
    await page.click('#again'); assert.ok(await page.evaluate(() => shove.race.countdown > 2 && document.getElementById('end').hidden)); assert.deepEqual(wrong, [])
  },
  async phone() {
    const { page, wrong, snap, me } = await open(PHONE), cdp = await page.context().newCDPSession(page), touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    await snap('phone-intro'); await page.tap('#play'); await go(page); const a = await me()
    await touch('touchStart', { x: 100, y: 600, id: 1 }); await touch('touchMove', { x: 100, y: 540, id: 1 }); await page.waitForTimeout(700)
    await touch('touchStart', { x: 100, y: 540, id: 1 }, { x: 330, y: 700, id: 2 }); await page.waitForFunction(() => !shove.race.racers[0].on, null, { timeout: 1500 }); await snap('phone')
    await touch('touchEnd'); assert.ok((await me()).z < a.z - 3, 'the stick runs forward'); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); assert.deepEqual(wrong, [])
  },
  async remember() {
    const { page, wrong } = await open(), now = () => page.evaluate(() => [shove.pick.place, shove.pick.scheme, shove.chase.set.dist])
    await page.keyboard.press('KeyT'); await page.keyboard.press('Digit2'); await page.click('summary'); await page.fill('#dist', '9'); assert.deepEqual(await now(), ['city', 'candy', 9])
    await page.reload(); await ready(page); assert.deepEqual(await now(), ['city', 'candy', 9])
    await page.click('summary'); await page.click('#reset'); assert.deepEqual(await now(), ['city', 'candy', 5.6]); assert.deepEqual(wrong, [])
  },
  async places() {
    const { page, wrong, snap } = await open(); await page.click('#play'); await page.evaluate(() => shove.race.auto(0, true)); await go(page); await page.waitForTimeout(1500)
    for (const id of ['peaks', 'city', 'pier']) { await page.click(`[data-place=${id}]`); await page.waitForTimeout(700); await snap('place-' + id); assert.equal(await page.evaluate(() => shove.pick.place), id) }
    assert.deepEqual(wrong, [])
  },
  async calm() { const { page } = await open({ reducedMotion: 'reduce' }); assert.equal(await page.evaluate(() => shove.chase.set.swing), false) },
  async cost() {
    const { page } = await open(SHARP); await page.click('#play'); await page.evaluate(() => shove.race.auto(0, true)); await go(page)
    const [mid, slow] = await page.evaluate(() => new Promise(d => { const t = []; let l = performance.now(); const f = n => { t.push(n - l); l = n; t.length < 300 ? requestAnimationFrame(f) : d((t.splice(0, 5), t.sort((a, b) => a - b), [t[t.length >> 1], t[t.length * 0.95 | 0]])) }; requestAnimationFrame(f) }))
    const rules = await page.evaluate(() => { const t = performance.now(); for (let i = 0; i < 2000; i++) shove.race.step(); return (performance.now() - t) / 2 })
    console.log(`   frame ${mid.toFixed(1)} ms, 95% under ${slow.toFixed(1)} ms, rules ${rules.toFixed(1)} µs a tick, scale ${await page.evaluate(() => shove.screen.scale)}`)
  },
}
const want = process.argv[2]?.split(',') ?? Object.keys(checks); let bad = 0
await Promise.all(want.map(n => checks[n]().then(() => console.log('ok  ', n), e => { bad++; console.log('FAIL', n, e.message.slice(0, 500)) })))
await browser.close(); server.close(); process.exit(bad ? 1 : 0)
