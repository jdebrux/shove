// Racing, the menu, and the courses on it.
import assert from 'node:assert/strict'
import { PHONE, SHARP, alone, at, blanks, go, open, ready, url } from '../browser.mjs'

export default {
  async finish() {
    const { page, wrong, snap } = await open(SHARP, '#pier')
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
    await page.waitForSelector('#end:not([hidden])', { timeout: 45000 }); await page.click('#change'); await at(page, 'courses'); assert.deepEqual(wrong, [])
  },
  async keys() {
    const { page, wrong, snap, me } = await open(undefined, '#pier')
    await page.click('#play'); await alone(page); await page.keyboard.down('KeyW'); await page.waitForTimeout(500)
    const still = await me(); assert.ok(still.countdown > 0 && still.clock === 0); assert.equal(await page.textContent('#big'), '3')
    await go(page); await page.waitForTimeout(700); const ran = await me(); assert.ok(ran.z < still.z - 3, 'W runs forward')
    await page.keyboard.press('Space'); await page.waitForFunction(() => !shove.race.racers[0].on); await page.waitForTimeout(150); await snap('jump')
    await page.waitForFunction(() => shove.race.racers[0].on); await page.keyboard.up('KeyW'); await page.keyboard.press('KeyE'); await page.waitForFunction(() => shove.race.racers[0].swing > 0, null, { timeout: 1000 }); await snap('shove')
    await page.keyboard.press('KeyR'); await page.waitForFunction(() => shove.race.racers[0].safe > 1, null, { timeout: 2000 })
    await page.keyboard.press('KeyP'); const p = await me(); await page.waitForTimeout(300); assert.equal((await me()).tick, p.tick, 'P freezes'); assert.ok(await page.isVisible('#carry')); await page.keyboard.press('KeyP')
    await page.waitForTimeout(300); assert.ok((await me()).tick > p.tick); assert.deepEqual(wrong, [])
  },
  /** The camera turns for what the player does, and never for the way round. */
  async camera() {
    const { page, wrong, me } = await open(undefined, '#switchback'), eye = () => page.evaluate(() => shove.chase.heading), ran = from => page.waitForFunction(([x, z, far]) => Math.hypot(shove.race.racers[0].x - x, shove.race.racers[0].z - z) > far, [from.x, from.z, from.far], { timeout: 10000 })
    const stood = () => page.waitForFunction(() => Math.hypot(shove.race.racers[0].vx, shove.race.racers[0].vz) < 0.2)
    await page.click('#play'); await alone(page); await go(page)
    const start = await eye(), a = await me(); await page.keyboard.down('KeyW'); await ran({ ...a, far: 6 }); await page.keyboard.up('KeyW'); assert.ok(Math.abs(await eye() - start) < 0.05, 'running ahead leaves it'); await stood()
    const b = await me(); await page.keyboard.down('KeyD'); await ran({ ...b, far: 2 }); await page.keyboard.up('KeyD'); assert.ok(Math.abs(await eye() - start) < 0.05, 'running to the side leaves it'); await stood()
    await page.keyboard.down('KeyW'); await page.keyboard.down('KeyA'); await page.waitForFunction(h => shove.chase.heading > h + 0.3, start, { timeout: 5000 }); await page.keyboard.up('KeyW'); await page.keyboard.up('KeyA'); await stood()
    const turned = await eye(); await page.mouse.move(600, 300); await page.mouse.down(); await page.mouse.move(800, 300, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(700)
    assert.ok(Math.abs(await eye() - turned + 1) < 0.05, `a drag stays where it was left, ${await eye() - turned}`)
    await page.keyboard.press('KeyR'); await page.waitForFunction(() => shove.race.racers[0].safe > 2.2 && Math.abs(shove.chase.heading - shove.race.racers[0].face) < 0.01, null, { timeout: 2000 }); assert.deepEqual(wrong, [])
  },
  async courses() {
    const { page, wrong, snap } = await open(), now = () => page.evaluate(() => ({ ...shove.pick, name: shove.course.level.name, hash: location.hash, racing: shove.playing, at: document.querySelector('.screen:not([hidden])').dataset.at })), names = await page.$$eval('#courses button b', b => b.map(x => x.textContent))
    assert.ok(names.length > 1); assert.equal((await now()).name, names[0]); assert.equal((await now()).hash, '')
    await page.click('[data-mode=race]'); assert.deepEqual(await blanks(page), [], 'every course has a picture'); await page.click('[data-course=switchback]'); await at(page, 'ready'); await snap('menu')
    assert.deepEqual(await now(), { course: 'switchback', place: 'city', scheme: 'night', gear: 1, name: 'Switchback', hash: '#switchback', racing: false, at: 'ready' }, 'a course brings its own place and colours')
    // Esc stops a race, and leaving it goes back to where another can be picked.
    const leave = async () => { await page.click('#leave'); const { racing, at } = await now(); assert.deepEqual([racing, at], [false, 'courses']); assert.equal(await page.evaluate(() => shove.paused), false, 'leaving a paused race thaws it'); assert.equal(await page.getAttribute('[data-course=switchback]', 'aria-current'), 'true') }
    await page.click('#play'); assert.ok((await now()).racing); await page.keyboard.press('Escape'); assert.ok((await now()).racing); await leave()
    await page.click('[data-course=switchback]'); await page.click('#play'); await go(page); await page.click('#pause'); await page.click('#afresh'); assert.ok(await page.evaluate(() => shove.race.countdown > 2 && !shove.paused && !document.getElementById('paused').open), 'a race can start again'); await page.click('#pause'); await leave()
    await page.goto(url + '?again'); await ready(page); assert.equal((await now()).course, 'switchback', 'the last course is remembered'); assert.equal((await now()).at, 'home')
    await page.evaluate(() => location.hash = '#pier'); await page.waitForFunction(() => shove.course.level.name === 'Pier Pressure'); await at(page, 'ready'); assert.equal((await now()).place, 'pier')
    await page.goto(url + '?b#nowhere'); await ready(page); assert.deepEqual([(await now()).course, (await now()).at], ['pier', 'home'], 'a link to a missing course still opens the game')
    // The last one picked wins, whichever loads first.
    await page.goto(url + '?c'); await ready(page); await page.route('**/switchback.json', async r => { await new Promise(d => setTimeout(d, 600)); r.continue() })
    await page.click('[data-mode=race]'); await page.click('[data-course=switchback]'); await page.click('[data-course=pier]'); await page.waitForTimeout(1100); assert.equal((await now()).course, 'pier'); assert.equal((await now()).hash, '#pier'); assert.deepEqual(wrong, [])
  },
  /** The whole menu with keys alone. Every screen MUST have a way back, and the next key MUST always be ready to press. */
  async menu() {
    const { page, wrong } = await open(), { keyboard: k } = page, where = () => page.evaluate(() => { const a = document.activeElement; return [document.querySelector('#menu:not([hidden]) .screen:not([hidden])')?.dataset.at ?? 'race', a.dataset.mode ?? a.dataset.course ?? a.dataset.sound ?? a.dataset.offer ?? a.id] })
    /** Tabs on until something is in hand. */
    const reach = async want => { for (let i = 0; i < 40; i++) { if ((await where())[1] === want) return; await k.press('Tab') } assert.fail(`${want} cannot be reached with Tab`) }
    await reach('race'); await k.press('Enter'); assert.deepEqual(await where(), ['courses', 'pier']); await k.press('Enter'); await at(page, 'ready'); assert.deepEqual(await where(), ['ready', 'play'])
    await k.press('Escape'); assert.deepEqual(await where(), ['courses', 'pier']); await k.press('Escape'); assert.deepEqual(await where(), ['home', 'race']); await k.press('Escape'); assert.deepEqual(await where(), ['home', 'race'], 'there is nothing before home')
    for (const [mode, first] of [['online', 'friends'], ['trip', 'isles'], ['make', 'make']]) { await reach(mode); await k.press('Enter'); await at(page, first); assert.ok((await where())[1], `something is in hand on ${first}`); await page.click('.back >> visible=true'); assert.deepEqual(await where(), ['home', mode], 'back to the same tile') }
    await k.press('Shift+Tab'); await reach('settings'); await k.press('Enter'); assert.deepEqual(await where(), ['settings', 'on']); await k.press('Escape'); assert.equal((await where())[0], 'home')
    // Settings opened from a paused race go back to it, and it is still paused.
    await page.click('[data-mode=race]'); await page.click('[data-course=pier]'); await at(page, 'ready'); await k.press('Enter'); await go(page); await k.press('Escape'); assert.deepEqual(await where(), ['race', 'carry'])
    const tick = await page.evaluate(() => shove.race.tick); await page.click('#tweak'); assert.equal((await where())[0], 'settings'); assert.ok(await page.isHidden('#hud')); await k.press('Escape'); assert.deepEqual(await where(), ['race', 'carry']); assert.equal(await page.evaluate(() => shove.race.tick), tick, 'it is still paused')
    await k.press('Enter'); await page.waitForFunction(() => document.activeElement.id === 'view', null, { timeout: 2000 }); await page.waitForFunction(t => shove.race.tick > t + 5, tick); assert.deepEqual(wrong, [])
  },
  /** From the first screen into a race, and out again, with a gamepad alone. */
  async 'menu-pad'() {
    const { page, wrong } = await open(); await page.evaluate(() => { globalThis.pad = { axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) }; navigator.getGamepads = () => [globalThis.pad] })
    const frames = n => page.evaluate(n => new Promise(done => { const f = () => n-- ? requestAnimationFrame(f) : done(); f() }), n), push = async (n, many = 1) => { while (many--) { await page.evaluate(n => { pad.buttons[n].pressed = true }, n); await frames(3); await page.evaluate(n => { pad.buttons[n].pressed = false }, n); await frames(3) } }
    const now = () => page.evaluate(() => { const a = document.activeElement; return a.dataset.mode ?? a.dataset.course ?? a.dataset.camera ?? a.id }), A = 0, B = 1, START = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15
    await push(A); assert.equal(await now(), 'race', 'the first press picks a button up'); assert.notEqual(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'none', 'and it can be seen')
    await push(RIGHT); assert.equal(await now(), 'online'); await push(LEFT); await push(A); await at(page, 'courses'); assert.equal(await now(), 'pier'); await push(RIGHT); assert.equal(await now(), 'switchback'); await push(B); await at(page, 'home')
    await push(UP); assert.equal(await now(), 'settings'); await push(A); await push(DOWN); assert.match(await now(), /close|normal|far/); await push(B); assert.equal(await now(), 'race'); await push(A, 2); await at(page, 'ready'); assert.equal(await now(), 'play'); await push(A); await go(page)
    // Start stops it. The press that carries on MUST NOT also be a jump.
    await push(START); assert.equal(await now(), 'carry'); await page.evaluate(() => { globalThis.jumps = 0; const { step } = shove.race; shove.race.step = function () { step.call(this); jumps += this.events.filter(e => e.cue === 1 && e.who === 0).length } }); await push(A); await frames(20); assert.ok(await page.evaluate(() => !shove.paused && jumps === 0)); await push(A); await page.waitForFunction(() => jumps === 1, null, { timeout: 2000 })
    await push(START); await push(START); assert.ok(await page.evaluate(() => !shove.paused), 'Start carries on too'); await push(START); await push(DOWN, 3); assert.equal(await now(), 'leave'); await push(A); await at(page, 'courses'); assert.deepEqual(wrong, [])
  },
  async places() {
    const { page, wrong, snap } = await open(undefined, '#pier'); await page.click('#play'); await page.evaluate(() => shove.race.auto(0, true)); await go(page); await page.waitForTimeout(1500); await page.click('#pause'); await page.click('#tweak')
    for (const id of ['peaks', 'city', 'pier']) { await page.click(`[data-place=${id}]`); await page.waitForTimeout(700); await snap('place-' + id); assert.equal(await page.evaluate(() => shove.pick.place), id) }
    assert.deepEqual(wrong, [])
  },
  /** Settings last, and hold for every course until the course is allowed to choose again. */
  async remember() {
    const { page, wrong } = await open(undefined, '#pier'), now = () => page.evaluate(() => [shove.pick.place, shove.pick.scheme, shove.chase.set.dist, shove.sound.mute]), settings = async () => { await page.goto(url); await ready(page); await page.click('#settings') }
    await page.keyboard.press('KeyT'); await page.keyboard.press('Digit2'); await settings(); assert.equal(await page.getAttribute('[data-place=city]', 'aria-pressed'), 'true')
    await page.click('#menu summary >> visible=true'); await page.fill('#dist', '9'); await page.click('[data-sound=off]'); assert.deepEqual(await now(), ['city', 'candy', 9, true])
    await page.reload(); await ready(page); assert.deepEqual(await now(), ['city', 'candy', 9, true]); await page.click('[data-mode=race]'); await page.click('[data-course=toys]'); await at(page, 'ready'); assert.deepEqual(await now(), ['city', 'candy', 9, true], 'on every course')
    await settings(); await page.click('[data-camera=normal]'); await page.click('[data-place=""]'); await page.click('[data-scheme=""]'); await page.click('[data-sound=on]'); assert.deepEqual(await now(), ['toys', 'playroom', 5.6, false])
    await page.reload(); await ready(page); assert.deepEqual(await now(), ['toys', 'playroom', 5.6, false]); assert.deepEqual(wrong, [])
  },
  /** Behind the last screen everyone waits at the start, and the player already holds what they picked. */
  async lineup() {
    for (const options of [SHARP, PHONE]) {
      const { page, wrong, me } = await open(options, '#pier'), a = await me(), held = () => page.evaluate(() => shove.race.racers[0].gear[0])
      assert.equal(await held(), 1); await page.click('#bring [data-gear="2"]'); assert.equal(await held(), 2); await page.waitForTimeout(500); assert.equal((await me()).along, a.along, 'nobody has set off')
      const [x, y] = await page.evaluate(() => { const { lens } = shove.chase, { at } = shove.poses[0], p = shove.chase.look.clone().set(at.x, at.y + 0.8, at.z).project(lens); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight] })
      assert.equal(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id, [x, y]), 'view', `the player can be seen at ${x | 0},${y | 0}`); assert.deepEqual(wrong, [])
    }
  },
  /** Rivals race behind the menu, watched from one place and then another, without a sound and at half the frame rate. */
  async backdrop() {
    const { page, wrong } = await open(), now = () => page.evaluate(() => ({ along: Math.max(...shove.race.racers.map(r => r.along)), eye: shove.chase.lens.position.toArray(), shot: shove.film.shot }))
    await page.click('[data-mode=race]'); await page.evaluate(() => { globalThis.heard = 0; const { play } = shove.sound; shove.sound.play = name => { heard++; play.call(shove.sound, name) } })
    const a = await now(); await page.waitForFunction(x => Math.max(...shove.race.racers.map(r => r.along)) > x.along + 25 && shove.film.shot !== x.shot, a, { timeout: 25000 }); assert.notDeepEqual((await now()).eye, a.eye)
    const frames = await page.evaluate(() => new Promise(done => { const { screen } = shove, { draw } = screen; let n = 0; screen.draw = (...a) => { n++; draw.apply(screen, a) }; setTimeout(() => { delete screen.draw; done(n) }, 1000) })); assert.ok(frames > 15 && frames < 36, `${frames} frames in a second`)
    // Once everyone is home, it starts again.
    await page.evaluate(() => { const { race } = shove; globalThis.was = race; for (let i = 0; i < 18000 && !race.racers.every(r => r.finish); i++) race.step() }); await page.waitForFunction(() => shove.race !== was && !shove.playing, null, { timeout: 4000 })
    // An island has someone exploring it.
    await page.click('.back >> visible=true'); await page.click('[data-mode=trip]'); await at(page, 'isles'); const from = await page.evaluate(() => [shove.race.racers[0].x, shove.race.racers[0].z]); await page.waitForFunction(([x, z]) => shove.race.island && Math.hypot(shove.race.racers[0].x - x, shove.race.racers[0].z - z) > 4, from, { timeout: 15000 })
    assert.equal(await page.evaluate(() => heard), 0, 'it makes no noise'); assert.deepEqual(wrong, [])
  },
}
