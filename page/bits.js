// Small pieces of page. Text always goes in as text, never as HTML, because names come from strangers.
const ICONS = {
  menu: 'M4 6h16M4 12h16M4 18h16', undo: 'M9 6 4 11l5 5M4 11h10a5 5 0 0 1 0 10h-2', redo: 'M15 6l5 5-5 5M20 11H10a5 5 0 0 0 0 10h2', turn: 'M5 13a7 7 0 1 0 2-6M7 3v5h5', higher: 'M12 20V5M5 12l7-7 7 7', lower: 'M12 4v15M5 12l7 7 7-7',
  copy: 'M9 9h11v11H9zM15 9V4H4v11h5', bin: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', close: 'M6 6l12 12M18 6 6 18', play: 'M7 4l13 8-13 8z', tilt: 'M3 17l9-4 9 4-9 4zM12 10V3M9 6l3-3 3 3', spin: 'M4 12a8 4 0 1 0 5-3.7M9 4v5H4', fit: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', move: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3', warn: 'M12 4 2.5 20h19zM12 10v5M12 17.5v.5', flag: 'M6 21V4h12l-3 4 3 4H6', wide: 'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4',
}
/** Makes an element. Properties go on it, `data` and `aria` go in its attributes, and `on` is what a click does. */
export function el(tag, { data, aria, on, icon, ...rest } = {}, ...kids) {
  const e = Object.assign(document.createElement(tag), rest)
  for (const k in data) e.dataset[k] = data[k]; for (const k in aria) e.setAttribute(k === 'role' ? k : 'aria-' + k, aria[k])
  if (on) e.addEventListener('click', on); if (tag === 'button') e.type = 'button'
  if (icon) e.append(draw(icon)); e.append(...real(kids)); return e
}
/** The page writes `null` out as a word, so anything left out MUST go first. */
const real = kids => kids.filter(k => k !== null && k !== undefined && k !== false)
/** Swaps everything inside an element. */
export const fill = (e, ...kids) => e.replaceChildren(...real(kids))
export function draw(name) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'ico'); p.setAttribute('d', ICONS[name]); s.append(p); return s }
/** A screen of the menu, with its title and its way back. A mode makes its own, and lists them as `screens`. */
export const screen = (id, title, ...kids) => el('section', { className: 'screen', hidden: true, data: { at: id } }, el('header', {}, el('button', { className: 'back', aria: { label: 'Back' } }), el('h1', { textContent: title })), ...kids)
/** A picture, some words, and what pressing them does. `picture` is an address, or nothing for one that is still to be taken. */
export const card = (name, about, picture, more = {}) => el('button', { className: 'card', ...more }, picture ? el('img', { src: picture, alt: '', loading: 'lazy' }) : el('canvas', { width: 1, height: 1 }), el('b', { textContent: name }), ...[about].flat().map(t => el('span', { textContent: t })))
/** A box over everything, which Esc closes. `kids` is given a way to close it. */
export function sheet(title, kids, onClose) {
  // One at a time, or closing the top one would show a stale one.
  document.querySelectorAll('dialog[open]').forEach(o => o.close())
  const d = el('dialog', { className: 'd-sheet' }), shut = () => d.close(); d.append(el('header', {}, el('h2', { textContent: title }), el('button', { className: 'd-plain', icon: 'close', aria: { label: 'Close' }, on: shut })), ...real(kids(shut)))
  d.addEventListener('close', () => { d.remove(); onClose?.() }); document.body.append(d); d.showModal(); d.querySelector('.d-main')?.focus(); return d
}
