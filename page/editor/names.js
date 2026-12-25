/** A name that fits what the rules allow: 60 bytes, and nothing that cannot be seen. */
export function trimmed(text) { let s = [...String(text).slice(0, 400).replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, 60).join(''); while (new TextEncoder().encode(s).length > 60) s = [...s].slice(0, -1).join(''); return s.trim() }
