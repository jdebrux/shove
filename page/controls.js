// Turns keys, touch and gamepads into one wish: a direction, and buttons pressed since last asked.
const MOVE = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' }
const PRESS = { Space: 'jump', KeyE: 'shove', KeyJ: 'shove', ShiftLeft: 'shove', ShiftRight: 'shove', KeyR: 'back', KeyQ: 'left', KeyF: 'right' }
const dead = v => Math.abs(v) < 0.18 ? 0 : v

export class Controls {
  /** `on.key(code)` hears every other key. `playing()` says whether to take over the keyboard. */
  constructor(canvas, { stick, buttons, playing, key, look }) {
    Object.assign(this, { held: new Set(), press: {}, stick: { x: 0, y: 0, id: null }, drag: null, pad: [], look })
    const $ = this
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (playing() && !(e.target.matches?.('input[type=range]') && e.code.startsWith('Arrow'))) {
        if (MOVE[e.code]) { $.held.add(MOVE[e.code]); e.preventDefault(); return }
        if (PRESS[e.code]) { if (!e.repeat) $.press[PRESS[e.code]] = true; e.preventDefault(); return }
      }
      if (!e.repeat && key(e.code)) e.preventDefault()
    })
    addEventListener('keyup', e => $.held.delete(MOVE[e.code]))
    addEventListener('blur', () => $.held.clear())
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
    for (const [name, b] of Object.entries(buttons)) b.addEventListener('pointerdown', e => { e.preventDefault(); $.press[name] = true })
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
      if (fresh(1) || fresh(2)) this.press.shove = true
      if (fresh(3)) this.press.back = true
      if (fresh(4)) this.press.left = true
      if (fresh(5)) this.press.right = true
      this.pad = down
    }
    const d = Math.max(1, Math.hypot(x, y)), fx = Math.sin(heading), fz = Math.cos(heading)
    return { x: (fx * y - fz * x) / d, z: (fz * y + fx * x) / d }
  }
  /** Hands over the buttons pressed since last time. */
  presses() { const p = this.press; this.press = {}; return p }
}
