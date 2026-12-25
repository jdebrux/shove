// A slim line up the side of the screen that shows how far everyone has got.
import { NAMES } from './cast.js'

// A face for each racer, 40 across. Each has its own shape, so nobody needs to tell colours apart. The order MUST match cast.js.
const eyes = (x, y, r = 3) => `<circle cx="${-x}" cy="${y}" r="${r}" fill="#241a3a"/><circle cx="${x}" cy="${y}" r="${r}" fill="#241a3a"/>`
const FACES = {
  gull: `<path d="M-8-18-10-27M-1-19-1-29M7-18 10-27" stroke="#ffc31f" stroke-width="5"/><circle r="16" fill="#fff"/><path d="M-6 1H16L6 9Z" fill="#ff9d1a"/>${eyes(6, -5)}`,
  crab: `<path d="M-12-4-20-16M12-4 20-16" stroke="#e8412a" stroke-width="5"/><circle cx="-20" cy="-18" r="7" fill="#ff4f2e"/><circle cx="20" cy="-18" r="7" fill="#ff4f2e"/><ellipse cy="3" rx="19" ry="13" fill="#ff4f2e"/>${eyes(6, -1, 4)}`,
  walrus: `<circle r="17" fill="#b07a5c"/><path d="M-9 6V22M9 6V22" stroke="#fffbe9" stroke-width="6"/><ellipse cy="6" rx="11" ry="7" fill="#f0d2b6"/>${eyes(7, -5)}`,
  flamingo: `<path d="M-4 20C-16 4 14 4 2-10" fill="none" stroke="#ff7fae" stroke-width="9"/><circle cx="1" cy="-11" r="9" fill="#ff8cb3"/><path d="M8-14 20-5 8-5Z" fill="#241a3a"/><circle cx="3" cy="-13" r="2.6" fill="#241a3a"/>`,
  frog: `<circle cx="-10" cy="-11" r="8" fill="#4fbf4a"/><circle cx="10" cy="-11" r="8" fill="#4fbf4a"/><ellipse cy="4" rx="19" ry="14" fill="#4fbf4a"/>${eyes(10, -12, 4)}<path d="M-10 8Q0 15 10 8" fill="none" stroke="#241a3a" stroke-width="3"/>`,
  pufferfish: `<path d="${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, p = (r, d) => `${(Math.cos(a + d) * r).toFixed(1)} ${(Math.sin(a + d) * r).toFixed(1)}`; return `M${p(13, -0.25)}L${p(23, 0)}L${p(13, 0.25)}Z` }).join('')}" fill="#e8821c"/><circle r="15" fill="#ffc936"/>${eyes(6, -3, 4)}<circle cy="7" r="3" fill="#241a3a"/>`,
}
const face = (name, me) => `<svg viewBox="-26 -26 52 52" ${me ? 'class="me"' : ''}><circle class="ring" r="25" fill="${me ? '#ffd65a' : '#f6efdf'}" stroke="#16307f" stroke-width="3"/><g transform="scale(.8)">${FACES[name] ?? ''}</g></svg>`

let box, marks = [], shown = null
/** Draws the line for a race. Call it with nothing to put it away. */
export function progress(game) {
  if (!box) { box = document.createElement('div'); box.id = 'progress'; box.setAttribute('aria-hidden', 'true'); document.body.append(box) }
  box.hidden = !game; if (!game) { shown = null; return }
  const { race, me: ME, course: { level: { route, finish } } } = game
  if (shown !== race) {
    shown = race; let long = 0; for (let i = 1; i <= finish; i++) long += Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z); box.long = long
    box.innerHTML = '<i class="done"></i><svg class="flag" viewBox="0 0 22 22"><path d="M2 22V1H20V12H2" fill="#f6efdf" stroke="#16307f" stroke-width="2"/><path d="M3 2H8V6H3ZM13 2H19V6H13ZM8 6H13V11H8Z" fill="#16307f"/></svg>' + race.racers.map((_, i) => face(NAMES[i], i === ME)).join('')
    marks = [...box.querySelectorAll('svg:not(.flag)')]
  }
  const high = box.clientHeight, done = r => Math.min(1, Math.max(0, r.finish ? 1 : r.along / box.long)), list = race.racers.map((r, i) => ({ i, r, y: (1 - done(r)) * high })).sort((a, b) => a.y - b.y)
  box.firstElementChild.style.height = `${done(race.racers[ME]) * 100}%`
  // The player rides on the line. Rivals stand beside it, side by side when they are close together.
  const rows = [], wide = marks[ME ? 0 : 1]?.clientWidth || 26
  for (const { i, r, y } of list) {
    let row = 0; if (i !== ME) { while (rows[row] !== undefined && y - rows[row] < wide) row++; rows[row] = y }
    marks[i].style.transform = `translate(${i === ME ? 0 : wide / 2 + 14 + row * (wide - 1)}px,${y.toFixed(1)}px)`; marks[i].style.opacity = r.out > 0 ? 0.45 : 1
    marks[i].classList.toggle('thief', i !== ME && r.gear.some((g, n) => g && r.owner[n] === ME))
  }
}
