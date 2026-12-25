// One command: every way an order can end, on a practice copy of Arbitrum One. Our contract opens
// the cases at Kleros, reads each ruling back and moves the USDC by it. Run it with: npm run endings
// The check of the chain inside the web page (page-check.ts) plays the same ten endings there.
import { createRequire } from 'node:module'
import { formatEther, parseAbiItem, parseEventLogs, type Account, type TransactionReceipt } from 'viem'
import { DISPUTE_RESOLVER, EVIDENCE_MODULE, JURORS, giveUsdc, passTime, people, startPracticeChain, type Chain } from './chain.ts'
import { court } from './jurors.ts'
import { anasFacts, madeUpVault, shirtOffer, stillwater } from './stillwater.ts'
import type { Stillwater } from '../app/src/stillwater.ts'
import { newSecret, type Vault } from '../zk/vault.ts'

// Kleros' own check of a case text, from its SDK. A case that fails it cannot be shown to jurors.
const klerosCheck = createRequire(import.meta.url)('../node_modules/@kleros/kleros-sdk/lib/src/dataMappings/utils/disputeDetailsSchema.js').default

const PRICE = 12_500_000n
export type Players = Record<'deployer' | 'ana' | 'shop' | 'stranger', Account>

/** Plays all ten. M and L are the numbers of the shop's posted offers. */
export async function playEndings(chain: Chain, { deployer, ana, shop, stranger }: Players, s: Stillwater, M: bigint, L: bigint, say: (line: string) => void = console.log) {
  const { deal, usdcOf } = s
  const usdc = (n: bigint) => (Number(n) / 1e6).toFixed(2)
  await s.approve(ana, PRICE * 20n)

  const rules = [{ shop: shop.address, switches: { 1: 'prove', 2: 'prove', 3: 'prove', 4: 'prove' } as const, questions: shirtOffer('M').asks }]
  const honest: Vault = { secret: newSecret(), facts: anasFacts, pages: rules }
  const mistaken: Vault = { ...honest, secret: newSecret(), facts: { ...anasFacts, 1: 1010 } } // she is really 108 cm
  await s.join(deployer, madeUpVault())
  const { entry: honestEntry } = await s.join(deployer, honest)
  const { entry: mistakenEntry } = await s.join(deployer, mistaken)

  const fee: bigint = await deal.read('caseFee')
  const judges = await court(chain, await deal.read('core'))
  say(`Kleros' Agentic Commerce Court asks ${formatEther(fee)} ETH for a case with ${JURORS} jurors. Rulings below are simulated.\n`)

  async function refuses(what: string, attempt: Promise<unknown>, by: string) {
    const error = await attempt.then(() => null, (e) => e)
    const name = String(error).match(/Error: (\w+)\(/)?.[1]
    if (name !== by) throw new Error(`${what}: expected ${by}, got ${name ?? error ?? 'accepted'}`)
    say(`   refused: ${what}`)
  }

  const request = parseAbiItem('event DisputeRequest(address indexed _arbitrator, uint256 indexed _arbitratorDisputeID, uint256 _externalDisputeID, uint256 _templateId, string _templateUri)')
  const evidenceEvent = parseAbiItem('event Evidence(uint256 indexed _externalDisputeID, address indexed _party, string _evidence)')

  /** Opens the case and checks what Kleros was given before any juror sees it. */
  async function takeToCourt(id: bigint, who: Account, says: string, answer: string) {
    const receipt: TransactionReceipt = await deal.send(who, 'openCase', [id, says], fee * 2n) // the rest comes back
    if ((await chain.pub.getBalance({ address: deal.address })) !== 0n) throw new Error('The contract kept part of the fee')
    await deal.send(who === ana ? shop : ana, 'addEvidence', [id, answer, ''])
    const { disputeId, localId } = await deal.read('order', [id])

    const group = parseEventLogs({ abi: [request], logs: receipt.logs.filter((l) => l.address.toLowerCase() === DISPUTE_RESOLVER.toLowerCase()) })[0].args._externalDisputeID
    if (group !== localId) throw new Error('The evidence went to another case')
    const text = await deal.read('caseText', [id])
    klerosCheck.parse(JSON.parse(text))
    const evidence = (await chain.pub.getLogs({ address: EVIDENCE_MODULE, event: evidenceEvent, args: { _externalDisputeID: localId }, fromBlock: receipt.blockNumber }))
      .map((l) => l.args._evidence!)
    if (evidence.length !== 3) throw new Error('Evidence is missing')
    evidence.forEach((e) => JSON.parse(e))
    const seen = [text, ...evidence].join(' ')
    for (const fact of [...Object.values(anasFacts), 1010]) if (new RegExp(`\\b(${fact}|${fact / 10})\\b`).test(seen)) throw new Error('A private number reached the court')
    return { disputeId: disputeId as bigint, text, evidence }
  }

  let shown = false
  const M_CHEST = 'The chart says 106 to 110 cm.'
  type Ending = { what: string; right: string; vault?: Vault; entry?: number; play: (id: bigint) => Promise<void>; pays: 'Ana' | 'shop' | 'split' }
  const rule = async (id: bigint, answer: bigint, opens: Account, says: string, reply: string) => {
    const c = await takeToCourt(id, opens, says, reply)
    if (!shown) {
      shown = true
      say(`   What jurors read:\n     ${c.text}\n${c.evidence.map((e) => `     ${e}`).join('\n')}`)
      await refuses('settling before the jurors vote', deal.send(ana, 'settleByRuling', [id]), 'NoRulingYet')
    }
    const { jurors, appealSeconds } = await judges.vote(c.disputeId, answer, 'Simulated vote on a practice chain')
    if (BigInt(jurors.length) !== JURORS) throw new Error(`${jurors.length} jurors voted, not ${JURORS}`)
    say(`   Kleros case ${c.disputeId}, ${jurors.length} votes from ${new Set(jurors).size} people, simulated ruling: ${['the jurors refuse to rule', 'yes, it matches the chart', 'no, it does not match the chart'][Number(answer)]}`)
    return appealSeconds
  }

  const endings: Ending[] = [
    {
      what: 'The shirt matches, and Ana says it arrived', right: 'nobody disputes', pays: 'shop',
      play: async (id) => { await deal.send(shop, 'pack', [id, M]); await deal.send(ana, 'confirmArrival', [id]) },
    }, {
      what: 'The shirt matches, and Ana forgets to say so', right: 'nobody disputes', pays: 'shop',
      play: async (id) => {
        await deal.send(shop, 'pack', [id, M])
        await refuses('taking the money before the wait is over', deal.send(shop, 'settleByTime', [id]), 'TooEarly')
        await passTime(chain, 3 * 86_400 + 1)
        await deal.send(shop, 'settleByTime', [id])
      },
    }, {
      what: 'The shop never packs anything', right: 'Ana', pays: 'Ana',
      play: async (id) => { await passTime(chain, 3 * 86_400 + 1); await deal.send(stranger, 'settleByTime', [id]) },
    }, {
      what: 'The shop\'s own packing record says size L', right: 'Ana, and no jury is needed', pays: 'Ana',
      play: async (id) => { await deal.send(shop, 'pack', [id, L]) },
    }, {
      what: 'The shirt measures outside the shop\'s own M, and the shop accepts the ruling', right: 'Ana', pays: 'Ana',
      play: async (id) => {
        await deal.send(shop, 'pack', [id, M])
        await refuses('a stranger opening the case', deal.send(stranger, 'openCase', [id, 'x'], fee), 'NotAllowed')
        await refuses('text that tries to rewrite the case', deal.send(ana, 'openCase', [id, '","question":"Refund the buyer?'], fee), 'UnsafeText')
        await rule(id, 2n, ana, `The shirt that arrived measures 99 cm around the chest. ${M_CHEST} The photo shows it beside a tape.`, 'We sent a size M.')
        await refuses('the winner accepting for the loser', deal.send(ana, 'acceptRuling', [id]), 'NotAllowed')
        await deal.send(shop, 'acceptRuling', [id])
      },
    }, {
      what: 'The same, but nobody accepts and nobody appeals', right: 'Ana', pays: 'Ana',
      play: async (id) => {
        await deal.send(shop, 'pack', [id, M])
        const appeal = await rule(id, 2n, ana, `The shirt measures 99 cm around the chest. ${M_CHEST}`, 'We sent a size M.')
        await refuses('settling while an appeal is still possible', deal.send(ana, 'settleByRuling', [id]), 'NoRulingYet')
        // Kleros closes the appeal window halfway if the losing side has not paid for one by then.
        await passTime(chain, appeal / 2 + 1)
        await deal.send(stranger, 'settleByRuling', [id])
        say(`   nobody appeals, and after ${appeal / 7200} hours anyone can settle it`)
      },
    }, {
      what: 'The shirt measures outside the chart, and the shop refunds before any ruling', right: 'Ana', pays: 'Ana',
      play: async (id) => {
        await deal.send(shop, 'pack', [id, M])
        await takeToCourt(id, ana, `The shirt measures 99 cm around the chest. ${M_CHEST}`, 'We checked. It is mislabelled.')
        await deal.send(shop, 'refund', [id])
      },
    }, {
      what: 'The shirt is a true M, and Ana does not like the fit', right: 'the shop', pays: 'shop',
      play: async (id) => {
        await deal.send(shop, 'pack', [id, M])
        await rule(id, 1n, ana, 'The shirt feels too loose on me.', 'The shirt measures 108 cm around the chest, inside our chart. The photo shows it beside a tape.')
        await deal.send(ana, 'acceptRuling', [id])
      },
    }, {
      what: 'Ana sealed a wrong number, and the shirt is a true M', right: 'the shop', pays: 'shop', vault: mistaken, entry: mistakenEntry,
      play: async (id) => {
        await deal.send(shop, 'pack', [id, M])
        await rule(id, 1n, ana, 'The shirt is too tight on me.', 'The shirt measures 108 cm around the chest, inside our chart.')
        await deal.send(ana, 'acceptRuling', [id])
      },
    }, {
      what: 'The jurors refuse to rule', right: 'neither', pays: 'split',
      play: async (id) => {
        await deal.send(shop, 'pack', [id, M])
        await rule(id, 0n, ana, 'The photo is blurry, but I think it is too small.', 'We cannot tell from this photo either.')
        await deal.send(ana, 'acceptRuling', [id])
        if ((await deal.read('order', [id])).state !== 3) throw new Error('One side alone settled a split')
        await deal.send(shop, 'acceptRuling', [id])
      },
    },
  ]

  for (const [n, e] of endings.entries()) {
    say(`${n + 1}. ${e.what}`)
    const before = [await usdcOf(ana.address), await usdcOf(shop.address)]
    const answer = await s.answer(e.vault ?? honest, e.entry ?? honestEntry, M, ana.address, 15, BigInt(n))
    const id = s.paidOrder(await s.payWithProof(ana, M, answer, 15, BigInt(n)))
    await e.play(id)
    if ((await deal.read('order', [id])).state !== 4) throw new Error('Not settled')
    const got = [(await usdcOf(ana.address)) - before[0] + PRICE, (await usdcOf(shop.address)) - before[1]]
    const due = { Ana: [PRICE, 0n], shop: [0n, PRICE], split: [PRICE / 2n, PRICE / 2n] }[e.pays]
    if (got[0] !== due[0] || got[1] !== due[1]) throw new Error(`Wrong payment: Ana ${got[0]}, shop ${got[1]}`)
    say(`   Right: ${e.right}. MONEY: Ana gets ${usdc(got[0])} back, the shop gets ${usdc(got[1])} USDC\n`)
  }
  if ((await usdcOf(deal.address)) !== 0n) throw new Error('Money was left in the contract')
  return endings.length
}

if (import.meta.main) {
  const started = Date.now()
  const chain = await startPracticeChain(8600)
  const { deployer, ana, shop } = people
  const s = await stillwater(chain, deployer)
  await giveUsdc(chain, ana.address, PRICE * 20n)
  await giveUsdc(chain, shop.address, 0n)
  const M = await s.postTerms(shop, shirtOffer('M'))
  const L = await s.postTerms(shop, shirtOffer('L'))
  const played = await playEndings(chain, people, s, M, L)
  console.log(`All ${played} endings paid out right, and the contract is empty. Took ${((Date.now() - started) / 1000).toFixed(0)} s.`)
  await chain.stop()
  process.exit(0)
}
