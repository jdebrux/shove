// Sends rivals round a course in the background, and says how they got on.
import { plural } from './words.js'

const RACES = 8, RACERS = 6, MOST = 60 * 600, SLICE = 7
/** Runs whole races a little at a time, so that the page stays quick. `done` gets what happened. Returns a way to stop. */
export function trial(course, done, progress) {
  const times = [], falls = [], stuck = []; let n = 0, race = null, off = false
  const long = course.level.route.slice(1, course.level.finish + 1).reduce((s, p, i) => s + Math.hypot(p.x - course.level.route[i].x, p.z - course.level.route[i].z), 0), limit = Math.min(MOST, 60 * (40 + long / 2.5))
  function turn() {
    if (off) return race?.close()
    const until = performance.now() + SLICE
    while (performance.now() < until) {
      if (!race) { if (n === RACES) return done({ times: times.sort((a, b) => a - b), falls: spots(falls), stuck: spots(stuck, 1), all: RACES * RACERS }); race = course.start({ seed: 1 + n++ * 7919, people: 0, total: RACERS }) }
      for (let i = 0; i < 30; i++) { race.step(); for (const e of race.events) if (e.cue === 3) falls.push({ x: e.x, z: e.z, leg: race.racers[e.who].along }) }
      if (race.racers.every(r => r.finish) || race.tick > limit) { for (const r of race.racers) r.finish ? times.push(r.finish) : stuck.push({ x: r.x, z: r.z }); race.close(); race = null }
    }
    progress?.(n / RACES); setTimeout(turn, 0)
  }
  setTimeout(turn, 0); return () => { off = true }
}
/** Gathers spots close to each other, busiest first. */
function spots(list, least = 4) {
  const all = []
  for (const p of list) { const c = all.find(c => Math.hypot(c.x - p.x, c.z - p.z) < 7); if (c) { c.x += (p.x - c.x) / ++c.many; c.z += (p.z - c.z) / c.many } else all.push({ x: p.x, z: p.z, many: 1 }) }
  return all.filter(c => c.many >= least).sort((a, b) => b.many - a.many).slice(0, 5)
}
const time = s => s < 90 ? `${Math.round(s)} seconds` : `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, '0')} s`
/** What happened, in plain words, and the marks to put on the course. */
export function told({ times, falls, stuck, all }) {
  const lost = all - times.length, lines = [], half = times[times.length >> 1]
  lines.push(!times.length ? 'Nobody got to the finish.' : lost ? `${times.length} of ${all} rivals got to the finish.` : `All ${all} rivals got to the finish.`)
  if (times.length) lines.push(`It takes them about ${time(half)}. The fastest took ${time(times[0])}.`)
  const total = falls.reduce((s, f) => s + f.many, 0)
  if (total) lines.push(`They fall off most where the marks are.${total > all * 3 ? ' That is a lot of falls, so an easier jump might be more fun.' : ''}`); else lines.push('Hardly anyone fell off.')
  return { good: !lost, text: lines.join(' '), marks: [...stuck.map(s => ({ ...s, short: `${s.many} stuck`, text: `${plural(s.many, 'rival', 'rivals')} got stuck here.` })), ...falls.map(f => ({ ...f, short: plural(f.many, 'fall', 'falls'), text: `Rivals fell here ${plural(f.many, 'time', 'times')}.` }))] }
}
