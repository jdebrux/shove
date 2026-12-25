// Made-up names, and what each kind of loot and island is like in words. The same seed always gives the same name.
const pick = (list, seed, salt) => list[(Math.imul(seed ^ salt, 2654435761) >>> 9) % list.length]

/** What each quirk does. The strangeness MUST match `Quirk.rare` in rules/loot.blood. */
export const QUIRKS = {
  Plain: { strange: 0, name: 'Plain', does: 'Does what you would expect.' },
  Long: { strange: 1, name: 'Long', does: 'Reaches further, but falls sooner.' },
  Stretchy: { strange: 1, name: 'Stretchy', does: 'Reaches further, but takes longer to wind in.' },
  Slick: { strange: 2, name: 'Slick', does: 'Nobody on it can turn, and that includes you.' },
  Loyal: { strange: 2, name: 'Loyal', does: 'Comes straight home when dropped, but will not let you carry anyone else’s gear.' },
  Sticky: { strange: 3, name: 'Sticky', does: 'Takes a rival’s gear and leaves the rival where they are.' },
  Cursed: { strange: 3, name: 'Cursed', does: 'Whoever carries it cannot shove. Give it to someone you dislike.' },
}
export const STRANGE = ['Ordinary', 'Odd', 'Strange', 'Very strange']

const OWNER = ['Aunt Bogna’s', 'Captain Crumb’s', 'The Vicar’s', 'Little Nib’s', 'Old Mossop’s', 'The Twins’', 'Uncle Fenwick’s', 'Doctor Spoon’s', 'Nobody’s', 'The Mayor’s', 'Granny Plunge’s', 'Sir Wobbly’s']
const LOOK = {
  Plain: ['Honest', 'Everyday', 'Sensible', 'Sturdy', 'Modest'], Long: ['Endless', 'Lanky', 'Far-Fetched', 'Overgrown'], Stretchy: ['Rubbery', 'Yawning', 'Elastic', 'Springy'], Slick: ['Buttered', 'Soapy', 'Slithery', 'Glazed'],
  Loyal: ['Homesick', 'Faithful', 'Clingy', 'Devoted'], Sticky: ['Gluey', 'Jammy', 'Tacky', 'Treacle'], Cursed: ['Muttering', 'Unlucky', 'Moonlit', 'Whispering'],
}
const THING = { Plank: ['Gangway', 'Shelf', 'Ironing Board', 'Drawbridge', 'Door', 'Ruler', 'Bench'], Grapple: ['Anchor', 'Fishing Line', 'Claw', 'Lasso', 'Kite String', 'Umbrella', 'Bootlace'] }
export const lootName = l => `${pick(OWNER, l.seed, 11)} ${pick(LOOK[l.quirk], l.seed, 29)} ${pick(THING[l.gear], l.seed, 47)}`

const SHAPE = {
  Bay: { nouns: ['Cove', 'Lagoon', 'Bight', 'Sound'], about: 'Two arms round a lagoon. The quick way is through the middle, while it lasts.' },
  Cone: { nouns: ['Crag', 'Kettle', 'Chimney', 'Stack'], about: 'One path winds up to the top. A grapple goes straight up the front.' },
  Spine: { nouns: ['Ridge', 'Backbone', 'Ladder', 'Stairs'], about: 'One long climb away from the sea, with good things off to either side.' },
  Scatter: { nouns: ['Crumbs', 'Skerries', 'Buttons', 'Teeth'], about: 'Rocks in open water, with rafts between them. Easy to fall in.' },
  Twins: { nouns: ['Horns', 'Brothers', 'Humps', 'Towers'], about: 'Two peaks and a needle between their tops. Pick a side.' },
}
const FIRST = { Sand: ['Biscuit', 'Lemon', 'Custard', 'Sundown', 'Parrot', 'Barefoot'], Jungle: ['Mango', 'Tangle', 'Thunder', 'Monkey Nut', 'Dripping', 'Hammock'], Volcano: ['Ember', 'Cinder', 'Kettle', 'Grumble', 'Toast', 'Pepper'] }
export const islandName = n => { const noun = pick(SHAPE[n.shape].nouns, n.seed, 7), first = pick(FIRST[n.mood], n.seed, 3); return `${first === noun ? 'Boiling' : first} ${noun}` }
export const HARD = ['', 'Gentle', 'Lively', 'Rough', 'Fierce', 'Terrible']

/** A hint of what an island holds, without giving away where. */
export function hints(n) {
  const best = Math.max(...n.finds.map(f => QUIRKS[f.quirk].strange)), many = n.finds.filter(f => QUIRKS[f.quirk].strange === best).length, kinds = ['Monkey', 'Goat', 'Pot'].filter(k => n.lairs.some(l => l.kind === k)).map(k => ({ Monkey: 'thieving monkeys', Goat: 'stubborn goats', Pot: 'jumping pots' })[k])
  const behind = ['Plank', 'Grapple'].filter(g => n.links.some(l => l.needs === g)), last = kinds.pop()
  return {
    about: SHAPE[n.shape].about, loot: best ? `${many} ${STRANGE[best].toLowerCase()} ${many === 1 ? 'piece' : 'pieces'}` : 'Nothing strange', pests: `${kinds.length ? kinds.join(', ') + ' and ' : ''}${last}`,
    gear: behind.length === 2 ? 'Some of it needs a plank, and some a grapple.' : behind.length ? `Some of it needs a ${behind[0].toLowerCase()}.` : 'Either piece of gear will do.', minutes: Math.round(n.rises[2] / 30) / 2,
  }
}
