// Plays the built page in a real browser. `node test/play.mjs keys,phone` runs only those checks.
// `FREE=1 node test/play.mjs cost` measures frame time, and is best run alone.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { AsyncLocalStorage } from 'node:async_hooks'
import { chromium } from 'playwright'
import { serve } from './serve.mjs'

const shots = path.resolve(import.meta.dirname, '../build/shots')
fs.mkdirSync(shots, { recursive: true })
const { server, url } = await serve()
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.env.FREE ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [])] })
const PHONE = { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, SHARP = { viewport: { width: 1512, height: 860 }, deviceScaleFactor: 2 }

/** The windows each check has opened. */
const opened = new AsyncLocalStorage()
async function open(options = { viewport: { width: 1280, height: 720 } }, at = '') {
  const context = await browser.newContext(options), page = await context.newPage(), wrong = []; opened.getStore().push(context)
  // A test can set `seed` to choose which race is played.
  await page.addInitScript(() => { const real = crypto.getRandomValues.bind(crypto); crypto.getRandomValues = a => { real(a); if (globalThis.seed) a[0] = globalThis.seed; return a } })
  page.on('pageerror', e => wrong.push(e.message)); page.on('console', m => ['error', 'warning'].includes(m.type()) && wrong.push(m.text().slice(0, 300)))
  await page.goto(url + at); await ready(page)
  return { page, wrong, snap: n => page.screenshot({ path: `${shots}/${n}.jpg`, type: 'jpeg', quality: 88 }), me: () => page.evaluate(() => ({ ...shove.race.racers[0], clock: shove.race.clock, countdown: shove.race.countdown, tick: shove.race.tick })) }
}
const ready = page => page.waitForFunction(() => !document.getElementById('play').disabled, null, { timeout: 15000 })
// Rivals who stand still, so that nobody shoves the player while a check is pressing buttons.
const alone = page => page.evaluate(() => shove.race.racers.forEach((r, i) => i && shove.race.auto(i, false)))
const go = page => page.waitForFunction(() => shove.race.clock > 0, null, { timeout: 8000 })

const checks = {
  async demo() {
    const { page, wrong, snap, me } = await open(SHARP), a = await me()
    await page.waitForTimeout(1500); await snap('intro')
    assert.ok((await me()).along > a.along + 5, 'rivals race behind the title'); assert.deepEqual(wrong, [])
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
  async finish() {
    const { page, wrong, snap } = await open(SHARP)
    await page.click('#play'); await page.evaluate(() => shove.race.auto(0, true)); await go(page)
    for (const [n, at] of [['ramp', 33], ['bar', 48], ['rafts', 88]]) { await page.waitForFunction(m => shove.race.racers[0].along > m, at, { timeout: 45000 }); await snap(n) }
    await page.waitForSelector('#end:not([hidden])', { timeout: 45000 }); await page.waitForTimeout(400); await snap('end')
    assert.match(await page.textContent('#place'), /^You came [1-6](st|nd|rd|th)$/); console.log('  ', await page.textContent('#place'), '·', await page.textContent('#sum'))
    await page.click('#again'); assert.ok(await page.evaluate(() => shove.race.countdown > 2 && document.getElementById('end').hidden)); assert.deepEqual(wrong, [])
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
  async second() {
    const { page, wrong, snap } = await open(undefined, '#switchback'); await page.click('#play'); await page.evaluate(() => shove.race.auto(0, true)); await go(page)
    for (const [n, at] of [['walls', 33], ['turn', 60], ['drift', 95], ['last', 160]]) {
      // Skips ahead to just before each spot. `finish` plays a whole race at full length.
      await page.evaluate(m => { for (let i = 0; i < 5400 && shove.race.racers[0].along < m - 4; i++) shove.race.step() }, at)
      await page.waitForFunction(m => shove.race.racers[0].along > m, at, { timeout: 45000 }); await snap('switchback-' + n)
    }
    await page.waitForSelector('#end:not([hidden])', { timeout: 45000 }); await page.click('#change'); assert.ok(await page.isVisible('#intro')); assert.deepEqual(wrong, [])
  },
  /** Each piece of gear, used with the keyboard at a moment when it has something to do. */
  async gear() {
    await Promise.all([['1', 'Plank', 'Lay it', 1], ['2', 'Grapple', 'Swing up', 2]].map(async ([gear, name, does, kind]) => {
      const { page, wrong, snap } = await open(); await page.click(`[data-gear="${gear}"]`); await page.click('#play')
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
  /** Gates, worked with the keyboard: open one, get through it, and hold it shut. Then a rival holds it. */
  async gates() {
    const { page, wrong, snap, me } = await open(), text = id => page.textContent('#' + id)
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
  /** What is drawn of a gate MUST be as wide, tall and deep as the rules make it. */
  async barrier() {
    const { page, wrong } = await open()
    const bad = await page.evaluate(async () => {
      const T = await import('three'), out = [], list = await (await fetch('levels.json')).json(), frame = () => new Promise(d => requestAnimationFrame(() => requestAnimationFrame(d))); let seen = 0
      for (const { id } of list) for (const place of ['pier', 'city', 'peaks']) {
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
  /** Finds a race where the player is robbed early on, then plays that race. */
  async theft() {
    const { page, wrong, snap } = await open()
    const seed = await page.evaluate(() => { let best = [9e9, 0]; for (let seed = 1; seed <= 150; seed++) { const race = shove.course.start({ seed, people: 1, total: 6 }); race.equip(0, 1); race.auto(0, true); for (let i = 0; i < 900; i++) { race.step(); if (race.events.some(e => e.cue === 13 && e.who !== 0 && e.force === 0)) { if (i < best[0]) best = [i, seed]; break } } race.close() } return best[1] })
    assert.ok(seed); await page.evaluate(s => { globalThis.seed = s }, seed); await page.click('#play'); await page.evaluate(() => shove.race.auto(0, true))
    await page.waitForFunction(() => /^The \w+ has your plank/.test(document.getElementById('news').textContent), null, { timeout: 20000 }); await snap('theft')
    assert.ok(await page.evaluate(() => shove.race.racers.some((r, i) => i && r.gear.some((g, n) => g === 1 && r.owner[n] === 0)))); assert.equal(await page.textContent('#g-left b'), 'Empty'); assert.deepEqual(wrong, [])
  },
  async phone() {
    const { page, wrong, snap, me } = await open(PHONE), cdp = await page.context().newCDPSession(page), touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    await snap('phone-intro'); await page.tap('#play'); await alone(page); await go(page); const a = await me()
    await touch('touchStart', { x: 100, y: 600, id: 1 }); await touch('touchMove', { x: 100, y: 540, id: 1 }); await page.waitForTimeout(700)
    await touch('touchStart', { x: 100, y: 540, id: 1 }, { x: 330, y: 700, id: 2 }); await page.waitForFunction(() => !shove.race.racers[0].on, null, { timeout: 1500 }); await snap('phone')
    await touch('touchEnd'); assert.ok((await me()).z < a.z - 3, 'the stick runs forward'); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); assert.deepEqual(wrong, [])
  },
  /** Every button MUST be whole and on top, on small screens held either way. */
  async layout() {
    await Promise.all([[360, 640], [390, 844], [667, 375], [844, 390], [820, 1180]].map(async ([width, height]) => {
      const { page } = await open({ ...PHONE, viewport: { width, height } }), hidden = () => page.$$eval('button, summary, #news:not(:empty)', all => all.filter(b => b.checkVisibility()).filter(b => {
        const r = b.getBoundingClientRect(); if (!r.width) return false
        return b.scrollWidth > b.clientWidth + 1 || [[0.12, 0.5], [0.88, 0.5], [0.5, 0.12], [0.5, 0.88]].some(([x, y]) => { const top = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); return !top || top !== b && !b.contains(top) && !(b.id === 'news' && top.id === 'view') })
      }).map(b => b.textContent))
      assert.deepEqual(await hidden(), [], `menu at ${width}x${height}`)
      await page.tap('#play'); await go(page); await page.evaluate(() => document.getElementById('news').textContent = 'The pufferfish is holding the gate shut! Go round it, over it, or haul them off.'); assert.deepEqual(await hidden(), [], `race at ${width}x${height}`)
      // Runs on to just before the finish, then crosses it in the ordinary way.
      await page.evaluate(() => { const { race, course: { level: { route, finish } } } = shove, me = race.racers[0]; let long = -5; for (let i = 1; i <= finish; i++) long += Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z); race.auto(0, true); for (let i = 0; i < 5400 && me.along < long; i++) race.step() })
      await page.waitForSelector('#end:not([hidden])', { timeout: 20000 }); assert.deepEqual(await hidden(), [], `result at ${width}x${height}`); await page.close()
    }))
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
  /** What a racer sees MUST be what the rules make solid, on every course in every place. */
  async match() {
    const { page, wrong } = await open()
    const found = await page.evaluate(async () => {
      const T = await import('three'), list = await (await fetch('levels.json')).json(), out = [], ray = new T.Raycaster(), down = new T.Vector3(0, -1, 0), scenes = {}
      for (const { id } of list) for (const place of ['pier', 'city', 'peaks']) {
        await shove.travel(id, { place }); const { level } = shove.course, { view, race } = shove, moving = new Set([...view.rafts, ...view.spinners, ...view.rollers, ...view.gates.flatMap(g => g.parts)]), where = `${id} in ${place}`, bad = []
        view.root.updateMatrixWorld(true)
        const still = []; view.root.traverse(o => { let up = o; while (up && !moving.has(up)) up = up.parent; if (o.isMesh && !up) still.push(o) })
        const hit = (from, way, far) => { ray.set(new T.Vector3(...from), way); ray.far = far; return ray.intersectObjects(still, false)[0]?.distance ?? Infinity }
        let n = 7; const roll = () => (n = n * 48271 % 2147483647) / 2147483647
        let ground = 0, gaps = 0
        for (let i = 0; i < 4000 && ground + gaps < 260; i++) {
          const leg = roll() * (level.route.length - 1) | 0, a = level.route[leg], b = level.route[leg + 1], t = roll(), x = a.x + (b.x - a.x) * t + (roll() - 0.5) * 16, z = a.z + (b.z - a.z) * t + (roll() - 0.5) * 16
          if ([...level.posts, ...level.spinners].some(p => Math.hypot(p.x - x, p.z - z) < (p.radius ?? 0.95) + 0.5) || level.rafts.some(r => Math.abs(r.x - x) < r.half_x + r.swing + 0.5 && Math.abs(r.z - z) < r.half_z + r.swing + 0.5)) continue
          if (level.rails.some(r => { const l = Math.hypot(r.x1 - r.x0, r.z1 - r.z0), u = Math.max(0, Math.min(l, ((x - r.x0) * (r.x1 - r.x0) + (z - r.z0) * (r.z1 - r.z0)) / l)); return Math.hypot(r.x0 + (r.x1 - r.x0) * u / l - x, r.z0 + (r.z1 - r.z0) * u / l - z) < 0.3 })) continue
          const y = race.floor(x, z), near = [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4], [0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]].map(([dx, dz]) => race.floor(x + dx, z + dz)); if (near.some(v => Math.abs(v - y) > 0.4)) continue
          if (y > level.sea) { ground++; const drawn = y + 1.5 - hit([x, y + 1.5, z], down, 60); if (Math.abs(drawn - y) > 0.2) bad.push(`ground at ${x.toFixed(1)},${z.toFixed(1)} is ${y.toFixed(2)} but drawn at ${drawn.toFixed(2)}`) }
          else { gaps++; const drawn = level.sea + 5.4 - hit([x, level.sea + 5.4, z], down, 60); if (drawn > level.sea + 1) bad.push(`the gap at ${x.toFixed(1)},${z.toFixed(1)} has something drawn at ${drawn.toFixed(2)}`) }
        }
        for (const p of level.posts) for (let i = 0; i < 8; i++) {
          const c = Math.cos(i * Math.PI / 4), s = Math.sin(i * Math.PI / 4), out = p.radius + 1, y = race.floor(p.x + c * out, p.z + s * out); if (y < level.sea) continue
          const d = hit([p.x + c * out, y + 0.7, p.z + s * out], new T.Vector3(-c, 0, -s), 9) - 1; if (Math.abs(d) > 0.35) bad.push(`the post at ${p.x},${p.z} is drawn ${d.toFixed(2)} m from its edge`)
        }
        for (const g of view.spinners.concat(view.rollers, view.rafts)) { const at = g.getWorldPosition(new T.Vector3()); if (!Number.isFinite(at.x + at.y + at.z)) bad.push('a moving part is nowhere') }
        out.push({ where, ground, gaps, bad })
      }
      return out
    })
    for (const f of found) { console.log(`   ${f.where}: ${f.ground} spots of ground and ${f.gaps} gaps checked`); f.bad.slice(0, 6).forEach(b => console.log('     ', b)) }
    assert.deepEqual(found.filter(f => f.bad.length || f.ground < 100).map(f => f.where), []); assert.deepEqual(wrong, [])
  },
  async calm() { const { page } = await open({ reducedMotion: 'reduce' }); assert.equal(await page.evaluate(() => shove.chase.set.swing), false) },
  async cost() {
    for (const at of ['#pier', '#switchback']) {
      const { page } = await open(SHARP, at); await page.click('#play'); await page.evaluate(() => shove.race.auto(0, true)); await go(page)
      const [mid, slow] = await page.evaluate(() => new Promise(d => { const t = []; let l = performance.now(); const f = n => { t.push(n - l); l = n; t.length < 300 ? requestAnimationFrame(f) : d((t.splice(0, 5), t.sort((a, b) => a - b), [t[t.length >> 1], t[t.length * 0.95 | 0]])) }; requestAnimationFrame(f) }))
      const rules = await page.evaluate(() => { const t = performance.now(); for (let i = 0; i < 2000; i++) shove.race.step(); return (performance.now() - t) / 2 })
      console.log(`   ${at} frame ${mid.toFixed(1)} ms, 95% under ${slow.toFixed(1)} ms, rules ${rules.toFixed(1)} µs a tick, scale ${await page.evaluate(() => shove.screen.scale)}`)
      await page.close()
    }
  },
}
const want = process.argv[2]?.split(',') ?? Object.keys(checks); let bad = 0
// Six at a time. With more, a busy machine lets hazards move on between one key press and the next.
const run = n => opened.run([], async () => { try { await checks[n](); console.log('ok  ', n) } catch (e) { bad++; console.log('FAIL', n, e.message.slice(0, 500)) } finally { await Promise.all(opened.getStore().map(c => c.close())) } })
await Promise.all(Array.from({ length: 6 }, async () => { while (want.length) await run(want.shift()) }))
await browser.close(); server.close(); process.exit(bad ? 1 : 0)
