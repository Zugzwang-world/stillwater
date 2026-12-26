// The steps of a real run. Each one says what it will do and what it costs, asks the chain whether it
// is done already, and does nothing until a person starts it. Run 1 is the customer's first order in
// our contract, run 2 the second, and so on.
import { readFileSync } from 'node:fs'
import { encodeDeployData, formatEther, getAddress, isAddressEqual, parseEther, type Address, type Hex } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { artifact } from '../practice/chain.ts'
import { proverFiles } from '../practice/stillwater.ts'
import { prove } from '../zk/prove.ts'
import { factsSeal, newSecret, packQuestion, proverInput, rulesSeal, unpackQuestion, vaultKey, type Vault } from '../zk/vault.ts'
import { COURT, COURT_ID, EXPLORER, JURORS, addressOf, courtAbi, no, roles, xdai, type Net, type Role } from './net.ts'
import type { Step } from './types.ts'
import { cleanPhoto, isUp, jsonBytes, put } from './upload.ts'
import { asksOf, caseFile, evidenceFor, photoFolder, readShirt, titleOf, type Evidence, type Shirt } from './words.ts'

export const RUNS = 3
const HOUR = 3600n
const PACK_WITHIN = 24n * HOUR, COMPLAIN_WITHIN = 24n * HOUR
const NOBODY: Address = '0x0000000000000000000000000000000000000000'
const GAS_MONEY: Record<Exclude<Role, 'main'>, bigint> = { customer: parseEther('0.02'), garment: parseEther('0.02'), deployer: parseEther('0.05') }
const RULES = new URL('../real/policy/shirt-size-policy.md', import.meta.url) // plain text, because AI jurors had trouble with PDFs
const CHEAP = 'less than 0.01 xDAI for the network'

export interface Order { buyer: Address; state: number; deadline: bigint; amount: bigint; deposit: bigint; termsId: bigint; proven: bigint; disputeId: bigint }
export interface Terms { shop: Address; price: bigint; title: string; caseFile: string; asks: bigint; list: Address }
export const PAID = 1, PACKED = 2, IN_COURT = 3, SETTLED = 4

/** The customer's orders in our contract, oldest first. */
export async function ordersOf(net: Net): Promise<{ id: bigint; order: Order; terms: Terms }[]> {
  if (!net.state().contracts) return []
  const [, count] = await net.deal('counts')
  const all = await Promise.all(Array.from({ length: Number(count) - 1 }, async (_, i) => ({ id: BigInt(i + 1), order: await net.deal('order', [BigInt(i + 1)]) as Order })))
  const mine = all.filter(({ order }) => isAddressEqual(order.buyer, addressOf('customer')))
  return Promise.all(mine.map(async (o) => ({ ...o, terms: await net.deal('terms', [o.order.termsId]) as Terms })))
}

/** The files the shop puts up before anybody can order, as they would be now. */
function shopFiles(net: Net, shirt: Shirt, fee: bigint) {
  const rules = readFileSync(RULES), at = isUp(net, rules)
  const words = (path: string) => jsonBytes(caseFile(shirt, { path, text: rules.toString().trim() }, addressOf('garment'), `${COMPLAIN_WITHIN / HOUR} hours`, xdai(fee)))
  return { rules, words, caseAt: at ? isUp(net, words(at)) : undefined }
}
/** The newest offer of our shop with exactly today's case file, price and questions. */
async function offerFor(net: Net, shirt: Shirt, fee: bigint): Promise<bigint | undefined> {
  const { caseAt } = shopFiles(net, shirt, fee)
  if (!caseAt || !net.state().contracts) return undefined
  const [count] = await net.deal('counts')
  for (let i = BigInt(count) - 1n; i > 0n; i--) {
    const t: Terms = await net.deal('terms', [i])
    if (isAddressEqual(t.shop, addressOf('garment')) && t.caseFile === caseAt && t.price === parseEther(String(shirt.price)) && t.asks === packQuestion(asksOf(shirt))) return i
  }
}

/** The shirt of a run. From the moment its case file is public, the words stay as they were then. */
export const shirtFor = (net: Net, run: number): Shirt => net.load<Shirt | null>(`shirt-${run}.json`, null) ?? readShirt(net.practice, run)

interface Look { shirt: Shirt | null; missing: string | null; fee: bigint; orders: Awaited<ReturnType<typeof ordersOf>>; mine?: Awaited<ReturnType<typeof ordersOf>>[number]; offer?: bigint; evidence: { list: Evidence[]; up: boolean } | null; needs: Record<string, bigint>; spare: Record<string, bigint>; price: bigint }

async function look(net: Net, run: number): Promise<Look> {
  let shirt: Shirt | null = null, missing: string | null = null
  try { shirt = shirtFor(net, run) } catch (error) { missing = (error as Error).message }
  const [orders, fee] = await Promise.all([ordersOf(net), net.court('arbitrationCost', [courtData])])
  const mine = orders[run - 1]
  const price = mine?.order.amount ?? parseEther(String(shirt?.price ?? 0.5))
  const offer = shirt && !mine ? await offerFor(net, shirt, fee) : undefined
  let evidence: Look['evidence'] = null
  if (shirt && mine && mine.order.state >= PACKED) {
    const photos: Record<string, string> = {}
    let up = true
    for (const p of shirt.photos) { const at = isUp(net, cleanPhoto(new URL(p.file, photoFolder))); if (at) photos[p.file] = at; else up = false }
    const { list, record } = await wordsOf(net, shirt, mine.id, photos)
    if (record) evidence = { list, up: up && list.every((e) => isUp(net, jsonBytes(e.file))) }
  }
  // What each wallet still needs for this run, on top of what it holds.
  // An order that only shows the payment needs no court fee of its own, and it may not touch the fee another open order still needs.
  const kept = fee * BigInt(orders.filter((o, i) => i !== run - 1 && o.order.state <= PACKED).length)
  const left = shirt?.payOnly ? (mine ? 0n : price + kept) : !mine ? price + fee : mine.order.state <= PACKED ? fee : 0n
  const locks = !shirt?.payOnly && (!mine || mine.order.state < PACKED) ? fee : 0n // the shop's deposit
  const wants: Record<string, bigint> = { customer: left + GAS_MONEY.customer / 2n, garment: locks + GAS_MONEY.garment / 2n, deployer: GAS_MONEY.deployer / 2n }
  const holds = await Promise.all((['customer', 'garment', 'deployer'] as const).map(async (r) => [r, await net.pub.getBalance({ address: addressOf(r) })] as const))
  const needs = Object.fromEntries(holds.map(([r, has]) => [r, has >= wants[r] ? 0n : (r === 'customer' ? left : r === 'garment' ? locks : 0n) + GAS_MONEY[r] - has]))
  const spare = Object.fromEntries(holds.map(([r, has]) => [r, has > wants[r] + GAS_MONEY[r] ? has - wants[r] - GAS_MONEY[r] : 0n]))
  return { shirt, missing, fee, orders, mine, offer, evidence, needs, spare, price }
}
const courtData = `0x${[COURT_ID, JURORS].map((n) => n.toString(16).padStart(64, '0')).join('')}` as Hex

/** The record is kept from the moment before the case, so the words stay the same while they go up. */
async function wordsOf(net: Net, shirt: Shirt, order: bigint, photos: Record<string, string>) {
  const record: string = await net.deal('contractRecord', [order])
  const where = `${EXPLORER}/address/${net.contracts().deal}#readContract, order ${order}`
  return { record, list: evidenceFor(shirt, record, where, photos) }
}

interface Plan extends Omit<Step, 'state'> { done: boolean; ready: boolean; act: () => Promise<void> }

export async function plansFor(net: Net, run: number): Promise<Plan[]> {
  const at = await look(net, run)
  const { shirt, missing, fee, mine, offer, evidence, needs } = at
  const contracts = net.state().contracts
  const state = mine?.order.state ?? 0
  const title = shirt ? titleOf(shirt) : 'the shirt'
  const lacking = roles.filter((r) => r !== 'main' && needs[r] > 0n) as Exclude<Role, 'main'>[]
  const total = lacking.reduce((sum, r) => sum + needs[r], 0n)
  const following = net.state().following.includes(run)
  const paidUp = !lacking.length || state >= IN_COURT
  const files = shirt ? shopFiles(net, shirt, fee) : null
  const price = `${xdai(at.price)} xDAI`

  const plans: Plan[] = [
    {
      key: 'fund', title: 'Fill the wallets for this run', who: 'main', done: paidUp, ready: !paidUp,
      plan: lacking.map((r) => `The main wallet sends ${Number(formatEther(needs[r])).toFixed(3)} xDAI to the ${r} wallet`),
      cost: `${Number(formatEther(total)).toFixed(3)} xDAI moves between our own wallets, and ${CHEAP}`,
      act: async () => {
        let has = await net.pub.getBalance({ address: addressOf('main') })
        // What an earlier run left in the other wallets comes back to the main one first, if it is needed.
        for (const [r, extra] of Object.entries(at.spare) as [Role, bigint][]) if (has < total && extra > parseEther('0.05')) {
          await net.send(r, { to: addressOf('main'), value: extra, step: 'return', words: `The ${r} wallet sends the ${xdai(extra)} xDAI it does not need back to the main wallet`, run })
          has += extra
        }
        if (has < total) no(`The main wallet holds ${Number(formatEther(has)).toFixed(3)} xDAI, and this run needs ${Number(formatEther(total)).toFixed(3)}.`)
        for (const r of lacking) await net.send('main', { to: addressOf(r), value: needs[r], step: 'fund', words: `The main wallet sends ${Number(formatEther(needs[r])).toFixed(3)} xDAI to the ${r} wallet`, run })
      },
    },
    {
      key: 'deploy', title: 'Put the contracts on the chain', who: 'deployer', done: !!contracts, ready: paidUp,
      plan: ['Four small contracts go up: the hash function, the sealed list, the proof checker and the deal', "The deal contract is tied to Kleros' court 21 on Gnosis, with 3 seats. Nobody can change that later, and nobody owns the contract"],
      cost: CHEAP, act: () => deploy(net),
    },
    {
      key: 'files', title: 'Publish the promise and the rules', who: 'garment', done: !!mine || (!!files?.caseAt && (!!shirt?.payOnly || !!net.load(`shirt-${run}.json`, null))), ready: !!shirt, why: missing ?? undefined,
      plan: shirt && files ? ["The rules for the jurors go on IPFS, with Kleros' own free upload", 'The case file goes up too. This is what the jurors will read:', ...files.words('/ipfs/...').toString().split('\n').filter((l) => /"(title|description|question)"/.test(l)).map((l) => l.trim().replace(/^"\w+": "|",?$/g, '').replace(/\\n\\n/g, ' ').replace(/\\"/g, '"')), 'Both are public for good'] : [],
      cost: 'free', act: async () => { const f = shopFiles(net, shirt!, fee); net.save(`shirt-${run}.json`, shirt); await put(net, 'case.json', f.words(await put(net, 'shirt-size-policy.md', f.rules))) },
    },
    {
      key: 'offer', title: 'Post the offer', who: 'garment', done: offer !== undefined || !!mine, ready: !!contracts && !!files?.caseAt, why: missing ?? undefined,
      plan: [`The shop posts: ${title}, for ${price}`, `It asks the buyer's vault whether her body fits this size, and never for a number`, 'The offer is tied to the case file, and it can never be changed'],
      cost: CHEAP,
      act: async () => {
        const asks = [...asksOf(shirt!), ...Array(4).fill({ fact: 0, low: 0, high: 0 })].slice(0, 4)
        await net.call('garment', 'postTerms', [{ price: at.price, title, caseFile: shopFiles(net, shirt!, fee).caseAt, asks, list: net.contracts().list }], { words: `The shop posts its offer: ${title}, ${price}` })
      },
    },
    {
      key: 'pay', title: 'Pay, with a proof that the size fits', who: 'customer', done: !!mine, ready: offer !== undefined && paidUp && at.orders.length === run - 1,
      why: at.orders.length < run - 1 ? `Order ${at.orders.length + 1} comes first.` : undefined,
      plan: [`The customer's vault makes a proof that ${title} fits her, without showing a measurement`, 'The contract checks the proof on the chain. Without a valid one it takes no money', `The customer pays ${price}. The contract holds it until the order is settled`],
      cost: `${price}, held by the contract, and ${CHEAP}`, act: () => pay(net, run, offer!),
    },
    {
      key: 'pack', title: 'Pack the parcel and lock the deposit', who: 'garment', done: state >= PACKED, ready: state === PAID && !needs.garment,
      plan: ['The shop records on the chain that it packed what was ordered', `With it the shop locks ${xdai(fee)} xDAI, as much as the court costs. If the shop breaks its promise, the buyer gets this too`, `From then on the buyer has ${COMPLAIN_WITHIN / HOUR} hours to complain`],
      cost: `${xdai(fee)} xDAI, held by the contract, and ${CHEAP}`,
      act: async () => { await net.call('garment', 'pack', [mine!.id, mine!.order.termsId], { words: `The shop packs order ${mine!.id} and locks its deposit of ${xdai(fee)} xDAI`, value: fee, run }) },
    },
    {
      key: 'evidence', title: 'Publish the evidence', who: 'customer', done: state >= IN_COURT || !!evidence?.up, ready: state === PACKED && !!shirt, why: missing ?? undefined,
      plan: evidence ? [`These go on IPFS, public for good${shirt!.photos.length ? `, with ${shirt!.photos.length} photos` : ''}:`, ...evidence.list.map((e) => `${e.side === 'customer' ? 'Buyer' : 'Shop'}: ${e.file.name}. ${e.file.description.replace(/\n+/g, ' ')}`)] : [],
      cost: 'free',
      act: async () => {
        const photos: Record<string, string> = {}
        for (const p of shirt!.photos) photos[p.file] = await put(net, p.file.replace(/\.\w+$/, '.jpg'), cleanPhoto(new URL(p.file, photoFolder)))
        const { list } = await wordsOf(net, shirt!, mine!.id, photos)
        for (const [i, e] of list.entries()) await put(net, `evidence-${i + 1}.json`, jsonBytes(e.file))
      },
    },
    {
      key: 'case', title: 'Open the case at Kleros', who: 'customer', done: state >= IN_COURT && !!mine && mine.order.disputeId > 0n, ready: state === PACKED && !!evidence?.up && paidUp,
      plan: [`The customer opens a real case and pays Kleros ${xdai(fee)} xDAI for 3 seats of AI jurors. If she is right, the shop's deposit pays her back`, `Right after, the other evidence is added: ${(evidence?.list.length ?? 1) - 1} more pieces, from both sides`, 'Then the app follows the case: it moves each period on as soon as Kleros allows it, and when the votes are open, it lets the contract pay by the ruling. These small steps are paid by the deployer wallet, without another click'],
      cost: `${xdai(fee)} xDAI for Kleros, and ${CHEAP}`,
      act: async () => {
        const uris = evidence!.list.map((e) => ({ side: e.side, name: e.file.name, uri: isUp(net, jsonBytes(e.file))! }))
        const [first, ...others] = uris
        await net.call('customer', 'openCase', [mine!.id, first.uri], { words: `The customer opens a case at Kleros and pays the court ${xdai(fee)} xDAI`, value: fee, run })
        net.change((s) => { s.following = [...new Set([...s.following, run])] })
        for (const e of others) await net.call(e.side, 'addEvidence', [mine!.id, e.uri], { words: `${e.side === 'customer' ? 'The customer' : 'The shop'} adds evidence: ${e.name}`, run })
      },
    },
    {
      key: 'more', title: 'Add the evidence that is still missing', who: 'customer', done: !(state === IN_COURT && (await missingEvidence(net, run, evidence)).length), ready: state === IN_COURT,
      plan: ['A line dropped while the evidence was going up. This adds only what is missing'], cost: CHEAP,
      act: async () => { for (const e of await missingEvidence(net, run, evidence)) await net.call(e.side, 'addEvidence', [mine!.id, e.uri], { words: `${e.side === 'customer' ? 'The customer' : 'The shop'} adds evidence: ${e.name}`, run }) },
    },
    {
      key: 'follow', title: 'Follow the case until the money moves', who: 'deployer', done: following || state === SETTLED, ready: state === IN_COURT,
      plan: ['The app moves each period on as soon as Kleros allows it', 'When the votes are open, it lets the contract pay by the ruling'],
      cost: CHEAP, act: async () => { net.change((s) => { s.following = [...new Set([...s.following, run])] }) },
    },
    {
      key: 'settle', title: 'Let the ruling move the money', who: 'deployer', done: state === SETTLED, ready: state === IN_COURT && (await net.court('disputes', [mine!.order.disputeId]))[3] >= 3,
      why: state === IN_COURT ? 'The votes are not open yet.' : undefined,
      plan: ['The contract asks Kleros for the ruling and pays by it: everything to the shop, everything to the buyer, or half each'],
      cost: CHEAP, act: () => settle(net, run, mine!.id),
    },
    {
      key: 'back', title: 'Give the money back', who: 'garment', done: state === SETTLED, ready: state === PAID,
      plan: [`The shop never packs this order, so it gives the ${price} back to the customer`],
      cost: CHEAP, act: async () => { await net.call('garment', 'refund', [mine!.id], { words: `The shop gives the ${price} back`, run }) },
    },
  ]
  const only = shirt?.payOnly ? ['fund', 'deploy', 'files', 'offer', 'pay', 'back'] : plans.map((p) => p.key).filter((key) => key !== 'back')
  return plans.filter((p) => only.includes(p.key))
}

async function missingEvidence(net: Net, run: number, evidence: Look['evidence']) {
  if (!evidence) return []
  const sent = net.state().sent.filter((t) => t.run === run && !t.failed && ['openCase', 'addEvidence'].includes(t.step)).length
  return evidence.list.slice(sent).map((e) => ({ side: e.side, name: e.file.name, uri: isUp(net, jsonBytes(e.file)) })).filter((e): e is { side: 'customer' | 'garment'; name: string; uri: string } => !!e.uri)
}

export async function settle(net: Net, run: number, order: bigint) {
  await net.call('deployer', 'settleByRuling', [order], { words: 'The contract reads the ruling and pays by it', run })
}

async function deploy(net: Net) {
  // Each one is remembered as soon as it stands, so a second try goes on where the first one stopped.
  const made = net.load<Record<string, Address>>('made.json', {})
  const up = async (name: string, what: string, args: unknown[] = []) => {
    if (made[name] && (await net.pub.getCode({ address: made[name] }))) return made[name]
    const { abi, bytecode } = artifact(name)
    const linked = bytecode.replace(/__\$[0-9a-f]{34}\$__/g, (made.Poseidon ?? '').slice(2)) as Hex
    const receipt = await net.send('deployer', { data: encodeDeployData({ abi, bytecode: linked, args } as any), step: `deploy ${name}`, words: `Put on the chain: ${what}` })
    made[name] = getAddress(receipt.contractAddress!)
    net.save('made.json', made)
    if (!block) block = Number(receipt.blockNumber)
    return made[name]
  }
  let block = net.state().sent.find((t) => t.step.startsWith('deploy') && t.block)?.block ?? 0
  const poseidon = await up('Poseidon', 'the hash function')
  const list = await up('SharedList', 'the sealed list of vaults', [NOBODY])
  const verifier = await up('Verifier', 'the proof checker')
  const deal = await up('GnosisDeal', "the deal contract, tied to Kleros' court 21", [COURT, verifier, COURT_ID, JURORS, PACK_WITHIN, COMPLAIN_WITHIN])
  net.change((s) => { s.contracts = { deal, list, verifier, poseidon, block } })
}

/** An invented measurement, never right on the edge of the range. */
const between = (low: number, high: number) => low + 1 + crypto.getRandomValues(new Uint32Array(1))[0] % (high - low - 1)

async function pay(net: Net, run: number, termsId: bigint) {
  const terms: Terms = await net.deal('terms', [termsId])
  const asks = unpackQuestion(terms.asks).filter((a) => a.fact) // as the contract holds them, so the customer's rule allows exactly these
  // One vault per offer, made on first use. Its facts are invented, inside this offer's ranges, and its
  // only rule is this shop with exactly these questions.
  const vaults = net.load<Record<string, Vault>>('vaults.json', {})
  const name = `${terms.shop}:${terms.asks}`
  const vault = (vaults[name] ??= {
    secret: newSecret(), facts: Object.fromEntries(asks.map((a) => [a.fact, between(a.low, a.high)])),
    pages: [{ shop: terms.shop, switches: Object.fromEntries(asks.map((a) => [a.fact, 'prove'])), questions: asks }],
  })
  net.save('vaults.json', vaults)

  const key = privateKeyToAccount(vaultKey(vault)).address
  const keys: Address[] = await Promise.all(Array.from({ length: Number(await net.list('size')) }, (_, i) => net.list('keyOf', [BigInt(i)])))
  let entry = keys.indexOf(key)
  if (entry < 0) {
    await net.call('deployer', 'join', [factsSeal(vault), rulesSeal(vault), key], { on: 'list', words: "The customer's sealed vault goes on the list. Only its seal, never what is in it", run })
    entry = keys.length
  }
  const [root, siblings, question, order] = await Promise.all([net.list('root'), net.list('siblings', [BigInt(entry)]), net.deal('questionFor', [termsId, 15]), net.deal('orderRef', [termsId, 15, addressOf('customer'), BigInt(run)])])
  const answer = await prove(proverInput(vault, { shop: terms.shop, question, order }, { entry, root, siblings }), proverFiles)
  await net.call('customer', 'payWithProof', [termsId, 15, BigInt(run), answer.tag, { root: answer.shown[1], ...answer.proof }], { words: `The customer pays ${xdai(terms.price)} xDAI, with a proof that the size fits`, value: terms.price, run })
}

/** Moves a case along, one small step at a time. Every step is asked first, so nothing is sent in vain.
 *  Kleros' own helper does the same, and whoever comes first is fine. */
export async function push(net: Net, run: number): Promise<string | null> {
  const mine = (await ordersOf(net))[run - 1]
  if (!mine?.order.disputeId) return null
  const id = mine.order.disputeId
  const [, , , period, , drawn, , ruled] = await net.court('disputes', [id])
  const can = (functionName: string, args: unknown[] = []) => net.pub.simulateContract({ account: addressOf('deployer'), address: COURT, abi: courtAbi, functionName, args } as any).then(() => true, () => false)
  const go = async (functionName: string, args: unknown[], words: string) => { await net.call('deployer', functionName, args, { on: 'court', words, run }); return words }
  if (mine.order.state === IN_COURT && period >= 3) { await settle(net, run, mine.id); return 'The money moved by the ruling' }
  if (period === 0 && drawn < JURORS) {
    const phase = await net.court('phase')
    if (phase === 2) return go('drawJurors', [id, JURORS], 'Kleros draws the jurors for the 3 seats')
    return (await can('passPhase')) ? go('passPhase', [], phase === 1 ? 'Kleros has its random number, and the draw can begin' : 'Kleros asks for a random number for the draw') : null
  }
  if (period < 4) return (await can('passPeriod', [id])) ? go('passPeriod', [id], ['The votes begin, sealed', 'The sealed votes are opened', 'The jury has answered', 'The ruling is final'][period]) : null
  return ruled ? null : go('executeRuling', [id], 'Kleros carries its ruling to our contract')
}

