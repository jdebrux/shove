// Keeps courses on this device. Every course has its own entry, so saving one can never harm another.
const LIST = 'shoveCourses', ONE = 'shoveCourse.', BIN = 5
const read = (key, or) => { try { return JSON.parse(localStorage[key]) ?? or } catch { return or } }
const fresh = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => (b % 36).toString(36)).join('')
const write = (key, v) => { try { localStorage[key] = JSON.stringify(v); return true } catch { return false } }

/** The list on the device, checked, because anything can write there. */
function index() {
  const l = read(LIST, {}), good = a => (Array.isArray(a) ? a : []).filter(c => c && /^[a-z0-9]{6}$/.test(c.id) && typeof c.name === 'string').map(({ id, name, rev, at }) => ({ id, name: name.slice(0, 60), rev: +rev || 0, at: +at || 0 }))
  return { all: good(l.all), bin: good(l.bin), open: typeof l.open === 'string' ? l.open : '', taught: !!l.taught }
}
export const store = {
  list: () => index().all, bin: () => index().bin, open: () => index().open,
  get taught() { return index().taught }, set taught(v) { write(LIST, { ...index(), taught: v }) },
  /** The level as it was saved, or null. It MUST go through the same checks as a stranger's. */
  text: id => { try { return localStorage[ONE + id] ?? null } catch { return null } },
  /** Saves a course, and returns its id, or null if there is no room. */
  save(id, level) {
    const l = index(), old = l.all.find(c => c.id === id), entry = { id: old?.id ?? fresh(), name: level.name, rev: (old?.rev ?? 0) + 1, at: Date.now() }
    if (!write(ONE + entry.id, level)) return null
    return write(LIST, { ...l, all: old ? l.all.map(c => c === old ? entry : c) : [entry, ...l.all], open: entry.id }) ? entry.id : null
  },
  chosen(id) { write(LIST, { ...index(), open: id }) },
  /** Puts a course in the bin, where the last few are kept. */
  remove(id) {
    const l = index(), gone = l.all.find(c => c.id === id); if (!gone) return
    const bin = [gone, ...l.bin]; for (const c of bin.splice(BIN)) try { localStorage.removeItem(ONE + c.id) } catch {}
    write(LIST, { ...l, all: l.all.filter(c => c !== gone), bin, open: l.open === id ? '' : l.open })
  },
  restore(id) { const l = index(), back = l.bin.find(c => c.id === id); if (back) write(LIST, { ...l, all: [back, ...l.all], bin: l.bin.filter(c => c !== back) }) },
}
