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
