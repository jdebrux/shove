// Turns keys, touch and gamepads into one wish: a direction, and buttons pressed since last asked.
const MOVE = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' }
const PRESS = { Space: 'jump', KeyE: 'shove', KeyJ: 'shove', KeyR: 'back', KeyQ: 'left', KeyF: 'right' }
/** Buttons that do something for as long as they are held. */
const HOLD = { ShiftLeft: 'slide', ShiftRight: 'slide', KeyC: 'slide', Space: 'leap' }
const dead = v => Math.abs(v) < 0.18 ? 0 : v

export class Controls {
  /** `key(code)` hears every other key. `playing()` says whether to take over the keyboard. */
  constructor(canvas, { stick, buttons, playing, key, look }) {
    Object.assign(this, { held: new Set(), press: {}, stick: { x: 0, y: 0, id: null }, drag: null, pad: [], look, down: new Set(), tapped: new Set() })
    const $ = this
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (playing() && !(e.target.matches?.('input[type=range]') && e.code.startsWith('Arrow'))) {
        if (MOVE[e.code]) { $.held.add(MOVE[e.code]); e.preventDefault(); return }
        if (HOLD[e.code]) { $.down.add(e.code); $.tapped.add(HOLD[e.code]); e.preventDefault() }
        if (PRESS[e.code]) { if (!e.repeat) $.press[PRESS[e.code]] = true; e.preventDefault(); return }
      }
      if (!e.repeat && key(e.code)) e.preventDefault()
    })
    addEventListener('keyup', e => { $.held.delete(MOVE[e.code]); $.down.delete(e.code) })
    addEventListener('blur', () => { $.held.clear(); $.down.clear() })
    canvas.addEventListener('pointerdown', e => {
      if (!playing()) return
      canvas.setPointerCapture(e.pointerId)
      if (e.pointerType !== 'mouse' && e.clientX < innerWidth / 2 && $.stick.id === null) {
        Object.assign($.stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY }); stick.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; stick.firstElementChild.style.transform = ''
      } else $.drag = { id: e.pointerId, x: e.clientX, moved: 0 }
    })
    canvas.addEventListener('pointermove', e => {
      if (e.pointerId === $.stick.id) {
        const x = (e.clientX - $.stick.ox) / 50, y = (e.clientY - $.stick.oy) / 50, d = Math.max(1, Math.hypot(x, y))
        $.stick.x = x / d; $.stick.y = -y / d; stick.firstElementChild.style.transform = `translate(${$.stick.x * 34}px,${-$.stick.y * 34}px)`
      } else if (e.pointerId === $.drag?.id) { const d = e.clientX - $.drag.x; $.drag.moved += Math.abs(d); $.drag.x = e.clientX; look(-d * 0.005) }
    })
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => {
      if (e.pointerId === $.stick.id) { Object.assign($.stick, { id: null, x: 0, y: 0 }); stick.style.display = 'none' }
      else if (e.pointerId === $.drag?.id) { if ($.drag.moved < 6 && e.pointerType === 'mouse' && n === 'pointerup') $.press.shove = true; $.drag = null }
    })
    for (const [name, b] of Object.entries(buttons)) {
      const hold = name === 'jump' ? 'leap' : name === 'slide' ? 'slide' : null
      b.addEventListener('pointerdown', e => { e.preventDefault(); if (name !== 'slide') $.press[name] = true; if (hold) { $.down.add(b.id); $.tapped.add(hold); b.setPointerCapture(e.pointerId) } })
      if (hold) for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => $.down.delete(b.id))
    }
  }

  /** The direction to run, turned to match where the camera looks. Up to 1 long. */
  direction(heading) {
    const { held, stick } = this
    let x = held.has('right') - held.has('left') + stick.x, y = held.has('up') - held.has('down') + stick.y
    const pad = [...(navigator.getGamepads?.() || [])].find(Boolean)
    if (pad) {
      x += dead(pad.axes[0]); y -= dead(pad.axes[1]); this.look(-dead(pad.axes[2] || 0) * 0.04)
      const down = pad.buttons.map(b => b.pressed), fresh = n => down[n] && !this.pad[n]
      if (fresh(0)) this.press.jump = true
      if (fresh(2)) this.press.shove = true
      if (fresh(1) || fresh(6)) this.tapped.add('slide')
      if (fresh(0)) this.tapped.add('leap')
      if (fresh(3)) this.press.back = true
      if (fresh(4)) this.press.left = true
      if (fresh(5)) this.press.right = true
      this.pad = down
    }
    const d = Math.max(1, Math.hypot(x, y)), fx = Math.sin(heading), fz = Math.cos(heading)
    return { x: (fx * y - fz * x) / d, z: (fz * y + fx * x) / d }
  }
  /** Hands over the buttons pressed since last time, and what is held now. A tap between two ticks MUST still count. */
  presses() {
    const p = this.press, keys = [...this.down].map(k => HOLD[k] ?? (k === 't-jump' ? 'leap' : 'slide')), down = this.pad
    const is = (what, ...pad) => this.tapped.has(what) || keys.includes(what) || pad.some(n => down[n])
    p.slide = is('slide', 1, 6); p.short = !is('leap', 0)
    this.press = {}; this.tapped.clear(); return p
  }
}
