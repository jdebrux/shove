// Lets a gamepad do what the keys do. On the course it moves things, and in the panels it moves from button to button.
const dead = v => Math.abs(v ?? 0) < 0.35 ? 0 : v, FIRST = 0.35, AGAIN = 0.11
const HELP = 'A picks or puts down. Y goes to the buttons and back. Hold X and move to change size. Start tests.'
/** What each button presses: A, B, LB, RB, LT, RT. The rest are below. */
const KEYS = { 0: 'Enter', 1: 'Escape', 4: 'KeyB', 5: 'KeyN', 6: 'Minus', 7: 'Equal' }, SIZE = 2, PANEL = 3, UNDO = 8, START = 9
const view = () => document.getElementById('view'), box = b => { const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } }

export class Pad {
  constructor(desk, hands) { Object.assign(this, { desk, hands, was: [], held: 0, way: '', known: false }) }
  /** Reads the pad once. Returns the buttons pressed since last time. */
  read() { const pad = [...(navigator.getGamepads?.() ?? [])].find(Boolean); if (!pad) { this.was = []; return null } const down = pad.buttons.map(b => b.pressed), fresh = n => down[n] && !this.was[n], all = down.map((_, n) => n).filter(fresh); this.was = down; return { pad, down, all } }
  /** Whether Start was pressed, for coming back from a test. */
  back() { return !!this.read()?.all.includes(START) }

  frame(dt) {
    const got = this.read(); if (!got) return; const { pad, down, all } = got, { desk } = this, x = dead(pad.axes[0]) || down[15] - down[14] || 0, y = dead(pad.axes[1]) || down[13] - down[12] || 0
    if (!this.known && (all.length || x || y)) { this.known = true; desk.say(HELP, 'long') }
    const spin = dead(pad.axes[2]), tilt = dead(pad.axes[3]); if (spin || tilt) desk.stage.look({ yaw: desk.stage.goal.yaw - spin * dt * 2, tilt: desk.stage.goal.tilt - tilt * dt }, true)
    const way = !x && !y ? '' : Math.abs(x) > Math.abs(y) ? x > 0 ? 'ArrowRight' : 'ArrowLeft' : y > 0 ? 'ArrowDown' : 'ArrowUp'
    this.held = way && way === this.way ? this.held - dt : 0; if (way && this.held <= 0) { this.held = way === this.way ? AGAIN : FIRST; this.go(way, down[SIZE]) } this.way = way
    for (const n of all) this.press(n)
  }
  /** The panel or box that has the focus, or null while the course has it. */
  get inside() { const open = document.querySelector('dialog[open]'); return open ?? (this.desk.root.contains(document.activeElement) ? this.desk.root : null) }
  key(code, shiftKey = false) { return this.hands.key({ code, shiftKey, target: view() }) }
  go(way, big) { const room = this.inside; room ? this.step(room, way) : this.key(way, big) }
  press(n) {
    const { desk, inside } = this, open = document.querySelector('dialog[open]')
    if (n === START && !open) return desk.on.test(desk.level); if (n === UNDO && !open) return desk.undo()
    if (inside && n === 0) return document.activeElement.click(); if (open && (n === 1 || n === PANEL)) return open.close()
    if (n === PANEL || inside && n === 1) return inside ? view().focus({ preventScroll: true }) : desk.root.querySelector(desk.picked.length ? '#d-pick [data-act], #d-pick button' : '#d-tabs [aria-pressed=true]')?.focus()
    if (KEYS[n]) this.key(KEYS[n])
  }
  /** Moves to the nearest button that way. One that is more to the side than ahead comes last. */
  step(room, way) {
    const now = document.activeElement, from = box(room.contains(now) ? now : room), [dx, dy] = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[way]; let best = null, least = Infinity
    for (const b of room.querySelectorAll('button:not(:disabled), input')) { if (b === now || !b.checkVisibility() || b.closest('#d-pins')) continue; const p = box(b), on = (p.x - from.x) * dx + (p.y - from.y) * dy, off = Math.abs((p.x - from.x) * dy) + Math.abs((p.y - from.y) * dx); const far = on + off * 2.5 + (on < off ? 1e4 : 0); if (on > 4 && far < least) { least = far; best = b } }
    best?.focus(); best?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}
