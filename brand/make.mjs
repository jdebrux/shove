// Draws the logo, the small mark, the stickers and the gear into page/art. Run it after changing a drawing.
import fs from 'node:fs'
import { crab, flamingo, frog, g, grapple, gull, leg, pen, plank, puffer, walrus } from './draw.mjs'

// These MUST match the colours at the top of page/style.css.
const BLUE = { ink: '#2350d8', paper: '#f6efdf', pop: '#ffd65a' }, FLIP = { ...BLUE, ink: BLUE.paper, paper: BLUE.ink }
const LETTERS = JSON.parse(fs.readFileSync(import.meta.dirname + '/letters.json')), out = import.meta.dirname + '/../page/art/'
const save = (name, [x, y, w, h], s) => fs.writeFileSync(`${out}${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${Math.round(w * 2)}" height="${Math.round(h * 2)}">${s}</svg>\n`)

const letter = (c, l) => `<path d="${l.d}" fill="${c.ink}" fill-rule="evenodd"/>`, middle = l => (l.box[0] + l.box[2]) / 2
/** The word runs away, and the V boots the E off the end of it. `w` is the weight of its lines. */
function logo(c, w = 3) {
  const [S, H, O, V, E] = LETTERS, size = 0.44, two = (x, gap, a, b) => leg(c, x - gap, -4, ...a, { long: 14, w, size }) + leg(c, x + gap, -4, ...b, { long: 14, w, size })
  const run = (l, x, y, tilt, gap, a, b) => g(`translate(${x} ${y}) rotate(${tilt} ${middle(l)} 0)`, two(middle(l), gap, a, b) + letter(c, l)), v = middle(V), e = middle(E)
  return run(S, 0, -4, 5, 13, [-46, -80], [20, -4]) + run(H, 2, 0, 3, 23, [-40, -78], [22, -4]) + run(O, 6, -6, 0, 13, [-46, -82], [30, -4])
    + g(`translate(18 0) rotate(-6 ${v} 0)`, leg(c, v - 2, -8, -8, 4, { long: 16, w, size }) + leg(c, v + 12, -30, 80, 86, { long: 22, w, size: 0.5, foot: -10 }) + letter(c, V))
    + g(`translate(53 -22) rotate(22 ${e} ${(E.box[1] + E.box[3]) / 2})`, leg(c, e - 12, -4, -34, 10, { long: 15, w, size }) + leg(c, e + 18, -4, 40, 84, { long: 15, w, size }) + letter(c, E))
    + pen(c, w).line('M392 -52 L384 -62 M400 -58 L397 -71 M389 -12 L383 -2')
}
/** The first letter alone, on a blue tile. */
function mark(c) { const [S] = LETTERS, x = middle(S); return `<rect x="${x - 78}" y="-112" width="152" height="152" rx="34" fill="${c.paper}"/>` + g(`translate(${x * 0.12} -4) rotate(6 ${x} 0) scale(.88)`, leg(c, x - 13, -4, -46, -80, { long: 14, w: 3.4, size: 0.46 }) + leg(c, x + 13, -4, 34, -6, { long: 14, w: 3.4, size: 0.46 }) + letter(c, S)) }

// A border of paper cut round it, like a sticker's, so that it stands out from any sky.
const BORDER = { ink: BLUE.paper, paper: BLUE.paper, pop: BLUE.paper }
save('logo', [-26, -144, 554, 192], `<g stroke="${BLUE.paper}" stroke-width="18" stroke-linejoin="round">${logo(BORDER, 17)}</g>` + logo(BLUE))
save('mark', [middle(LETTERS[0]) - 78, -112, 152, 152], mark(FLIP))

/** A sticker is a drawing with a thick border of paper cut round it. Each is named as in page/cast.js. */
const STICKERS = {
  gull: [[-172, -432, 320, 462], (c, w) => gull(c, { w })], running: [[-180, -432, 330, 470], (c, w) => gull(c, { w, arms: 'carry', legs: 'run', mood: 'smug' })],
  crab: [[-188, -270, 376, 300], (c, w) => crab(c, { w })], walrus: [[-146, -356, 292, 384], (c, w) => walrus(c, { w })], flamingo: [[-164, -384, 332, 410], (c, w) => flamingo(c, { w })],
  frog: [[-140, -334, 284, 360], (c, w) => frog(c, { w })], pufferfish: [[-176, -306, 352, 366], (c, w) => g('translate(0 -150)', puffer(c, { w }))],
}
for (const [name, [[x, y, w, h], draw]] of Object.entries(STICKERS)) save(name, [x - 14, y - 14, w + 28, h + 28], draw({ ink: BLUE.paper, paper: BLUE.paper, pop: BLUE.paper }, 43) + draw(BLUE, 9))
save('plank', [-136, -92, 272, 184], plank(BLUE)); save('grapple', [-136, -128, 272, 256], grapple(BLUE))
