// Islands, trips and the stash, as the rules see them. This file only passes numbers and text in and out.
import { Pose } from './pose.js'
import { game } from './game.js'
import { buildTrip } from './island-draw.js'

export const AT = { LYING: 0, HAUL: 1, HELD: 2, NEST: 3, LOOSE: 4, GONE: 5 }
export const MIND = { REST: 0, NOTICE: 1, CHASE: 2, CARRY: 3, GLOAT: 4, HOME: 5, WATCH: 6, LEAP: 7, DIZZY: 8 }
export const CUES = { SPILT: 40, FOUND: 41, SHELL: 42, ROBBED: 43, SCATTERED: 44, WASHED: 45, TIDE_SOON: 46, TIDE_RISES: 47, SPOTTED: 48, ABOARD: 49, CAUGHT: 50, SWAPPED: 51, NESTED: 52, FULL: 53, DROVE_OFF: 54 }
// These MUST match `island_read` in web/island.blood.
const HEAD = 10, PIECE = 6, PEST = 4, ROOM = 4096
// These MUST match rules/island.blood and rules/island_trip.blood.
export const WADE = 0.5, RISING = 10, MOST_HAUL = 3, BOARDING = 1.5
const TEXT = 400_000
const KEPT = 'shoveStash', BROKEN = 'shoveStash.broken'

let rules, text, given, out
const bytes = v => new TextEncoder().encode(v)
function wake() { if (rules) return; rules = game.load.rules; text = game.load.give(TEXT); given = game.load.give(TEXT); out = game.load.give(ROOM * 4) }
const give = v => { const b = bytes(v); if (b.length > TEXT) return 0; new Uint8Array(rules.memory.buffer).set(b, given); return b.length }
const taken = size => size && size <= TEXT ? new TextDecoder().decode(new Uint8Array(rules.memory.buffer, text, size)) : ''

/** Makes an island. It can start any number of trips. `level` is what the rules accepted. */
export function makeIsland(seed, hard) {
  wake(); const island = JSON.parse(taken(rules.island_text(seed, hard, text, TEXT)))
  const { level, start } = game.load.bytes(bytes(JSON.stringify(island.level)))
  const trip = (gear, options) => new Trip(start({ seed, people: 1, total: 1 + island.lairs.length }), island, level, gear, options)
  // Behind the menu, a guide shows what the island is like.
  return { level, island, trip, start: options => options.people ? start(options) : trip(options.gear ?? 1, { guide: 1 }) }
}

/** A trip has the same shape as a race with one racer in it. Pests are kept apart, because a race would draw them as racers. */
class Trip {
  constructor(race, island, level, gear, { guide = null, own = null } = {}) {
    Object.assign(this, race, { race, island, level, guide, own, drawn: 0, pests: [], poses: island.lairs.map((_, i) => new Pose(i)) })
    this.outing = rules.island_start(island.seed, island.hard, race.handle, gear); this.read()
    this.scene = buildTrip(game.detail, this, game.cast.racers[0].userData.b); game.screen.scene.add(this.scene.root)
  }
  wish(...at) { this.race.wish(...at) }
  hint(who) { return this.race.hint(who) }
  floor(x, z) { return this.race.floor(x, z) }
  /** An island shove lands at once, so there is nobody to ring. */
  mark() { return -1 }
  auto() {}
  print() { return rules.island_print(this.outing, this.race.handle) >>> 0 }
  close() { rules.island_end(this.outing); this.race.close(); this.scene.dispose() }
  step() { if (this.guide !== null) rules.island_guide(this.outing, this.race.handle, this.guide); rules.island_step(this.outing, this.race.handle); this.read() }

  read() {
    const { race } = this; race.read()
    for (const k of ['tick', 'clock', 'rafts', 'spinners', 'rollers', 'poppers', 'loose', 'planks', 'gates']) this[k] = race[k]
    this.countdown = 0; this.racers = [race.racers[0]]
    const n = rules.island_read(this.outing, out, ROOM), v = new Float32Array(rules.memory.buffer, out, n), [secs, water, coins, over, boat, robbed, pieces, pests, shells, spilt] = v
    Object.assign(this, { secs, coins, over, boat, robbed, water: { was: this.water?.now ?? water, now: water } }); this.level.sea = water - WADE
    let at = HEAD; const had = this.pieces ?? []
    this.pieces = Array.from({ length: pieces }, (_, i) => { const [place, by, since, x, y, z] = v.subarray(at, at += PIECE), old = had[i] ?? { x, y, z }, near = Math.hypot(old.x - x, old.y - y, old.z - z) < 2; return { ...this.island.finds[i], i, at: place, by, since, x, y, z, was: near ? { x: old.x, y: old.y, z: old.z } : { x, y, z } } })
    this.pests = Array.from({ length: pests }, (_, i) => { const [who, mind, left, holds] = v.subarray(at, at += PEST); return { ...this.island.lairs[i], who, mind, left, holds, body: race.racers[who], pose: this.poses[i] } })
    this.shells = v.slice(at, at += shells); this.spilt = Array.from({ length: spilt }, () => { const [x, y, z] = v.subarray(at, at += 3); return { x, y, z } })
    // A race draws dust for these by seat, and pests have none.
    this.events = race.events.filter(e => e.who === 0 || e.cue >= 16 || e.cue === 3 || e.cue === 4); this.noises = race.events.filter(e => e.who > 0 && e.cue < 16)
    this.racers[0].own = this.own; if (over) this.racers[0].finish = secs
  }
  /** Draws what a race does not have: the tide, the loot and the pests. */
  draw(t) {
    const { view, chase, time } = game, dt = Math.min(0.05, Math.max(0, time - this.drawn)), water = this.water.was + (this.water.now - this.water.was) * t; this.drawn = time
    // The way back is what matters here, and a race's arrows point the way round.
    view.arrows.forEach(g => g.visible = false); view.tide.position.y = water; view.shores.forEach(g => g.visible = g.userData.y > water); chase.sea = water
    this.pests.forEach(p => p.pose.advance(p.body, t, dt, time)); this.scene.draw(this, t, time, dt, chase.lens, !chase.set.swing)
  }
  get haul() { return this.pieces.filter(p => p.at === AT.HAUL).sort((a, b) => a.since - b.since) }
  /** Adds the haul to the stash. The trip hands it over once. Returns false if there is nothing to hand over. */
  bank() {
    stash.catchUp(); const now = JSON.stringify(stash.now), size = rules.island_bank(this.outing, given, give(now), text, TEXT), next = taken(size); if (!next) return false
    stash.now = JSON.parse(next); return stash.save()
  }
}

/** What the player owns. `now` is always sound, whatever was saved. */
export const stash = {
  now: { version: 1, coins: 0, next: 1, hauls: 0, loot: [] },
  /** What to tell the player about how loading or saving went, or nothing. */
  news: '',
  /** The text this tab last read or wrote. */
  last: null,
  load() {
    wake(); let saved = null
    try { saved = localStorage[KEPT] ?? null } catch { this.news = 'This browser will not let the game save. Your loot lasts until you close the page.' }
    this.last = saved; if (saved === null) return
    const sound = taken(rules.island_stash(given, give(saved), text, TEXT))
    if (sound) { this.now = JSON.parse(sound); return }
    // An older broken copy is worth no less than this one, so each gets its own name.
    let aside = BROKEN; try { for (let i = 2; localStorage[aside] !== undefined && localStorage[aside] !== saved; i++) aside = BROKEN + i; localStorage[aside] = saved } catch {}
    this.now = JSON.parse(taken(rules.island_rescue(given, give(saved), text, TEXT))); this.save()
    const { loot, coins } = this.now; this.news = `Your saved stash was damaged. ${loot.length || coins ? `${loot.length} ${loot.length === 1 ? 'piece' : 'pieces'} and ${coins} shells were saved.` : 'Nothing in it could be read.'} The damaged copy is kept as “${aside}”.`
  },
  /** Another tab may have saved since, and this one MUST NOT undo that. */
  catchUp() { try { const saved = localStorage[KEPT]; if (!saved || saved === this.last) return; const sound = taken(rules.island_stash(given, give(saved), text, TEXT)); if (sound) { this.now = JSON.parse(sound); this.last = saved } } catch {} },
  save() { try { const next = JSON.stringify(this.now); localStorage[KEPT] = next; this.last = next; return true } catch { this.news = 'This browser would not save your stash. It lasts until you close the page.'; return false } },
  /** Three islands to choose from, the hardest open, and how many more trips open the next. */
  offers(seed) {
    wake(); const size = give(JSON.stringify(this.now)), n = rules.island_offers(given, size, seed, out, 16), v = [...new Uint32Array(rules.memory.buffer, out, n)], [reach, until] = v.splice(-2)
    return { list: Array.from({ length: v.length / 2 }, (_, i) => ({ seed: v[i * 2], hard: v[i * 2 + 1] })), reach, until }
  },
}
