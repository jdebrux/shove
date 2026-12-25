// Serves build/site. `npm start` uses port 4173, and the browser checks pick any free port.
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'

const site = path.resolve(import.meta.dirname, '../build/site')
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' }

/** Answers only on this computer. */
export async function serve(port = 0) {
  const server = http.createServer((q, r) => {
    const name = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(site, name === '/' ? 'index.html' : name)
    if (!f.startsWith(site + path.sep) || !fs.statSync(f, { throwIfNoEntry: false })?.isFile()) { r.statusCode = 404; return r.end() }
    r.setHeader('content-type', TYPE[path.extname(f)] ?? 'application/octet-stream'); r.setHeader('cache-control', 'no-store'); r.end(fs.readFileSync(f))
  }).listen(port, '127.0.0.1')
  await new Promise((good, bad) => { server.once('listening', good); server.once('error', bad) })
  return { server, url: `http://127.0.0.1:${server.address().port}/` }
}

if (process.argv[1] === import.meta.filename) console.log(`Playing at ${(await serve(4173)).url}`)
