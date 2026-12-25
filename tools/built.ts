// Serves the built site the way Vercel does: static files, and one function for the assistants.
//   node tools/built.ts [port] [folder]     folder: app/dist, or .vercel/output/static after `vercel build`
// Without a Claude key it answers with the recorded conversations. API=http://localhost:5173 sends the
// assistants' requests to a running app instead. HOST=0.0.0.0 lets a phone on the same Wi-Fi open it.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'
import { openPurse, visitorOf } from '../app/server/limit.ts'
import { TALKING_PACE, handle } from '../app/server/routes.ts'
import { TALK_HEADERS, talk } from '../app/server/talk.ts'

const types: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.mp4': 'video/mp4' }

export async function serveBuilt(port: number, folder: string, api = process.env.API): Promise<Server> {
  const notes = new Map<string, unknown>()
  const purse = openPurse({ get: async (k) => notes.get(k), set: async (k, v) => notes.set(k, v) })
  const server = createServer(async (request, response) => {
    const path = decodeURIComponent((request.url ?? '/').split('?')[0])
    if (path.startsWith('/api/')) {
      let text = ''
      for await (const part of request) text += part
      if (api) {
        const reply = await fetch(api + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: text }).catch(() => null)
        if (!reply) return response.writeHead(502, { 'content-type': 'application/json' }).end('{"error":"The assistants are not there."}')
        return response.writeHead(reply.status, { 'content-type': reply.headers.get('content-type') ?? 'application/json' }).end(await reply.text())
      }
      if (path === '/api/talk') {
        const spoken = await talk(JSON.parse(text || 'null'), { visitor: visitorOf(request.socket.remoteAddress), purse })
        if (!('parts' in spoken)) return response.writeHead(spoken.status, { 'content-type': 'application/json' }).end(JSON.stringify({ error: spoken.error }))
        response.writeHead(200, TALK_HEADERS)
        for await (const part of spoken.parts) { if (response.destroyed) break; response.write(`${JSON.stringify(part)}\n`) }
        return response.end()
      }
      const { status, body } = await handle(path, JSON.parse(text || 'null'), { visitor: visitorOf(request.socket.remoteAddress), purse, pace: Number(process.env.PACE ?? TALKING_PACE) })
      return response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body))
    }
    const file = join(folder, normalize(path === '/' ? '/index.html' : path))
    if (!file.startsWith(folder) || !existsSync(file) || !statSync(file).isFile()) return response.writeHead(404, { 'content-type': 'text/plain' }).end('Not here')
    const { size } = statSync(file), type = types[extname(file)] ?? 'application/octet-stream'
    // Safari plays a film only when it can ask for a part of it.
    const part = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '')
    if (part && Number(part[1]) < size) {
      const start = Number(part[1]), end = Math.min(part[2] ? Number(part[2]) : size - 1, size - 1)
      response.writeHead(206, { 'content-type': type, 'content-length': end - start + 1, 'content-range': `bytes ${start}-${end}/${size}`, 'accept-ranges': 'bytes' })
      return void createReadStream(file, { start, end }).pipe(response)
    }
    response.writeHead(200, { 'content-type': type, 'content-length': size, 'accept-ranges': 'bytes' })
    createReadStream(file).pipe(response)
  })
  await new Promise<void>((done) => server.listen(port, process.env.HOST ?? 'localhost', done))
  return server
}

if (import.meta.main) {
  const [port = '5400', folder = 'app/dist'] = process.argv.slice(2)
  await serveBuilt(Number(port), resolve(folder))
  console.log(`The built site: http://localhost:${port}`)
}
