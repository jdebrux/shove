// A race against rivals.
import { $, RACERS, game, place, plural, seed } from '../game.js'

export default {
  id: 'race', name: 'Race', go: 'Race', panel: $('panel-race'),
  start() { const race = game.course.start({ seed: seed(), people: 1, total: RACERS }); race.equip(0, game.pick.gear); game.show(race) },
  finish(me) { game.end(`You came ${place(game.order().indexOf(me) + 1)}`, `${me.finish.toFixed(1)} seconds, ${plural(me.falls, 'fall', 'falls')}, ${plural(me.shoves, 'shove', 'shoves')} landed, ${plural(me.steals, 'thing', 'things')} stolen`) },
}
