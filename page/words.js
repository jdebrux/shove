// Says what is going on: news of gear and gates, and what each slot would do.
import { CUE } from './race.js'
import { NAMES } from './cast.js'
import { GEAR } from './gear.js'
import { sound } from './sound.js'

const $ = id => document.getElementById(id)
// `brought` is the kind each racer came with, which is enough to name any piece. `told` stops the same advice coming twice in a race.
let brought = [], left = 0, told = false, taught = false
const the = i => `the ${NAMES[i]}`, The = i => `The ${NAMES[i]}`, thing = i => GEAR[brought[i]].name.toLowerCase()

/** Shows a line of news for a few seconds. `mood` is good, bad or nothing. */
export function tell(text, mood = '', seconds = 2.6) { $('news').textContent = text; $('news').className = mood; left = text ? seconds : 0 }
export function fade(dt) { if (left > 0 && (left -= dt) <= 0) tell('') }
/** Forgets the last race. */
export function fresh(race) { brought = race.racers.map(r => r.gear[0]); told = taught = false; tell('') }

export function hear(game, { cue, who, x, z, force }, near) {
  if (cue >= CUE.OPENED && cue <= CUE.FREED) gate(game, cue, who, x, z, near)
  else if (cue >= CUE.LAID && cue <= CUE.NOPE && game.playing) gear(game, cue, who, force, near)
}

function gear({ race, me: ME }, cue, who, other, near) {
  if (race.racers[ME].finish) return
  const mine = who === ME
  if (near && cue === CUE.LAID) sound.play('lay')
  if (near && cue === CUE.PULLED) sound.play('pull')
  if (near && (cue === CUE.HOOKED || cue === CUE.YANKED)) sound.play('hook')
  if (cue === CUE.YANKED && other === ME) tell(`${The(who)} hauled you back!`, 'bad')
  if (cue === CUE.DROPPED && mine) { sound.play('lost'); tell(other === ME ? `You dropped your ${thing(ME)}!` : `You dropped ${the(other)}’s ${thing(other)}!`, 'bad') }
  if (cue === CUE.TOOK && mine) { sound.play('took'); tell(other === ME ? `You got your ${thing(ME)} back!` : `You have ${the(other)}’s ${thing(other)}!`, 'good') }
  if (cue === CUE.TOOK && !mine && other === ME) { sound.play('lost'); tell(`${The(who)} has your ${thing(ME)}. Shove them at a run to get it back!`, 'bad', 4) }
  if (cue === CUE.HOME && mine) { sound.play('took'); tell(`Your ${thing(ME)} came back.`, 'good') }
  if (cue === CUE.NOPE && mine) sound.play('nope')
}

function gate({ race, view, me: ME, playing }, cue, who, x, z, near) {
  if (near) sound.play({ [CUE.OPENED]: 'open', [CUE.SHUT]: 'shut', [CUE.BOLTED]: 'bolt', [CUE.FREED]: 'pull' }[cue])
  const me = race.racers[ME]; if (!playing || me.finish || cue !== CUE.BOLTED) return
  if (who === ME) tell('You are holding the gate shut!', 'good')
  else if (Math.hypot(x - me.x, z - me.z) < 26 && view.gates.some(g => g.past({ x, z }) > 0 && g.past(me) < 0)) tell(`${The(who)} is holding the gate shut! Go round it, over it, or haul them off.`, 'bad', 4)
}

/** Explains a shut gate, once, to someone standing in front of it. */
export function advise({ race, view, course }, me) {
  if (left > 0 || me.finish) return
  // Once a race, the first time the player is floored with nothing else to say.
  if (!taught && me.floored && me.stun > 0) { taught = true; return tell('Press slide as you land to roll out.', '', 3) }
  if (told) return
  if (view.gates.some((g, i) => { const past = g.past(me); return race.gates[i].now > 0.9 && past < -1 && past > -9 && Math.hypot(me.x - course.level.gates[i].opens.x, me.z - course.level.gates[i].opens.z) < 14 })) { told = true; tell('Stand on the pad to open the gate.', '', 3) }
}

/** Shows what each slot holds and what it would do right now. */
export function showGear(me, hint, ME) {
  const DOES = ['', 'Lay it', 'Swing up', 'Haul them back']
  for (const [n, id] of [[0, 'g-left'], [1, 'g-right']]) {
    const kind = me.gear[n] || (me.down[n] ? 1 : 0), rest = kind === 2 && me.tired > 0.3, now = !kind ? 'empty' : me.down[n] ? 'down' : hint[n].kind ? 'ready' : 'held'
    const does = !kind ? 'Shove to steal' : me.down[n] ? 'Pull it up' : rest ? 'Winding in' : DOES[hint[n].kind] || (me.owner[n] === ME ? 'Yours' : `${NAMES[me.owner[n]][0].toUpperCase()}${NAMES[me.owner[n]].slice(1)}’s`), b = $(id), text = [kind, now, does].join()
    if (b.dataset.text !== text) { b.dataset.text = text; b.dataset.now = now; b.children[1].textContent = kind ? GEAR[kind].name : 'Empty'; b.children[2].textContent = does }
    b.children[3].style.transform = `scaleX(${rest ? 1 - me.tired / 4 : 0})`
  }
}
