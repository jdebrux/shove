// Making courses: the editor, trying a course out, and opening one that somebody sent.
import { $, RACERS, game, plural, seed } from '../game.js'
import { sheet, el } from '../editor/bits.js'
import { Desk } from '../editor/desk.js'
import { from, routed, stepsOf } from '../editor/made.js'
import { example } from '../editor/sets.js'
import { MOST_LINK, bytesOf, openFile, pack, save, unpack, vet } from '../editor/share.js'
import { store } from '../editor/store.js'

const link = location.hash; let last = ''; try { last = JSON.parse(localStorage.pierPick ?? '{}').course ?? '' } catch {}
/** What is on the screen: `off` for the menu, `edit`, `test` for trying out a course that is being made, or `visit` for one from a link. */
let state = 'off', desk = null, test = null, guest = null, count = 0, opening = 0
/** A level from anywhere, checked, or null if it cannot be used. */
const read = text => { try { return vet(new TextEncoder().encode(text ?? '')) } catch { return null } }
/** The course a level makes, or null if the rules refuse it. */
const accepted = level => { try { return game.load.bytes(bytesOf(level)) } catch { return null } }
const label = making => { $('menu').textContent = $('change').textContent = making ?? ''; if (!making) { $('menu').textContent = 'Menu'; $('change').textContent = 'Change course' } }

function edit(given) {
  if (!desk) {
    desk = new Desk(game, { leave: quit, test: attempt, share, read, saved: mine, pickFile }); desk.stage.bare = blank(); desk.lesson = store.taught ? undefined : 0
    const id = store.open(), level = !given && id && read(store.text(id)); level ? desk.open(level, id) : desk.open(given ?? example())
  } else if (given) desk.open(given)
  state = 'edit'; label(); game.tell(''); for (const id of ['intro', 'end']) $(id).hidden = true; desk.enter(true); if (desk.tested) { desk.tested = false; desk.learn('tested') }
}
/** Every list the rules know, all empty. */
function blank() { const { level } = game.load.bytes(bytesOf(example())), out = {}; for (const k in level) if (Array.isArray(level[k]) && k !== 'route') out[k] = []; return out }
/** Back to the menu, with the course that was being made ready to race. */
function quit() { state = 'off'; desk.enter(false); $('intro').hidden = false; const c = store.list().find(c => c.id === desk.id); if (!(c && race(c))) game.travel(game.list[0].id); $('play').focus() }

/** Drops the player into a course, at the start or at a spot. */
function attempt(level, spot, rivals = false) {
  const stop = desk.wrong.find(w => w.stop); if (stop) { desk.visit(stop); return desk.say(stop.text, 'bad') }
  const course = accepted(spot ? from(level, spot) : level); if (!course) return desk.say('The game would not accept this course. Undo the last change.', 'bad')
  test = { course, rivals }; state = 'test'; desk.enter(false); desk.tested = true; game.enter(course, `test-${++count}`); label('Back to editing'); run()
}
function run() { const all = test.rivals ? RACERS : 1, r = game.course.start({ seed: seed(), people: 1, total: all }); r.equip(0, game.pick.gear); if (!test.rivals) while (r.countdown > 0) r.step(); game.show(r); game.sound.wake() }

/** Fills in the player's own courses, beside the ones to race. */
function mine() {
  $('courses').querySelectorAll('[data-mine]').forEach(b => b.remove())
  $('courses').append(...store.list().slice(0, 12).map(c => el('button', { data: { course: `my-${c.id}-${c.rev}`, mine: c.id }, aria: { pressed: false }, on: () => { if (!race(c)) game.tell('That course is not finished. Open it with “Make” to put it right.', 'bad', 5) } }, c.name)))
}
function race(c) { const level = read(store.text(c.id)), course = level && accepted(level); if (!course) return false; game.enter(course, `my-${c.id}-${c.rev}`); game.menu(); return true }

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
  if (state === 'edit') desk.enter(false); if (game.playing) game.menu()
  const course = accepted(level); guest = { level, course }; state = 'off'; $('intro').hidden = false; if (course) { game.enter(course, `guest-${++count}`); game.menu() } offer()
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
function visit() { state = 'visit'; label('Done'); test = { course: guest.course, rivals: true }; run() }
function keep() { const { level } = guest; guest = null; edit(level.steps ? level : routed(level)); mine(); try { history.replaceState(null, '', location.pathname + location.search) } catch {} }

export default {
  id: 'make', name: 'Make', go: 'Make', css: 'modes/editor.css',
  panel: el('div', { hidden: true }, el('p', { textContent: 'Build your own course, try it out, and send it to a friend. It is saved on this device as you go.' }), el('button', { className: 'quiet', id: 'make-open', on: pickFile }, 'Open a course from a file')),
  ready() { mine(); const c = !link && /^my-(\w{6})-/.exec(last), was = c && store.list().find(o => o.id === c[1]); if (was) race(was) },
  start() { state === 'test' || state === 'visit' ? run() : edit() },
  /** Stops a try-out, and goes back to where it was started from. The menu has to finish opening first. */
  leave() { const was = state; label(); if (was === 'test') queueMicrotask(() => edit()); if (was === 'visit') { state = 'off'; queueMicrotask(offer) } },
  frame(dt) { if (state === 'test' && desk.pad.back()) { game.menu(); return false } return state === 'edit' && desk.frame(dt) },
  banner: () => state === 'test' && !test.rivals ? { pos: 'Test' } : {},
  finish(me) { game.end(state === 'test' ? 'It works!' : 'You made it!', `${me.finish.toFixed(1)} seconds, ${plural(me.falls, 'fall', 'falls')}`) },
  link(name, value) {
    if (name !== 'level') return false; const turn = ++opening, mine = f => v => { if (turn === opening) f(v) }
    unpack(value).then(mine(l => { try { history.replaceState(null, '', `#level=${value}`) } catch {} welcome(l) }), mine(sorry)); return true
  },
  get desk() { return desk },
}
