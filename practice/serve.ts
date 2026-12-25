// The whole thing on this computer: a practice copy of Arbitrum One, our contracts on it, two shops
// with their offers posted, and the app. One command: npm run practice
import { people, startPracticeChain } from './chain.ts'
import { seed } from './seed.ts'
import { practiceSteps } from './steps.ts'
import { readJson, serveApp } from '../app/serve.ts'
import { shops } from '../app/src/shops.ts'

console.log('Copying Arbitrum One. The first time takes about a minute and a half.')
const chain = await startPracticeChain(Number(process.env.CHAIN_PORT ?? 8545))
const { ana, shop, issuer } = people
const { s, deployment } = await seed(chain, people)
const steps = practiceSteps(chain, s, issuer)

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
  await steps.jurors({ caseId: String((await s.order(id)).disputeId), answer: 2 })
  await s.deal.send(shop, 'acceptRuling', [id])
}
await chain.test.revert({ id: before })
const run = `${Date.now()}`

const app = await serveApp({
  port: Number(process.env.PORT ?? 5173), everywhere: true, network: () => ({ ...deployment, run }), steps,
  async rpc(request, response) {
    const reply = await fetch(chain.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(await readJson(request)) })
    response.writeHead(reply.status, { 'content-type': 'application/json' }).end(await reply.text())
  },
})
const close = async () => { await app.close(); await chain.stop(); process.exit() }
process.on('SIGINT', close); process.on('SIGTERM', close)
