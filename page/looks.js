import * as T from 'three'

// Every surface names a colour. A scheme supplies values for those names, so any scheme works in any place.
const BASE = {
  deck: '#ffd7a3', side: '#d5794f', path: '#ffb765', cream: '#ffffff', red: '#ff4a3d', yellow: '#ffc21a', teal: '#00b5a5', pink: '#ff86b0', blue: '#2467ff', navy: '#1c2a6b', wood: '#ffbb78', post: '#a8553a', sea: '#17b1ee', sea2: '#0a66da', foam: '#e6fbff', cliff: '#fff9ec', grass: '#58c95a', cloud: '#ffffff', rockA: '#ffffff', rockB: '#ff2272', waveA: '#2467ff', waveB: '#ffffff', cone: '#f0a04c', lamp: '#ffeb9c',
  wall: '#ff9b6a', wall2: '#5c8df5', win: '#d8f4ff', stone: '#8d86c9', pine: '#1f9d6b',
  gull: '#ffffff', wing: '#a3b6d6', tip: '#1c2a6b', beak: '#ffa51a', crab: '#ff4f2e', crab2: '#ffb48c', wellie: '#ffd02e', walrus: '#b07a5c', walrus2: '#f0d2b6', suitA: '#23408f', suitB: '#ffffff', tusk: '#fffbe9', flam: '#ff8cb3', flam2: '#f24d83', black: '#191a45', frog: '#4fbf4a', frog2: '#d9f0a0', mask: '#ffd02e', puff: '#ffc936', puff2: '#fff3cf', spike: '#e8821c', white: '#ffffff', paper: '#e4f0ff',
}
/**
 * shade, deep, mix: shaded colour is multiplied by `shade`, then moved towards `deep` by `mix`.
 * sky: top, middle, horizon. `rings` draws the sky as flat rings around the sun, otherwise it is a smooth fade.
 * glow: 1 lets lamps, windows and hazards ignore shade.
 */
export const SCHEMES = [
  { id: 'day', name: 'Day', shade: '#a39be8', deep: '#3b3ab0', mix: 0.14, warm: '#fffbe0', hi: 0.24, rim: '#c8ecff', haze: '#cdeeff', hazeK: 0.55, light: [-28, 23, 9], sky: ['#0f6ff0', '#4cb2ff', '#dcf6ff'], pal: {} },
  { id: 'candy', name: 'Candy', shade: '#b39af0', deep: '#6a3fc0', mix: 0.14, warm: '#ffffff', hi: 0.3, rim: '#ffffff', haze: '#ffd6e6', hazeK: 0.5, light: [-28, 22, 8], rings: 1, disc: '#fff6e0', sky: ['#8a78ff', '#ff9fd4', '#ffe6c8'],
    pal: { deck: '#ffe0d0', side: '#c489e0', path: '#ffbfd4', cream: '#fffaf6', red: '#ff5a8c', yellow: '#ffd05e', teal: '#45d3b4', pink: '#ff9ccb', blue: '#7a80ff', navy: '#4a2888', wood: '#ffcdb2', post: '#8858c4', sea: '#7be2d3', sea2: '#40b2d8', foam: '#ffffff', cliff: '#fff2f8', grass: '#96e2a2', cloud: '#fff8fc', rockB: '#e8003f', waveA: '#a476ff', waveB: '#fff0fa', cone: '#ffb27a', lamp: '#fff3b0', wall: '#ff9fc6', wall2: '#9c94ff', win: '#fff3c4', stone: '#b694e8', pine: '#3fc7a6' } },
  { id: 'night', name: 'Neon', shade: '#7a70d0', deep: '#140d44', mix: 0.3, warm: '#cfe0ff', hi: 0.2, rim: '#5fe3ff', haze: '#6a35a8', hazeK: 0.6, light: [-26, 25, 12], stars: 1, disc: '#fff4d8', glow: 1, sky: ['#0a0730', '#2b1874', '#c0449c'],
    pal: { deck: '#7a6bd0', side: '#392c86', path: '#9a78ee', cream: '#efe8ff', red: '#ff4468', yellow: '#ffc93a', teal: '#17dcc6', pink: '#ff58b6', blue: '#4a74ff', navy: '#1a1250', wood: '#5c4db0', post: '#33287a', sea: '#3d2b90', sea2: '#22175e', foam: '#a06cf0', cliff: '#8d7fe0', grass: '#2fae9c', cloud: '#54429f', rockA: '#ffffff', rockB: '#ff1f6e', waveA: '#17107a', waveB: '#17dcc6', cone: '#c9709c', lamp: '#fff0a0', wall: '#33298a', wall2: '#46309c', win: '#ffd561', stone: '#4c3f9e', pine: '#1f8f8c', wing: '#97a3e8' } },
  { id: 'frost', name: 'Frost', shade: '#8fa2e2', deep: '#3a4eb0', mix: 0.17, warm: '#fff2d2', hi: 0.24, rim: '#eefaff', haze: '#dbeefb', hazeK: 0.6, light: [-30, 20, 9], sky: ['#2a86e2', '#8fd2f7', '#fff0da'],
    pal: { deck: '#f0bd88', side: '#9c5b3c', path: '#ffffff', red: '#f23f2c', yellow: '#ffb61c', teal: '#159e98', blue: '#2b78e0', navy: '#23315f', wood: '#e2a470', post: '#7d4a36', sea: '#cfe7f8', sea2: '#94c0ea', foam: '#ffffff', cliff: '#ffffff', grass: '#e6f3fc', waveA: '#2b78e0', waveB: '#eaf6ff', wall: '#c9603f', wall2: '#4f7fc4', win: '#ffdc8a', stone: '#8296c8', pine: '#1c7d6c' } },
  { id: 'orbit', name: 'Orbit', shade: '#8f95ee', deep: '#2b2a9c', mix: 0.18, warm: '#fffdf0', hi: 0.24, rim: '#aef4ff', haze: '#7f9cff', hazeK: 0.35, light: [-28, 24, 11], stars: 1, disc: '#fff1b8', glow: 1, sky: ['#1b1a7a', '#3a43dc', '#5fd4f4'],
    pal: { deck: '#eceaff', side: '#ff7d45', path: '#ffd45c', cream: '#ffffff', red: '#ff5147', yellow: '#ffc629', teal: '#12c9b8', pink: '#ff8fc6', blue: '#3d7dff', navy: '#231f7a', wood: '#ffc98a', post: '#8d86e6', sea: '#3a43dc', sea2: '#1b1a7a', foam: '#a9e2ff', cliff: '#dfe4ff', grass: '#54d98c', cloud: '#cfd6ff', rockB: '#ff1f6e', waveA: '#12c9b8', waveB: '#ffffff', cone: '#ffab5e', lamp: '#fff0a0', wall: '#ff9b62', wall2: '#6f7bf7', win: '#9ff1ff', stone: '#a08cf2', pine: '#22b48c' } },
  { id: 'playroom', name: 'Playroom', shade: '#b29ce6', deep: '#5a3ab8', mix: 0.13, warm: '#fffdea', hi: 0.26, rim: '#ffffff', haze: '#ffe9a6', hazeK: 0.45, light: [-28, 24, 10], rings: 1, disc: '#fffbe2', sky: ['#ffab1f', '#ffd152', '#fff3c2'],
    pal: { deck: '#e2fbec', side: '#ff6a4b', path: '#ff9d3f', cream: '#fffdf4', red: '#ff4438', yellow: '#ffcb1f', teal: '#0fbf9c', pink: '#ff8dbd', blue: '#2b74ff', navy: '#2a2478', wood: '#a6efcb', post: '#8a63d6', sea: '#2b74ff', sea2: '#1d55d8', foam: '#dcf4ff', cliff: '#fff6de', grass: '#4fd07c', cloud: '#fffdf4', waveA: '#2b74ff', waveB: '#fffdf4', wall: '#ff8a5c', wall2: '#5c8dff' } },
  { id: 'dusk', name: 'Dusk', shade: '#a391bd', deep: '#23406f', mix: 0.27, warm: '#fff0c4', hi: 0.3, rim: '#9fd6d0', haze: '#f3dcae', hazeK: 0.5, light: [-30, 20, 7], rings: 1, disc: '#fff0c4', sky: ['#1d6f80', '#7fc0ae', '#fbe6b4'],
    pal: { deck: '#f0c88c', side: '#a65f3a', path: '#e3a95f', cream: '#fbeccb', red: '#cf3f2a', yellow: '#efae2c', teal: '#2c8781', pink: '#e98a78', blue: '#2f6f94', navy: '#173a56', wood: '#d08d4e', post: '#7a4630', sea: '#2a8a92', sea2: '#155870', foam: '#cfe9d6', cliff: '#fbf0d6', grass: '#8fae5e', cloud: '#fdf1d3', rockA: '#fff6ea', rockB: '#f0447c', waveA: '#1f6d86', waveB: '#f3dcae', cone: '#d98f43', lamp: '#ffe9a6', wall: '#c8694a', wall2: '#2f7480', win: '#ffe3a0', stone: '#8a7a86', pine: '#3f7a5c', gull: '#fdf6e4', wing: '#8fa3a8', tip: '#173a56', beak: '#f09a1c', crab: '#d8452b', crab2: '#f3a077', wellie: '#efb42f', walrus: '#8f6350', walrus2: '#dcbb98', suitA: '#1f4a6c', suitB: '#fbeccb', flam: '#f19a92', flam2: '#d9605f', black: '#152c40', frog: '#6f9a42', frog2: '#cfd98d', mask: '#efb42f', puff: '#f2b840', puff2: '#fbe7b8', spike: '#c26e22', white: '#fdf6e4', paper: '#dfe9dd' } },
]
export const TOKENS = Object.keys(BASE), COUNT = TOKENS.length
const rgb = h => new T.Vector3(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)), col = () => ({ value: new T.Vector3() }), num = v => ({ value: v })

export const U = { uMe: col(), uP: { value: TOKENS.map(k => rgb(BASE[k])) }, eye: col(), L: col(), uShade: col(), uDeep: col(), uWarm: col(), uRim: col(), uHaze: col(), uS0: col(), uS1: col(), uS2: col(), uDisc: col(), uMix: num(0), uHi: num(0), uHazeK: num(0), uGlow: num(0), uRings: num(0), uStars: num(0), uRound: num(0), uOpen: num(0), uT: num(0), uPx: num(1), tS: num(null), uSM: num(new T.Matrix4()), uTexel: num(1 / 4096), uInv: num(new T.Matrix4()) }
/** `open` draws the sky all the way round, for places with nothing underneath. */
export function applyScheme(l, open) {
  const p = { ...BASE, ...l.pal }; TOKENS.forEach((k, i) => U.uP.value[i].copy(rgb(p[k])))
  for (const [u, v] of [['uShade', l.shade], ['uDeep', l.deep], ['uWarm', l.warm], ['uRim', l.rim], ['uHaze', l.haze], ['uS0', l.sky[0]], ['uS1', l.sky[1]], ['uS2', l.sky[2]], ['uDisc', l.disc || '#ffffff']]) U[u].value.copy(rgb(v))
  for (const [u, v] of [['uMix', l.mix], ['uHi', l.hi], ['uHazeK', l.hazeK], ['uGlow', l.glow], ['uRings', l.rings], ['uStars', l.stars], ['uRound', l.disc ? 1 : 0]]) U[u].value = v || 0
  U.uOpen.value = open ? 1 : 0
  U.L.value.set(...l.light).normalize()
}

const HEAD = 'uniform vec3 eye, uMe, L, uShade, uDeep, uWarm, uRim, uHaze, uS0, uS1, uS2, uDisc; uniform float uOpen, uMix, uHi, uHazeK, uGlow, uRings, uStars, uRound, uT, uPx, uTexel;\n'
// Pattern edges fade over exactly one pixel, because multisampling only smooths the edges of shapes.
const LIB = `
float st(float e, float x){ float w = max(fwidth(x), 1e-5)*.75; return smoothstep(e - w, e + w, x); }
float sq(float x){ float w = max(fwidth(x), 1e-5); return clamp((.25 - abs(fract(x) - .5))/w + .5, 0., 1.); }
float ln(float x, float hw){ float w = max(fwidth(x), 1e-5); return (1. - smoothstep(hw - w*.5, hw + w, abs(fract(x + .5) - .5)))*min(1., hw*2.2/w + .12)*(1. - smoothstep(.25, .6, w)); }
float bar(float x, float hw){ float w = max(fwidth(x), 1e-5); return mix(clamp((hw - abs(fract(x) - .5))/w + .5, 0., 1.), hw*2., smoothstep(.5, 1.2, w)); }
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
`
const KIND = {
  plain: '',
  boards: 'float b = q.y/.9, i = floor(b), f = 1. - smoothstep(.12, .5, fwidth(b)); c *= 1. + (h1(i) - .5)*.09*f; c = mix(c, c*.62, max(ln(b, .022), ln((q.x + 6.*h1(i))/6., .0033)*f)*.8);',
  planks: 'float b = q.x/.6, i = floor(b), f = 1. - smoothstep(.12, .5, fwidth(b)); c *= 1. + (h1(i) - .5)*.1*f; c = mix(c, c*.6, ln(b, .03)*.8);',
  tiles: 'vec2 b = q/2.4, i = floor(b); float f = 1. - smoothstep(.12, .5, max(fwidth(b.x), fwidth(b.y))); c *= 1. + (h1(i.x + i.y*17.) - .5)*.12*f; c = mix(c, c*.62, max(ln(b.x, .009), ln(b.y, .009))*.8);',
  check: 'float a = sq(q.x/ks*.5), b = sq(q.y/ks*.5); c = mix(c, kb, a*(1. - b) + b*(1. - a));',
  stripe: 'c = mix(c, kb, sq(q.x/ks));',
  // Arrows point uphill, whichever way the ramp runs.
  'chev-z': 'c = mix(c, kb, sq((q.y - abs(q.x - ks)*.7)/2.1));', 'chev+z': 'c = mix(c, kb, sq((q.y + abs(q.x - ks)*.7)/2.1));',
  'chev-x': 'c = mix(c, kb, sq((q.x - abs(q.y - ks)*.7)/2.1));', 'chev+x': 'c = mix(c, kb, sq((q.x + abs(q.y - ks)*.7)/2.1));',
  twist: 'c = mix(c, kb, sq(vuv.x + vuv.y*ks));',
  bands: 'c = mix(c, kb, sq(vuv.y*ks + .05*sin(vuv.x*19.)));',
  gore: 'c = mix(c, kb, sq(vuv.x*ks));',
  wave: 'c = mix(c, kb, sq(vuv.x/1.15 + .22*sin(vuv.y*1.25)));',
  slash: 'c = mix(c, kb, sq((vuv.x*.8 + vuv.y)/3.4));',
  windows: 'if (an.y < .5) { vec2 b = vec2(q.x/2.2, q.y/2.9), i = floor(b); float lit = mix(step(.5, h1(i.x*3.1 + i.y*17.7 + ks)), .5, smoothstep(.35, .9, max(fwidth(b.x), fwidth(b.y)))), r = bar(b.x, .28)*bar(b.y, .3); glow = r*lit; c = mix(c, c*.82, r*(1. - lit)); c = mix(c, kb, glow); }',
  hull: 'vec2 b = q/3.2, i = floor(b), f = fract(b) - .5; float k = 1. - smoothstep(.12, .5, max(fwidth(b.x), fwidth(b.y))), e = max(fwidth(b.x), 1e-4); float h = h1(i.x + i.y*31.); c = mix(c, kb, step(.8, h)*k*.75); c *= 1. + (h - .5)*.08*k; c = mix(c, c*.72, max(ln(b.x, .008), ln(b.y, .008))*.8); vec2 g = abs(f) - .43; c = mix(c, c*.6, (1. - smoothstep(.014, .014 + e, length(g)))*k);',
  // Soft floor tiles that lock together like a jigsaw.
  mat: 'vec2 b = q/3.2, f = fract(b) - .5; float k = 1. - smoothstep(.15, .6, max(fwidth(b.x), fwidth(b.y))), x = sq(b.x*.5 + .25), y = sq(b.y*.5 + .25), a = x*(1. - y) + y*(1. - x), t = (1. - st(.13, length(f + vec2(.41, 0.))))*k + (1. - st(.13, length(f + vec2(0., .41))))*k; c = mix(c, kb, a*(1. - t) + t*(1. - a));',
  // Round studs, each with a lit edge and a shadow.
  studs: 'vec2 b = q/1.25, f = fract(b) - .5; float k = 1. - smoothstep(.15, .6, max(fwidth(b.x), fwidth(b.y))), r = length(f); c = mix(c, c*.72, (1. - st(.31, length(f - vec2(.05, .05))))*k); c = mix(c, min(ka*1.16 + .05, 1.), (1. - st(.29, r))*k); c = mix(c, ka*1.03, (1. - st(.25, r))*k);',
  // A painted frame round a pale face, with one of four shapes on it.
  block: 'vec2 f = vuv - .5, a = abs(f); float e = max(a.x, a.y), r = ks < 1.5 ? length(f)*1.12 : ks < 2.5 ? (a.x + a.y)*.82 : ks < 3.5 ? max(min(a.x, a.y)*2.7, e) : max(a.x*1.5 + f.y*.75, -f.y*1.2 + .04); c = mix(c, kb, 1. - st(.39, e)); c = mix(c, ka, 1. - st(.26, r));',
  // A pit full of balls, seen from above.
  balls: 'vec2 b = q/1.9; b.x += .5*mod(floor(b.y), 2.); vec2 i = floor(b), f = fract(b) - .5; float k = 1. - smoothstep(.12, .42, max(fwidth(b.x), fwidth(b.y))), h = h1(i.x + i.y*57.), r = length(f); vec3 m = h < .34 ? ka : h < .56 ? kb : h < .78 ? uP2 : mix(ka, uP2, .5), g = mix(m*.72, m, 1. - st(.4, length(f + vec2(.1, .1)))); g = mix(ka*.55, g, 1. - st(.49, r)); g = mix(g, vec3(1.), (1. - st(.07, length(f + vec2(.17, .19))))*.85); c = mix(ka*.62 + kb*.1 + uP2*.26, g, k);',
  solar: 'vec2 b = q/vec2(1.6, 2.4); c = mix(c, c*.82, sq(b.x*.5 + b.y*.5)); c = mix(c, kb, max(ln(b.x, .022), ln(b.y, .015)));',
  // Arrows on a belt. `vuv` is in metres, and `ks` is how fast they go.
  belt: 'c = mix(c, kb, bar((vuv.y - ks*uT + abs(vuv.x)*.7)/2.8, .16));',
  sea: 'float d = length(eye.xz - wp.xz); c = mix(c, kb, (st(26., d + 3.*sin(wp.x*.11)) + st(60., d + 5.*sin(wp.x*.07 + 2.)) + st(130., d))/3.); float r = wp.z/2.6, i = floor(r), b = fract(wp.x/15. + h1(i) + uT*.018*(h1(i + 9.) - .3)); float gl = abs(fract(r) - .5) - .17*sin(3.1416*clamp((b - .15)/.45, 0., 1.)); c = mix(c, uP2, (1. - smoothstep(0., max(fwidth(gl), .001)*1.5, gl + .012))*step(.15, b)*step(b, .6)*(1. - smoothstep(.2, .5, fwidth(r)))*.85);',
}
const VERT = `in float ta, tb, ts; uniform vec3 uP[${COUNT}]; uniform mat4 uSM; out vec3 wp, wn, sc; out vec2 vuv; flat out vec3 ka, kb, uP2; flat out float ks;
void main(){ vec4 w = modelMatrix*vec4(position, 1.); wp = w.xyz; wn = mat3(modelMatrix)*normal; vuv = uv; ks = ts; ka = uP[int(ta + .5)]; kb = uP[int(tb + .5)]; uP2 = uP[${TOKENS.indexOf('foam')}]; vec4 s = uSM*vec4(w.xyz + normalize(wn)*.05, 1.); sc = s.xyz*.5 + .5; gl_Position = projectionMatrix*viewMatrix*w; }`
// A round window through anything glossy that comes between the camera and the player, which means rivals.
const WINDOW = `
  vec3 pm = uMe - eye; float t = clamp(dot(wp - eye, pm)/dot(pm, pm), 0., 1.), r = length(wp - eye - pm*t) - .15 - .8*t;
  col.a = max(clamp(r/max(fwidth(r), 1e-4) + .5, 0., 1.), clamp((t - .8)/max(fwidth(t), 1e-5) + .5, 0., 1.)); if (col.a <= 0.) discard;`
// More shadow samples give a rounder shadow edge. Phones get fewer.
const TAPS = matchMedia('(pointer: coarse)').matches ? 3 : 5
const FRAG = (kind, o) => `${HEAD}uniform highp sampler2DShadow tS; in vec3 wp, wn, sc; in vec2 vuv; flat in vec3 ka, kb, uP2; flat in float ks; out vec4 col;${LIB}
void main(){
  vec3 n = normalize(wn); if (!gl_FrontFacing) n = -n;
  vec3 an = abs(normalize(wn)), v = normalize(eye - wp), c = ka; vec2 q = an.y > .5 ? wp.xz : an.x > an.z ? wp.zy : wp.xy; float glow = ${o.glow ? '1.' : '0.'}; ${KIND[kind]}
  vec3 raw = c; float nl = dot(n, L), w = clamp(fwidth(nl), .003, .1), term = smoothstep(-w, w, nl - .07), sh = 1.;
  ${o.air ? 'c = mix(mix(c, uS2*.9, .45), c, term);' : `if (all(greaterThan(sc, vec3(.002))) && all(lessThan(sc, vec3(.998)))) { sh = 0.; for (int i = 0; i < ${TAPS * TAPS}; i++) sh += texture(tS, vec3(sc.xy + (vec2(i%${TAPS}, i/${TAPS}) - ${(TAPS - 1) / 2}.)*uTexel*1.6, sc.z)); sh /= ${TAPS * TAPS}.; float k = clamp(fwidth(sh)*.8, .05, .5); sh = smoothstep(.5 - k, .5 + k, sh); }
  float lit = min(term, sh); c = mix(mix(c*uShade, uDeep, uMix), mix(c, uWarm, smoothstep(-w, w, nl - .6)*lit*uHi), lit);
  ${o.gloss ? 'float fr = 1. - max(dot(n, v), 0.), a = max(fwidth(fr), .004); c = mix(c, mix(raw, uRim, .6), smoothstep(-a, a, fr - .66)*(1. - lit)*.75);' : ''}
  c = mix(c, raw, glow*uGlow);`}
  c = mix(c, uHaze, (1. - exp(-max(length(eye - wp) - 30., 0.)/210.))*uHazeK*(1. - glow*uGlow*.6)${o.air ? '*.3' : ''}); col = vec4(c, 1.);${o.gloss ? WINDOW : ''} }`
const cache = {}
export function material(kind, o) {
  const k = kind + JSON.stringify(o); return cache[k] ||= new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, vertexShader: VERT, fragmentShader: FRAG(kind, o), side: o.both ? T.DoubleSide : T.FrontSide, alphaToCoverage: !!o.gloss })
}
export const skyMat = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'uniform mat4 uInv; out vec3 dir; void main(){ vec4 a = uInv*vec4(position.xy, 1., 1.), b = uInv*vec4(position.xy, -1., 1.); dir = a.xyz/a.w - b.xyz/b.w; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: `${HEAD}in vec3 dir; out vec4 col;${LIB}
void main(){ vec3 d = normalize(dir), c; float high = mix(d.y, abs(d.y), uOpen); float a = acos(clamp(dot(d, normalize(vec3(-.42, .1 + uStars*.34, -1.))), -1., 1.));
  if (uRings > .5) { float t = a/.17, w = max(fwidth(t), 1e-4), i = floor(t) + smoothstep(1. - w*1.5, 1., fract(t)), g = clamp(i/8., 0., 1.); c = g < .5 ? mix(uS2, uS1, g*2.) : mix(uS1, uS0, g*2. - 1.); }
  else { c = mix(uS2, uS1, smoothstep(-.02, .2, high)); c = mix(c, uS0, smoothstep(.12, .62, high)); }
  if (uStars > .5) { vec2 p = vec2(atan(d.x, -d.z), asin(d.y))*16., i = floor(p); float h = h1(i.x + i.y*57.); vec2 o = vec2(h1(h*9.), h1(h*21.))*.6 + .2; float r = length(fract(p) - o), e = max(fwidth(p.y), 1e-4); c = mix(c, vec3(1., .95, .85), (1. - smoothstep(.035*h, .035*h + e, r))*step(.62, h)*smoothstep(.08, .4, high)); }
  if (uRound > .5) { float e = max(fwidth(a), 1e-4); c = mix(c, uDisc, 1. - smoothstep(.085 - e, .085 + e, a)); }
  col = vec4(c, 1.); }` })
