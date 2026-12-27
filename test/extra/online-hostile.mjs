// Hostile strangers against the real server, while friends race on it undisturbed.
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import net from 'node:net'
import { host, until, wait } from '../online.mjs'
import { Player } from '../players.mjs'

const server = await host(), { port } = server, home = `http://127.0.0.1:${port}`
/** A bare socket, which can say anything. */
class Raw {
  constructor() { this.got = Buffer.alloc(0); this.open = true; this.s = net.connect(port, '127.0.0.1'); this.s.on('data', d => { if (!this.deaf) this.got = Buffer.concat([this.got, d]) }); this.s.on('close', () => { this.open = false }); this.s.on('error', () => {}) }
  say(...parts) { for (const p of parts) this.s.write(p); return this }
  hello(origin = home, more = '') { return this.say(`GET /online HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ${crypto.randomBytes(16).toString('base64')}\r\n${origin ? `Origin: ${origin}\r\n` : ''}${more}\r\n`) }
  /** One masked message. `head` replaces its first two bytes. */
  frame(body, head) { const mask = crypto.randomBytes(4), b = Buffer.from(body); b.forEach((v, i) => { b[i] = v ^ mask[i % 4] }); return this.say(Buffer.concat([Buffer.from(head ?? [130, 128 | b.length]), mask, b])) }
  shut(ms = 3000) { return until('the server to hang up', () => !this.open, ms) }
  async words() { await until('an answer', () => this.got.includes('\r\n\r\n') || !this.open, 3000); return this.got.toString('latin1') }
}
const V = 2, text = s => [...Buffer.from(s)], good = async () => { const r = new Raw().hello(); assert.match(await r.words(), /^HTTP\/1.1 101/); r.got = Buffer.alloc(0); return r }
const told = r => until('a word', () => r.got.length >= 4, 3000).then(() => [r.got[2], r.got[3]])

// Four friends, on the course the whole time.
const site = await Player.load(server.url), friends = [new Player(site)]; friends[0].room.make(1, 'pier'); await until('a room', () => friends[0].room.people.length)
for (let i = 1; i < 4; i++) { const p = new Player(site); p.room.join(friends[0].room.code, 1); friends.push(p); await until('a seat', () => p.room.people.length) }
friends[0].room.start(); await until('the race', () => friends.every(f => f.race?.known > 0))
let worst = 0, before = performance.now(), known = friends[1].race.known; const beat = setInterval(() => { const now = performance.now(), k = friends[1].race?.known ?? known; if (k !== known || friends[1].race.over) { known = k; before = now } worst = Math.max(worst, now - before) }, 4)
const { room } = friends[0], secret = room.secret

// Doors that MUST stay shut: another website, no website, a page that only looks like ours, and requests that are not plain.
for (const origin of ['http://evil.example', '', `${home}.evil.example`, `http://127.0.0.1:${port + 1}`, 'null']) assert.match(await new Raw().hello(origin).words(), /^HTTP\/1.1 403/, `origin ${origin}`)
for (const path of ['/../package.json', '/..%2f..%2fpackage.json', '//etc/passwd', '/%00', '/race.wasm/', '/levels']) assert.match(await new Raw().say(`GET ${path} HTTP/1.1\r\nHost: x\r\n\r\n`).words(), /^HTTP\/1.1 404/, path)
await Promise.all(['POST / HTTP/1.1\r\n\r\n', 'GET / HTTP/1.1\r\nContent-Length: 9\r\n\r\n', '\x16\x03\x01\x02\x00\x01\x00\r\n\r\n', 'a'.repeat(9000), 'GET / HTTP/1.1\r\n' + 'X: y\r\n'.repeat(3000)].map(t => new Raw().say(t).shut()))

// Messages no page sends end the connection: rubbish, an unknown kind, a seat in no room, words, a part, no mask, and lengths that lie.
const bad = [r => r.frame([]), r => r.frame([99, 1, 1]), r => r.frame([7, 1, 1, 0, 0, 0, 128, 128, 0]), r => r.frame([6]), r => r.frame([1, V, 1, ...text('../secret')]), r => r.frame([1, V, 9, ...text('pier')]), r => r.frame([2, V, 1, 65]), r => r.frame([3, V, ...secret]),
  r => r.frame([1], [129, 129]), r => r.frame([1], [2, 129]), r => r.say(Buffer.from([130, 1, 1])), r => r.say(Buffer.from([130, 255, 255, 255, 255, 255, 255, 255, 255, 255])), r => r.say(Buffer.from([130, 254, 255, 255])), r => r.frame(Buffer.alloc(65), [130, 193]), r => r.say(crypto.randomBytes(4000))]
await Promise.all(bad.map(async (f, i) => { const r = await good(); f(r); await r.shut().catch(() => { throw new Error(`message ${i} was let through`) }) }))

// A page built before the rules changed is told to reload.
const stale = await good(); stale.frame([2, V - 1, 1, ...text(room.code)]); assert.deepEqual(await told(stale), [3, 7]); await stale.shut()

// Someone in the room who lies. Whose seat it is comes from the connection, so a wish is only ever their own.
const liar = await good(); liar.frame([2, V, 2, ...text(room.code)]); await until('the liar to sit', () => friends[0].room.people[4]?.here); const lead = room.lead, course = room.course
liar.frame([5, ...text('switchback')]); liar.frame([6]); for (let t = 0; t < 40; t++) liar.frame([7, room.story.number, ...Buffer.from(new Uint32Array([friends[0].race.known + t]).buffer), 255, 255, 255])
await wait(400); assert.equal(friends[0].room.lead, lead); assert.equal(friends[0].room.course, course, 'only the leader chooses'); assert.equal(room.story.number, 1, 'only the leader starts')
const stolen = await good(); stolen.frame([3, V, ...crypto.randomBytes(16), ...text(room.code)]); assert.deepEqual(await told(stolen), [3, 5], 'a wrong secret opens nothing')
liar.frame([4, 7]); await liar.shut(); await until('the liar to be gone', () => !friends[0].room.people[4].here)

// The liar pressed every button at once, which nobody else does.
const pressed = new Set(), { tape, size } = friends[0].room.story; for (let at = 0; at < size;) { const mark = tape[at++]; if (mark >= 128) { at += mark === 128 ? 4 : 0; continue } for (let i = 0; i < 6; i++) if (mark >> i & 1) { if ((tape[at + 2] & 31) === 31) pressed.add(i); at += 3 } }
assert.deepEqual([...pressed], [4], 'a wish counts only for whoever sent it')

// Guessing codes: five tries each, then everyone who guesses has to wait, however many connections they use.
const guess = async () => { const r = await good(), said = []; for (let i = 0; i < 9 && r.open; i++) { r.got = Buffer.alloc(0); r.frame([2, V, 1, ...text(Array.from({ length: 8 }, () => 'ABCDEFGH'[Math.random() * 8 | 0]).join(''))]); await until('no', () => r.got.length >= 4 || !r.open, 3000); if (r.got.length >= 4) said.push(r.got[3]) } return said }
assert.deepEqual(await guess(), [1, 1, 1, 1, 4]); const many = (await Promise.all(Array.from({ length: 30 }, guess))).flat(); assert.ok(many.filter(w => w === 1).length < 60, `${many.filter(w => w === 1).length} guesses in a moment`)

// Right codes wait too, or guessing would be free. It passes.
// The wait wears off within a second, so on a busy machine the guessing has to start again.
const spare = new Player(site); await until('a spare room', () => { if (!spare.room.code) spare.room.make(1, 'pier'); return spare.room.code })
let answer = null; for (let i = 0; i < 8 && answer === null; i++) { /*LATE*/await Promise.all(Array.from({ length: 12 }, guess)); const q = new Player(site); q.room.join(spare.room.code, 1); await until('an answer', () => q.out !== null || q.room.people.length); answer = q.out; q.stop() }
assert.equal(answer, 4); spare.stop(); await wait(5500)

// Floods, sockets held open in silence, half a request, and a friend who never reads what they are sent.
const flood = await good(); flood.frame([1, V, 1, ...text('pier')]); await wait(100); for (let i = 0; i < 3000 && flood.open; i++) flood.frame([4, 1]); await flood.shut()
const greedy = await good(); greedy.frame([2, V, 1, ...text(room.code)]); await until('the greedy one to sit', () => friends[0].room.people[5]?.here && greedy.got.length > 19); const seat = greedy.got.subarray(4, 20); for (let i = 0; i < 40 && greedy.open; i++) greedy.frame([8]); await greedy.shut()
const deaf = await good(); deaf.frame([3, V, ...seat, ...text(room.code)]); await until('the deaf one to sit', () => friends[0].room.people[5]?.here); deaf.s.pause(); const pings = setInterval(() => { if (deaf.open) deaf.frame([8]) }, 1000)
const held = Array.from({ length: 1300 }, (_, i) => { const r = new Raw(); if (i % 3 === 1) r.say('GET / HT'); if (i % 3 === 2) r.hello(); return r })
await wait(1500); assert.ok(held.filter(r => r.open).length < 1250, 'there is a limit'); const late = new Player(site); late.room.make(1, 'pier'); await until('a stranger to get in past them all', () => late.room.people.length, 5000).catch(async e => { throw new Error(`${e.message} (${late.out})`) }); late.stop()
const again = setInterval(() => held.forEach((r, i) => { if (r.open && i % 3 === 2) r.frame([], [137, 128]) }), 2000)
await until('silent sockets to be let go', () => held.every(r => !r.open), 20000); clearInterval(again); clearInterval(pings)

// A stall, as when a computer sleeps, MUST NOT end the server.
clearInterval(beat); server.child.kill('SIGSTOP'); await wait(300); server.child.kill('SIGCONT')
await until('the race to end', () => friends.every(f => f.ends.length), 60000); for (const f of friends) { assert.deepEqual(f.ends[0], friends[0].ends[0]); assert.equal(f.wrong, 0); assert.equal(f.heard.filter(h => h === 'lost').length, 0, 'nobody lost their connection') }
assert.ok(worst < 250, `the race paused for ${worst.toFixed(0)} ms`); assert.equal(server.child.exitCode, null)
console.log(`online-hostile: every door held, and the race never paused for more than ${worst.toFixed(0)} ms`); await server.stop(); process.exit(0)
