// The whole thing on this computer: a practice copy of Arbitrum One, our contracts on it, two shops
// with their offers posted, and the app. One command: npm run practice
import { writeFileSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { createServer, type Plugin } from 'vite'
import { giveUsdc, passTime, people, startPracticeChain } from './chain.ts'
import { court } from './jurors.ts'
import { madeUpVault, stillwater } from './stillwater.ts'
import { shops } from '../app/src/shops.ts'
import { factsSeal } from '../zk/vault.ts'

const PORT = Number(process.env.PORT ?? 5173)
console.log('Copying Arbitrum One. The first time takes about a minute and a half.')
const chain = await startPracticeChain(8545)
const { deployer, ana, shop, stranger, issuer } = people
const first = await chain.pub.getBlockNumber()
const s = await stillwater(chain, deployer, issuer.address)

// Ana's entry should be one of several, and each shop posts its offers before anybody asks.
for (let i = 0; i < 3; i++) {
  const [own, checked] = [madeUpVault(), madeUpVault()]
  await s.join(deployer, own)
  await s.checkedList.send(issuer, 'vouch', [factsSeal(checked)])
  await s.join(deployer, checked, s.checkedList)
}
const shopWallets = { 'linen-house': shop, 'river-club': stranger } as Record<string, typeof shop>
const offers: Record<string, Record<string, number>> = {}
for (const place of shops) {
  offers[place.id] = {}
  for (const c of place.choices) {
    offers[place.id][c.key] = Number(await s.postTerms(shopWallets[place.id], { ...c.offer, list: s[place.list].address }))
  }
}
await giveUsdc(chain, ana.address, 500_000_000n)
const judges = await court(chain, await s.deal.read('core'))

// Kleros' data is read from the real network the first time it is needed, which is slow. So three
// cases run once now and are then undone. Their data stays on this computer.
const before = await chain.test.snapshot()
const plain = await s.postTerms(shop, { ...shops[0].choices[0].offer, asks: [] })
await s.approve(ana, 100_000_000n)
for (let i = 0; i < 3; i++) {
  await s.deal.send(ana, 'pay', [plain])
  const id = (await s.deal.read('counts'))[1] - 1n
  await s.deal.send(shop, 'pack', [id, plain])
  await s.deal.send(ana, 'openCase', [id, 'A trial run'], await s.deal.read('caseFee'))
  await judges.vote((await s.order(id)).disputeId, 2n, 'A trial run')
  await s.deal.send(shop, 'acceptRuling', [id])
}
await chain.test.revert({ id: before })

const deployment = {
  network: 'practice', chainId: 31337, run: `${Date.now()}`, block: String(first),
  addresses: { usdc: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831', deal: s.deal.address, list: s.list.address, checkedList: s.checkedList.address },
  people: { ana: ana.address, relayer: deployer.address, shops: Object.fromEntries(shops.map((p) => [p.id, shopWallets[p.id].address])) },
  offers,
}
writeFileSync(new URL('../app/public/practice.json', import.meta.url), JSON.stringify(deployment, null, 1) + '\n')

// ---------------------------------------------------------------- what only a practice copy can do

const practice: Record<string, (input: any) => Promise<unknown>> = {
  // Simulated jurors: real Kleros contracts, made-up votes. The app says so wherever it shows them.
  jurors: async ({ caseId, answer }) => { await judges.vote(BigInt(caseId), BigInt(answer), 'Simulated vote on a practice chain'); return { ok: true } },
  wait: async ({ seconds }) => { await passTime(chain, Number(seconds)); return { ok: true } },
  // Simulated ID office: on a real network it would look at the card before vouching for the seal.
  vouch: async ({ seal }) => { await s.checkedList.send(issuer, 'vouch', [BigInt(seal)]); return { ok: true } },
}

const read = async (request: IncomingMessage) => {
  let text = ''
  for await (const part of request) { text += part; if (text.length > 2_000_000) throw new Error('Too long') }
  return text ? JSON.parse(text) : {}
}
const answer = (response: ServerResponse, status: number, body: unknown) => {
  response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body))
}
const services: Plugin = {
  name: 'stillwater-services',
  configureServer(server) {
    server.middlewares.use(async (request, response, next) => {
      const path = (request.url ?? '').split('?')[0]
      try {
        if (path === '/rpc') {
          const reply = await fetch(chain.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(await read(request)) })
          response.writeHead(reply.status, { 'content-type': 'application/json' }).end(await reply.text())
        } else if (path.startsWith('/practice/')) {
          const act = practice[path.slice('/practice/'.length)]
          if (!act) return answer(response, 404, { error: 'No such practice step' })
          answer(response, 200, await act(await read(request)))
        } else if (path.startsWith('/api/')) {
          const { handle } = await server.ssrLoadModule('/server/routes.ts')
          const { status, body } = await handle(path, await read(request))
          answer(response, status, body)
        } else next()
      } catch (error) {
        console.error(path, String(error).slice(0, 400))
        answer(response, 500, { error: String((error as Error).message ?? error).slice(0, 300) })
      }
    })
  },
}

const app = await createServer({ configFile: new URL('../app/vite.config.ts', import.meta.url).pathname, plugins: [services], server: { port: PORT, strictPort: true, host: true } })
await app.listen()
const near = Object.values(networkInterfaces()).flat().find((n) => n?.family === 'IPv4' && !n.internal)?.address
console.log(`Ready: http://localhost:${PORT}${near ? `   On a phone on the same Wi-Fi: http://${near}:${PORT}` : ''}`)
if (!process.env.ANTHROPIC_API_KEY) console.log('No ANTHROPIC_API_KEY, so the two assistants cannot talk. Everything else works.')
const close = async () => { await app.close(); await chain.stop(); process.exit() }
process.on('SIGINT', close); process.on('SIGTERM', close)
