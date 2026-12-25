// A race against rivals.
import { RACERS, game, place, plural, seed } from '../game.js'
import { progress } from '../progress.js'

const listed = () => game.list.find(l => l.id === game.pick.course)
export default {
  id: 'race', name: 'Race', line: 'Five rivals, one finish line', who: 'running', at: 'courses', css: 'progress.css',
  card: () => ({ name: game.course.level.name, about: listed() ? listed().about ?? '' : 'A course of your own.', go: 'Go!' }),
  address: at => at === 'ready' && listed() ? game.pick.course : '',
  start() { game.show(game.course.start({ seed: seed(), people: 1, total: RACERS, gear: game.pick.gear })) },
  draw() { progress(game) },
  leave() { progress() },
  finish(me) { game.end(`You came ${place(game.order().indexOf(me) + 1)}`, `${me.finish.toFixed(1)} seconds, ${plural(me.falls, 'fall', 'falls')}, ${plural(me.shoves, 'shove', 'shoves')} landed, ${plural(me.steals, 'thing', 'things')} stolen`) },
}
