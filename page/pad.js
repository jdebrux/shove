// Reads a gamepad, and lets it move from button to button.
const FIRST = 0.35, AGAIN = 0.11
export const dead = v => Math.abs(v ?? 0) < 0.35 ? 0 : v
/** The numbers of the buttons. */
export const A = 0, B = 1, START = 9

let was = [], held = 0, last = ''
/**
 * Reads the pad. The menu and the editor MUST share this, and only one of them may call it in a frame, or a press would count for both.
 * `all` has the buttons pressed since last time. `way` is the arrow key that the stick stands for, each time it is due again.
 */
export function read(dt) {
  const pad = [...(navigator.getGamepads?.() ?? [])].find(Boolean); if (!pad) { was = []; return null }
  const down = pad.buttons.map(b => b.pressed), all = down.map((_, n) => n).filter(n => down[n] && !was[n]), x = dead(pad.axes[0]) || down[15] - down[14] || 0, y = dead(pad.axes[1]) || down[13] - down[12] || 0; was = down
  const to = !x && !y ? '' : Math.abs(x) > Math.abs(y) ? x > 0 ? 'ArrowRight' : 'ArrowLeft' : y > 0 ? 'ArrowDown' : 'ArrowUp'
  held = to && to === last ? held - dt : 0; const due = to && held <= 0; if (due) held = to === last ? AGAIN : FIRST; last = to
  return { pad, down, all, way: due ? to : '' }
}

const box = b => { const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } }
/** Moves to the nearest button in `room` that way. One that is more to the side than ahead comes last. */
export function step(room, way) {
  const now = document.activeElement, from = box(room.contains(now) ? now : room), [dx, dy] = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[way]; let best = null, least = Infinity
  for (const b of room.querySelectorAll('button:not(:disabled), input, summary')) { if (b === now || !b.checkVisibility() || b.closest('#d-pins')) continue; const p = box(b), on = (p.x - from.x) * dx + (p.y - from.y) * dy, off = Math.abs((p.x - from.x) * dy) + Math.abs((p.y - from.y) * dx); const far = on + off * 2.5 + (on < off ? 1e4 : 0); if (on > 4 && far < least) { least = far; best = b } }
  best?.focus(); best?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
