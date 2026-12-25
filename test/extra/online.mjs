// Races many rooms of friends through the real server at five times the speed, while people drop out, fall asleep, leave and come in late.
// Everyone MUST see the same race, down to the last number.
import assert from 'node:assert/strict'
import { host, slow, until, wait } from '../online.mjs'
import { Player } from '../players.mjs'

const RATE = 300, ROOMS = +process.argv[2] || 8, RACES = 2
const near = await host({ rate: RATE }), far = await slow({ rate: RATE }); Object.assign(far, { delay: 12, jitter: 10 })
const sites = await Promise.all([near.url, far.url].map(u => Player.load(u)))
let n = 7; const roll = () => (n = n * 48271 % 2147483647) / 2147483647
let ticks = 0, drops = 0, late = 0

async function room(k) {
  const site = sites[k % 2], people = []
  const add = async code => { const p = new Player(site, { gear: 1 + (roll() * 2 | 0), rate: RATE }); code ? p.room.join(code, p.gear) : p.room.make(p.gear, k % 4 < 2 ? 'pier' : 'switchback'); people.push(p); await until('a seat', () => p.room.people.length || p.out !== null); assert.equal(p.out, null); return p }
  const code = (await add()).room.code; for (let i = 1 + k % 3; i > 0; i--) await add(code)
  for (let race = 1; race <= RACES; race++) {
    await until('someone to lead', () => people.some(p => p.room.seat === p.room.lead && !p.room.lost)); people.find(p => p.room.seat === p.room.lead).room.start()
    let on = true
    const trouble = (async () => { while (on) {
      await wait(500 + roll() * 900); const p = people[roll() * people.length | 0], what = roll(); if (!on) break
      if (what < 0.35) { drops++; p.room.dropped() }
      else if (what < 0.6) { p.asleep = true; await wait(700); p.asleep = false }
      else if (what < 0.75 && people.length < 6) { late++; await add(code) }
      else if (what < 0.85 && people.length > 2) { people.splice(people.indexOf(p), 1); p.room.leave() }
    } })()
    // Someone may be asleep or away when it ends, and hears of it once they are back.
    await until(`race ${race} in room ${k} to end`, () => people.every(p => p.ends.at(-1)?.race === race), 60000); on = false; await trouble
    const ends = people.filter(p => p.ends.at(-1)?.race === race).map(p => p.ends.at(-1)); assert.ok(ends.length > 1)
    for (const e of ends) assert.deepEqual(e, ends[0], `room ${k} saw one race`)
    for (const p of people) { assert.equal(p.wrong, 0, `room ${k} never lost step`); assert.equal(p.out, null) }
    ticks += ends[0].known
  }
  people.forEach(p => p.stop())
}
/** On a long course, a page that goes wrong MUST notice and put itself right, and someone who comes in late MUST catch up quickly. */
async function long() {
  const [well, ill, last] = [1, 2, 1].map(gear => new Player(sites[0], { gear, rate: RATE })); well.room.make(1, 'toys'); await until('a room', () => well.room.people.length); ill.room.join(well.room.code, 2); await until('a seat', () => ill.room.people.length)
  well.room.start(); await until('the race', () => ill.race?.known > 400); ill.race.truth.step(); await until('the mistake to be seen', () => ill.wrong === 1)
  await until('most of the race', () => well.race.known > 6000, 60000); const t = performance.now(); last.room.join(well.room.code, 1); await until('someone late to catch up', () => last.race && !last.race.catching && last.race.known > 6000); const took = performance.now() - t
  const all = [well, ill, last]; await until('the end', () => all.every(p => p.ends.length), 150000); for (const p of all) assert.deepEqual(p.ends[0], well.ends[0])
  assert.deepEqual(all.map(p => p.wrong), [0, 1, 0]); assert.ok(took < 3000, `catching up took ${took} ms`); console.log(`online: a page that went wrong put itself right, and someone 6000 ticks late caught up in ${Math.round(took)} ms`)
}
await Promise.all([long(), ...Array.from({ length: ROOMS }, (_, k) => room(k))])
console.log(`online: ${ROOMS * RACES} races of about ${Math.round(ticks / ROOMS / RACES)} ticks were the same for everyone, through ${drops} lost connections and ${late} late arrivals`)
await near.stop(); await far.stop(); process.exit(0)
