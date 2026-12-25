// Unpacks courses that are made to do harm. Each limit MUST stop them before they cost anything, and not only refuse them afterwards.
import assert from 'node:assert/strict'
import zlib from 'node:zlib'
import { example } from '../../page/editor/sets.js'
import { MOST_BYTES, bytesOf, pack, unpack, vet } from '../../page/editor/share.js'

// Counts what comes out of every unpacking, because a refusal looks the same however late it comes.
const Real = globalThis.DecompressionStream; let out = 0, opened = 0
globalThis.DecompressionStream = class { constructor(kind) { opened++; const real = new Real(kind), count = new TransformStream({ transform(chunk, to) { out += chunk.length; to.enqueue(chunk) } }); return { writable: real.writable, readable: real.readable.pipeThrough(count) } } }
const refused = async (text, why) => { out = opened = 0; await assert.rejects(unpack(text), e => why.test(e.message) || assert.fail(`refused with “${e.message}”`)) }

const bomb = zlib.deflateRawSync(Buffer.alloc(100_000_000)).toString('base64url')
await refused(bomb, /too big/); assert.ok(out < MOST_BYTES * 3, `a bomb was let out as far as ${out} bytes`); const most = out
await refused('A'.repeat(1_500_000), /too big/); assert.equal(opened, 0, 'a link that is too long is never unpacked')

const course = example(), huts = many => ({ ...course, blocks: [...course.blocks, ...Array.from({ length: many }, (_, i) => ({ x0: i % 40 * 30 - 600, x1: i % 40 * 30 - 580, z0: 100 + (i / 40 | 0) * 30, z1: 120 + (i / 40 | 0) * 30, y: 3, look: 'Huts' }))] })
assert.throws(() => vet(bytesOf(huts(1500))), /too big/, 'more than a page can draw'); vet(bytesOf(huts(200)))
assert.deepEqual(await unpack(await pack(course)), JSON.parse(JSON.stringify(course)), 'a good course comes through whole')
console.log(`ok   editor hostile: a bomb of 100 MB was stopped after ${(most / 1e6).toFixed(1)} MB`)
