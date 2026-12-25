// The whole thing on this computer: a practice copy of Arbitrum One, our contracts on it, two shops
// with their offers posted, and the app. One command: npm run practice
import { giveUsdc, passTime, people, startPracticeChain } from './chain.ts'
import { court } from './jurors.ts'
import { madeUpVault, stillwater } from './stillwater.ts'
import { readJson, serveApp, type Steps } from '../app/serve.ts'
import { shops } from '../app/src/shops.ts'
import { factsSeal } from '../zk/vault.ts'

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

// ---------------------------------------------------------------- what only a practice copy can do

const steps: Steps = {
  // Simulated jurors: real Kleros contracts, made-up votes. The app says so wherever it shows them.
  jurors: async ({ caseId, answer }) => { await judges.vote(BigInt(caseId), BigInt(answer), 'Simulated vote on a practice chain'); return { ok: true } },
  wait: async ({ seconds }) => { await passTime(chain, Number(seconds)); return { ok: true } },
  // Simulated ID office: on a real network it would look at the card before vouching for the seal.
  vouch: async ({ seal }) => { await s.checkedList.send(issuer, 'vouch', [BigInt(seal)]); return { ok: true } },
}

const app = await serveApp({
  port: Number(process.env.PORT ?? 5173), everywhere: true, network: () => deployment, steps,
  async rpc(request, response) {
    const reply = await fetch(chain.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(await readJson(request)) })
    response.writeHead(reply.status, { 'content-type': 'application/json' }).end(await reply.text())
  },
})
const close = async () => { await app.close(); await chain.stop(); process.exit() }
process.on('SIGINT', close); process.on('SIGTERM', close)
