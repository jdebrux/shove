// The editor on the page: its buttons, its panels, and what each one does.
import { PLACES } from '../world.js'
import { SCHEMES } from '../looks.js'
import { draw, el, fill, sheet } from './bits.js'
import { floorAt } from './ground.js'
import { Hands } from './hands.js'
import { Pad } from './pad.js'
import { trimmed } from './names.js'
import { Made, added, centre, lifted, moved, named, part, planOf, removed, routed, row, split, stepsOf, swap, turned } from './made.js'
import { PARTS, TABS } from './parts.js'
import { problems } from './problems.js'
import { SETS, empty, example, extended, laid } from './sets.js'
import { clamp, grip, snap, tidy } from './shapes.js'
import { Stage } from './stage.js'
import { store } from './store.js'
import { told, trial } from './trial.js'
import { describe, title, under, where } from './words.js'

const $ = id => document.getElementById(id), LEAST = 1
const LESSONS = [
  ['added', 'Pick a ready-made piece, then “Add to the end”.'],
  ['changed', 'Now tap something on the course. Drag it, or change how it works.'],
  ['tested', 'Press “Test” to run round it yourself.'],
  ['done', 'That is all there is to it! It is saved as you go. “Course” has sharing, colours and more.'],
]

/** Draws a step's pin on its picture, looking as it does on the course. A dot with arrows is a place to go through. */
function marked(canvas, text) {
  const c = canvas.getContext('2d'), r = 21, m = canvas.width / 2; c.lineWidth = 5; c.strokeStyle = '#231a3b'
  if (!text) { c.lineWidth = 9; c.strokeStyle = '#5b27e0'; c.beginPath(); c.moveTo(18, 96); c.quadraticCurveTo(24, 58, m, m); c.quadraticCurveTo(88, 52, 94, 20); c.moveTo(80, 32); c.lineTo(94, 18); c.lineTo(104, 36); c.stroke(); c.lineWidth = 7 }
  c.beginPath(); c.arc(m, m, text ? r : 13, 0, 7); c.fillStyle = text ? '#ffc93c' : '#fff'; c.fill(); c.stroke(); if (text) { c.fillStyle = '#231a3b'; c.font = '26px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, m, m + 1) }
}

export class Desk {
  /** `on` has `leave()`, `test(level, spot)` and `share(level)`. */
  constructor(game, on) {
    Object.assign(this, { game, on, id: null, made: null, tool: null, ghost: null, preview: null, step: 1, tab: 'sets', marks: [], tale: null, more: false, cursor: { x: 0, z: 0 }, keyed: false })
    this.stage = new Stage(game); this.build(); this.pad = new Pad(this, new Hands(this, $('view')))
  }
  get level() { return this.made.level } get picked() { return this.made.picked } get look() { return { place: this.level.place, scheme: this.level.colours } }

  // Opening and saving.
  /** Starts on a course. `id` is where it is saved, or null if it is new. */
  open(level, id = null) {
    this.made = new Made(level); this.id = id; this.tool = this.ghost = this.preview = null; this.marks = []; this.tale = null; this.halt?.(); this.stage.level = floorAt(level, stepsOf(level)[0].x, stepsOf(level)[0].z)?.y ?? 0
    if (id) store.chosen(id); else this.save(); this.pictures = null; this.changed(); this.stage.goal.yaw = this.stage.eye.yaw = 0; this.measure(); this.fit(true); this.unseen = !this.on_now; this.cursor = { ...stepsOf(level)[0] }
  }
  save() { const id = store.save(this.id, this.level); if (id) this.id = id; else this.say('There is no room left on this device. Use “Share”, then “Save as a file”, to keep this course.', 'bad'); this.on.saved?.() }
  /** Makes a change, and saves it. Returns whether it could. */
  change(level, picked, what, lesson = 'changed') {
    if (level === this.level) return false; this.preview = null; if (!this.made.change(level, picked, what)) { this.stage.show(this.level, this.look); this.stage.route(this.level); this.draw(); this.say('That would make the course too big, so nothing was changed.', 'bad'); return false } this.marks = []; this.tale = null; this.halt?.(); this.changed(); this.save(); this.learn(lesson); return true
  }
  changed() {
    this.stage.show(this.preview ?? this.level, this.look, !!this.preview); this.stage.route(this.level); this.wrong = problems(this.level); this.stage.outline([]); this.draw()
  }
  /** Shows a change that has not been made yet, such as during a drag. */
  try(level) { this.preview = level; this.stage.show(level ?? this.level, this.look, !!level); this.outline() }
  undo() { const what = this.made.undo(); if (what === null) return this.say('Nothing to undo.'); this.after(`Undid: ${what}`) }
  redo() { const what = this.made.redo(); if (what === null) return this.say('Nothing to redo.'); this.after(`Did again: ${what}`) }
  after(text) { this.tool = this.ghost = this.preview = null; this.marks = []; this.tale = null; this.changed(); this.save(); this.say(text) }

  // Picking and changing parts.
  pick(ids, speak = true) { this.made.pick(ids); this.tool = this.ghost = null; const one = this.picked.length === 1 && row(this.level, this.picked[0]); if (one?.floor && !one.sits && one.key !== 'curves') this.stage.level = one.shape.box(part(this.level, this.picked[0])).y1; this.preview = null; this.stage.show(this.level, this.look); this.draw(); if (speak) this.tell(this.picked.length ? `Picked: ${this.picked.map(id => describe(this.level, id)).join('; ')}` : 'Nothing picked.') }
  act(name) {
    const { level, picked } = this; if (!picked.length) return; const many = picked.length > 1 ? 'the pieces' : title(level, picked[0]).toLowerCase()
    if (name === 'turn') this.change(turned(level, picked), picked, `turn ${many}`)
    if (name === 'higher' || name === 'lower') { const by = (name === 'higher' ? 1 : -1) * this.step; this.change(lifted(level, picked, by), picked, `move ${many} ${name}`) && this.pick(this.picked, false); this.tell(`${title(this.level, picked[0])}, ${name} by ${this.step === 1 ? '1 metre' : 'half a metre'}`) }
    if (name === 'copy') this.copy()
    if (name === 'bin') { if (picked.every(id => row(level, id)?.only)) return this.say('Every course needs a start and a finish, so they stay.'); if (this.change(removed(level, picked), [], `delete ${many}`)) this.say(`Deleted ${many}. Undo brings it back.`) }
  }
  copy() {
    const { level, picked } = this, ids = picked.filter(id => !row(level, id).only); if (!ids.length) return this.say('There can only be one of those.')
    const b = centre(level, ids), dx = Math.min(12, Math.max(2, Math.ceil(b.x1 - b.x0) + 1)), list = ids.map(id => { const r = row(level, id); return [r.key, r.shape.move(part(level, id), r.key === 'steps' ? 0 : dx, r.key === 'steps' ? -4 : 0)] }), next = added(level, list)
    if (this.change(next.level, next.ids, 'copy')) this.show(this.picked)
  }
  /** Moves what is picked by whole steps. */
  nudge(dx, dz) { if (!this.picked.length) return; if (!this.change(moved(this.level, this.picked, dx, dz), this.picked, 'move')) return; this.show(this.picked); const p = centre(this.level, this.picked); this.tell(where(this.level, p.x, p.z)) }
  /** Makes one part bigger or smaller towards `dx`, `dz`. */
  grow(dx, dz) {
    const [id] = this.picked, r = row(this.level, id), p = part(this.level, id); if (!r || this.picked.length > 1) return
    const side = { '1,0': 'x1', '-1,0': 'x1', '0,-1': 'z0', '0,1': 'z0' }[`${Math.sign(dx)},${Math.sign(dz)}`], use = r.shape.sides(p).includes(side) ? side : r.shape.sides(p).includes('b') ? 'b' : null; if (!use) return this.say('That does not change size this way.')
    const at = grip(r.shape, p, use); this.change(swap(this.level, { [id]: r.shape.size(p, use, { x: at.x + dx, z: at.z + dz }, LEAST) }), this.picked, 'resize') && this.tell(describe(this.level, id))
  }
  
  // Putting new parts down.
  arm(tool) {
    this.made.pick([]); this.tool = tool; this.stage.show(this.level, this.look); const { x, z } = this.keyed ? this.cursor : this.stage.goal; this.hover({ x, z }); this.draw()
    this.tell(`${tool.name}. ${tool.about} Move it with the arrow keys, and press Enter to put it down.`); $('view').focus({ preventScroll: true })
  }
  /** The parts a tool would put down at a spot, as `[list, part]`. */
  made_at(spot, drag) {
    const { tool, stage, step } = this, at = { x: snap(spot.x, step), z: snap(spot.z, step) }
    if (tool.parts) return laid(tool, { ...at, y: stage.level, turn: this.facing() })
    const on = floorAt(this.level, at.x, at.z), y = tool.floor && !tool.sits ? stage.level : on?.y ?? stage.level; let p = tool.make({ ...at, y })
    if (drag && tool.shape.drag) { const a = { x: snap(drag.x, step), z: snap(drag.z, step) }, far = Math.hypot(at.x - a.x, at.z - a.z) >= 1; if (far) p = tool.shape.drag(p, a, at); if (far && p.x1 - p.x0 < LEAST && tool.key !== 'rails') p.x1 = tidy(p.x0 + LEAST); if (far && p.z1 - p.z0 < LEAST && tool.key !== 'rails') p.z1 = tidy(p.z0 + LEAST) }
    return [[tool.key, p]]
  }
  /** Which way the camera looks, in quarter turns clockwise. */
  facing() { return ((-Math.round(this.stage.goal.yaw / (Math.PI / 2))) % 4 + 4) % 4 }
  hover(spot, drag) { this.cursor = { x: snap(spot.x, this.step), z: snap(spot.z, this.step) }; if (!this.tool) return; const next = added(this.level, this.made_at(spot, drag)), key = JSON.stringify(next.ids.map(id => part(next.level, id))); if (key === this.last && this.preview) return; this.last = key; this.ghost = next; this.try(next.level) }
  put(spot, drag) {
    const tool = this.tool, next = added(this.level, this.made_at(spot, drag)); this.last = null; this.tool = this.ghost = null
    if (!this.change(next.level, next.ids, `add ${tool.name.toLowerCase()}`, 'added')) return; this.pick(this.picked, false); this.say(`Added: ${tool.name}.`)
  }
  /** Joins a ready-made piece on to the end. */
  extend(set) { const next = extended(this.level, set); this.tool = this.ghost = null; if (!this.change(next.level, [], `add ${set.name.toLowerCase()}`, 'added')) return; this.show(next.ids, true); this.say(`Added: ${set.name}.`); this.tell('The finish is now at the end of it.'); $('view').focus({ preventScroll: true }) }
  drop() { this.tool = this.ghost = this.last = null; this.preview = null; this.stage.show(this.level, this.look); this.draw() }

  // Finding things.
  show(ids, whole) { const b = centre(this.level, ids), { stage } = this; if (whole) return stage.fit({ x0: b.x0 - 6, x1: b.x1 + 6, z0: b.z0 - 6, z1: b.z1 + 6 }); const at = stage.onScreen(b.x, stage.level, b.z), { pad } = stage; if (at.behind || at.x < pad.left + 40 || at.x > innerWidth - pad.right - 40 || at.y < pad.top + 30 || at.y > innerHeight - pad.bottom - 30) stage.look({ x: b.x, z: b.z }) }
  fit(now) { const ids = [...this.level.blocks ?? []].map((_, i) => named('blocks', i)).concat(stepsOf(this.level).map((_, i) => named('steps', i))); this.stage.fit(centre(this.level, ids), now) }
  /** Picks the next part along the course, or the one before. */
  along(by) {
    const { level } = this, plan = planOf(level), all = []; for (const r of PARTS) (level[r.key] ?? []).forEach((p, i) => { const id = named(r.key, i); if (row(level, id) === r) { const c = centre(level, [id]); all.push({ id, far: Math.hypot(c.x - plan.route[0].x, c.z - plan.route[0].z) }) } })
    all.sort((a, b) => a.far - b.far); const at = all.findIndex(a => a.id === this.picked[0]), next = all[((at < 0 && by < 0 ? 0 : at) + by + all.length) % all.length]; if (next) { this.pick([next.id]); this.show([next.id]); const c = centre(level, [next.id]); this.cursor = { x: c.x, z: c.z } }
  }

  // Rivals.
  send() {
    if (this.wrong.some(w => w.stop)) return this.say('Fix the problems first, then send the rivals round.', 'bad'); let course; try { course = this.game.load.bytes(new TextEncoder().encode(JSON.stringify(this.level))) } catch { return this.say('The game would not accept this course. Undo the last change.', 'bad') }
    this.halt?.(); this.tale = { text: 'They are off…' }; this.draw(); this.tell('Rivals are racing round your course.')
    const stop = trial(course, r => { this.halt = null; this.tale = told(r); this.marks = this.tale.marks; this.draw(); this.tell(this.tale.text) }, f => { const m = $('d-bar'); if (m) m.value = f }); this.halt = () => { stop(); this.halt = null }
  }

  // Words. `say` is for everyone, and `tell` is only for screen readers.
  say(text, mood = '') { const s = $('d-said'); s.textContent = ''; s.textContent = text; s.className = mood; clearTimeout(this.hush); this.hush = setTimeout(() => { s.textContent = '' }, mood ? 7000 : 3600) }
  tell(text) { $('d-told').textContent = text }
  learn(what) { if (store.taught || this.lesson === undefined) return; if (LESSONS[this.lesson]?.[0] === what) { this.lesson++; this.draw() } if (what === 'done' || this.lesson >= LESSONS.length) { store.taught = true; this.lesson = undefined; this.draw() } }

  // The page.
  build() {
    const big = (id, icon, label, on, more = {}) => el('button', { id, icon, aria: { label }, title: label, on, ...more })
    this.root = el('div', { id: 'desk', hidden: true }, el('div', { id: 'd-pins' }),
      el('header', { id: 'd-top' }, big('d-menu', 'menu', 'Back to the menu', () => this.on.leave()), big('d-undo', 'undo', 'Undo', () => this.undo()), big('d-redo', 'redo', 'Redo', () => this.redo()), el('b', { id: 'd-name' }),
        el('button', { id: 'd-here', icon: 'play', on: () => this.on.test(this.level, this.stage.goal) }, 'Test here'), el('button', { id: 'd-test', icon: 'play', on: () => this.on.test(this.level) }, 'Test')),
      el('section', { id: 'd-side', aria: { label: 'Things to add' } }, el('div', { id: 'd-tabs', aria: { role: 'group', label: 'Kinds of thing' } }), el('div', { id: 'd-body' })), el('section', { id: 'd-pick', hidden: true, aria: { label: 'What is picked' } }),
      el('nav', { id: 'd-view', aria: { label: 'View' } }, big('', 'plus', 'Closer', () => this.stage.look({ far: this.stage.goal.far / 1.4 })), big('', 'minus', 'Further away', () => this.stage.look({ far: this.stage.goal.far * 1.4 })), big('', 'spin', 'Turn the view', () => this.swing(1)), big('', 'tilt', 'Tilt the view', () => this.tip()), big('', 'fit', 'See the whole course', () => this.fit()), el('button', { id: 'd-step', on: () => this.finer() })),
      el('div', { id: 'd-hint', hidden: true }), el('div', { id: 'd-said', aria: { role: 'status' } }), el('div', { id: 'd-told', className: 'd-unseen', aria: { live: 'polite' } }))
    document.body.append(this.root)
    addEventListener('resize', () => this.on_now && this.measure())
  }
  swing(by) { const y = this.stage.goal.yaw / (Math.PI / 2); this.stage.look({ yaw: (Math.round(y) + by) * Math.PI / 2 }) }
  /** Swaps between whole and half metres. */
  finer() { this.step = this.step === 1 ? 0.5 : 1; this.draw(); this.say(this.step === 1 ? 'Things move by whole metres.' : 'Things move by half a metre.') }
  tip() { const t = this.stage.goal.tilt; this.stage.look({ tilt: t > 1.3 ? 0.45 : t > 0.7 ? 1.56 : 0.95 }) }
  /** Shows or hides the whole editor. */
  enter(on) { this.on_now = on; this.root.hidden = !on; this.stage.enter(on); document.body.classList.toggle('making', on); if (on) { this.changed(); this.measure(); if (this.unseen) { this.unseen = false; this.fit(true) } $('view').setAttribute('aria-label', 'Your course from above. Use the arrow keys to move about, Enter to pick, and N for the next thing.'); $('view').setAttribute('role', 'application'); $('view').focus({ preventScroll: true }) } else { this.halt?.(); $('view').removeAttribute('role'); $('view').setAttribute('aria-label', 'The race, seen from behind your racer') } }
  /** Finds how much of the screen the panels leave free. */
  measure() {
    const pad = { left: 0, right: 0, top: $('d-top').getBoundingClientRect().bottom, bottom: 0 }; for (const id of ['d-side', 'd-pick']) { const r = $(id).getBoundingClientRect(); if (!r.width) continue; if (r.width > innerWidth * 0.6) pad.bottom = Math.max(pad.bottom, innerHeight - r.top); else if (r.left < innerWidth / 2) pad.left = r.right; else pad.right = innerWidth - r.left }
    const h = $('d-hint').getBoundingClientRect(); if (h.width) pad.top = h.bottom; this.stage.pad = pad
    const v = $('d-view').getBoundingClientRect(); this.clear = v.height > v.width ? v.left : innerWidth - pad.right
    this.root.style.setProperty('--from', `${pad.left}px`); this.root.style.setProperty('--to', `${this.clear}px`)
  }

  /** Brings every panel up to date. */
  draw() {
    const { level, picked, tool } = this, stop = this.wrong.filter(w => w.stop).length
    $('d-name').textContent = level.name; $('d-step').textContent = this.step === 1 ? '1 m' : '½ m'; $('d-step').setAttribute('aria-label', `Things move by ${this.step === 1 ? 'one metre' : 'half a metre'}. Change it`); $('d-undo').disabled = !this.made.past.length; $('d-redo').disabled = !this.made.next.length
    const tabs = [...TABS, { id: 'course', name: 'Course' }]
    fill($('d-tabs'), ...tabs.map(t => el('button', { data: { tab: t.id }, aria: { pressed: t.id === this.tab }, on: () => { this.tab = t.id; this.draw(); $('d-body').scrollTo(0, 0); [...$('d-tabs').children].find(b => b.getAttribute('aria-pressed') === 'true')?.focus() } }, t.name, t.id === 'course' && this.wrong.length ? el('i', { className: 'd-count', textContent: this.wrong.length, aria: { label: `${this.wrong.length} to look at` } }) : null)))
    $('d-body').className = this.tab === 'course' ? 'd-about' : 'd-cards'; const keep = $('d-body').scrollTop, side = $('d-body').scrollLeft
    if (!$('d-body').contains(document.activeElement) || this.tab !== 'course' || document.activeElement.id !== 'd-title') fill($('d-body'), ...(this.tab === 'course' ? this.about(stop) : this.cards()))
    $('d-body').scrollTop = keep; $('d-body').scrollLeft = side
    $('d-pick').hidden = !picked.length; if (picked.length) this.settings(); this.root.classList.toggle('d-picking', picked.length > 0)
    this.hint(tool); this.measure(); this.pins(); this.outline()
  }
  cards() {
    const all = this.tab === 'sets' ? SETS : PARTS.filter(r => r.tab === this.tab && !r.only)
    this.picture(); const lead = this.tab === 'way' ? [el('p', { className: 'd-lead', textContent: 'Your course already has a start and a finish. Tap one to pick it, then drag it.' })] : []; return lead.concat(all.map(t => { const c = this.pictures.get(t.id); return el('button', { className: 'd-card', data: { part: t.id }, aria: { pressed: this.tool === t, label: `${t.name}. ${t.about}` }, on: () => this.tool === t ? this.drop() : this.arm(t) }, c, el('span', { textContent: t.name }), el('small', { textContent: t.about })) }))
  }
  /** Takes a picture of everything that can be added, in the course's own place and colours. */
  picture() {
    const key = this.look.place + this.look.scheme; if (this.pictures?.key === key) return
    const all = [...SETS, ...PARTS], levels = all.map(t => {
      const base = { sea: t.key === 'props' && t.id !== 'arch' ? 0 : -30, finish: 1, route: [{ x: 900, z: 900 }, { x: 901, z: 900 }], blocks: [] }, list = t.parts ? laid(t, { x: 0, y: 0, z: 0, turn: 0 }) : [[t.key, t.make({ x: 0, y: 0, z: 0 })]], level = { ...base }
      for (const [k, p] of list) if (k !== 'steps') level[k] = [...level[k] ?? [], p]
      const boxes = list.filter(([k]) => k !== 'steps').map(([k, p]) => PARTS.find(r => r.key === k && (!r.is || r.is(p))).shape.box(p)), b = boxes.length ? boxes.reduce((a, c) => ({ x0: Math.min(a.x0, c.x0), x1: Math.max(a.x1, c.x1), y0: Math.min(a.y0, c.y0), y1: Math.max(a.y1, c.y1), z0: Math.min(a.z0, c.z0), z1: Math.max(a.z1, c.z1) })) : { x0: -4, x1: 4, y0: 0, y1: 4, z0: -4, z1: 4 }
      if (t.sits || t.key === 'steps' || t.key === 'curves' || t.id === 'arch') level.blocks = [...level.blocks, { x0: b.x0 - 1.5, x1: b.x1 + 1.5, z0: b.z0 - 1.5, z1: b.z1 + 1.5, y: 0, look: 'Deck' }]
      return { level, box: b }
    })
    const shots = this.stage.pictures(levels, this.look); this.pictures = new Map(all.map((t, i) => [t.id, shots[i]])); this.pictures.key = key; for (const c of shots) c.setAttribute('aria-hidden', 'true')
    marked(this.pictures.get('save'), '1'); marked(this.pictures.get('bend'))
  }
  about(stop) {
    const { level, wrong } = this, many = (label, list, key) => el('div', { className: 'd-ask' }, el('span', { textContent: label }), el('div', { className: 'd-many', aria: { role: 'group', label } }, ...list.map(o => el('button', { aria: { pressed: level[key] === o.id }, on: () => this.change({ ...level, [key]: o.id, ...(key === 'place' && { colours: PLACES.find(p => p.id === o.id).scheme }) }, this.picked, 'change the look', '') }, o.name))))
    const name = el('input', { id: 'd-title', value: level.name, maxLength: 40, autocomplete: 'off' }); name.addEventListener('change', () => { const to = trimmed(name.value) || 'My course'; name.value = to; if (to !== level.name) this.change({ ...this.level, name: to }, this.picked, 'change the name', '') })
    return [
      el('div', { className: 'd-list', id: 'd-wrong' }, el('h3', { textContent: wrong.length ? stop ? 'To fix' : 'Worth a look' : 'No problems found' }), ...wrong.map(w => el('div', { className: w.stop ? 'd-stop' : 'd-note' }, el('button', { className: 'd-go', icon: 'warn', on: () => this.visit(w) }, w.text), w.fix ? el('button', { on: () => this.mend(w) }, w.fix.name) : null))),
      el('div', { className: 'd-ask' }, el('button', { id: 'd-send', className: 'd-main', icon: 'flag', on: () => this.send() }, 'Send rivals round'), this.tale && el('p', { id: 'd-tale', textContent: this.tale.text }), this.halt && el('progress', { id: 'd-bar', max: 1, value: 0, aria: { label: 'How far through the races are' } })),
      el('label', { className: 'd-ask' }, el('span', { textContent: 'Name' }), name),
      el('button', { id: 'd-race', on: () => this.on.test(this.level, undefined, true) }, 'Race them yourself'),
      el('div', { className: 'd-row' }, el('button', { id: 'd-share', on: () => this.on.share(this.level) }, 'Share or save'), el('button', { id: 'd-mine', on: () => this.courses() }, 'My courses')),
      many('Place', PLACES, 'place'), many('Colours', SCHEMES, 'colours'),
    ]
  }
  settings() {
    const { level, picked } = this, one = picked.length === 1 ? row(level, picked[0]) : null, p = one && part(level, picked[0]), b = one?.shape.box(p), base = one ? floorAt(level, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, new Set([p]))?.y ?? this.stage.level : 0, set = (ask, v) => { const at = v => ({ [picked[0]]: ask.set(part(this.level, picked[0]), v) }); this.change(swap(this.level, at(v)), picked, ask.ask.toLowerCase()); this.tell(`${ask.ask}: ${ask.choices ? ask.choices.find(c => c[1] === v)?.[0] : v}`) }
    const act = (name, label, key) => el('button', { data: { act: name }, icon: name, title: `${label} (${key})`, on: () => { this.act(name); $('d-pick').querySelector(`[data-act="${name}"]`)?.focus() } }, label), fixed = picked.every(id => row(level, id)?.only), flat = picked.every(id => ['steps', 'props', 'curves'].includes(split(id)[0]))
    const asks = (one?.asks ?? []).map(a => {
      if (a.act) return el('button', { on: () => this.change(swap(this.level, { [picked[0]]: a.act(p) }), picked, a.ask.toLowerCase()) }, a.ask)
      if (a.choices) { const now = a.get(p), best = a.choices.reduce((x, c) => typeof now === 'number' && Math.abs(c[1] - now) < Math.abs(x[1] - now) - 1e-6 ? c : x); return el('div', { className: 'd-ask' }, el('span', { textContent: a.ask }), el('div', { className: 'd-many', aria: { role: 'group', label: a.ask } }, ...a.choices.map(c => el('button', { aria: { pressed: typeof now === 'number' ? c === best : c[1] === now }, on: () => set(a, c[1]) }, c[0])))) }
      const from = a.from ? base : 0, now = tidy(a.get(p) - from), to = d => set(a, tidy(Math.min(a.max, Math.max(a.min, snap(now + d * a.step, a.step))) + from))
      return el('div', { className: 'd-ask' }, el('span', { textContent: a.ask }), el('div', { className: 'd-count-by', aria: { role: 'group', label: a.ask } }, el('button', { icon: 'minus', aria: { label: `${a.ask}: less` }, disabled: now <= a.min, on: () => to(-1) }), el('output', { textContent: `${now} ${a.unit}` }), el('button', { icon: 'plus', aria: { label: `${a.ask}: more` }, disabled: now >= a.max, on: () => to(1) })))
    })
    if (one?.id === 'save' || one?.id === 'bend') { const [, i] = split(picked[0]), n = level.steps.length, shift = by => { const steps = level.steps.toSpliced(i, 1).toSpliced(i + by, 0, p); this.change({ ...level, steps }, [named('steps', i + by)], 'change the order') }; asks.push(el('div', { className: 'd-row' }, el('button', { disabled: i < 2, on: () => shift(-1) }, 'Earlier'), el('button', { disabled: i > n - 3, on: () => shift(1) }, 'Later'))) }
    const focus = $('d-pick').contains(document.activeElement) ? document.activeElement.getAttribute('aria-label') ?? document.activeElement.textContent : null, near = this.wrong.filter(w => w.id && picked.includes(w.id))
    fill($('d-pick'), el('header', {}, el('h2', { textContent: one ? title(level, picked[0]) : `${picked.length} things` }), el('button', { icon: 'close', className: 'd-plain', aria: { label: 'Done with this' }, on: () => { this.pick([]); $('view').focus({ preventScroll: true }) } })), ...near.flatMap(w => [el('p', { className: 'd-stop', textContent: w.text }), w.fix ? el('button', { data: { act: 'mend' }, on: () => this.mend(w) }, w.fix.name) : null]),
      el('div', { className: 'd-acts' }, ...(flat ? [] : [act('higher', 'Higher', 'Page Up'), act('lower', 'Lower', 'Page Down')]), ...(one?.key === 'steps' ? [] : [act('turn', 'Turn', 'T')]), ...(fixed ? [] : [act('copy', 'Copy', 'C'), act('bin', 'Delete', 'Delete')])), one && !this.short() ? el('p', { className: 'd-say', textContent: one.about }) : null, ...asks)
    if (focus) [...$('d-pick').querySelectorAll('button')].find(b => !b.disabled && (b.getAttribute('aria-label') ?? b.textContent) === focus)?.focus()
  }
  short() { return innerHeight < 500 }
  hint(tool) {
    const h = $('d-hint'), lesson = !store.taught && this.lesson !== undefined ? LESSONS[this.lesson] : null; h.hidden = !tool && !lesson; if (h.hidden) return fill(h, )
    if (tool) fill(h, el('p', { textContent: tool.parts ? 'Tap where it goes, or' : tool.shape.drag ? 'Tap where it goes, or drag out its size.' : 'Tap where it goes.' }), tool.parts ? el('button', { id: 'd-end', className: 'd-main', on: () => this.extend(tool) }, 'Add to the end') : null, el('button', { on: () => this.drop() }, 'Cancel'))
    else fill(h, el('p', {}, el('b', { textContent: `Step ${this.lesson + 1} of ${LESSONS.length}. ` }), lesson[1]), el('button', { id: 'd-skip', on: () => { this.lesson = 3; this.learn('done') } }, this.lesson === 3 ? 'Got it' : 'Skip'))
  }
  visit(w) { if (w.id) this.pick([w.id]); this.stage.look({ x: w.x, z: w.z, far: Math.min(this.stage.goal.far, 42) }); this.tell(w.text) }
  mend(w) { const next = w.fix.make(this.level); if (!next) return this.say(w.fix.sorry ?? 'That needs doing by hand.', 'bad'); if (this.change(next, this.picked, w.fix.name.toLowerCase())) this.say('Fixed. Undo puts it back.', 'good') }

  // Marks that sit over the course, as buttons, so that a finger, a key or a screen reader can use them.
  pins() {
    const { level, picked } = this, out = [], pin = (kind, x, z, o, ...kids) => { const b = el('button', { className: `d-pin d-${kind}`, ...o }, ...kids); this.stuck.push({ b, x, z }); out.push(b); return b }; this.stuck = []
    stepsOf(level).forEach((s, i) => { const id = named('steps', i), on = picked.includes(id); pin(s.kind, s.x, s.z, { data: { id }, aria: { label: title(level, id), pressed: on } }, s.kind === 'save' ? title(level, id).replace('Save point ', '') : s.kind === 'bend' ? '' : title(level, id)) })
    const one = picked.length === 1 ? row(level, picked[0]) : null, p = one && part(level, picked[0])
    if (one) for (const side of one.shape.sides(p)) { const g = grip(one.shape, p, side); pin('grip', g.x, g.z, { data: { side }, tabIndex: -1, aria: { label: side === 'opens' ? 'The pad that opens it' : side === 'bolts' ? 'The pad that holds it shut' : 'Drag to change its size' } }, side === 'opens' ? 'Opens' : side === 'bolts' ? 'Holds shut' : '') }
    if (picked.length && !(one?.key === 'steps') && (picked.length > 1 || one.floor)) { const c = centre(level, picked); pin('move', (c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, { data: { side: 'move' }, tabIndex: -1, icon: 'move', aria: { label: 'Drag to move' } }) }
    // While a step is picked, the line between steps can be pulled to make racers go another way.
    if (one?.key === 'steps') { const { route, finish, owner } = planOf(level), [, k] = split(picked[0]); for (const n of [k - 1, k]) { const legs = route.map((r, i) => i).filter(i => i < finish && owner[i] === n); if (!legs.length) continue; const a = route[legs[legs.length >> 1]], b = route[legs[legs.length >> 1] + 1]; pin('pull', (a.x + b.x) / 2, (a.z + b.z) / 2, { data: { leg: n }, tabIndex: -1, aria: { label: 'Drag to send racers another way' } }) } }
    this.wrong.slice(0, 12).forEach((w, i) => { if (w.x === undefined) return; const open = i === 0 || this.shown === w.text, b = pin('oops', w.x, w.z, { title: w.text, aria: { label: w.text }, on: () => { this.shown = w.text; this.visit(w) } }, draw('warn'), open ? el('span', { textContent: w.text }) : null); b.classList.toggle('d-open', open); b.classList.toggle('d-stop', !!w.stop) })
    this.marks.forEach(m => pin('mark', m.x, m.z, { title: m.text, aria: { label: m.text }, on: () => this.say(m.text) }, el('span', { textContent: m.short })))
    fill($('d-pins'), ...out); this.stick()
  }
  stick() {
    const { stage } = this, { pad } = stage, level = this.preview ?? this.level
    for (const s of this.stuck ?? []) {
      const y = floorAt(level, s.x, s.z)?.y ?? stage.level, at = stage.onScreen(s.x, y, s.z), open = s.b.classList.contains('d-open')
      s.b.hidden = at.behind || at.x < -40 || at.y < -40 || at.x > innerWidth + 40 || at.y > innerHeight + 40; if (s.b.hidden) continue
      // Words MUST stay where they can be read, even if what they are about is near the edge.
      if (open) { s.wide ||= s.b.offsetWidth / 2; s.high ||= s.b.offsetHeight; at.x = clamp(at.x, pad.left + s.wide + 6, this.clear - s.wide - 6); at.y = Math.max(at.y, pad.top + s.high * 1.3 + 6) }
      s.b.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px) translate(-50%,${open ? '-130%' : '-50%'})`
    }
  }
  outline() {
    const { stage } = this, level = this.preview ?? this.level, ids = this.ghost?.ids ?? this.picked, list = []
    for (const id of ids) { const r = row(level, id); if (!r || r.key === 'steps' && !this.ghost) continue; const box = stage.box(level, id); list.push({ box }); if (r.reach && ids.length === 1) list.push({ box: { ...box, ...r.reach(part(level, id)) }, dashed: true, ink: '#ffffff' }) }
    if (!ids.length && this.keyed) { const { x, z } = this.cursor, y = floorAt(level, x, z)?.y ?? stage.level; list.push({ box: { x0: x - 0.5, x1: x + 0.5, z0: z - 0.5, z1: z + 0.5, y0: y, y1: y + 0.1 }, ink: '#5b27e0' }) }
    stage.outline(list)
  }
  frame(dt) { this.pad.frame(dt); if (this.on_now) { this.stage.frame(dt); this.stick() } return true }
  /** Says what is under the cursor. */
  read() { const { x, z } = this.cursor, at = this.stage, id = this.under(x, z); this.outline(); const s = at.onScreen(x, at.level, z), { pad } = at; if (s.behind || s.x < pad.left + 30 || s.x > innerWidth - pad.right - 30 || s.y < pad.top + 30 || s.y > innerHeight - pad.bottom - 30) at.look({ x, z }); this.tell(`${id ? title(this.level, id) : under(this.level, x, z)}, ${where(this.level, x, z)}`) }
  /** The part at a spot, things before floors. */
  under(x, z) { let best = null, size = Infinity; for (const r of PARTS) (this.level[r.key] ?? []).forEach((p, i) => { const id = named(r.key, i); if (row(this.level, id) !== r) return; const b = r.shape.box(p), big = (b.x1 - b.x0) * (b.z1 - b.z0); if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && big < size) { best = id; size = big } }); return best }

  // Other courses.
  courses() {
    const go = (level, id) => { this.open(level, id); this.pick([], false) }
    sheet('My courses', shut => {
      const list = el('div', { className: 'd-list' }), refill = () => fill(list, ...store.list().map(c => el('div', { className: 'd-course' }, el('button', { className: 'd-go', aria: { pressed: c.id === this.id }, on: () => { const l = this.on.read(store.text(c.id)); if (!l) return this.say('That course is damaged, and will not open.', 'bad'); go(l, c.id); shut() } }, c.name, c.id === this.id ? el('small', { textContent: 'open now' }) : null),
        el('button', { icon: 'copy', aria: { label: `Copy ${c.name}` }, on: () => { const l = this.on.read(store.text(c.id)); if (l) { store.save(null, { ...l, name: trimmed(`${l.name} 2`) }); store.chosen(this.id); this.on.saved?.(); refill() } } }), el('button', { icon: 'bin', aria: { label: `Delete ${c.name}` }, on: () => { store.remove(c.id); this.on.saved?.(); if (c.id === this.id) { const next = store.list().map(c => [this.on.read(store.text(c.id)), c.id]).find(([l]) => l); next ? go(...next) : go(example()) } refill() } }))),
        ...store.bin().slice(0, 1).map(c => el('button', { id: 'd-back', icon: 'undo', on: () => { store.restore(c.id); this.on.saved?.(); refill() } }, `Bring back “${c.name}”`)))
      refill(); const name = () => { const n = store.list().length + 1; return n > 1 ? `My course ${n}` : 'My course' }
      return [list, el('h3', { textContent: 'Start a new one' }), el('div', { className: 'd-row' }, el('button', { id: 'd-new', on: () => { go(example(name())); shut() } }, 'From a small example'), el('button', { id: 'd-blank', on: () => { go(empty(name())); shut() } }, 'From nothing'), el('button', { on: () => { shut(); this.on.pickFile() } }, 'From a file')),
        el('h3', { textContent: 'Start from one of ours' }), el('div', { className: 'd-row' }, ...this.game.list.map(c => el('button', { on: async () => { const { level } = await this.game.load.url(c.id + '.json'); go(routed({ ...level, name: trimmed(`My ${level.name}`) })); shut() } }, c.name)))]
    })
  }
}
