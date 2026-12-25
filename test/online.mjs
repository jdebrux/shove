// For the online checks: the real race server, a slow network to put in front of it, and people who need no browser.
import { spawn } from 'node:child_process'
import net from 'node:net'

export const wait = ms => new Promise(d => setTimeout(d, ms))
export async function until(what, ready, ms = 10000) { const t = performance.now(); for (;;) { const v = await ready(); if (v) return v; if (performance.now() - t > ms) throw new Error(`gave up waiting for ${what}`); await wait(5) } }

/** Starts the server on any free port. `rate` is how many ticks it runs a second. */
export async function host({ rate = 60, address = '' } = {}) {
  const child = spawn('build/online', ['build/site', '0', address, String(rate)], { stdio: ['ignore', 'pipe', 'inherit'] }); process.once('exit', () => child.kill())
  const url = await new Promise((good, bad) => { child.stdout.on('data', d => { const m = /http:\/\/[\d.:]+/.exec(d); if (m) good(m[0] + '/') }); child.once('exit', c => bad(new Error(`the server stopped (${c})`))) })
  return { url, child, port: +new URL(url).port, stop: () => new Promise(d => { child.once('exit', d); child.kill() }) }
}

/** The server behind a slow network. Change `delay`, `jitter` (both in ms, each way) and `blocked` at any time. */
export async function slow(options = {}) {
  const road = { delay: 0, jitter: 0, blocked: false, sockets: new Set(), down: 0, up: 0 }
  const door = net.createServer(near => {
    if (road.blocked) return near.destroy()
    const far = net.connect(road.server.port, '127.0.0.1')
    for (const [from, to, way] of [[near, far, 'up'], [far, near, 'down']]) {
      road.sockets.add(from); from.setNoDelay(true); const queue = []; let last = 0
      // Bytes MUST keep their order, however late each of them is, so whatever is due goes out from the front.
      const send = () => { while (queue.length && queue[0].at <= performance.now()) { const { data } = queue.shift(); if (data) { if (!to.destroyed) to.write(data) } else to.destroy() } }
      const later = data => { last = Math.max(last, performance.now() + road.delay + Math.random() * road.jitter); queue.push({ data, at: last }); setTimeout(send, Math.ceil(last - performance.now()) + 1) }
      from.on('data', d => { road[way] += d.length; later(d) }); from.on('error', () => {}); from.on('close', () => { road.sockets.delete(from); later(null) })
    }
  })
  await new Promise(d => door.listen(0, '127.0.0.1', d))
  const address = `http://127.0.0.1:${door.address().port}`
  road.server = await host({ ...options, address })
  return Object.assign(road, { url: address + '/', cut: () => road.sockets.forEach(s => s.destroy()), stop: () => { door.close(); road.cut(); return road.server.stop() } })
}
