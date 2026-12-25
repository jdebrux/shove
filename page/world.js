// Puts a course and its surroundings together.
import * as T from 'three'
import { M, PI, kit } from './kit.js'
import { buildCourse } from './course.js'
import { buildGates } from './gates.js'
import { survey } from './site.js'
import pier from './places/pier.js'
import city from './places/city.js'
import peaks from './places/peaks.js'
import station from './places/station.js'
import toys from './places/toys.js'
import { sand, jungle, volcano } from './places/isle.js'

/** To add a place, write a file like these and list it here. */
export const PLACES = [pier, city, peaks, station, toys, sand, jungle, volcano]
const CLOUDS = [[-90, 58, -216, 11], [24, 74, -246, 13], [120, 60, -226, 11], [-170, 84, -236, 14], [70, 40, -256, 7], [-60, 50, 274, 11], [40, 62, 304, 13], [220, 60, 64, 13], [-220, 64, 4, 13]]

/** Builds a level in a place. `q` scales how many facets curves get. */
export function buildWorld(q, level, placeId) {
  const k = kit(q), { root, put, group, ball } = k, site = survey(level), place = PLACES.find(p => p.id === placeId) ?? PLACES[0]
  const { rafts, spinners, rollers, poppers, arrows } = buildCourse(k, site, place), gates = buildGates(k, site)
  // Far things sit in one group, turned to face the course and spread out to suit its size.
  const far = group(root, site.centre.x, site.floor + 6, site.centre.z, 0, site.along); far.scale.setScalar(site.far)
  place.around(k, site, far)
  // Clouds are flat, so each one faces the middle.
  if (!place.space) for (const [x, y, z, s] of CLOUDS) { const g = group(far, x, y, z, 0, Math.atan2(x, z)); for (const [dx, dy, r] of [[0, 0.55, 1.25], [1.35, 0.2, 0.95], [-1.3, 0.1, 1], [2.4, -0.1, 0.62], [-2.4, -0.12, 0.6]]) put(g, ball(r * s, 36), M('cloud', 'plain', { air: 1 }), dx * s, dy * s, 0, 0, 0, 0, 1, 0.82, 0.5) }
  const wide = 1400 * site.far, tide = group(root, site.centre.x, site.floor, site.centre.z); if (!place.space) put(tide, new T.PlaneGeometry(wide, wide), place.sea ?? M('sea', 'sea', { b: 'sea2' }), 0, 0, 0, -PI / 2)
  const shores = place.shore?.(k, site, tide) ?? []
  k.bake([...rafts, ...spinners, ...rollers, ...poppers, ...arrows, ...gates.flatMap(g => g.parts), tide])
  return { root, rafts, spinners, rollers, poppers, arrows, gates, tide, shores, space: place.space ?? false, fall: place.fall ?? { word: 'Splash!', sound: 'splash' }, reach: 700 * site.far, dispose() { root.traverse(o => o.geometry?.dispose()); root.removeFromParent() } }
}
