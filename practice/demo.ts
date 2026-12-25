// The same app as `npm run practice`, on the recorded chain of the website instead of a fresh copy of
// Arbitrum One: npm run demo. It starts in a second and needs no public node, so it cannot be held up
// by one. Everybody who opens this address shares the chain, and it begins anew with every start.
import { readFileSync } from 'node:fs'
import { lineTo } from './flows.ts'
import { practiceSteps } from './steps.ts'
import { proverFiles } from './stillwater.ts'
import { readJson, serveApp } from '../app/serve.ts'
import { startEngine } from '../app/src/chain/engine.ts'
import { offersNow } from '../app/src/chain/offers.ts'
import { Recording, type Snapshot } from '../app/src/chain/state.ts'
import { calls } from '../app/src/stillwater.ts'

const snapshot: Snapshot = JSON.parse(readFileSync(new URL('../app/public/chain.json', import.meta.url), 'utf8'))
const run = `${Date.now()}`
const base = new Recording(snapshot)
const engine = startEngine({ base, block: snapshot.block, time: snapshot.time, run, now: () => Date.now() / 1000 })
const chain = lineTo(engine)
const s = calls(chain, snapshot.deployment.addresses, proverFiles)
const deployment = await offersNow(snapshot.deployment, s)

const reply = async ({ id, method, params }: { id: unknown; method: string; params?: any }) => {
  const known = base.holes.size
  const answer = await engine.request({ method, params }).then((result) => ({ result: result ?? null }), ({ code = -32000, message, data }) => ({ error: { code, message, data } }))
  if (base.holes.size > known) console.log(`${method} read something that is not in the recording`)
  return { jsonrpc: '2.0', id, ...answer }
}
const app = await serveApp({
  port: Number(process.env.PORT ?? 5173), everywhere: true, network: () => ({ ...deployment, run }), steps: practiceSteps(chain, s),
  async rpc(request, response) {
    const asked = await readJson(request)
    const body = Array.isArray(asked) ? await Promise.all(asked.map(reply)) : await reply(asked)
    response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(body))
  },
})
const close = async () => { await app.close(); process.exit() }
process.on('SIGINT', close); process.on('SIGTERM', close)
