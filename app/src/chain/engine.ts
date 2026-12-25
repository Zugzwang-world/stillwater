// A small Ethereum node that runs inside the page: real contract code on a real EVM, with the few
// JSON-RPC calls that viem makes for this app. Every address may send, because it is practice only.
import { createCustomCommon, Hardfork, Mainnet } from '@ethereumjs/common'
import { EVM, EVMMockBlockchain, NobleBLS, NobleBN254, type EVMResult, type Log } from '@ethereumjs/evm'
import { Account, Address, bigIntToHex, bytesToHex, hexToBytes, type PrefixedHexString as Hex } from '@ethereumjs/util'
import { concat, keccak256, toHex } from 'viem'
import { ChainState, type Base, type Changes } from './state.ts'

export const CHAIN_ID = 31337 // not Arbitrum's, so nothing made here is valid on the real network
const MOST_GAS = 100_000_000n
const NONE = `0x${'0'.repeat(64)}` as Hex

interface Call { from?: Hex; to?: Hex | null; data?: Hex; input?: Hex; value?: Hex; gas?: Hex }
interface Mined { number: number; time: number; hash: Hex; txs: Hex[]; gasUsed: bigint }
interface Written { address: Hex; topics: Hex[]; data: Hex; block: number; index: number; tx: Hex }
/** Everything a visitor has done. Plain data, so that the browser can keep it over a reload. */
export interface Saved { run: string; changes: Changes; ahead: number; blocks: Mined[]; receipts: Map<Hex, any>; txs: Map<Hex, any>; logs: Written[] }

export class RpcError extends Error {
  readonly code: number
  readonly data?: Hex
  constructor(code: number, message: string, data?: Hex) { super(message); this.code = code; this.data = data }
}
const hex = (n: bigint | number) => bigIntToHex(BigInt(n))
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/** Checking a proof is the slow part, and each payment is first asked and then sent. The same numbers
 *  give the same answer, so the second time it is looked up. */
class RememberingBLS extends NobleBLS {
  private known = new Map<string, Uint8Array>()
  private once(name: string, input: Uint8Array, work: () => Uint8Array) {
    const key = `${name}${keccak256(input)}`
    const found = this.known.get(key)
    if (found) return found.slice()
    const result = work()
    if (this.known.size > 50) this.known.clear()
    this.known.set(key, result.slice())
    return result
  }
  pairingCheck(input: Uint8Array) { return this.once('pairing', input, () => super.pairingCheck(input)) }
  msmG1(input: Uint8Array) { return this.once('msm', input, () => super.msmG1(input)) }
}

export interface Engine {
  run(): string
  request(call: { method: string; params?: any }): Promise<any>
  /** Waits for everything asked before, and holds back everything asked after. */
  inLine<T>(work: () => T | Promise<T>): Promise<T>
  save(): Saved // these two only inside inLine, or when nothing else is asked
  restore(saved: Saved): void
}

export function startEngine({ base, block, time, run, now = () => Date.now() / 1000 }: {
  base: Base; block: number; time: number; run: string; now?: () => number
}): Engine {
  const state = new ChainState(base)
  const common = createCustomCommon({ chainId: CHAIN_ID, name: 'practice' }, Mainnet, { hardfork: Hardfork.Prague })
  const evm = new EVM({ common, stateManager: state, blockchain: new EVMMockBlockchain(), bls: new RememberingBLS(), bn254: new NobleBN254() })

  let ahead = 0 // seconds skipped so far
  const mark = (number: number) => keccak256(toHex(`${run}/block/${number}`)) as Hex
  let blocks: Mined[] = [{ number: block, time, hash: mark(block), txs: [], gasUsed: 0n }]
  let receipts = new Map<Hex, any>()
  let txs = new Map<Hex, any>()
  let logs: Written[] = []
  const undo = new Map<Hex, Saved>()
  const head = () => blocks.at(-1)!
  const clock = () => Math.max(head().time, Math.floor(now()) + ahead) // two blocks can share a second, as on Arbitrum

  const blockFor = (number: number, timestamp: number) => ({
    header: {
      number: BigInt(number), timestamp: BigInt(timestamp), coinbase: new Address(new Uint8Array(20)), difficulty: 0n,
      prevRandao: new Uint8Array(32), gasLimit: 1n << 50n, baseFeePerGas: 0n, getBlobGasPrice: () => 1n,
    },
  })
  function mine(tx?: Hex, gasUsed = 0n) {
    const number = head().number + 1
    blocks.push({ number, time: clock(), hash: mark(number), txs: tx ? [tx] : [], gasUsed })
    return head()
  }

  // ---------------------------------------------------------------- running a transaction

  const dataOf = (call: Call) => hexToBytes(call.data ?? call.input ?? '0x')
  /** What a transaction costs before its first step, and the least it can cost (EIP-7623). */
  function entryGas(call: Call) {
    const data = dataOf(call)
    let tokens = 0n
    for (const byte of data) tokens += byte ? 4n : 1n
    return { entry: 21_000n + tokens * 4n + (call.to ? 0n : 32_000n + 2n * BigInt(Math.ceil(data.length / 32))), least: 21_000n + tokens * 10n }
  }

  /** Runs a call on top of the current state. With `keep` false nothing of it stays. */
  async function execute(call: Call, keep: (result: EVMResult) => boolean) {
    const { entry, least } = entryGas(call)
    const limit = call.gas ? BigInt(call.gas) : MOST_GAS
    if (limit < entry) throw new RpcError(-32000, 'intrinsic gas too low')
    const from = new Address(hexToBytes(call.from ?? `0x${'0'.repeat(40)}`))
    const to = call.to ? new Address(hexToBytes(call.to)) : undefined
    const value = BigInt(call.value ?? 0)
    if (value && ((await state.getAccount(from))?.balance ?? 0n) < value) throw new RpcError(-32003, 'Insufficient funds for gas * price + value')

    for (const warm of [from, to, new Address(new Uint8Array(20))]) if (warm) evm.journal.addAlwaysWarmAddress(warm.toString())
    for (const address of evm.precompiles.keys()) evm.journal.addAlwaysWarmAddress(address)
    await evm.journal.checkpoint()
    let result: EVMResult
    try {
      result = await evm.runCall({ block: blockFor(head().number + 1, clock()), caller: from, origin: from, to, data: dataOf(call), value, gasLimit: limit - entry })
      if (keep(result)) { await evm.journal.commit(); await evm.journal.cleanup() } else await evm.journal.revert()
    } catch (error) { await evm.journal.revert(); throw error } finally {
      evm.journal.cleanJournal(); evm.transientStorage.clear(); state.originalStorageCache.clear()
    }
    const { executionGasUsed, gasRefund = 0n, exceptionError } = result.execResult
    const spent = entry + executionGasUsed
    const back = exceptionError ? 0n : gasRefund < spent / 5n ? gasRefund : spent / 5n
    return { ...result, spent, gasUsed: spent - back > least ? spent - back : least }
  }

  /** The way a node reports a refusal, so that viem can read the contract's own reason from it. */
  function refuse({ execResult }: EVMResult): never {
    const reason = execResult.exceptionError!.error
    if (reason === 'revert') throw new RpcError(3, 'execution reverted', bytesToHex(execResult.returnValue))
    throw new RpcError(-32000, reason)
  }

  async function send(call: Call): Promise<Hex> {
    const from = (call.from ?? `0x${'0'.repeat(40)}`).toLowerCase() as Hex
    const nonce = (await state.getAccount(new Address(hexToBytes(from))))?.nonce ?? 0n
    // Without a gas limit a failing transaction is refused, the way a node refuses to estimate it.
    const result = await execute(call, ({ execResult }) => !execResult.exceptionError || Boolean(call.gas))
    const failed = Boolean(result.execResult.exceptionError)
    if (failed && !call.gas) refuse(result)

    const hash = keccak256(concat([toHex(`${run}/${head().number + 1}/${nonce}`), from, call.to ?? '0x', call.data ?? call.input ?? '0x'])) as Hex
    const at = mine(hash, result.gasUsed)
    const place = { transactionHash: hash, transactionIndex: '0x0', blockHash: at.hash, blockNumber: hex(at.number) }
    const written = failed ? [] : (result.execResult.logs ?? []).map(([address, topics, data]: Log, index): Written =>
      ({ address: bytesToHex(address), topics: topics.map((t) => bytesToHex(t)), data: bytesToHex(data), block: at.number, index, tx: hash }))
    logs.push(...written)
    receipts.set(hash, {
      ...place, from, to: call.to ?? null, contractAddress: call.to || failed ? null : result.createdAddress!.toString(), status: failed ? '0x0' : '0x1',
      gasUsed: hex(result.gasUsed), cumulativeGasUsed: hex(result.gasUsed), effectiveGasPrice: '0x0', type: '0x2', logsBloom: `0x${'0'.repeat(512)}`, logs: written.map(shown),
    })
    txs.set(hash, { ...place, hash, from, to: call.to ?? null, input: call.data ?? call.input ?? '0x', value: call.value ?? '0x0', nonce: hex(nonce), gas: call.gas ?? hex(MOST_GAS), gasPrice: '0x0', maxFeePerGas: '0x0', maxPriorityFeePerGas: '0x0', type: '0x2', chainId: hex(CHAIN_ID), v: '0x0', r: NONE, s: NONE })
    return hash
  }

  // ---------------------------------------------------------------- what a node can be asked

  const blockOf = (number: number) => blocks[number - blocks[0].number]
  const shown = (log: Written) => ({
    address: log.address, topics: log.topics, data: log.data, blockNumber: hex(log.block), blockHash: mark(log.block),
    transactionHash: log.tx, transactionIndex: '0x0', logIndex: hex(log.index), removed: false,
  })
  const showBlock = (b: Mined | undefined, full = false) => (b ? {
    number: hex(b.number), hash: b.hash, parentHash: mark(b.number - 1), timestamp: hex(b.time), gasLimit: hex(1n << 50n), gasUsed: hex(b.gasUsed), baseFeePerGas: '0x0',
    transactions: full ? b.txs.map((t) => txs.get(t)) : b.txs, uncles: [], miner: `0x${'0'.repeat(40)}`, difficulty: '0x0', totalDifficulty: '0x0', extraData: '0x', size: '0x0',
    nonce: '0x0000000000000000', logsBloom: `0x${'0'.repeat(512)}`, mixHash: NONE, receiptsRoot: NONE, sha3Uncles: NONE, stateRoot: NONE, transactionsRoot: NONE,
  } : null)
  const numberOf = (tag: string | undefined, other: number) => (tag === undefined || ['latest', 'pending', 'safe', 'finalized'].includes(tag) ? other : tag === 'earliest' ? 0 : Number(tag))
  /** Only the present is kept, so a question about an earlier state is refused and never answered wrongly. */
  function nowOnly(tag: unknown) {
    if (typeof tag === 'string' && numberOf(tag, head().number) !== head().number) throw new RpcError(-32000, 'This practice chain keeps only its latest state.')
  }
  const accountAt = (address: Hex) => state.getAccount(new Address(hexToBytes(address)))
  async function change(address: Hex, with_: (account: Account) => void) {
    const account = (await accountAt(address)) ?? new Account()
    with_(account)
    await state.putAccount(new Address(hexToBytes(address)), account)
    return null
  }

  const save = (): Saved => ({ run, changes: state.changes(), ahead, blocks: [...blocks], receipts: new Map(receipts), txs: new Map(txs), logs: [...logs] })
  const restore = (saved: Saved) => {
    ;({ run, ahead } = saved)
    ;[blocks, receipts, txs, logs] = [[...saved.blocks], new Map(saved.receipts), new Map(saved.txs), [...saved.logs]]
    state.takeBack(saved.changes)
  }

  const methods: Record<string, (...params: any[]) => unknown> = {
    eth_chainId: () => hex(CHAIN_ID),
    net_version: () => String(CHAIN_ID),
    web3_clientVersion: () => 'Stillwater practice chain',
    eth_blockNumber: () => hex(head().number),
    eth_gasPrice: () => '0x0',
    eth_maxPriorityFeePerGas: () => '0x0',
    eth_feeHistory: (count: Hex) => ({ oldestBlock: hex(head().number), baseFeePerGas: Array(Number(count) + 1).fill('0x0'), gasUsedRatio: Array(Number(count)).fill(0), reward: [] }),
    eth_getBalance: async (address: Hex, tag) => { nowOnly(tag); return hex((await accountAt(address))?.balance ?? 0n) },
    eth_getTransactionCount: async (address: Hex, tag) => { nowOnly(tag); return hex((await accountAt(address))?.nonce ?? 0n) },
    eth_getCode: async (address: Hex, tag) => { nowOnly(tag); return bytesToHex(await state.getCode(new Address(hexToBytes(address)))) },
    eth_getStorageAt: async (address: Hex, slot: Hex, tag) => {
      nowOnly(tag)
      const value = await state.getStorage(new Address(hexToBytes(address)), hexToBytes(`0x${slot.slice(2).padStart(64, '0')}`))
      return `0x${bytesToHex(value).slice(2).padStart(64, '0')}`
    },
    eth_call: async (call: Call, tag) => {
      nowOnly(tag)
      const result = await execute(call, () => false)
      return result.execResult.exceptionError ? refuse(result) : bytesToHex(result.execResult.returnValue)
    },
    eth_estimateGas: async (call: Call) => {
      const result = await execute(call, () => false)
      return result.execResult.exceptionError ? refuse(result) : hex((result.spent * 13n) / 10n) // room for the part every inner call holds back
    },
    eth_sendTransaction: send,
    eth_getTransactionReceipt: (hash: Hex) => receipts.get(hash) ?? null,
    eth_getTransactionByHash: (hash: Hex) => txs.get(hash) ?? null,
    eth_getBlockByNumber: (tag: string, full) => showBlock(blockOf(numberOf(tag, head().number)), full),
    eth_getBlockByHash: (hash: Hex, full) => showBlock(blocks.find((b) => b.hash === hash), full),
    eth_getLogs: ({ address, topics = [], fromBlock, toBlock, blockHash }: { address?: Hex | Hex[]; topics?: (Hex | Hex[] | null)[]; fromBlock?: string; toBlock?: string; blockHash?: Hex }) => {
      const [first, last] = [numberOf(fromBlock, head().number), numberOf(toBlock, head().number)]
      return logs.filter((log) => (blockHash ? mark(log.block) === blockHash : log.block >= first && log.block <= last)
        && (!address || [address].flat().some((a) => same(a, log.address)))
        && topics.every((t, i) => !t || (log.topics[i] && [t].flat().some((one) => same(one, log.topics[i]))))).map(shown)
    },
    // The same extra powers as anvil, under the same names, so that the simulated jurors work on both.
    anvil_impersonateAccount: () => null,
    anvil_stopImpersonatingAccount: () => null,
    anvil_setBalance: (address: Hex, balance: Hex) => change(address, (a) => { a.balance = BigInt(balance) }),
    anvil_setStorageAt: async (address: Hex, slot: Hex, value: Hex) => {
      const bytes = (h: Hex) => hexToBytes(`0x${h.slice(2).padStart(64, '0')}`)
      await state.putStorage(new Address(hexToBytes(address)), bytes(slot), bytes(value))
      return true
    },
    evm_increaseTime: (seconds: Hex | number) => { ahead = clock() - Math.floor(now()) + Number(seconds); return Number(seconds) },
    anvil_mine: (count: Hex = '0x1') => { for (let i = 0; i < Number(count); i++) mine(); return null },
    evm_mine: () => { mine(); return '0x0' },
    evm_snapshot: () => { const id = hex(undo.size + 1); undo.set(id, save()); return id },
    evm_revert: (id: Hex) => { const saved = undo.get(id); if (saved) restore(saved); return Boolean(saved) },
  }

  // One at a time: a call that waits in the middle must not see another one's changes.
  let line: Promise<unknown> = Promise.resolve()
  const inLine: Engine['inLine'] = (work) => {
    const reply = line.then(work)
    line = reply.catch(() => {})
    return reply
  }
  const request: Engine['request'] = async ({ method, params = [] }) => {
    const act = methods[method]
    if (!act) throw new RpcError(-32601, `The practice chain does not know ${method}`)
    return inLine(() => act(...params))
  }
  return { run: () => run, request, inLine, save, restore }
}
