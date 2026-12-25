// Making courses: with a mouse, with fingers and with keys alone. Then keeping them, sending them, and opening what strangers send.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import { PHONE, open, ready, url } from '../browser.mjs'

const make = async (options, at) => { const o = await open(options, at); await o.page.click('[data-mode=make]'); await o.page.click('#play'); await o.page.waitForSelector('#d-side'); return o }
/** The course being made, as it is now. */
const level = page => page.evaluate(() => shove.mode.desk.level)
const picked = page => page.evaluate(() => shove.mode.desk.picked)
/** Where a spot on the course is on the screen, once the view has stopped moving. */
const spot = async (page, x, z) => { await page.waitForFunction(() => { const { eye, goal } = shove.mode.desk.stage; return Object.keys(eye).every(k => Math.abs(eye[k] - goal[k]) < 0.02) }, null, { timeout: 4000 }); return page.evaluate(([x, z]) => { const { stage } = shove.mode.desk; stage.aim(); const p = stage.onScreen(x, stage.level, z); return [p.x, p.y] }, [x, z]) }
const see = (page, x, z, far = 40) => page.evaluate(([x, z, far]) => shove.mode.desk.stage.look({ x, z, far }, true), [x, z, far])
const count = (l, key) => l[key]?.length ?? 0
/** Lets rivals prove that a course can be finished. */
const finishes = page => page.evaluate(() => { const c = shove.load.bytes(new TextEncoder().encode(JSON.stringify(shove.mode.desk.level))), r = c.start({ seed: 3, people: 0, total: 6 }); for (let i = 0; i < 7200 && !r.racers.every(x => x.finish); i++) r.step(); const done = r.racers.filter(x => x.finish).length; r.close(); return done })
/** Tries the course out, and comes back to exactly what was there before. */
async function tried(page, press) {
  const was = await page.evaluate(() => { const { goal } = shove.mode.desk.stage; return JSON.stringify([goal, shove.mode.desk.level]) })
  await press('test'); await page.waitForFunction(() => shove.playing && shove.race.racers.length === 1 && shove.race.clock > 0, null, { timeout: 4000 }); assert.ok(await page.isHidden('#desk'), 'the editor gets out of the way')
  await press('back'); await page.waitForSelector('#desk:not([hidden])'); assert.equal(await page.evaluate(() => { const { goal } = shove.mode.desk.stage; return JSON.stringify([goal, shove.mode.desk.level]) }), was, 'back where we were')
}
/** Opens a link as somebody else would, with nothing saved. */
const guest = async hash => { const o = await open(undefined, hash); await o.page.waitForSelector('dialog[open]'); return o }
const packed = l => zlib.deflateRawSync(typeof l === 'string' || Buffer.isBuffer(l) ? l : JSON.stringify(l)).toString('base64url')
const pier = () => JSON.parse(fs.readFileSync('levels/pier.json', 'utf8'))

export default {
  /** A course from nothing with a mouse, then undone, done again and still there after a reload. */
  async 'make-mouse'() {
    const { page, wrong, snap } = await make(); await snap('make-first')
    await page.click('[data-tab=course]'); await page.click('#d-mine'); await page.click('#d-blank'); const first = await level(page); assert.equal(count(first, 'blocks'), 1, 'from nothing')
    // A floor is dragged out, with a gap before it that is too wide.
    await page.click('[data-tab=ground]'); await see(page, 0, -20); await page.click('[data-part=deck]'); const [ax, ay] = await spot(page, -6, -24), [bx, by] = await spot(page, 6, -40)
    await page.mouse.move(ax, ay); await page.mouse.down(); await page.mouse.move((ax + bx) / 2, (ay + by) / 2, { steps: 4 }); await page.mouse.move(bx, by, { steps: 4 }); await page.mouse.up()
    let l = await level(page); assert.deepEqual(['x0', 'x1', 'z0', 'z1'].map(k => l.blocks[1][k]), [-6, 6, -40, -24], 'dragged to size on the grid')
    // The finish is dragged across, and the editor says what is wrong and mends it.
    const drag = async (sel, x, z) => { const [tx, ty] = await spot(page, x, z), b = await page.waitForTimeout(60).then(() => page.locator(sel).boundingBox()), [fx, fy] = [b.x + b.width / 2, b.y + b.height / 2]; await page.mouse.move(fx, fy); await page.mouse.down(); await page.mouse.move((fx + tx) / 2, (fy + ty) / 2, { steps: 4 }); await page.mouse.move(tx, ty, { steps: 4 }); await page.mouse.up() }
    await see(page, 0, -20); await drag('.d-finish', 0, -34); l = await level(page); assert.ok(Math.hypot(l.steps.at(-1).x, l.steps.at(-1).z + 34) <= 1.5, `the finish moved to ${JSON.stringify(l.steps)} from ${JSON.stringify(first.steps)}`)
    await page.click('[data-tab=course]'); assert.match(await page.textContent('#d-wrong'), /This gap is 10 m, and racers can jump about/); await snap('make-problem'); await page.click('#d-test'); assert.ok(await page.isVisible('#desk'), 'it cannot be tested yet')
    await page.click('text=Fill the gap'); assert.equal(await page.textContent('#d-wrong h3'), 'No problems found')
    // A barrel, with settings in plain words.
    await page.click('[data-tab=danger]'); await see(page, 0, -28); await page.click('[data-part=roller]'); await page.mouse.click(...await spot(page, 0, -29)); assert.deepEqual(await picked(page), ['rollers:0']); assert.match(await page.textContent('#d-pick'), /How fast.*How far it rolls/)
    await page.click('#d-pick >> text=Quick'); await page.click('[data-act=turn]'); await page.click('[data-act=copy]'); l = await level(page); assert.equal(count(l, 'rollers'), 2); assert.equal(l.rollers[0].rate, 1.3); assert.equal(l.rollers[0].turned, true)
    const x = l.rollers[1].x, z = l.rollers[1].z, [gx, gy] = await spot(page, x, z), [hx, hy] = await spot(page, x - 4, z - 3); await page.mouse.move(gx, gy); await page.mouse.down(); await page.mouse.move(hx, hy, { steps: 6 }); await page.mouse.up(); l = await level(page); assert.ok(l.rollers[1].x < x - 2 && l.rollers[1].z < z - 1, 'dragged across the floor'); await page.keyboard.press('Delete'); assert.equal(count(await level(page), 'rollers'), 1)
    // A ready-made piece joins on to the end.
    await page.click('[data-tab=sets]'); await page.click('[data-part=gated]'); await snap('make-tool'); await page.click('#d-end'); await snap('make-mid'); l = await level(page); assert.equal(count(l, 'gates'), 1); assert.equal(l.detours.length, 1, 'the gate has a way round')
    assert.equal(await finishes(page), 6); await tried(page, async what => { await page.click(what === 'test' ? '#d-test' : '#menu') }); await snap('make-back')
    // Every change can be undone, and done again.
    const last = await level(page); while (await page.isEnabled('#d-undo')) await page.click('#d-undo'); assert.deepEqual(await level(page), first, 'undone to the start'); while (await page.isEnabled('#d-redo')) await page.click('#d-redo'); assert.deepEqual(await level(page), last, 'done again to the end')
    await page.reload(); await ready(page); await page.click('[data-mode=make]'); await page.click('#play'); assert.deepEqual(await level(page), last, 'still there after a reload')
    // It can be raced from the menu, like any other course.
    await page.click('#d-menu'); await page.click('[data-mode=race]'); await page.click('[data-course=pier]'); await page.waitForFunction(() => shove.course.level.name === 'Pier Pressure'); await page.click(`[data-mine] >> nth=0`); await page.click('#play'); assert.deepEqual(await page.evaluate(() => [shove.course.level.gates.length, shove.race.racers.length, shove.playing]), [1, 6, true]); assert.deepEqual(wrong, [])
  },
  /** The same with fingers, on a phone. */
  async 'make-touch'() {
    const { page, wrong, snap } = await make(PHONE), cdp = await page.context().newCDPSession(page), touch = (type, ...p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) }), slide = async (a, b) => { await touch('touchStart', a); for (let i = 1; i <= 5; i++) await touch('touchMove', [a[0] + (b[0] - a[0]) * i / 5, a[1] + (b[1] - a[1]) * i / 5]); await touch('touchEnd') }
    await page.tap('[data-tab=course]'); await page.tap('#d-mine'); await page.tap('#d-blank'); await page.tap('[data-tab=sets]')
    for (const id of ['jump', 'bar']) { await page.tap(`[data-part=${id}]`); await page.tap('#d-end'); await page.waitForTimeout(100); await page.tap('#d-pick [aria-label="Done with this"]') } await snap('make-phone')
    let l = await level(page); assert.equal(count(l, 'spinners'), 1); assert.equal(count(l, 'ramps'), 1)
    // One finger slides the course, and two zoom it. Neither changes anything.
    const look = () => page.evaluate(() => ({ ...shove.mode.desk.stage.goal })), a = await look(); await slide([200, 400], [200, 300]); const b = await look(); assert.ok(b.z > a.z + 1, 'a finger slides it')
    await touch('touchStart', [150, 350], [250, 350]); await touch('touchMove', [100, 350], [300, 350]); await touch('touchEnd'); assert.ok((await look()).far < b.far * 0.7, 'two fingers zoom'); assert.deepEqual(await level(page), l)
    // Tap to put something down, then slide it.
    const s = l.spinners[0]; await see(page, s.x, s.z + 6, 34); await page.tap('[data-tab=things]'); await page.tap('[data-part=keep]'); await page.touchscreen.tap(...await spot(page, 4, s.z + 6)); l = await level(page); assert.equal(count(l, 'posts'), 1); assert.deepEqual(await picked(page), ['posts:0']); await snap('make-phone-picked')
    const p = l.posts[0]; await slide(await spot(page, p.x, p.z), await spot(page, p.x - 3, p.z)); l = await level(page); assert.ok(Math.abs(l.posts[0].x - (p.x - 3)) <= 1, 'slid across'); await page.tap('[data-act=bin]'); assert.equal(count(await level(page), 'posts'), 0); await page.tap('#d-undo'); assert.equal(count(await level(page), 'posts'), 1); await page.tap('[data-act=bin]')
    assert.equal(await finishes(page), 6); await tried(page, what => page.tap(what === 'test' ? '#d-test' : '#menu')); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); assert.deepEqual(wrong, [])
  },
  /** The same with nothing but keys, and with words for anyone who cannot see it. */
  async 'make-keys'() {
    const { page, wrong, snap } = await open(), { keyboard: k } = page, told = () => page.textContent('#d-told'), now = () => page.evaluate(() => { const a = document.activeElement; return a.getAttribute('aria-label') ?? a.textContent })
    const press = async (...keys) => { for (const key of keys) await k.press(key) }
    /** Tabs on until something is in hand. */
    const reach = async want => { for (let i = 0; i < 90; i++) { if (want.test(await now() ?? '')) return; await k.press('Tab') } assert.fail(`${want} cannot be reached with Tab`) }
    await page.focus('#play'); await reach(/^Make$/); await press('Enter'); await press('Shift+Tab'); while (await page.evaluate(() => document.activeElement.id !== 'play')) await press('Shift+Tab'); await press('Enter'); await page.waitForSelector('#d-side')
    await reach(/^Course/); await press('Enter'); await reach(/^My courses$/); await press('Enter'); await reach(/^From nothing$/); await press('Enter')
    await reach(/^Ready-made/); await press('Enter'); await reach(/^Jump\./); await press('Enter'); assert.match(await told(), /^Jump\. .*arrow keys.*Enter/); await reach(/^Add to the end$/); await press('Enter')
    await press('Escape'); assert.equal(await page.evaluate(() => document.activeElement.id), 'view', 'back on the grid'); let l = await level(page); assert.equal(count(l, 'ramps'), 1)
    // A pillar, moved, made wider and put in place.
    await reach(/^Extras$/); await press('Enter'); await reach(/^Pillar\./); await press('Enter', 'ArrowLeft', 'ArrowLeft', 'ArrowUp'); await press('Enter'); l = await level(page); assert.equal(count(l, 'posts'), 1); const { x, z } = l.posts[0]
    await press('ArrowRight'); assert.match(await told(), /metres (ahead of|behind) the start/); await press('ArrowUp', 'g', 'ArrowUp'); l = await level(page); assert.deepEqual([l.posts[0].x, l.posts[0].z], [x + 1, z - 1.5], 'by whole metres, then by half'); await press('g')
    await reach(/^How wide: more$/); await press('Enter'); assert.equal(await now(), 'How wide: more', 'the button stays in hand'); assert.ok((await level(page)).posts[0].radius > l.posts[0].radius); await press('Escape')
    // The floor under the start is picked from the grid, and made longer.
    await press('n'); assert.match(await told(), /^Picked: /); await press('Escape'); await page.evaluate(() => { shove.mode.desk.cursor = { x: 4, z: 6 } }); await press('Enter'); assert.deepEqual(await picked(page), ['blocks:0']); assert.match(await told(), /^Picked: Floor, 14 by 22 metres/); await press('Shift+ArrowRight', 'Shift+ArrowRight'); assert.equal((await level(page)).blocks[0].x1, 9); await snap('make-keys')
    await press('Control+z', 'Control+z'); assert.equal((await level(page)).blocks[0].x1, 7); await press('Control+Shift+z'); assert.equal((await level(page)).blocks[0].x1, 8); await press('Escape')
    await press('n'); while (!(await picked(page))[0].startsWith('posts')) await press('n'); await press('Delete'); assert.equal(count(await level(page), 'posts'), 0)
    assert.equal(await finishes(page), 6); await tried(page, what => press(what === 'test' ? 'p' : 'Escape')); await press('Escape'); assert.ok(await page.isVisible('#intro'), 'Esc goes back to the menu'); assert.deepEqual(wrong, [])
  },
}
