// People who play online without a browser, with the same code as the page.
import { loadRules } from '../page/race.js'
import { Room, follow } from '../page/net.js'

// A browser says which page it is on. Node does not, unless it is told to.
const Plain = globalThis.WebSocket
globalThis.WebSocket = class extends Plain { constructor(url) { super(url, { headers: { origin: url.replace(/^ws/, 'http').replace(/\/online$/, '') } }) } }

export class Player {
  static async load(url) { const all = await loadRules(url + 'race.wasm'), courses = {}; for (const { id } of await (await fetch(url + 'levels.json')).json()) courses[id] = await all.url(`${url}${id}.json`); return { url, courses, rules: all.rules } }
  constructor(site, { gear = 1, rate = 60 } = {}) {
    Object.assign(this, { site, gear, rate, race: null, out: null, heard: [], wrong: 0, races: 0, ends: [], events: [] })
    this.room = new Room(site.url.replace(/^http/, 'ws') + 'online', {
      welcome: () => this.heard.push('welcome'), room: () => this.heard.push('room'), lost: () => this.heard.push('lost'), out: why => { this.out = why ?? 0; this.stop() },
      go: (story, same) => { if (same && this.race) return this.race.restart(story); this.race?.close(); this.races++; this.ended = false; this.course = site.courses[story.course]; this.race = follow(this.course, this.room, { wrong: () => this.wrong++ }); this.brain?.close(); this.brain = this.course.start({ seed: 1, people: 6, total: 6 }) },
    })
    let last = performance.now(), bank = 0
    this.timer = setInterval(() => { const now = performance.now(); bank = Math.min(bank + (now - last) / 1000 * this.rate * (this.race?.pace ?? 1), this.rate / 10); last = now; for (; bank >= 1; bank--) this.step() }, 1000 / Math.min(rate, 250))
  }
  /** Runs for one tick, as whoever is in `pilot` says, or else as a rival would. */
  step() {
    const { race, room, site: { rules } } = this; if (!race || this.asleep) return
    if (!race.over) {
      const w = this.pilot ? this.pilot(race) : rules.net_think(this.brain.handle, race.handle, room.seat); race.wish(room.seat, ((w & 255) - 128) / 127, ((w >> 8 & 255) - 128) / 127, { jump: w >> 16 & 1, shove: w >> 17 & 1, back: w >> 18 & 1, left: w >> 19 & 1, right: w >> 20 & 1 })
    }
    race.step(); this.events.push(...race.events); this.each?.(race)
    if (race.over && !this.ended) { this.ended = true; this.last = this.events.length; this.ends.push({ race: room.story.number, print: race.truth.print(), known: race.known, finish: (race.truth.read(), race.truth.racers.map(r => Math.round(r.finish * 60))) }) }
  }
  stop() { clearInterval(this.timer); this.room.shut() }
}
