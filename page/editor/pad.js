// Lets a gamepad do what the keys do. On the course it moves things, and in the panels it moves from button to button.
import { A, B, START, dead, read, step } from '../pad.js'

const HELP = 'A picks or puts down. Y goes to the buttons and back. Hold X and move to change size. Start tests.'
/** What each button presses: A, B, LB, RB, LT, RT. The rest are below. */
const KEYS = { 0: 'Enter', 1: 'Escape', 4: 'KeyB', 5: 'KeyN', 6: 'Minus', 7: 'Equal' }, SIZE = 2, PANEL = 3, UNDO = 8
const view = () => document.getElementById('view')

export class Pad {
  constructor(desk, hands) { Object.assign(this, { desk, hands, known: false }) }
  frame(dt) {
    const got = read(dt); if (!got) return; const { pad, down, all, way } = got, { desk } = this
    if (!this.known && (all.length || way)) { this.known = true; desk.say(HELP, 'long') }
    const spin = dead(pad.axes[2]), tilt = dead(pad.axes[3]); if (spin || tilt) desk.stage.look({ yaw: desk.stage.goal.yaw - spin * dt * 2, tilt: desk.stage.goal.tilt - tilt * dt }, true)
    if (way) this.go(way, down[SIZE])
    for (const n of all) this.press(n)
  }
  /** The panel or box that has the focus, or null while the course has it. */
  get inside() { const open = document.querySelector('dialog[open]'); return open ?? (this.desk.root.contains(document.activeElement) ? this.desk.root : null) }
  key(code, shiftKey = false) { return this.hands.key({ code, shiftKey, target: view() }) }
  go(way, big) { const room = this.inside; room ? step(room, way) : this.key(way, big) }
  press(n) {
    const { desk, inside } = this, open = document.querySelector('dialog[open]')
    if (n === START && !open) return desk.on.test(desk.level); if (n === UNDO && !open) return desk.undo()
    if (inside && n === A) return document.activeElement.click(); if (open && (n === B || n === PANEL)) return open.close()
    if (n === PANEL || inside && n === B) return inside ? view().focus({ preventScroll: true }) : desk.root.querySelector(desk.picked.length ? '#d-pick [data-act], #d-pick button' : '#d-tabs [aria-pressed=true]')?.focus()
    if (KEYS[n]) this.key(KEYS[n])
  }
}
