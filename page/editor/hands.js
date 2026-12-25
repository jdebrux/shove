// Turns mouse, trackpad, touch and keys into changes to a course.
import { centre, moved, named, part, planOf, row, swap } from './made.js'
import { grip, snap, tidy } from './shapes.js'

const FAR = 6, TURN = Math.PI / 2

export class Hands {
  constructor(desk, canvas) {
    Object.assign(this, { desk, down: new Map(), drag: null, wheel: { kind: '', at: 0 } }); const on = f => e => { if (desk.on_now) f(e) }
    canvas.addEventListener('pointerdown', on(e => { canvas.setPointerCapture(e.pointerId); this.start(e) })); canvas.addEventListener('contextmenu', on(e => e.preventDefault()))
    canvas.addEventListener('pointermove', on(e => this.move(e))); for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, on(e => this.end(e, n === 'pointerup')))
    canvas.addEventListener('wheel', on(e => { e.preventDefault(); this.roll(e) }), { passive: false })
    const pins = document.getElementById('d-pins') ?? desk.root.querySelector('#d-pins')
    // A pin that is being dragged is drawn again as it moves, so the canvas follows the finger instead.
    pins.addEventListener('pointerdown', on(e => { const b = e.target.closest('button'); if (!b || b.matches('.d-oops, .d-mark')) return; e.preventDefault(); canvas.setPointerCapture(e.pointerId); this.start(e, b.dataset) }))
    pins.addEventListener('click', on(e => { const id = e.target.closest('button')?.dataset.id; if (id && e.detail === 0) desk.pick([id]) })); pins.addEventListener('wheel', on(e => { e.preventDefault(); this.roll(e) }), { passive: false })
    addEventListener('keydown', e => { if (desk.on_now && this.key(e)) { e.preventDefault(); e.stopImmediatePropagation() } else if (desk.on_now) e.stopImmediatePropagation() }, true)
  }

  start(e, pin) {
    const { desk } = this, { stage } = desk; desk.keyed = false; this.down.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (this.down.size === 2) { this.cancel(); const [a, b] = this.down.values(); this.pinch = { far: Math.hypot(a.x - b.x, a.y - b.y), turn: Math.atan2(b.y - a.y, b.x - a.x), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, goal: { ...stage.goal } }; return }
    if (this.down.size > 2) return
    // A finger that slides the view often starts on a pin, so there a pin has to be picked before it can be dragged.
    const idle = pin?.id && e.pointerType === 'touch' && !desk.picked.includes(pin.id) ? pin.id : null; if (idle || desk.tool) pin = null
    const hit = idle && !desk.tool ? { id: idle } : pin ? null : stage.hit(e.clientX, e.clientY, desk.level), d = this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, hit, kind: 'pan', add: e.shiftKey, at: stage.spot(e.clientX, e.clientY) }
    if (e.button === 2 || e.button === 0 && e.altKey) d.kind = 'spin'
    else if (e.button === 1) d.kind = 'pan'
    else if (pin) { d.pin = pin; d.kind = pin.id ? 'step' : pin.leg !== undefined ? 'pull' : pin.side === 'move' ? 'carry' : 'size'; if (pin.id && !desk.picked.includes(pin.id)) { desk.pick([pin.id]) } d.level = desk.level }
    else if (desk.tool) d.kind = desk.tool.shape?.drag ? 'draw' : 'place'
    else if (!idle && hit.id && desk.picked.includes(hit.id) && !(row(desk.level, hit.id).floor && !row(desk.level, hit.id).sits)) d.kind = 'carry'
    if (d.kind === 'carry') { const b = centre(desk.level, desk.picked), y = pin ? null : stage.box(desk.level, hit.id).y0; d.high = y ?? stage.level; d.at = stage.spot(e.clientX, e.clientY, d.high); d.from = b }
    d.look = { ...stage.goal }
  }
  move(e) {
    const { desk } = this, { stage } = desk, p = this.down.get(e.pointerId); if (p) { p.x = e.clientX; p.y = e.clientY }
    if (this.pinch && this.down.size === 2) {
      const [a, b] = this.down.values(), z = this.pinch, far = Math.hypot(a.x - b.x, a.y - b.y), turn = Math.atan2(b.y - a.y, b.x - a.x), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; let by = turn - z.turn; by = Math.atan2(Math.sin(by), Math.cos(by))
      // A small twist while zooming is an accident.
      stage.look({ far: z.goal.far * z.far / Math.max(20, far), yaw: z.goal.yaw + (Math.abs(by) > 0.25 ? by - Math.sign(by) * 0.25 : 0) }, true); this.pan(z.goal, z.x, z.y, x, y); return
    }
    const d = this.drag; if (!d) { if (desk.tool && e.pointerType === 'mouse') desk.hover(stage.spot(e.clientX, e.clientY)); return } if (d.id !== e.pointerId) return
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < FAR) return; d.moved = true
    if (d.kind === 'pan') return this.pan(d.look, d.x, d.y, e.clientX, e.clientY)
    if (d.kind === 'spin') return stage.look({ yaw: d.look.yaw - (e.clientX - d.x) * 0.006, tilt: d.look.tilt + (e.clientY - d.y) * 0.005 }, true)
    const spot = stage.spot(e.clientX, e.clientY, d.high ?? stage.level), { step, level } = desk, id = desk.picked[0]
    if (d.kind === 'place') return desk.hover(spot); if (d.kind === 'draw') return desk.hover(spot, d.at)
    const dx = snap(spot.x - d.at.x, step), dz = snap(spot.z - d.at.z, step), key = `${dx},${dz}`; if (d.last === key) return; d.last = key; const r = row(level, id)
    if (d.kind === 'carry') d.next = dx || dz ? moved(level, desk.picked, dx, dz) : level
    if (d.kind === 'step') { const s = part(level, id); d.next = swap(level, { [id]: { ...s, x: snap(s.x + dx, step), z: snap(s.z + dz, step) } }) }
    if (d.kind === 'size') { const p = part(level, id), g = grip(r.shape, p, d.pin.side); d.next = swap(level, { [id]: r.shape.size(p, d.pin.side, { x: snap(g.x + dx, step), z: snap(g.z + dz, step) }, 1) }) }
    if (d.kind === 'pull') { const n = +d.pin.leg, steps = level.steps.toSpliced(n + 1, 0, { kind: 'bend', x: snap(spot.x, step), z: snap(spot.z, step) }); d.next = { ...level, steps }; d.picked = [named('steps', n + 1)] }
    desk.try(d.next); desk.stage.route({ ...d.next, ...(d.kind === 'pull' || d.kind === 'step' ? this.quick(d.next) : {}) })
  }
  /** The way round while a step is being dragged. */
  quick(level) { const now = performance.now(); if (this.soon && now - this.soon.at < 90) return this.soon.way; const p = planOf(level); this.soon = { at: now, way: { route: p.route, finish: p.finish } }; return this.soon.way }
  end(e, good) {
    this.down.delete(e.pointerId); if (this.pinch) { if (!this.down.size) this.pinch = null; return }
    const d = this.drag, { desk } = this; if (!d || d.id !== e.pointerId) return; this.drag = null; if (!good) return desk.tool ? null : desk.try(null)
    const spot = desk.stage.spot(e.clientX, e.clientY)
    if (d.kind === 'draw' || d.kind === 'place') return desk.put(spot, d.moved && d.kind === 'draw' ? d.at : undefined)
    if (d.next) { const what = d.kind === 'size' ? 'resize' : d.kind === 'pull' ? 'change the way round' : 'move'; if (d.next !== desk.level) desk.change(d.next, d.picked ?? desk.picked, what); else desk.try(null); return }
    if (d.moved || d.pin || d.kind === 'spin') return
    if (d.add && d.hit.id) return desk.pick(desk.picked.includes(d.hit.id) ? desk.picked.filter(i => i !== d.hit.id) : [...desk.picked, d.hit.id])
    desk.cursor = { x: snap(spot.x, desk.step), z: snap(spot.z, desk.step) }; desk.pick(d.hit.id ? [d.hit.id] : [])
  }
  /** Drops whatever was being dragged, as if it had never been touched. */
  cancel() { this.drag = null; if (!this.desk.tool) this.desk.try(null) }
  /** Slides the course so that what was under one spot on the screen is under another. */
  pan(from, x0, y0, x1, y1) {
    const { stage } = this.desk, { eye } = stage, was = { ...eye }; Object.assign(eye, from, { far: eye.far, yaw: eye.yaw, tilt: eye.tilt }); stage.aim(); const a = stage.spot(x0, y0, eye.y), b = stage.spot(x1, y1, eye.y); Object.assign(eye, was)
    if (Math.hypot(a.x - b.x, a.z - b.z) < 600) stage.look({ x: from.x + a.x - b.x, z: from.z + a.z - b.z }, true)
  }
  /** A mouse wheel zooms. Two fingers on a trackpad slide the course, and a pinch zooms it. */
  roll(e) {
    const { stage } = this.desk, { goal } = stage, w = this.wheel, now = performance.now(); if (now - w.at > 250) w.kind = e.ctrlKey ? 'pinch' : e.deltaMode || !e.deltaX && Math.abs(e.deltaY) >= 80 ? 'wheel' : 'slide'; w.at = now
    if (w.kind === 'slide') { const k = goal.far * 0.0012, c = Math.cos(goal.yaw), s = Math.sin(goal.yaw); return stage.look({ x: goal.x + (e.deltaX * c + e.deltaY * s) * k, z: goal.z + (e.deltaY * c - e.deltaX * s) * k }, true) }
    const by = Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * (w.kind === 'pinch' ? 0.012 : 0.004)), at = stage.spot(e.clientX, e.clientY); stage.look({ far: goal.far * by })
    if (Math.hypot(at.x - goal.x, at.z - goal.z) < goal.far * 2) stage.look({ x: goal.x + (at.x - goal.x) * (1 - by), z: goal.z + (at.z - goal.z) * (1 - by) })
  }

  /** Every key the editor uses. Returns true if it did something. */
  key(e) {
    const { desk } = this, { code, shiftKey: big } = e, typing = e.target.matches?.('input, textarea'), control = e.metaKey || e.ctrlKey, grid = e.target.id === 'view' || e.target === document.body
    if (document.querySelector('dialog[open]') || typing) return false
    if (control && code === 'KeyZ') { big ? desk.redo() : desk.undo(); return true } if (control && code === 'KeyY') { desk.redo(); return true } if (control && code === 'KeyD') { desk.act('copy'); return true } if (control || e.altKey) return false
    if (code === 'Escape') { if (desk.tool) desk.drop(); else if (desk.picked.length) { desk.pick([]); document.getElementById('view').focus() } else desk.on.leave(); return true }
    const act = { Delete: 'bin', Backspace: 'bin', KeyT: 'turn', KeyC: 'copy', PageUp: 'higher', PageDown: 'lower' }[code]; if (act && desk.picked.length) { desk.act(act); return true }
    if (code === 'KeyN' || code === 'KeyB') { desk.keyed = true; desk.along(code === 'KeyN' ? 1 : -1); return true }
    if (code === 'KeyP') { desk.on.test(desk.level, big ? desk.stage.goal : undefined); return true } if (code === 'KeyG') { desk.finer(); return true }
    if (code === 'Equal' || code === 'NumpadAdd') { desk.stage.look({ far: desk.stage.goal.far / 1.3 }); return true } if (code === 'Minus' || code === 'NumpadSubtract') { desk.stage.look({ far: desk.stage.goal.far * 1.3 }); return true }
    if (code === 'KeyO') { desk.swing(1); return true } if (code === 'KeyV') { desk.tip(); return true } if (code === 'KeyF') { desk.fit(); return true }
    if (!grid) return false
    const way = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[code]
    if (way) {
      desk.keyed = true; const q = Math.round(desk.stage.goal.yaw / TURN), c = Math.round(Math.cos(q * TURN)), s = Math.round(Math.sin(q * TURN)), dx = way[0] * c + way[1] * s, dz = way[1] * c - way[0] * s
      if (desk.picked.length) big ? desk.grow(dx * desk.step, dz * desk.step) : desk.nudge(dx * desk.step, dz * desk.step)
      else { const by = desk.step * (big ? 5 : 1); desk.cursor = { x: tidy(desk.cursor.x + dx * by), z: tidy(desk.cursor.z + dz * by) }; if (desk.tool) desk.hover(desk.cursor); desk.read() }
      return true
    }
    if (code === 'Enter' || code === 'Space') { if (e.repeat) return true; desk.keyed = true; if (desk.tool) desk.put(desk.cursor); else { const id = desk.under(desk.cursor.x, desk.cursor.z); desk.pick(id && !desk.picked.includes(id) ? [id] : []) } return true }
    return false
  }
}
