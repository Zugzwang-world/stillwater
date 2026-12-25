// Fills the feed. It sits on the line between the page and its chain: it reads every new block, so
// what a simulated juror or the ID office sends is there too, and it hears every refusal. The names of
// Kleros' own arguments are not in the fragments we use, so they are numbered and not guessed.
import { decodeEventLog, decodeErrorResult, decodeFunctionData, decodeFunctionResult, getAbiItem, parseAbi, type Abi, type Address, type Hex, type Transport } from 'viem'
import { DISPUTE_RESOLVER, EVIDENCE_MODULE } from '../../../practice/clients.ts'
import { coreAbi, kitAbi, rngAbi, sortitionAbi } from '../../../practice/jurors.ts'
import numbers from '../../../zk/numbers.json' with { type: 'json' }
import abis from '../abi.json' with { type: 'json' }
import type { Deployment } from '../net.ts'
import { shops } from '../shops.ts'
import type { Made, Stillwater } from '../stillwater.ts'
import { add, type Arg, type Emitted, type Item } from './feed.ts'

const usdcAbi = parseAbi(['function approve(address spender, uint256 value) returns (bool)', 'function transfer(address to, uint256 value) returns (bool)',
  'function transferFrom(address from, address to, uint256 value) returns (bool)', 'function balanceOf(address account) view returns (uint256)',
  'event Transfer(address indexed from, address indexed to, uint256 value)', 'event Approval(address indexed owner, address indexed spender, uint256 value)'])
const klerosEvents = parseAbi([
  'event DisputeCreation(uint256 indexed, address indexed)', 'event NewPeriod(uint256 indexed, uint8)', 'event Draw(address indexed, uint256 indexed, uint256, uint256)',
  'event Ruling(address indexed, uint256 indexed, uint256)', 'event NewPhase(uint8)',
  'event CommitCast(uint256 indexed, address indexed, uint256[], bytes32)', 'event VoteCast(uint256 indexed, address indexed, uint256[], uint256 indexed, string)',
  'event DisputeRequest(address indexed _arbitrator, uint256 indexed _arbitratorDisputeID, uint256 _externalDisputeID, uint256 _templateId, string _templateUri)',
  'event Evidence(uint256 indexed _externalDisputeID, address indexed _party, string _evidence)',
])
const JUROR = 'Juror (simulated)'
const READS = ['root', 'questionFor', 'orderRef', 'caseFee', 'currentRuling'] // the reads worth seeing

type Known = { name: string; contract: string; abi: Abi }
let book = new Map<string, Known>()
const known = (address?: string | null) => book.get((address ?? '').toLowerCase())
const short = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`
const nameOf = (address?: string | null) => known(address)?.name ?? (address ? short(address) : 'nobody')

const text = (value: unknown): string => (typeof value === 'string' ? value : typeof value === 'object' && value
  ? JSON.stringify(value, (_, v) => (typeof v === 'bigint' ? String(v) : v)) : String(value))
const named = (inputs: readonly { name?: string; type: string }[], args: any): Arg[] =>
  inputs.map((input, i) => ({ name: input.name || `argument ${i + 1}`, type: input.type, value: text(Array.isArray(args) ? args[i] : args?.[input.name!]) }))

function readCall(to: string | undefined | null, data: Hex) {
  const at = known(to)
  try {
    const { functionName: fn, args } = decodeFunctionData({ abi: at!.abi, data })
    return { fn, args: named((getAbiItem({ abi: at!.abi, name: fn, args } as any) as any).inputs, args ?? []) }
  } catch { return { fn: data.slice(0, 10), args: [] } } // not in our ABIs: its selector, as it is
}
function readLog(log: { address: Address; data: Hex; topics: any }): Emitted {
  const at = known(log.address)
  const contract = at?.contract || at?.name || short(log.address)
  for (const abi of [at?.abi, klerosEvents] as (Abi | undefined)[]) try {
    if (!abi) continue
    const { eventName, args } = decodeEventLog({ abi, data: log.data, topics: log.topics }) as any
    const item = abi.find((x) => x.type === 'event' && x.name === eventName) as any
    return { contract, name: eventName, args: named(item.inputs, args).map(({ name, value }) => ({ name, value })) }
  } catch { /* the next one */ }
  return { contract, name: log.topics[0] ?? 'no name', args: [] }
}
const revertData = (error: any): Hex | undefined => { for (let e = error; e; e = e.cause) if (typeof e.data === 'string' && e.data.length >= 10) return e.data }

let calls = 0
let lastRead = ''
function heardCall(call: any, answer: { result?: Hex; error?: unknown }) {
  const at = known(call?.to)
  const data: Hex = call?.data ?? call?.input
  if (!at || !data) return
  const { fn, args } = readCall(call.to, data)
  let end: { ok: boolean; result?: string; error?: string }
  if (answer.error) {
    const why = revertData(answer.error)
    try { end = { ok: false, error: decodeErrorResult({ abi: at.abi, data: why! }).errorName } } catch { return }
  } else {
    if (!READS.includes(fn) || lastRead === call.to + data + answer.result) return // a screen that asks again and again
    lastRead = call.to + data + answer.result
    try { end = { ok: true, result: text(decodeFunctionResult({ abi: at.abi, functionName: fn, data: answer.result! })) } } catch { return }
  }
  add({ kind: 'call', id: `call-${++calls}`, at: Date.now(), from: call.from, fromName: call.from ? nameOf(call.from) : 'This page', to: call.to, toName: at.name, contract: at.contract, fn, args, data, ...end })
}

let proofs = 0
export function heardProof({ ms, answer, asked }: Made) {
  const raw = answer?.raw as { pi_a: string[]; pi_b: string[][]; pi_c: string[] } | undefined
  const shown = Object.entries(answer ? { tag: answer.tag, ...asked } : asked)
  add({ kind: 'proof', id: `proof-${++proofs}`, at: Date.now(), ms, ok: !!answer, publicSignals: shown.map(([name, value]) => ({ name, value: String(value) })),
    a: raw?.pi_a ?? [], b: raw?.pi_b ?? [], c: raw?.pi_c ?? [], constraints: numbers.circuit.constraints })
}

let stop = () => {}
let sweep: () => Promise<void> = async () => {}
/** Resolves when everything that is on the chain by now is in the feed too. */
export const caughtUp = () => sweep()

/** The same line, but it is listened to. `start` is called once the contracts can be asked. */
export function watched(line: Transport, deployment: Deployment, inPage: boolean) {
  stop()
  let ask: (call: { method: string; params?: any }) => Promise<any> = async () => { throw new Error('No line yet') }
  let next: number | undefined
  let queue = Promise.resolve()
  const practice = deployment.network === 'practice'

  async function show(tx: any) {
    const receipt = await ask({ method: 'eth_getTransactionReceipt', params: [tx.hash] })
    if (!receipt) return
    const { fn, args } = readCall(tx.to, tx.input)
    const item: Item = { kind: 'tx', id: tx.hash, at: Date.now(), hash: tx.hash, block: BigInt(receipt.blockNumber), from: tx.from,
      fromName: known(tx.from)?.name ?? (practice && /^cast(Vote|Commit)$/.test(fn) ? JUROR : short(tx.from)), to: tx.to, toName: nameOf(tx.to), contract: known(tx.to)?.contract || nameOf(tx.to),
      fn, args, gas: BigInt(receipt.gasUsed), ok: BigInt(receipt.status) === 1n, events: receipt.logs.map(readLog), data: tx.input }
    add(item)
  }
  const look = async () => {
    const head = Number(await ask({ method: 'eth_blockNumber' }))
    next ??= head + 1
    for (let n = Math.max(next, head - 200); n <= head; n++) {
      const block = await ask({ method: 'eth_getBlockByNumber', params: [`0x${n.toString(16)}`, true] })
      for (const tx of block?.transactions ?? []) await show(tx)
      next = n + 1
    }
  }
  const mine = async (hash: Hex) => { // on a real network only what this page sent, and never the whole block
    for (let tries = 0; tries < 60; tries++) {
      const tx = await ask({ method: 'eth_getTransactionByHash', params: [hash] })
      if (tx?.blockNumber) return show(tx)
      await new Promise((r) => setTimeout(r, 500))
    }
  }
  const later = (work: () => Promise<unknown>) => (queue = queue.then(work).then(() => {}, () => {}))
  const mySweep = () => (practice ? later(look) : queue)

  const transport: Transport = (config) => {
    const inner = line(config)
    ask = inner.request as typeof ask
    return { ...inner, request: (async (call: any, options: any) => {
      try {
        const result = await inner.request(call, options)
        if (call.method === 'eth_sendTransaction') practice ? void later(look) : void later(() => mine(result as Hex))
        if (call.method === 'eth_call') heardCall(call.params?.[0], { result: result as Hex })
        return result
      } catch (error) {
        if (call.method === 'eth_call') heardCall(call.params?.[0], { error })
        throw error
      }
    }) as typeof inner.request }
  }
  async function start(s: Stillwater) {
    const { addresses, people } = deployment
    const all: [string, string, string, unknown][] = [
      [addresses.deal, 'Deal', 'Deal', abis.deal], [addresses.list, 'SharedList', 'SharedList', abis.list], [addresses.checkedList, 'SharedList (ID checked)', 'SharedList', abis.list],
      [addresses.usdc, 'USDC', 'USDC', usdcAbi], [DISPUTE_RESOLVER, 'DisputeResolver', 'DisputeResolver', klerosEvents], [EVIDENCE_MODULE, 'EvidenceModule', 'EvidenceModule', klerosEvents],
      [people.ana, 'Ana', '', []], [people.relayer, 'Relayer', '', []], ['0x00000000000000000000000000000000000a11ce', 'Anybody (practice)', '', []],
      ...Object.entries(people.shops).map(([id, at]) => [at, shops.find((shop) => shop.id === id)?.name ?? id, '', []] as [string, string, string, unknown]),
    ]
    const put = (rows: typeof all) => rows.forEach(([at, name, contract, abi]) => book.set(at.toLowerCase(), { name, contract, abi: abi as Abi }))
    book = new Map(); put(all)
    if (practice) await later(look) // from here on, not what the recording did before
    const ask1 = async (to: Address, abi: any, functionName: string, args: any[] = []) => {
      const { encodeFunctionData } = await import('viem')
      return decodeFunctionResult({ abi, functionName, data: await ask({ method: 'eth_call', params: [{ to, data: encodeFunctionData({ abi, functionName, args }) }, 'latest'] }) }) as Address
    }
    const core: Address = await s.deal.read('core')
    const sortition = await ask1(core, coreAbi, 'sortitionModule')
    const rng = await ask1(sortition, sortitionAbi, 'rng')
    put([[core, 'KlerosCore', 'KlerosCore', coreAbi], [sortition, 'SortitionModule', 'SortitionModule', sortitionAbi], [rng, 'Randomness', 'Randomness', rngAbi],
      [await ask1(core, coreAbi, 'disputeKits', [1n]), 'DisputeKit', 'DisputeKit', kitAbi],
      [await ask1(rng, rngAbi, 's_vrfCoordinator'), 'Chainlink VRF (simulated)', '', []], [await s.checkedList.read('issuer'), 'ID office (simulated)', '', []]])
  }
  // The Mac's practice service sends some transactions itself, so the page looks for them.
  const timer = practice && !inPage ? setInterval(() => { if (!document.hidden) void later(look) }, 1000) : undefined
  stop = () => clearInterval(timer)
  sweep = mySweep
  return { transport, start }
}
