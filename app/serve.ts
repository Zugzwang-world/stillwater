// Serves the app on this computer, with the two assistants and a line to a chain. The practice copy
// and the real run both use this, and each brings its own line and its own extra steps.
import { networkInterfaces } from 'node:os'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { createServer, type Plugin, type ViteDevServer } from 'vite'

export type Steps = Record<string, (input: any) => Promise<unknown>>
const MOST_ANSWERS = 1500 // from Claude, until the next start, so that nobody on the same Wi-Fi can empty the account

export async function readJson(request: IncomingMessage) {
  let text = ''
  for await (const part of request) { text += part; if (text.length > 2_000_000) throw new Error('Too long') }
  return text ? JSON.parse(text) : {}
}
const answer = (response: ServerResponse, status: number, body: unknown) => {
  response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body))
}

export async function serveApp({ port, everywhere, network, rpc, steps = {}, ready }: {
  port: number
  everywhere: boolean // also for a phone on the same Wi-Fi
  network(): unknown
  rpc(request: IncomingMessage, response: ServerResponse): Promise<void>
  steps?: Steps
  ready?(server: ViteDevServer): Promise<void>
}) {
  let answers = 0
  const services: Plugin = {
    name: 'stillwater-services',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const path = (request.url ?? '').split('?')[0]
        try {
          if (path === '/network.json') answer(response, 200, network())
          else if (path === '/rpc') await rpc(request, response)
          else if (path.startsWith('/practice/')) {
            const act = steps[path.slice('/practice/'.length)]
            if (!act) return answer(response, 404, { error: 'This step exists only on the practice copy.' })
            answer(response, 200, await act(await readJson(request)))
          } else if (path.startsWith('/api/')) {
            if (++answers > MOST_ANSWERS) return answer(response, 429, { error: 'The assistants have answered enough for now. Restart the app to go on.' })
            if (path === '/api/talk') {
              const { talk, TALK_HEADERS } = await server.ssrLoadModule('/server/talk.ts')
              const reply = await talk(await readJson(request))
              if (!reply.parts) return answer(response, reply.status, { error: reply.error })
              response.writeHead(200, TALK_HEADERS)
              for await (const part of reply.parts) { if (response.destroyed) break; response.write(`${JSON.stringify(part)}\n`) }
              return response.end()
            }
            const { handle } = await server.ssrLoadModule('/server/routes.ts')
            const { status, body } = await handle(path, await readJson(request))
            answer(response, status, body)
          } else next()
        } catch (error) {
          console.error(path, String(error).slice(0, 400))
          if (!response.headersSent) answer(response, 500, { error: String((error as Error).message ?? error).slice(0, 300) })
        }
      })
    },
  }
  const app = await createServer({ configFile: new URL('vite.config.ts', import.meta.url).pathname, plugins: [services], server: { port, strictPort: true, host: everywhere ? true : 'localhost' } })
  await ready?.(app)
  await app.listen()
  const near = everywhere && Object.values(networkInterfaces()).flat().find((n) => n?.family === 'IPv4' && !n.internal)?.address
  console.log(`Ready: http://localhost:${port}${near ? `   On a phone on the same Wi-Fi: http://${near}:${port}` : ''}`)
  if (!process.env.ANTHROPIC_API_KEY) console.log('No ANTHROPIC_API_KEY, so the two assistants cannot talk. Everything else works.')
  return app
}
