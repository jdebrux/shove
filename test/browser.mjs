// Opens the built page in a real browser, for the checks in checks/.
import fs from 'node:fs'
import path from 'node:path'
import { AsyncLocalStorage } from 'node:async_hooks'
import { chromium } from 'playwright'
import { serve } from './serve.mjs'

const shots = path.resolve(import.meta.dirname, '../build/shots')
fs.mkdirSync(shots, { recursive: true })
export const { server, url } = await serve()
export const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.env.FREE ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [])] })
export const PHONE = { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, SHARP = { viewport: { width: 1512, height: 860 }, deviceScaleFactor: 2 }

/** The windows each check has opened, so that they can be closed after it. */
export const opened = new AsyncLocalStorage()
export async function open(options = { viewport: { width: 1280, height: 720 } }, at = '', from = url) {
  const context = await browser.newContext(options), page = await context.newPage(), wrong = []; opened.getStore().push(context)
  // A test can set `seed` to choose which race is played.
  await page.addInitScript(() => { const real = crypto.getRandomValues.bind(crypto); crypto.getRandomValues = a => { real(a); if (globalThis.seed) a[0] = globalThis.seed; return a } })
  page.on('pageerror', e => wrong.push(e.message)); page.on('console', m => ['error', 'warning'].includes(m.type()) && wrong.push(m.text().slice(0, 300)))
  await page.goto(from + at); await ready(page).catch(e => { throw new Error(`the page never started: ${wrong.join(' | ') || e.message}`) })
  return { page, wrong, snap: n => page.screenshot({ path: `${shots}/${n}.jpg`, type: 'jpeg', quality: 88 }), me: () => page.evaluate(() => ({ ...shove.race.racers[0], clock: shove.race.clock, countdown: shove.race.countdown, tick: shove.race.tick })) }
}
export const ready = page => page.waitForFunction(() => globalThis.shove && !document.getElementById('load'), null, { timeout: 10000 })
// Rivals who stand still, so that nobody shoves the player while a check is pressing buttons.
export const alone = page => page.evaluate(() => shove.race.racers.forEach((r, i) => i && shove.race.auto(i, false)))
export const go = page => page.waitForFunction(() => shove.race.clock > 0, null, { timeout: 8000 })

/** The sizes every screen MUST fit: phones held both ways, a tablet and a laptop. */
export const SIZES = [[360, 640], [390, 844], [667, 375], [844, 390], [820, 1180], [1280, 720]]
/** What is wrong with everything on show: too small to press, cut off, underneath something, or hard to read. An open sheet is all that counts while it is open. */
export const flaws = (page, within = 'body') => page.evaluate(within => {
  const out = [], root = document.querySelector('dialog[open]') ?? document.querySelector(within), name = b => b.id || b.getAttribute('aria-label') || b.textContent.trim().slice(0, 30), OVER = '#news, #hud, #trip-hud, #progress'
  const seen = [...root.querySelectorAll('button, input, summary, ' + OVER)].filter(b => b.checkVisibility({ visibilityProperty: true }) && !b.closest('#d-pins') && b.getBoundingClientRect().width && !(b.id === 'news' && !b.textContent))
  for (const b of seen) {
    const press = !b.matches(OVER); if (press) b.scrollIntoView({ block: 'center', inline: 'nearest' }); const r = b.getBoundingClientRect(), box = b.type === 'checkbox' ? b.closest('label').getBoundingClientRect() : r
    if (press && b.type !== 'range' && (box.height < 43.5 || box.width < 43.5)) out.push(`${name(b)} is ${box.width | 0} by ${box.height | 0}`)
    if (b.localName !== 'input' && b.scrollWidth > b.clientWidth + 1 && b.id !== 'progress') out.push(`${name(b)} is too narrow for its words`)
    if (r.left < 0 || r.right > innerWidth + 1) out.push(`${name(b)} is off the side`)
    if (press) for (const [x, y] of [[0.12, 0.5], [0.88, 0.5], [0.5, 0.12], [0.5, 0.88]]) { const top = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); if (!top || top !== b && !b.contains(top)) { out.push(`${name(b)} is under ${top ? top.id || top.className || top.localName : 'the edge of the screen'}`); break } }
  }
  // Nothing that floats over a race may cover anything else that does.
  const over = root === document.body && document.body.matches('.on') ? [...document.querySelectorAll(OVER + ', #pause, #gear .slot, #touch button, #end')].filter(e => e.checkVisibility({ visibilityProperty: true }) && !(e.id === 'news' && !e.textContent)) : []
  over.forEach((a, i) => over.slice(i + 1).forEach(b => { const [p, q] = [a, b].map(e => e.getBoundingClientRect()); if (p.right > q.left + 1 && q.right > p.left + 1 && p.bottom > q.top + 1 && q.bottom > p.top + 1) out.push(`${name(a)} and ${name(b)} overlap`) }))
  // Text has to stand out from whatever is painted behind it.
  const light = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }, rgb = t => t.match(/[\d.]+/g).map(Number)
  for (const e of root.querySelectorAll('*')) {
    if (!e.checkVisibility({ visibilityProperty: true }) || ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) || e.closest('.d-unseen, script')) continue
    let p = e, back; while (p) { const c = rgb(getComputedStyle(p).backgroundColor); if (c[3] !== 0) { back = c; break } p = p.parentElement } if (!back) { out.push(`${name(e)} has nothing behind its words`); continue }
    const a = light(rgb(getComputedStyle(e).color).slice(0, 3)), b = light(back.slice(0, 3)), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (k < 4.5) out.push(`${name(e)}: contrast ${k.toFixed(1)}`)
  }
  if (document.documentElement.scrollWidth > innerWidth) out.push('the page is wider than the screen')
  return [...new Set(out)]
}, within)
/** Waits for a screen of the menu. */
export const at = (page, id) => page.waitForSelector(`.screen[data-at=${id}]:not([hidden])`, { timeout: 8000 })
/** Waits until every picture on the screen has been taken, and says which of them show nothing. */
export async function blanks(page) {
  await page.waitForFunction(() => [...document.querySelectorAll('.screen canvas')].filter(c => c.checkVisibility()).every(c => c.width > 1) && [...document.querySelectorAll('.card img')].filter(i => i.checkVisibility()).every(i => i.complete), null, { timeout: 15000 })
  return page.evaluate(() => [...document.querySelectorAll('.screen .card')].filter(c => c.checkVisibility()).filter(c => { const i = c.querySelector('img'), v = c.querySelector('canvas'); if (i) return !i.naturalWidth; const { data } = v.getContext('2d').getImageData(0, 0, v.width, v.height), hues = new Set(); for (let k = 0; k < data.length; k += 4004) hues.add(data[k] >> 4 << 8 | data[k + 1] >> 4 << 4 | data[k + 2] >> 4); return hues.size < 6 }).map(c => c.textContent))
}
