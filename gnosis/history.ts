// Reads a run back from the chain, for the control page and for the website. What our own wallets did
// is in the log with its words; what Kleros and its jurors did is read from Kleros' contract.
import { decodeEventLog, decodeFunctionData, isAddressEqual, type Address, type Hex } from 'viem'
import { facts } from '../app/src/facts.ts'
import { unpackQuestion } from '../zk/vault.ts'
import { COURT, COURT_ID, EXPLORER, JURORS, addressOf, courtAbi, dealAbi, xdai, type Net } from './net.ts'
import { IN_COURT, PACKED, PAID, SETTLED, ordersOf, shirtFor } from './steps.ts'
import type { Case, Happened, History, Run, Who } from './types.ts'
import { isUp, cleanPhoto } from './upload.ts'
import { claimOf, photoFolder, promiseOf, questionOf, titleOf } from './words.ts'

const times = new Map<bigint, number>()
const timeOf = async (net: Net, block: bigint) => times.get(block) ?? (times.set(block, Number((await net.pub.getBlock({ blockNumber: block })).timestamp)), times.get(block)!)
const periodWords = ['', 'The time for evidence is over, and the sealed votes begin', 'The voting is over, and the votes are opened', 'All votes are open. This is the jury’s answer', 'The ruling is final']
const phaseWords = ['Kleros has finished its draw', 'Kleros asks for a random number', 'The random number is here, and the draw can begin']

/** Everything Kleros' contract logged about one case, in order. */
async function courtLogs(net: Net, id: bigint, from: bigint, to: bigint) {
  const seen = net.load<Record<string, { until: string; logs: { name: string; args: any; hash: Hex; block: string }[] }>>('court.json', {})
  const mine = (seen[String(id)] ??= { until: String(from - 1n), logs: [] })
  for (let a = BigInt(mine.until) + 1n; a <= to; a += 2000n) {
    const b = a + 1999n < to ? a + 1999n : to
    for (const log of await net.pub.getLogs({ address: COURT, fromBlock: a, toBlock: b })) {
      let e: any
      try { e = decodeEventLog({ abi: courtAbi, data: log.data, topics: log.topics }) } catch { continue }
      const about = e.args.disputeId ?? null
      if (about !== null && about !== id) continue
      if (e.eventName === 'NewPhase' && mine.logs.some((l) => l.name === 'NewPeriod')) continue // later draws are for other cases
      mine.logs.push({ name: e.eventName, args: JSON.parse(JSON.stringify(e.args, (_, v) => (typeof v === 'bigint' ? String(v) : v))), hash: log.transactionHash!, block: String(log.blockNumber) })
    }
    mine.until = String(b)
  }
  net.save('court.json', seen)
  return mine.logs
}

/** The jurors' own transactions carry no event, so a public explorer lists them. Only if it answers. */
async function jurorSteps(net: Net, id: bigint, jurors: Address[], since: number): Promise<Omit<Happened, 'run'>[]> {
  if (net.practice) return []
  const kept = net.load<Record<string, Omit<Happened, 'run'>[]>>('jurors.json', {})
  const found = new Map((kept[String(id)] ?? []).map((h) => [h.hash, h]))
  if (found.size >= jurors.length * 2) return [...found.values()]
  await Promise.all(jurors.map(async (juror) => {
    const list: any = await fetch(`https://gnosis.blockscout.com/api/v2/addresses/${juror}/transactions?filter=from`, { signal: AbortSignal.timeout(10_000) }).then((r) => r.json()).catch(() => null)
    for (const t of list?.items ?? []) {
      if (t.status !== 'ok' || !t.to?.hash || !isAddressEqual(t.to.hash, COURT) || Date.parse(t.timestamp) / 1000 < since) continue
      let call: any
      try { call = decodeFunctionData({ abi: courtAbi, data: t.raw_input }) } catch { continue }
      if (!['castCommit', 'castVote'].includes(call.functionName) || call.args[0] !== id) continue
      const seats = call.args[1].length
      found.set(t.hash, { step: call.functionName, words: call.functionName === 'castCommit' ? `A juror sends ${seats === 1 ? 'a sealed vote' : `${seats} sealed votes`}` : `The juror opens ${seats === 1 ? 'the vote' : `${seats} votes`}: ${['no side', 'Yes, it matches', 'No, it does not match'][Number(call.args[2])]}`, who: 'juror', from: juror, to: COURT, hash: t.hash, block: Number(t.block_number ?? t.block), time: Date.parse(t.timestamp) / 1000, gas: Number(t.gas_used) })
    }
  }))
  kept[String(id)] = [...found.values()]
  if (found.size) net.save('jurors.json', kept)
  return kept[String(id)]
}

async function caseOf(net: Net, id: bigint, openedAt: number, block: bigint, head: bigint, fee: bigint): Promise<{ it: Case; steps: Omit<Happened, 'run'>[] }> {
  const [[, , , period, , drawn, , ruled], [, lengths], logs] = await Promise.all([net.court('disputes', [id]), net.court('getSubcourt', [COURT_ID]), courtLogs(net, id, block, head)])
  const votes = await Promise.all(Array.from({ length: Number(JURORS) }, (_, i) => net.court('getVote', [id, 0n, BigInt(i)])))
  const starts = [openedAt]
  for (const l of logs) if (l.name === 'NewPeriod') starts[Number(l.args.period)] = await timeOf(net, BigInt(l.block))
  const periods = starts.slice(0, 4).map((from, p) => ({ period: p, from, until: starts[p + 1] ?? from + Number(lengths[p]), ended: starts[p + 1] !== undefined }))
  const ruling = period >= 3 ? Number(await net.court('currentRuling', [id])) as 0 | 1 | 2 : null
  const jurors = [...new Set(votes.slice(0, Number(drawn)).map((v: any) => v[0] as Address))]
  const it: Case = {
    id: Number(id), court: { id: Number(COURT_ID), name: 'xDai Agentic Court (Fast)' }, jurors: Number(JURORS), fee: xdai(fee), openedAt, period, drawn: Number(drawn), periods,
    votes: votes.slice(0, Number(drawn)).map(([juror, commit, choice, voted]: any) => ({ juror, sealed: BigInt(commit) !== 0n, choice: voted ? Number(choice) : null })),
    ruling, final: ruled, link: `https://court.kleros.io/100/cases/${id}`,
  }
  const ours = new Set(net.state().sent.map((t) => t.hash))
  const steps: Omit<Happened, 'run'>[] = []
  for (const l of logs) {
    if (ours.has(l.hash) || l.name === 'DisputeCreation') continue
    const same = steps.find((s) => s.hash === l.hash)
    const seats = logs.filter((x) => x.name === 'Draw' && x.hash === l.hash).length
    const words = l.name === 'Draw' ? `Kleros draws the jurors: ${seats} of ${JURORS} seats filled` : l.name === 'NewPeriod' ? periodWords[Number(l.args.period)] : phaseWords[Number(l.args.phase)]
    if (same || (l.name === 'NewPhase' && !Number(l.args.phase))) continue
    const receipt = await net.pub.getTransactionReceipt({ hash: l.hash })
    steps.push({ step: l.name, words, who: 'kleros', from: receipt.from, to: receipt.to, hash: l.hash, block: Number(l.block), time: await timeOf(net, BigInt(l.block)), gas: Number(receipt.gasUsed) })
  }
  return { it, steps: [...steps, ...await jurorSteps(net, id, jurors, openedAt)] }
}

export async function history(net: Net, pictures: (name: string) => string | undefined = () => undefined): Promise<History> {
  const head = await net.pub.getBlock()
  const s = net.state()
  const happened: Happened[] = s.sent.filter((t) => t.block && !t.failed).map((t) => ({ step: t.step, words: t.words, who: t.who as Who, from: t.from, to: t.to ?? t.made ?? null, hash: t.hash, block: t.block!, time: t.time!, gas: t.gas!, run: t.run }))
  const shirtOf = (run: number) => { try { return shirtFor(net, run) } catch { return null } } // the page goes without it
  const runs: Run[] = []
  for (const [i, { id, order, terms }] of (await ordersOf(net)).entries()) {
    const n = i + 1, shirt = shirtOf(n)
    const opened = s.sent.find((t) => t.run === n && t.step === 'openCase' && t.block && !t.failed)
    let it: Case | null = null
    if (order.disputeId && opened) {
      const fee: bigint = (await net.pub.getTransaction({ hash: opened.hash })).value
      const c = await caseOf(net, order.disputeId, opened.time!, BigInt(opened.block!), head.number, fee)
      it = c.it
      happened.push(...c.steps.map((h) => ({ ...h, run: n })))
    }
    let ended: Run['ended'] = null
    if (order.state === SETTLED) {
      const from = s.sent.filter((t) => t.run === n && t.block).at(-1)?.block ?? s.contracts!.block
      const [log]: any[] = await net.pub.getContractEvents({ address: s.contracts!.deal, abi: dealAbi, eventName: 'Settled', args: { orderId: id }, fromBlock: BigInt(opened?.block ?? s.contracts!.block), toBlock: BigInt(from) } as any)
      if (log) ended = { toBuyer: xdai(log.args.toBuyer), toShop: xdai(log.args.toShop), reason: log.args.reason, time: await timeOf(net, log.blockNumber) }
    }
    runs.push({
      n, order: Number(id), title: terms.title, sample: shirt?.sample ?? true, price: xdai(order.amount), deposit: order.state >= PACKED ? xdai(order.deposit) : null, state: ({ [PAID]: 'paid', [PACKED]: 'packed', [IN_COURT]: 'court', [SETTLED]: 'settled' } as const)[order.state as 1] ?? 'new',
      proven: unpackQuestion(order.proven).filter((a) => a.fact).map((a) => ({ fact: facts[a.fact].name, low: a.low / 10, high: a.high / 10 })),
      promise: shirt ? promiseOf(shirt) : '', question: shirt ? questionOf(shirt) : '', claim: shirt && order.state !== PAID && !shirt.payOnly ? claimOf(shirt) : '', caseFile: terms.caseFile,
      photos: (shirt?.photos ?? []).flatMap((p) => { const path = isUp(net, cleanPhoto(new URL(p.file, photoFolder))); return path ? [{ path, name: p.file, shows: p.shows, side: p.side, image: pictures(p.file) }] : [] }),
      case: it, ended,
    })
  }
  const shirt = shirtOf(1)
  if (!runs.length && shirt) runs.push({ n: 1, order: null, title: titleOf(shirt), sample: !!shirt.sample, price: shirt.price.toFixed(2), deposit: null, state: 'new', proven: [], promise: promiseOf(shirt), question: questionOf(shirt), claim: claimOf(shirt), caseFile: null, photos: [], case: null, ended: null })
  happened.sort((a, b) => a.block - b.block || a.time - b.time)
  return {
    network: net.practice ? 'practice' : 'gnosis', chainId: net.chainId, readAt: Number(head.timestamp), explorer: EXPLORER,
    contracts: s.contracts ? { deal: s.contracts.deal, list: s.contracts.list, verifier: s.contracts.verifier, court: COURT } : null,
    wallets: { customer: addressOf('customer'), garment: addressOf('garment'), deployer: addressOf('deployer') }, runs, happened,
  }
}
