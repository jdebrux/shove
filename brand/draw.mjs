// Line drawings of the racers and their gear, all in one weight of line. `c` is a palette: { ink, paper, pop }.
// Every animal stands on y 0, looking out of the page.
let uid = 0
const r1 = v => Math.round(v * 10) / 10
export const g = (t, s) => `<g transform="${t}">${s}</g>`
export const pen = (c, w = 9) => ({
  /** A line, a shape filled with paper, a shape filled with ink, and a shape filled with the third colour. */
  line: (d, k = 1) => `<path d="${d}" fill="none" stroke="${c.ink}" stroke-width="${w * k}" stroke-linecap="round" stroke-linejoin="round"/>`,
  shape: (d, fill = c.paper) => `<path d="${d}" fill="${fill}" stroke="${c.ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,
  solid: (d, fill = c.ink) => `<path d="${d}" fill="${fill}"/>`,
  dot: (x, y, r, fill = c.ink) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`,
  ring: (x, y, r, fill = c.paper) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${c.ink}" stroke-width="${w}"/>`,
})
/** A leg in a wellie. `hip` and `knee` are degrees from straight down, positive to the right. */
export function leg(c, x, y, hip, knee, { long = 40, w = 9, fill = c.pop, size = 1, foot = 0, bare = false } = {}) {
  const p = pen(c, w), R = Math.PI / 180, kx = x + Math.sin(hip * R) * long, ky = y + Math.cos(hip * R) * long, a = knee, ax = kx + Math.sin(a * R) * long * 0.8, ay = ky + Math.cos(a * R) * long * 0.8
  const boot = `M-13 -20 L13 -20 L14 2 C24 4 38 8 38 20 L38 25 L-14 25 C-16 10 -14 -4 -13 -20Z`
  const web = 'M0 -6 L-14 20 Q0 14 8 22 Q18 14 34 18 Z'
  return p.line(`M${r1(x)} ${r1(y)}Q${r1(kx)} ${r1(ky)} ${r1(ax)} ${r1(ay)}`) + g(`translate(${r1(ax)} ${r1(ay)}) rotate(${-a + foot}) scale(${size})`, pen(c, r1(w / size)).shape(bare ? web : boot, fill) + (bare ? '' : pen(c, r1(w / size)).line('M-14 13 L37 13', 0.6)))
}
/** The gull, seen from the front and a little to one side. Feet at about y 0, head at about y -330. */
export function gull(c, { arms = 'down', legs = 'stand', w = 9, mood = 'cross' } = {}) {
  const p = pen(c, w); let s = ''
  if (legs === 'stand') s += leg(c, -28, -78, -4, 2, { long: 36, w, bare: true }) + leg(c, 28, -78, 4, 0, { long: 36, w, bare: true })
  if (legs === 'run') s += leg(c, -30, -84, -50, -78, { long: 48, w, bare: true }) + leg(c, 30, -80, 42, -8, { long: 46, w, bare: true })
  s += p.shape('M-74 -120 C-112 -118 -138 -104 -146 -88 C-128 -88 -120 -86 -112 -82 C-98 -78 -82 -82 -64 -92Z')
  if (arms === 'down') s += p.shape('M74 -196 C104 -170 112 -128 98 -96 C84 -100 70 -118 66 -142Z')
  s += p.shape('M-56 -262 C-58 -326 54 -328 56 -262 C57 -230 86 -200 90 -150 C98 -88 56 -66 4 -66 C-56 -66 -98 -92 -90 -152 C-84 -204 -58 -226 -56 -262Z')
  s += p.line('M-44 -118 Q-34 -108 -24 -118 M-4 -104 Q6 -94 16 -104 M34 -122 Q44 -112 54 -122', 0.75)
  s += p.shape('M22 -262 C48 -272 96 -258 116 -240 C94 -230 52 -228 24 -238Z', c.pop) + p.line('M28 -249 Q66 -250 108 -241', 0.7)
  s += p.dot(-24, -262, 7.5) + p.dot(12, -268, 7.5)
  if (mood === 'cross') s += p.line('M-42 -286 L-16 -279 M6 -285 L30 -294', 0.9)
  if (mood === 'smug') s += p.line('M-40 -280 Q-26 -290 -12 -283 M2 -288 Q16 -297 28 -290', 0.8)
  s += g('translate(-4 -318) rotate(-9) scale(1.18)', p.shape('M-20 -34 L-26 -62 L-12 -66 L-8 -34Z', c.pop) + p.shape('M-4 -34 L-6 -76 L10 -76 L10 -34Z', c.pop) + p.shape('M14 -34 L22 -66 L36 -62 L28 -30Z', c.pop) + p.shape('M-36 -38 L38 -38 L22 8 Q0 16 -20 8Z') + p.line('M-14 -36 L-8 10 M12 -36 L8 10', 0.7))
  if (arms === 'down') s += p.shape('M-74 -200 C-108 -172 -114 -126 -100 -92 C-88 -98 -74 -116 -66 -140')
  if (arms === 'carry') s += p.shape('M-74 -200 C-104 -190 -120 -160 -96 -132 C-78 -126 -50 -128 -26 -136 C-40 -152 -56 -170 -62 -186')
  return s
}
/** A pufferfish. Its middle is 0,0 and its body is `R` across the half. */
export function puffer(c, { R = 100, w = 9, spikes = 17, fill = c.pop, long = 0.3, boots = c.paper } = {}) {
  const p = pen(c, w); let s = ''
  s += leg(c, -R * 0.36, R * 0.9, -8, 0, { long: R * 0.32, w, size: R / 100 * 1.1, fill: boots }) + leg(c, R * 0.36, R * 0.9, 8, 0, { long: R * 0.32, w, size: R / 100 * 1.1, fill: boots })
  for (let i = 0; i < spikes; i++) { const a = -Math.PI / 2 + (i / spikes) * Math.PI * 2, d = 0.13; if (Math.sin(a) > 0.86 || Math.abs(Math.sin(a) - 0.08) < 0.2) continue; const at = (r, b) => `${r1(Math.cos(b) * r)} ${r1(Math.sin(b) * r)}`; s += p.shape(`M${at(R * 0.96, a - d)} L${at(R * (1 + long), a)} L${at(R * 0.96, a + d)}Z`, fill) }
  for (const q of [-1, 1]) s += g(`scale(${q} 1)`, p.shape(`M${R * 0.92} ${-R * 0.05} C${R * 1.25} ${-R * 0.3} ${R * 1.45} ${-R * 0.1} ${R * 1.36} ${R * 0.1} C${R * 1.42} ${R * 0.26} ${R * 1.2} ${R * 0.36} ${R * 0.9} ${R * 0.22}Z`, fill))
  s += p.ring(0, 0, R, fill)
  s += p.solid(`M${r1(-R * 0.8)} ${r1(R * 0.5)} Q0 ${r1(R * 0.24)} ${r1(R * 0.8)} ${r1(R * 0.5)} A${r1(R * 0.945)} ${r1(R * 0.945)} 0 0 1 ${r1(-R * 0.8)} ${r1(R * 0.5)}Z`, c.paper)
  for (const q of [-1, 1]) s += p.ring(r1(q * R * 0.4), r1(-R * 0.2), r1(R * 0.23)) + p.dot(r1(q * R * 0.33), r1(-R * 0.16), r1(R * 0.12))
  s += `<ellipse cx="0" cy="${r1(R * 0.24)}" rx="${r1(R * 0.17)}" ry="${r1(R * 0.14)}" fill="${c.ink}"/>`
  s += p.line(`M${-R * 0.62} ${-R * 0.6} L${-R * 0.26} ${-R * 0.52} M${R * 0.62} ${-R * 0.6} L${R * 0.26} ${-R * 0.52}`, 0.9)
  return s
}
export function crab(c, { w = 9 } = {}) {
  const p = pen(c, w); let s = leg(c, -34, -56, -6, 0, { long: 26, w }) + leg(c, 34, -56, 6, 0, { long: 26, w })
  for (const q of [-1, 1]) s += g(`scale(${q} 1)`, p.line('M82 -92 Q124 -92 132 -52 M74 -74 Q104 -68 108 -36'))
  for (const q of [-1, 1]) s += p.line(`M${q * 26} -144 L${q * 32} -186`) + p.ring(q * 34, -202, 21) + p.dot(q * 34 + 5, -200, 9)
  s += p.shape('M-100 -106 C-100 -160 100 -160 100 -106 C100 -52 48 -44 0 -44 C-48 -44 -100 -52 -100 -106Z', c.pop)
  s += p.line('M-26 -92 Q0 -72 26 -92') + p.dot(-60, -122, 7) + p.dot(-44, -132, 5) + p.dot(62, -124, 6)
  for (const q of [-1, 1]) s += g(`scale(${q} 1)`, p.line('M90 -124 Q124 -140 126 -168') + p.shape('M126 -164 C98 -172 92 -214 112 -238 C116 -222 122 -212 132 -206 C136 -218 146 -230 158 -236 C172 -208 160 -168 126 -164Z', c.pop))
  return s
}
export function frog(c, { w = 9 } = {}) {
  const p = pen(c, w), flip = 'M-14 -14 L14 -14 L34 16 Q18 24 6 18 Q-6 26 -20 18Z'
  let s = p.line('M-30 -70 Q-52 -48 -34 -22 M30 -70 Q52 -48 34 -22') + g('translate(-36 -14)', p.shape(flip, c.pop)) + g('translate(36 -14) scale(-1 1)', p.shape(flip, c.pop))
  s += p.shape('M-52 -178 C-66 -120 -68 -62 0 -62 C68 -62 66 -120 52 -178Z') + p.line('M-34 -112 Q0 -96 34 -112', 0.7)
  s += p.line('M-52 -164 Q-104 -140 -94 -100 M52 -164 Q104 -140 94 -100') + p.line('M-94 -100 L-110 -88 M-94 -100 L-93 -82 M-94 -100 L-78 -90 M94 -100 L110 -88 M94 -100 L93 -82 M94 -100 L78 -90', 0.8)
  s += p.line('M96 -196 L104 -296 M104 -296 L104 -304') + p.shape('M94 -304 L114 -304 L112 -268 L97 -268Z', c.pop)
  s += p.shape('M-100 -196 C-104 -236 -74 -246 -70 -246 C-72 -282 -20 -284 -18 -250 L18 -250 C20 -284 72 -282 70 -246 C74 -246 104 -236 100 -196 C96 -152 40 -148 0 -148 C-40 -148 -96 -152 -100 -196Z')
  s += p.dot(-44, -248, 11) + p.dot(44, -248, 11) + p.line('M-66 -194 Q0 -158 66 -194') + p.dot(-8, -212, 3.5) + p.dot(8, -212, 3.5)
    return s
}
export function walrus(c, { w = 9 } = {}) {
  const p = pen(c, w)
  let s = p.shape('M-60 -40 C-90 -34 -96 -6 -80 0 L-20 0 C-16 -20 -24 -36 -40 -44Z') + p.shape('M60 -40 C90 -34 96 -6 80 0 L20 0 C16 -20 24 -36 40 -44Z')
  const suit = 'M-60 -214 C-112 -170 -116 -30 0 -30 C116 -30 112 -170 60 -214Z', id = 'w' + (++uid)
  s += p.solid(suit, c.paper) + `<clipPath id="${id}"><path d="${suit}"/></clipPath><g clip-path="url(#${id})">${p.line('M-120 -128 Q0 -100 120 -128 M-120 -86 Q0 -56 120 -86 M-120 -170 Q0 -140 120 -170', 1.9)}</g>` + p.line(suit)
  s += p.shape('M-86 -176 C-120 -150 -124 -112 -110 -92 C-92 -94 -78 -112 -74 -134') + p.shape('M86 -176 C120 -150 124 -112 110 -92 C92 -94 78 -112 74 -134')
  s += p.shape('M-34 -196 L-28 -142 L-14 -194Z') + p.shape('M34 -196 L28 -142 L14 -194Z')
  s += p.shape('M-66 -238 C-66 -300 66 -300 66 -238 C66 -196 30 -190 0 -190 C-30 -190 -66 -196 -66 -238Z')
  s += p.shape('M0 -228 C-14 -240 -52 -236 -50 -210 C-48 -186 -8 -188 0 -204 C8 -188 48 -186 50 -210 C52 -236 14 -240 0 -228Z') + p.dot(-30, -210, 3.5) + p.dot(-20, -204, 3.5) + p.dot(30, -210, 3.5) + p.dot(20, -204, 3.5)
  s += `<ellipse cx="0" cy="-232" rx="11" ry="8" fill="${c.ink}"/>` + p.dot(-28, -250, 6.5) + p.dot(28, -250, 6.5)
  s += g('translate(0 -280) rotate(-5)', p.shape('M-44 -4 L-42 -36 Q0 -46 42 -36 L44 -4Z', c.pop) + p.solid('M-43 -16 Q0 -26 43 -16 L44 -2 L-44 -2Z') + p.shape('M-78 0 Q0 -20 78 0 Q0 16 -78 0Z', c.pop))
  return s
}
export function flamingo(c, { w = 9 } = {}) {
  const p = pen(c, w)
  let s = p.line('M-10 -120 L-10 -8 M-10 -8 L14 -4 M-10 -8 L-26 0') + p.line('M22 -120 L52 -78 L6 -62')
  s += p.shape('M-72 -186 C-106 -196 -124 -180 -132 -164 C-116 -164 -112 -156 -100 -152Z') + p.shape('M44 -170 C74 -196 84 -226 66 -252 C46 -276 40 -306 62 -322 C88 -338 116 -318 112 -292 C110 -280 100 -274 90 -278 C80 -284 84 -262 96 -240 C112 -206 92 -158 56 -140Z')
  s += p.shape('M-84 -164 C-80 -212 60 -212 64 -160 C66 -124 28 -108 -10 -108 C-52 -108 -86 -124 -84 -164Z') + p.shape('M-50 -168 C-20 -190 20 -178 24 -156 C2 -136 -36 -140 -50 -168Z')
  s += `<ellipse cx="-8" cy="-134" rx="92" ry="25" fill="${c.pop}" stroke="${c.ink}" stroke-width="${w}"/>` + p.line('M-74 -128 Q-8 -100 58 -128', 0.7)
  s += p.shape('M106 -306 C128 -304 142 -286 134 -262 C124 -268 116 -274 108 -278Z', c.ink) + p.dot(88, -304, 6.5) + p.line('M66 -324 L58 -346 M78 -330 L78 -354', 0.9)
  return s
}
export const plank = c => { const p = pen(c, 9); return g('rotate(-24)', p.shape('M-120 -26 Q-120 -34 -112 -34 L112 -30 Q120 -30 120 -22 L118 24 Q118 32 110 32 L-112 34 Q-120 34 -120 26Z', c.pop) + p.line('M-96 -8 L-20 -10 M10 8 L84 6 M-60 14 L-28 14 M40 -12 L70 -12', 0.7) + p.shape('M-58 -40 L-34 -40 L-34 40 L-58 40Z') + p.shape('M38 -38 L62 -38 L62 38 L38 38Z')) }
export const grapple = c => { const p = pen(c, 9); return p.line('M34 -86 C70 -120 118 -96 106 -56 C96 -26 60 -36 68 -62 C74 -82 98 -78 98 -60') + g('rotate(24)', p.shape('M-10 -78 L10 -78 L10 40 L-10 40Z') + p.shape('M0 92 C-54 92 -92 58 -96 6 L-112 14 L-90 -34 L-56 8 L-72 4 C-68 36 -40 58 0 58 C40 58 68 36 72 4 L56 8 L90 -34 L112 14 L96 6 C92 58 54 92 0 92Z', c.pop) + p.ring(0, -92, 17)) }
