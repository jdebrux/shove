// Sends courses out and takes them in. Whatever comes in is hostile until it has been checked here.
import { KEYS, PARTS, rowOf } from './parts.js'
import { trimmed } from './names.js'

/** The most a course can be once unpacked, which is what the rules allow, and the longest link that chat apps leave whole. */
export const MOST_BYTES = 1_000_000, MOST_LINK = 8000
const MOST_PACKED = 200_000, MOST_DEEP = 12, MOST_PARTS = 2000, FAR = 5000
/** How much floor, wall and fence a page can draw without stopping, in metres, and how big a course can be from side to side. */
const MOST_METRES = 24_000, MOST_ACROSS = 1500
export class Refused extends Error {}
const no = text => { throw new Refused(text) }, BAD = 'That is not a course, or part of it is missing.', BIG = 'That course is too big to open.'

const squeeze = async (bytes, stream, most) => {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader(), all = []; let size = 0
  // A small file can unpack into an endless one, so this stops as soon as there is too much.
  for (;;) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > most) { reader.cancel().catch(() => {}); no(BIG) } all.push(value) }
  const out = new Uint8Array(size); let at = 0; for (const c of all) { out.set(c, at); at += c.length } return out
}
/** Packs a level into letters that are safe in a link. */
export async function pack(level) {
  const bytes = await squeeze(new TextEncoder().encode(JSON.stringify(level)), new CompressionStream('deflate-raw'), Infinity); let s = ''; for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}
/** Unpacks a link into the level it holds. */
export async function unpack(text) {
  if (text.length > MOST_PACKED) no(BIG); if (!/^[\w-]+$/.test(text)) no(BAD)
  let bytes; try { bytes = Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)) } catch { no(BAD) }
  let out; try { out = await squeeze(bytes, new DecompressionStream('deflate-raw'), MOST_BYTES) } catch (e) { if (e instanceof Refused) throw e; no(BAD) }
  return vet(out)
}

/** How deep the brackets go, without reading it all as JSON first, because very deep ones can stop a page. */
function deep(bytes) { let now = 0, most = 0, quoted = false; for (let i = 0; i < bytes.length; i++) { const c = bytes[i]; if (quoted) { if (c === 92) i++; else if (c === 34) quoted = false } else if (c === 34) quoted = true; else if (c === 91 || c === 123) most = Math.max(most, ++now); else if (c === 93 || c === 125) now-- } return most }
const real = v => typeof v === 'number' && v > -FAR && v < FAR, plain = v => !!v && typeof v === 'object' && !Array.isArray(v), spot = p => plain(p) && real(p.x) && real(p.z)
/** Whether a part has everything its row makes, of the same kind. */
function whole(r, p) { const like = r.make({ x: 0, y: 0, z: 0 }); return Object.entries(like).every(([k, v]) => { const got = p[k] ?? r.bare?.[k]; return plain(v) ? spot(got) : typeof v === 'number' ? real(got) : typeof got === typeof v }) }

/** Checks a level enough to be drawn and changed. It may still be unfinished, so a race MUST also ask the rules. */
export function vet(bytes) {
  if (bytes.length > MOST_BYTES) no(BIG); if (deep(bytes) > MOST_DEEP) no(BAD)
  let l; try { l = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) } catch { no(BAD) }
  if (!plain(l) || typeof l.name !== 'string' || !real(l.sea) || !Array.isArray(l.route) || !Array.isArray(l.blocks)) no(BAD)
  if (l.route.length < 2 || l.route.length > MOST_PARTS || !l.route.every(spot) || !Number.isInteger(l.finish) || l.finish < 1 || l.finish >= l.route.length) no(BAD)
  if (l.detours !== undefined && !(Array.isArray(l.detours) && l.detours.length < 200 && l.detours.every(d => plain(d) && typeof d.gear === 'string' && Number.isInteger(d.from) && d.from >= 0 && Array.isArray(d.points) && d.points.length < 500 && d.points.every(spot)))) no(BAD)
  let count = 0, metres = 0, x0 = 0, x1 = 0, z0 = 0, z1 = 0
  for (const key of KEYS) {
    const list = l[key]; if (list === undefined || key === 'steps') continue; if (!Array.isArray(list)) no(BAD); if ((count += list.length) > MOST_PARTS) no(BIG)
    for (const p of list) {
      const r = plain(p) && (rowOf(key, p) ?? PARTS.find(r => r.key === key)); if (!r || !whole(r, p)) no(BAD)
      const b = r.shape.box({ ...r.bare, ...p }); metres += b.x1 - b.x0 + b.z1 - b.z0 + b.y1 - b.y0; x0 = Math.min(x0, b.x0); x1 = Math.max(x1, b.x1); z0 = Math.min(z0, b.z0); z1 = Math.max(z1, b.z1)
      if (!(Math.max(b.x1 - b.x0, b.z1 - b.z0) < MOST_ACROSS) || !(metres < MOST_METRES)) no(BIG)
    }
  }
  if (x1 - x0 > MOST_ACROSS * 2 || z1 - z0 > MOST_ACROSS * 2) no(BIG)
  return { ...l, name: trimmed(l.name) || 'A course', place: typeof l.place === 'string' ? l.place : 'pier', colours: typeof l.colours === 'string' ? l.colours : 'day' }
}
export const bytesOf = level => new TextEncoder().encode(JSON.stringify(level))
/** Whether a course could be opened again once it is saved. */
export const fits = level => { try { vet(bytesOf(level)); return true } catch { return false } }

/** Offers a level as a file. */
export function save(level) { const url = URL.createObjectURL(new Blob([bytesOf(level)], { type: 'application/json' })), a = Object.assign(document.createElement('a'), { href: url, download: `${level.name.replace(/[^\p{L}\p{N} -]/gu, '').trim().slice(0, 40) || 'course'}.shove.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000) }
/** Asks for a file, and returns the level in it. */
export function openFile() {
  return new Promise((good, bad) => { const i = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' }); i.addEventListener('change', async () => { try { const f = i.files[0]; if (!f) return; if (f.size > MOST_BYTES) no(BIG); good(vet(new Uint8Array(await f.arrayBuffer()))) } catch (e) { bad(e instanceof Refused ? e : new Refused(BAD)) } }); i.click() })
}
