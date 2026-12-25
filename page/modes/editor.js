// Making courses: the editor, trying a course out, and opening one that somebody sent.
import { $, RACERS, game, plural, seed } from '../game.js'
import { card, el, screen, sheet } from '../bits.js'
import { Desk } from '../editor/desk.js'
import { from, routed, stepsOf } from '../editor/made.js'
import { example } from '../editor/sets.js'
import { MOST_LINK, bytesOf, openFile, pack, save, unpack, vet } from '../editor/share.js'
import { store } from '../editor/store.js'

/** What is on the screen: `off` for the menu, `edit`, `test` for trying out a course that is being made, or `visit` for one from a link. */
let state = 'off', desk = null, test = null, guest = null, count = 0, opening = 0
/** A level from anywhere, checked, or null if it cannot be used. */
const read = text => { try { return vet(new TextEncoder().encode(text ?? '')) } catch { return null } }
/** The course a level makes, or null if the rules refuse it. */
const accepted = level => { try { return game.load.bytes(bytesOf(level)) } catch { return null } }
/** The editor's first screen: a new course, the one that was open last, or one from a file. */
const list = el('div', { className: 'cards few', id: 'make-cards' }), make = screen('make', 'Make a course', list)

function edit(given, id = null) {
  if (!desk) { desk = new Desk(game, { leave: quit, test: attempt, share, read, saved: mine, pickFile }); desk.stage.bare = blank(); desk.lesson = store.taught ? undefined : 0 }
  if (given) desk.open(given, id)
  state = 'edit'; game.tell(''); $('menu').hidden = $('end').hidden = true; desk.enter(true); if (desk.tested) { desk.tested = false; desk.learn('tested') }
}
/** Every list the rules know, all empty. */
function blank() { const { level } = game.load.bytes(bytesOf(example())), out = {}; for (const k in level) if (Array.isArray(level[k]) && k !== 'route') out[k] = []; return out }
/** Back to the menu. */
function quit() { state = 'off'; desk.enter(false); game.restyle({}); game.leave() }

/** Drops the player into a course, at the start or at a spot. */
function attempt(level, spot, rivals = false) {
  const stop = desk.wrong.find(w => w.stop); if (stop) { desk.visit(stop); return desk.say(stop.text, 'bad') }
  const course = accepted(spot ? from(level, spot) : level); if (!course) return desk.say('The game would not accept this course. Undo the last change.', 'bad')
  test = { course, rivals }; state = 'test'; desk.enter(false); desk.tested = true; game.enter(course, `test-${++count}`); run()
}
function run() { const all = test.rivals ? RACERS : 1, r = game.course.start({ seed: seed(), people: 1, total: all, gear: game.pick.gear }); if (!test.rivals) while (r.countdown > 0) r.step(); game.show(r); game.sound.wake() }

/** Opens a course that was saved. One that cannot be read is left alone, and a new one started. */
function resume(c) { const level = read(store.text(c.id)); level ? edit(level, c.id) : edit(example(fresh())) }
/** Fills in the player's own courses, both to race and to carry on with. */
function mine() {
  const all = store.list().slice(0, 12), open = all.find(c => c.id === store.open()) ?? all[0], key = c => `my-${c.id}-${c.rev}`
  const own = (c, about, more) => { const b = card(c.name, about, null, more), canvas = b.querySelector('canvas'); canvas.shoot = () => { const level = read(store.text(c.id)), course = level && accepted(level); if (course) game.photo(canvas, course, key(c)) }; return b }
  $('own').lastElementChild.replaceChildren(...all.map(c => own(c, 'Made by you', { data: { course: key(c), mine: c.id }, on: () => race(c, key(c)) })))
  list.replaceChildren(
    el('button', { id: 'make-new', className: 'card ink', on: () => edit(example(fresh())) }, el('img', { src: 'art/walrus.svg', alt: '' }), el('b', { textContent: 'New course' }), el('span', { textContent: 'Start with a pier and a finish line' })),
    ...(open ? [own(open, 'Carry on where you left off', { id: 'make-on', on: () => resume(open) })] : []),
    el('button', { id: 'make-open', className: 'card pop', on: pickFile }, el('img', { src: 'art/pufferfish.svg', alt: '' }), el('b', { textContent: 'Open a file' }), el('span', { textContent: 'A course a friend sent you' })))
}
function fresh() { const n = store.list().length + 1; return n > 1 ? `My course ${n}` : 'My course' }
function race(c, id) {
  const level = read(store.text(c.id)), course = level && accepted(level); if (course) { game.enter(course, id, game.wear(level)); game.menu(); return game.go('ready') }
  sheet('It is not finished yet', shut => [el('p', { textContent: 'Something on this course has to be fixed before anyone can race it.' }), el('button', { className: 'd-main', on: () => { shut(); game.use('make'); resume(c) } }, 'Fix it')])
}

async function share(level) {
  const code = await pack(level), url = `${location.origin}${location.pathname}#level=${code}`, big = code.length > MOST_LINK, box = el('input', { id: 'd-link', readOnly: true, value: big ? '' : url, aria: { label: 'The link' } }), said = el('p', { aria: { role: 'status' } })
  desk.learn('done')
  sheet(`Share “${level.name}”`, () => [
    ...(big ? [el('p', { id: 'd-toobig', textContent: 'This course is too big for a link. Save it as a file and send that instead.' })] : [el('p', { textContent: 'Anyone who opens this link can play your course, and make their own version of it.' }), box, el('button', { id: 'd-copy', className: 'd-main', on: async () => { box.select(); try { await navigator.clipboard.writeText(url); said.textContent = 'Copied. Paste it into a message.' } catch { said.textContent = 'Now copy it from the box above.' } } }, 'Copy the link')]), said,
    el('div', { className: 'd-row' }, el('button', { id: 'd-file', on: () => { save(level); said.textContent = 'Saved as a file.' } }, 'Save as a file'), el('button', { id: 'd-open', on: pickFile }, 'Open a file')),
    ...(desk.wrong.some(w => w.stop) ? [el('p', { textContent: 'It still has something to fix, so nobody can play it yet.' })] : []),
  ])
}
async function pickFile() { try { const level = await openFile(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); welcome(level) } catch (e) { sorry(e) } }
const sorry = e => sheet('That did not work', shut => [el('p', { id: 'd-sorry', textContent: e.message }), el('button', { className: 'd-main', on: shut }, 'All right')])

/** Shows a course that came from somebody else. Nothing is saved until they ask. */
function welcome(level) {
  if (state === 'edit') desk.enter(false); state = 'off'; const course = accepted(level); guest = { level, course }; if (course) game.enter(course, `guest-${++count}`); game.leave(); offer()
}
function offer() {
  const { level, course } = guest, { route, finish } = level; let long = 0; for (let i = 1; i <= finish; i++) long += Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z); let done = false
  const act = (f, shut) => () => { done = true; shut(); f() }
  sheet('Here is a course for you', shut => [
    el('p', { id: 'd-guest', className: 'd-title', textContent: level.name }), el('p', { textContent: course ? `It is ${Math.round(long / 10) * 10} metres long, with ${plural(stepsOf(level).filter(s => s.kind === 'save').length, 'save point', 'save points')}.` : 'It is not finished, so it cannot be raced yet.' }),
    course ? el('button', { id: 'd-play', className: 'd-main', on: act(visit, shut) }, 'Play') : null,
    el('div', { className: 'd-row' }, el('button', { id: 'd-change', on: act(keep, shut) }, 'Change it'), el('button', { on: act(() => {}, shut) }, 'No thanks')), el('p', { className: 'd-small', textContent: '“Change it” saves a copy on this device.' }),
  ].filter(Boolean), () => { if (!done) guest = null })
}
function visit() { state = 'visit'; test = { course: guest.course, rivals: true }; run() }
function keep() { const { level } = guest; guest = null; edit(level.steps ? level : routed(level)); try { history.replaceState(null, '', location.pathname + location.search) } catch {} }

export default {
  id: 'make', name: 'Make', line: 'Build your own course', who: 'walrus', at: 'make', word: 'level', screens: [make], css: 'modes/editor.css',
  get out() { return state === 'test' ? 'Back to editing' : 'Leave' }, get quick() { return state === 'test' },
  ready: () => mine(), start: () => run(),
  /** Ends a try-out, and goes back to where it was started from. The menu has to finish opening first. */
  leave() { const was = state; if (was === 'test') queueMicrotask(() => edit()); if (was === 'visit') { state = 'off'; queueMicrotask(offer) } },
  frame: dt => state === 'edit' && desk.frame(dt),
  banner: () => state === 'test' && !test.rivals ? { pos: 'Test' } : {},
  finish(me) { game.end(state === 'test' ? 'It works!' : 'You made it!', `${me.finish.toFixed(1)} seconds, ${plural(me.falls, 'fall', 'falls')}`, { again: 'Again', change: state === 'test' ? 'Back to editing' : 'Done' }) },
  link(value) {
    const turn = ++opening, mine = f => v => { if (turn === opening) f(v) }
    unpack(value).then(mine(l => { welcome(l); try { history.replaceState(null, '', `#level=${value}`) } catch {} }), mine(sorry))
  },
  get desk() { return desk },
}
