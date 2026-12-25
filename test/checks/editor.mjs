// Making courses: with a mouse, with fingers and with keys alone. Then keeping them, sending them, and opening what strangers send.
import assert from 'node:assert/strict'
import fs from 'node:fs'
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
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage['shoveCourse.' + shove.mode.desk.id])), l, 'saved as soon as it changed')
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
    for (const id of ['jump', 'bar']) { await page.tap(`[data-part=${id}]`); await page.tap('#d-end') } await snap('make-phone')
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
    assert.equal(await page.evaluate(() => document.activeElement.id), 'view', 'back on the grid'); let l = await level(page); assert.equal(count(l, 'ramps'), 1)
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
  /** A course goes out as a link or a file, and comes back the same. A stranger sees it before it is saved. */
  async 'make-share'() {
    const { page, wrong, snap } = await make(); await page.click('[data-part=barrels]'); await page.click('#d-end'); await page.click('[data-tab=course]'); await page.fill('#d-title', 'Barrel Bay'); await page.press('#d-title', 'Enter'); await page.click('#d-share'); await page.waitForSelector('#d-link'); await snap('make-share')
    const sent = await level(page), link = await page.inputValue('#d-link'), hash = new URL(link).hash; assert.ok(link.startsWith(url) && link.length < 2000, `a short link, not ${link.length} letters`)
    const { page: other, wrong: theirs, snap: shot } = await guest(hash); assert.equal(await other.textContent('#d-guest'), 'Barrel Bay'); await shot('make-guest'); assert.equal(await other.evaluate(() => localStorage.shoveCourses ?? ''), '', 'nothing is saved yet')
    assert.equal(await other.evaluate(() => document.activeElement.textContent), 'Play', 'Play comes first'); await other.click('#d-play'); await other.waitForFunction(() => shove.playing && shove.race.racers.length === 6); assert.equal(await other.evaluate(() => shove.course.level.name), 'Barrel Bay'); await other.keyboard.press('Escape'); await other.click('#d-change'); await other.waitForSelector('#desk:not([hidden])')
    assert.deepEqual(await level(other), sent, 'the same course'); await other.goto(url + '?later'); await ready(other); assert.equal(await other.textContent('[data-mine]'), 'Barrel Bay', 'saved, once changed'); assert.deepEqual(theirs, [])
    // As a file.
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('#d-file')]), at = path.join('build', `shove-${process.pid}.json`); await file.saveAs(at); assert.equal(file.suggestedFilename(), 'Barrel Bay.shove.json'); assert.deepEqual(JSON.parse(fs.readFileSync(at)), sent)
    const o = await open(); await o.page.click('[data-mode=make]'); const [pick] = await Promise.all([o.page.waitForEvent('filechooser'), o.page.click('#make-open')]); await pick.setFiles(at); fs.rmSync(at); await o.page.click('#d-change'); assert.deepEqual(await level(o.page), sent); assert.deepEqual(o.wrong, [])
    // One too big for a link says so, and offers the file.
    await page.keyboard.press('Escape'); await page.evaluate(() => { const { desk } = shove.mode; desk.change({ ...desk.level, posts: Array.from({ length: 900 }, () => ({ x: Math.random() * 900 + 40, z: Math.random() * 900, radius: 1 + Math.random(), top: Math.random() * 5, look: 'Keep' })) }, [], 'x') }); await page.click('#d-share'); await page.waitForSelector('#d-toobig'); assert.ok(await page.isVisible('#d-file') && !await page.isVisible('#d-link')); assert.deepEqual(wrong, [])
  },
  /** Links and files from strangers who mean harm. None may run anything, stop the page, or be saved. */
  async 'make-hostile'() {
    const { page, wrong } = await open(), script = '<img src=x onerror="globalThis.owned=1"><script>globalThis.owned=1</script>', shut = async () => { await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('dialog[open]')) }, text = o => JSON.stringify({ ...pier(), ...o })
    const many = (n, p) => Array.from({ length: n }, () => p), bad = {
      rubbish: 'hello', 'not letters': '%zz', nothing: '', 'not JSON': packed('hello'), 'a list': packed('[]'), null: packed('null'), 'half of one': packed(pier()).slice(0, 700), 'a bomb': packed(Buffer.alloc(300_000_000)), 'a huge link': 'A'.repeat(1_500_000),
      'very deep': packed(text({}).replace('{', '{"zz":' + '['.repeat(100000) + ']'.repeat(100000) + ',')), 'no route': packed(text({ route: [] })), 'words for numbers': packed(text({ sea: 'deep' })), 'numbers too big': packed(text({}).replace('-5.4', '-1e999')), 'nothing where a part goes': packed(text({ blocks: [null] })), 'a part with holes': packed(text({ spinners: [{ x: 1 }] })), 'a finish past the end': packed(text({ finish: 99 })),
      'huts for miles': packed(text({ blocks: many(1900, { x0: -4000, x1: 4000, z0: -4000, z1: 4000, y: 0, look: 'Huts' }) })), 'too many parts': packed(text({ posts: many(5000, { x: 0, z: 0, radius: 1, top: 1 }) })), 'a wide barrel': packed(text({ rollers: [{ x: 0, z: 0, y: 0, radius: 4000, half: 4000, swing: 1, rate: 1 }] })), 'bad detours': packed(text({ detours: [{ gear: 'Plank', from: 0, points: [7] }] })),
    }
    for (const [what, value] of Object.entries(bad)) {
      const began = Date.now(); await page.evaluate(v => { location.hash = 'level=' + v }, value); await page.waitForSelector('dialog[open] #d-sorry', { timeout: 5000 }).catch(() => assert.fail(`${what} was not refused`)); assert.match(await page.textContent('#d-sorry'), /^That (is not a course|course is too big)/); assert.ok(Date.now() - began < 3000, `${what} took ${Date.now() - began} ms`); await shut()
    }
    // A name is only ever words.
    await page.evaluate(v => { location.hash = 'level=' + v }, packed(text({ name: script }).replace('{', '{"__proto__":{"owned":1},"constructor":{"prototype":{"owned":1}},'))); await page.waitForSelector('#d-guest'); assert.ok(script.startsWith(await page.textContent('#d-guest'))); await page.click('#d-change'); await page.waitForSelector('#desk:not([hidden])'); await page.click('[data-tab=course]'); await page.click('#d-mine'); await page.keyboard.press('Escape'); await page.click('#d-share'); await page.waitForSelector('dialog[open] #d-file'); await page.keyboard.press('Escape'); await page.click('#d-menu'); await page.waitForTimeout(200)
    assert.equal(await page.evaluate(() => globalThis.owned ?? {}.owned), undefined, 'nothing ran'); assert.equal(await page.locator('img').count(), 0)
    // Files go through the same door. Nothing refused was saved.
    await page.evaluate(() => { globalThis.reads = 0; const real = Blob.prototype.arrayBuffer; Blob.prototype.arrayBuffer = function () { reads++; return real.call(this) } })
    await page.click('[data-mode=make]'); for (const [name, buffer] of [['a.json', Buffer.from('nope')], ['b.json', Buffer.alloc(3_000_000, 32)], ['c.json', Buffer.from(bad['very deep'])], ['d.json', Buffer.from([0xff, 0xfe, 0, 1])]]) { const [pick] = await Promise.all([page.waitForEvent('filechooser'), page.click('#make-open')]); await pick.setFiles({ name, mimeType: 'application/json', buffer }); await page.waitForSelector('#d-sorry'); await shut() }
    assert.equal(await page.evaluate(() => reads), 3, 'a file that is too big is never read'); assert.equal(await page.evaluate(() => JSON.parse(localStorage.shoveCourses).all.length), 1)
    // The same name in a file, and then in what is saved on the device, is still only words.
    const words = async where => { await page.waitForTimeout(200); assert.equal(await page.evaluate(() => globalThis.owned ?? {}.owned), undefined, `a name ran from ${where}`); assert.equal(await page.evaluate(() => document.images.length + [...document.scripts].filter(s => s.text.includes('owned')).length), 0, `a name became HTML from ${where}`) }
    { const [pick] = await Promise.all([page.waitForEvent('filechooser'), page.click('#make-open')]); await pick.setFiles({ name: 'e.json', mimeType: 'application/json', buffer: Buffer.from(text({ name: script })) }); await page.waitForSelector('#d-guest'); await words('a file'); await page.click('#d-play'); await page.waitForFunction(() => shove.playing); await words('a race'); await page.click('#menu'); await page.waitForSelector('#d-guest'); await shut() }
    await page.evaluate(([name, saved]) => { localStorage.shoveCourses = JSON.stringify({ all: [{ id: 'bbbbbb', name, rev: 1, at: 1 }], bin: [{ id: 'cccccc', name, rev: 1, at: 1 }], open: 'bbbbbb' }); localStorage['shoveCourse.bbbbbb'] = saved }, [script, text({ name: script })]); await page.goto(url + '?c'); await ready(page)
    assert.ok(script.startsWith(await page.textContent('[data-mine]'))); await words('the menu'); await page.click('[data-mode=make]'); await page.click('#play'); await page.click('[data-tab=course]'); await page.click('#d-mine'); assert.match(await page.textContent('#d-back'), /<img src=x/); await words('my courses'); await shut()
    // Rubbish on the device itself does no harm either, and an unfinished course can still be changed.
    await page.evaluate(() => { localStorage.shoveCourses = '{"all":[{"id":"../../","name":5},{"id":"aaaaaa","name":"Broken"}],"open":"aaaaaa"}'; localStorage['shoveCourse.aaaaaa'] = '{"name":' }); await page.goto(url + '?b#%zz'); await ready(page); await page.click('[data-mode=make]'); await page.click('#play'); assert.equal((await level(page)).name, 'My course')
    const half = pier(); half.route[0].x = 400; await page.evaluate(v => { location.hash = 'level=' + v }, packed(half)); await page.waitForSelector('#d-guest'); assert.ok(!await page.isVisible('#d-play'), 'nobody can play an unfinished course'); await page.click('#d-change'); await page.click('[data-tab=course]'); assert.match(await page.textContent('#d-wrong'), /The start is over the water/)
    assert.deepEqual(wrong.filter(w => !/ERR_|Failed to load/.test(w)), [])
  },
  /** What helps a newcomer: the first steps, mending a gate, sending rivals round, and getting a deleted course back. */
  async 'make-help'() {
    const { page, wrong, snap } = await make(), hint = () => page.textContent('#d-hint'), tab = id => page.click(`[data-tab=${id}]`)
    assert.match(await hint(), /Step 1 of 4/); await page.click('[data-part=rafts]'); await page.click('#d-end'); assert.match(await hint(), /Step 2 of 4/); let l = await level(page); const bar = l.spinners[0]; await see(page, bar.x, bar.z); await page.mouse.click(...await spot(page, bar.x, bar.z)); assert.deepEqual(await picked(page), ['spinners:0']); await page.click('#d-pick >> text=Slow')
    assert.match(await hint(), /Step 3 of 4/); await tried(page, what => page.click(what === 'test' ? '#d-test' : '#menu')); assert.match(await hint(), /Step 4 of 4/); await page.click('#d-skip'); assert.ok(await page.isHidden('#d-hint')); await page.click('[aria-label="Done with this"]')
    // Rivals go round in the background. The page stays quick, and what happened is told in words and marked on the course.
    await tab('course'); await page.evaluate(() => { globalThis.slow = 0; let last = performance.now(); const f = now => { slow = Math.max(slow, now - last); last = now; frames++; document.getElementById('d-tale')?.textContent.includes('finish') || requestAnimationFrame(f) }; globalThis.frames = 0; requestAnimationFrame(f) }); await page.click('#d-send')
    await page.waitForFunction(() => /got to the finish/.test(document.getElementById('d-tale')?.textContent), null, { timeout: 60000 }); assert.match(await page.textContent('#d-tale'), /All 48 rivals got to the finish\. It takes them about \d+ seconds/); assert.ok(await page.locator('.d-mark').count() > 0, 'falls are marked'); assert.match(await page.locator('.d-mark').first().getAttribute('aria-label'), /Rivals fell here \d+ times/); await snap('make-rivals')
    const [slow, frames] = await page.evaluate(() => [globalThis.slow, globalThis.frames]); assert.ok(frames > 2 && slow < 250, `the page stopped for ${slow | 0} ms, and drew ${frames} times`)
    // A gate across a plain floor has no way round, so the editor offers to make one.
    await page.click('#d-mine'); await page.click('#d-blank'); await tab('ground'); await page.click('[data-part=deck]'); await see(page, 0, -14, 50); const [ax, ay] = await spot(page, -6, -14), [bx, by] = await spot(page, 6, -34); await page.mouse.move(ax, ay); await page.mouse.down(); await page.mouse.move(bx, by, { steps: 5 }); await page.mouse.up()
    await page.evaluate(() => { const { desk } = shove.mode; desk.change({ ...desk.level, steps: desk.level.steps.map(s => s.kind === 'finish' ? { ...s, z: -30 } : s) }, []) }); await tab('danger'); await page.click('[data-part=gate]'); await see(page, 0, -16); await page.mouse.click(...await spot(page, 0, -16)); await tab('course'); assert.match(await page.textContent('#d-wrong'), /can be held shut, so there has to be another way/); await snap('make-gate')
    await page.click('[data-act=mend]'); assert.equal(await page.textContent('#d-wrong h3'), 'No problems found'); l = await level(page); assert.equal(l.detours.length, 1); assert.equal(await finishes(page), 6)
    // The way round can be pulled somewhere else, once a step is picked.
    await see(page, 0, -10, 45); await page.waitForTimeout(400); await page.click('.d-finish', { force: true }); await page.waitForSelector('.d-pull'); const pull = await page.locator('.d-pull').first().boundingBox(), [tx, ty] = await spot(page, -4, -8); await page.mouse.move(pull.x + pull.width / 2, pull.y + pull.height / 2); await page.mouse.down(); await page.mouse.move(tx, ty, { steps: 6 }); await page.mouse.up()
    l = await level(page); const bend = l.steps.find(s => s.kind === 'bend'); assert.ok(bend, 'pulling the line adds a place to go through'); assert.ok(l.route.some(p => Math.hypot(p.x - bend.x, p.z - bend.z) < 1), 'and the way round goes there')
    // Copies, and courses deleted by mistake.
    const names = () => page.$$eval('dialog .d-course .d-go', all => all.map(b => b.firstChild.textContent)); await tab('course'); await page.click('#d-mine'); assert.equal((await names()).length, 2); await page.click('[aria-label="Copy My course 2"]'); assert.equal((await names()).length, 3)
    await page.click('[aria-label="Delete My course 2"]'); assert.ok(!(await names()).includes('My course 2')); await page.click('#d-back'); assert.ok((await names()).includes('My course 2')); await page.click('dialog >> text="My course 2"'); assert.deepEqual(await level(page), l, 'it came back whole')
    await page.reload(); await ready(page); await page.click('[data-mode=make]'); await page.click('#play'); assert.ok(await page.isHidden('#d-hint'), 'the first steps are shown once'); assert.deepEqual(wrong, [])
  },
  /** The smaller buttons: starting a test part of the way round, racing rivals, half metres, and copying the link. */
  async 'make-more'() {
    const { page, wrong } = await make({ viewport: { width: 1280, height: 720 }, permissions: ['clipboard-read', 'clipboard-write'] }), l = await level(page), save = l.steps.findLast(s => s.kind === 'save'), racing = n => page.waitForFunction(n => shove.playing && shove.race.racers.length === n, n), back = async () => { await page.click('#menu'); await page.waitForSelector('#desk:not([hidden])') }
    await see(page, save.x, save.z); await page.click('#d-here'); await racing(1); const me = await page.evaluate(() => ({ ...shove.race.racers[0] })); assert.ok(Math.hypot(me.x - save.x, me.z - save.z) < 8, `started at ${me.x}, ${me.z}`); await back()
    await page.click('[data-tab=course]'); await page.click('#d-race'); await racing(6); await back()
    await page.click('#d-step'); await page.evaluate(() => shove.mode.desk.pick(['spinners:0'])); await page.focus('#view'); await page.keyboard.press('ArrowRight'); assert.equal((await level(page)).spinners[0].x, l.spinners[0].x + 0.5)
    await page.click('#d-share'); await page.click('#d-copy'); await page.waitForFunction(() => /^Copied/.test(document.querySelector('dialog [role=status]').textContent)); assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await page.inputValue('#d-link')); assert.deepEqual(wrong, [])
  },
  /** With less motion, the view jumps and nothing drifts. */
  async 'make-calm'() {
    const { page, wrong } = await make({ reducedMotion: 'reduce' }), stage = () => page.evaluate(() => { const { eye, time } = shove.mode.desk.stage; return { ...eye, time } }), frames = n => page.evaluate(n => new Promise(done => { const f = () => n-- ? requestAnimationFrame(f) : done(); f() }), n)
    await page.click('[aria-label="See the whole course"]'); await frames(2); const a = await stage(); await page.click('[aria-label="Turn the view"]'); await frames(2); const b = await stage(); await frames(5); const c = await stage(); assert.notEqual(a.yaw, b.yaw); assert.deepEqual(b, c, 'it does not glide'); assert.deepEqual(wrong, [])
  },
  /** Building, testing and coming back with a gamepad alone. */
  async 'make-pad'() {
    const { page, wrong } = await make(); await page.evaluate(() => { globalThis.pad = { axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) }; navigator.getGamepads = () => [globalThis.pad] })
    const frames = n => page.evaluate(n => new Promise(done => { const f = () => n-- ? requestAnimationFrame(f) : done(); f() }), n), push = async (n, many = 1) => { while (many--) { await page.evaluate(n => { pad.buttons[n].pressed = true }, n); await frames(3); await page.evaluate(n => { pad.buttons[n].pressed = false }, n); await frames(3) } }
    const now = () => page.evaluate(() => document.activeElement.getAttribute('aria-label') ?? document.activeElement.textContent), A = 0, B = 1, X = 2, Y = 3, DOWN = 13, RIGHT = 15, was = count(await level(page), 'posts')
    // Y goes to the panel. The pillar is three buttons below Extras.
    await push(Y); assert.equal(await now(), 'Ready-made'); await push(DOWN); await push(RIGHT); assert.equal(await now(), 'Extras'); await push(A); await push(DOWN, 3); assert.match(await now(), /^Pillar/); await push(A)
    assert.equal(await page.evaluate(() => document.activeElement.id), 'view'); await push(RIGHT, 2); await push(A); let l = await level(page); assert.equal(count(l, 'posts'), was + 1); const p = l.posts.at(-1)
    await push(RIGHT, 2); l = await level(page); assert.equal(l.posts.at(-1).x, p.x + 2, 'the pillar moved'); await push(8, 2); l = await level(page); assert.deepEqual(l.posts.at(-1), p, 'Select undoes'); await push(8); assert.equal(count(await level(page), 'posts'), was)
    // Start tries it out, and Start comes back.
    await push(9); await page.waitForFunction(() => shove.playing && shove.race.clock > 0); await push(9); await page.waitForSelector('#desk:not([hidden])'); await push(B); assert.deepEqual(wrong, [])
  },
  /** Every button can be seen, read and pressed, whatever the screen, in every state of the editor. */
  async 'make-layout'() {
    await Promise.all([[360, 640], [390, 844], [667, 375], [844, 390], [820, 1180]].map(async ([width, height]) => {
      const { page, wrong, snap } = await make({ ...PHONE, viewport: { width, height } }), size = `${width}x${height}`
      const fine = async state => {
        await page.waitForTimeout(80)
        const bad = await page.evaluate(() => {
          const out = [], root = document.querySelector('dialog[open]') ?? document.getElementById('desk'), name = b => b.id || b.getAttribute('aria-label') || b.textContent.slice(0, 30)
          for (const b of root.querySelectorAll('button, input')) {
            if (!b.checkVisibility() || b.closest('#d-pins')) continue; b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = b.getBoundingClientRect()
            if (r.height < 43.5 || r.width < 43.5) out.push(`${name(b)} is ${r.width | 0} by ${r.height | 0}`)
            if (b.localName === 'button' && b.scrollWidth > b.clientWidth + 1) out.push(`${name(b)} is too narrow for its words`)
            for (const [x, y] of [[0.12, 0.5], [0.88, 0.5], [0.5, 0.12], [0.5, 0.88]]) { const top = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); if (!top || top !== b && !b.contains(top)) { out.push(`${name(b)} is under ${top ? top.id || top.className || top.localName : 'the edge of the screen'}`); break } }
          }
          // Text has to stand out from whatever is painted behind it.
          const light = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }, rgb = t => t.match(/[\d.]+/g).map(Number)
          for (const e of root.querySelectorAll('*')) {
            if (!e.checkVisibility() || ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) || e.closest('.d-unseen')) continue
            let p = e, back; while (p) { const c = rgb(getComputedStyle(p).backgroundColor); if (c[3] !== 0) { back = c; break } p = p.parentElement } if (!back) { out.push(`${name(e)} has nothing behind its words`); continue }
            const a = light(rgb(getComputedStyle(e).color).slice(0, 3)), b = light(back.slice(0, 3)), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (k < 4.5) out.push(`${name(e)}: contrast ${k.toFixed(1)}`)
          }
          if (document.documentElement.scrollWidth > innerWidth) out.push('the page is wider than the screen')
          return out
        }); assert.deepEqual(bad, [], `${state} at ${size}`)
      }
      const tab = async id => { await page.evaluate(id => document.querySelector(`[data-tab=${id}]`).scrollIntoView({ inline: 'nearest' }), id); await page.tap(`[data-tab=${id}]`) }
      await snap(`make-${size}-first`); await fine('the first step'); for (const id of ['ground', 'danger', 'things', 'way', 'course']) { await tab(id); await fine(id) }
      await tab('sets'); await page.tap('[data-part=gated]'); await snap(`make-${size}-armed`); await fine('holding a piece'); await page.tap('#d-end'); await snap(`make-${size}-added`); await fine('just after adding')
      for (const id of ['gates:0', 'steps:0', 'ramps:0', 'spinners:0', 'blocks:0']) { await page.evaluate(id => { shove.mode.desk.pick([id]); shove.mode.desk.show([id]) }, id); await fine(`${id} picked`); if (id === 'gates:0') { await page.waitForTimeout(600); await snap(`make-${size}-picked`) } }
      await page.evaluate(() => { const { desk } = shove.mode; desk.change({ ...desk.level, blocks: desk.level.blocks.filter(b => b.look !== 'Path').toSpliced(2, 1), name: 'A very long name for a course, as long as it can' }, [], 'break it') }); await tab('course'); await fine('problems'); await page.waitForTimeout(500); await snap(`make-${size}-problems`)
      await page.tap('#d-mine'); await fine('my courses'); await snap(`make-${size}-mine`); await page.keyboard.press('Escape'); await tab('course'); await page.tap('#d-share'); await page.waitForSelector('#d-file'); await fine('sharing'); await page.keyboard.press('Escape')
      assert.deepEqual(wrong, []); await page.close()
    }))
  },
}
