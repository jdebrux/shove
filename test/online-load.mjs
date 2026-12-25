// `node test/online-load.mjs ROOMS COURSE PEOPLE`: fills that many rooms, all racing, with rivals in the empty seats, and says how hard one server works.
import { execFileSync, fork } from 'node:child_process'
import crypto from 'node:crypto'
import net from 'node:net'
import { host, wait } from './online.mjs'

const EACH = 20
if (process.env.PORT) {
  // One of several crowds, because pretending to be this many people is harder work than serving them.
  const port = +process.env.PORT, rooms = +process.env.ROOMS, text = s => [...Buffer.from(s)], all = []
  const frame = body => { const b = Buffer.alloc(6 + body.length); b[0] = 130; b[1] = 128 | body.length; body.forEach((v, i) => { b[6 + i] = v }); return b }
  const enter = hello => new Promise((good, bad) => {
    const s = net.connect(port, '127.0.0.1'), me = { s, began: 0, got: Buffer.alloc(0) }; s.setNoDelay(true); s.on('error', bad); all.push(me)
    s.on('data', d => {
      if (me.began) return void (me.bytes += d.length)
      me.got = Buffer.concat([me.got, d]); let at = me.got.indexOf('\r\n\r\n') + 4; if (at < 4) return
      while (at + 2 <= me.got.length) { let long = me.got[at + 1], from = at + 2; if (long === 126) { if (from + 2 > me.got.length) return; long = me.got.readUInt16BE(from); from += 2 } if (from + long > me.got.length) return; const m = me.got.subarray(from, from + long); if (m[0] === 1) good(m.subarray(18).toString()); if (m[0] === 3) bad(new Error(`refused ${m[1]}`)); if (m[0] === 4) { me.began = performance.now(); me.bytes = 0 } at = from + long }
    })
    s.write(`GET /online HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ${crypto.randomBytes(16).toString('base64')}\r\nOrigin: http://127.0.0.1:${port}\r\n\r\n`); s.write(frame(hello))
  })
  const leads = []
  for (let r = 0; r < rooms; r++) { const code = await enter([1, 1, 1, ...text(process.env.COURSE)]); leads.push(all.at(-1)); for (let i = 1; i < +process.env.PEOPLE; i++) await enter([2, 1, 2, ...text(code)]) }
  process.send('ready'); await new Promise(d => process.once('message', d)); leads.forEach(l => l.s.write(frame([6])))
  setInterval(() => { const now = performance.now(); all.forEach((m, i) => { if (!m.began) return; const t = Math.floor((now - m.began) * 0.06) + 6, w = (t / 20 + i | 0) % 5; m.s.write(frame([7, 1, t & 255, t >> 8 & 255, t >> 16, 0, 60 + w * 34, 1 + w * 9, t % 50 === i % 50 ? 1 : 0])) }) }, 1000 / 60)
} else {
  const rooms = +process.argv[2] || 50, course = process.argv[3] ?? 'switchback', people = +process.argv[4] || 6, server = await host(), cpu = () => { const [m, s] = execFileSync('ps', ['-o', 'cputime=', '-p', server.child.pid], { encoding: 'utf8' }).trim().split(':').slice(-2); return +m * 60 + +s }, memory = () => +execFileSync('ps', ['-o', 'rss=', '-p', server.child.pid], { encoding: 'utf8' }) / 1024
  const crowds = []; for (let left = rooms; left > 0; left -= EACH) { const c = fork(import.meta.filename, { env: { ...process.env, PORT: server.port, COURSE: course, PEOPLE: people, ROOMS: Math.min(EACH, left) } }); await new Promise((good, bad) => { c.once('message', good); c.once('exit', bad) }); crowds.push(c) }
  const { Player } = await import('./players.mjs'), p = new Player(await Player.load(server.url)); p.room.make(1, 'pier'); while (!p.room.people.length) await wait(20); p.room.start(); crowds.forEach(c => c.send('go')); await wait(3000)
  let known = 0, last = performance.now(); const gaps = [], timer = setInterval(() => { const k = p.room.story.size, now = performance.now(); if (k !== known) { known = k; gaps.push(now - last); last = now } }, 1)
  const from = cpu(), t = performance.now(); await wait(10000); clearInterval(timer); gaps.sort((a, b) => a - b)
  console.log(`${rooms} rooms of ${people} on ${course}: ${((cpu() - from) / (performance.now() - t) * 100000).toFixed(0)}% of one core, ${memory().toFixed(0)} MB, ticks ${gaps[gaps.length >> 1].toFixed(1)} ms apart, 99% under ${gaps[gaps.length * 0.99 | 0].toFixed(1)}, never over ${gaps.at(-1).toFixed(1)}`)
  crowds.forEach(c => c.kill()); await server.stop(); process.exit(0)
}
