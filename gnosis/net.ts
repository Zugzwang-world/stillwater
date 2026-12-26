// The line to Gnosis Chain, our four wallets there, and the one place a transaction is signed.
// Nothing here starts by itself: every call to `send` comes from a step that a person clicked.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createPublicClient, defineChain, encodeFunctionData, fallback, formatEther, http, isAddressEqual, keccak256, parseAbi, parseEther, type Abi, type Address, type Hex } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { artifact } from '../practice/chain.ts'
import type { Who } from './types.ts'

export const GNOSIS = 100
export const PRACTICE = 31337
export const COURT: Address = '0x9C1dA9A04925bDfDedf0f6421bC7EEa8305F9002' // Kleros on Gnosis
export const COURT_ID = 21n // "xDai Agentic Court (Fast)"
export const JURORS = 3n
export const EXPLORER = 'https://gnosisscan.io'
export const RPC = 'https://rpc.gnosischain.com'
const SECOND = 'https://gnosis-rpc.publicnode.com' // asked when the first one does not answer

export const roles = ['main', 'customer', 'garment', 'deployer'] as const
export type Role = (typeof roles)[number]
export const keyName = (role: Role) => `ZK_STILLWATER_ARB1_${role.toUpperCase()}_PRIVATE_KEY` // the same wallets as on Arbitrum
const GAS_CAP = parseEther('0.05') // the most one transaction may cost the network fee

/** A "no" that is meant for a person. */
export class Refused extends Error {}
export const no = (why: string): never => { throw new Refused(why) }
export const xdai = (wei: bigint) => (Number(wei) / 1e18).toFixed(wei % 10n ** 16n && wei % 10n ** 15n === 0n ? 3 : 2)
export const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms))

function account(role: Role) {
  const key = process.env[keyName(role)]?.trim() || no(`There is no key for the ${role} wallet.`)
  try { return privateKeyToAccount((key.startsWith('0x') ? key : `0x${key}`) as Hex) } catch { return no(`The key of the ${role} wallet is not readable.`) }
}
export const addressOf = (role: Role): Address => account(role).address

export const dealAbi: Abi = artifact('GnosisDeal').abi
export const listAbi: Abi = artifact('SharedList').abi
export const courtAbi = parseAbi([
  'function arbitrationCost(bytes) view returns (uint256)', 'function phase() view returns (uint8)', 'function lastPhaseChange() view returns (uint256)', 'function minStakingTime() view returns (uint256)',
  'function passPhase()', 'function drawJurors(uint256 disputeId, uint256 iterations)', 'function passPeriod(uint256 disputeId)', 'function executeRuling(uint256 disputeId)',
  'function disputes(uint256) view returns (uint96 courtId, address arbitrated, uint256 choices, uint8 period, uint256 lastPeriodChange, uint256 drawsInRound, uint256 commitsInRound, bool ruled)',
  'function currentRuling(uint256) view returns (uint256)', 'function getSubcourt(uint96) view returns (uint256[] children, uint256[4] timesPerPeriod)',
  'function getVote(uint256 disputeId, uint256 appeal, uint256 voteId) view returns (address account, bytes32 commit, uint256 choice, bool voted)',
  'function castCommit(uint256 disputeId, uint256[] voteIds, bytes32 commit)', 'function castVote(uint256 disputeId, uint256[] voteIds, uint256 choice, uint256 salt)',
  'event NewPhase(uint8 phase)', 'event NewPeriod(uint256 indexed disputeId, uint8 period)', 'event Draw(address indexed juror, uint256 indexed disputeId, uint256 appeal, uint256 voteId)',
  'event DisputeCreation(uint256 indexed disputeId, address indexed arbitrated)',
])

export interface Contracts { deal: Address; list: Address; verifier: Address; poseidon: Address; block: number }
export interface Sent { step: string; words: string; run: number | null; who: Role; from: Address; to: Address | null; hash: Hex; made?: Address; block?: number; time?: number; gas?: number; failed?: boolean }
export interface State { contracts: Contracts | null; sent: Sent[]; uploads: Record<string, string>; following: number[]; run: number }

export async function connect(url = process.env.GNOSIS_RPC ?? RPC) {
  const local = ['127.0.0.1', 'localhost'].includes(new URL(url).hostname)
  const line = (to: string, timeout: number, retryCount: number) => http(to, { batch: { batchSize: 20 }, timeout, retryCount, retryDelay: 300 })
  const transport = local ? line(url, 30_000, 5) : fallback([line(url, 8_000, 1), line(SECOND, 15_000, 3)], { retryCount: 1 })
  const chainId = await createPublicClient({ transport }).getChainId()
  const practice = local && chainId === PRACTICE
  if (!practice && chainId !== GNOSIS) no(`These steps are for Gnosis Chain. This connection is to chain ${chainId}.`)
  const chain = defineChain({ id: chainId, name: practice ? 'Copy of Gnosis' : 'Gnosis', nativeCurrency: { name: 'xDAI', symbol: 'xDAI', decimals: 18 }, rpcUrls: { default: { http: [url] } } })
  const pub = createPublicClient({ chain, transport, pollingInterval: practice ? 50 : 1000 })

  // Practice and real never share a file. The folder is not in git: it holds the customer's vault.
  const here = new URL(`.state/${chainId}/`, import.meta.url)
  const load = <T>(name: string, otherwise: T): T => (existsSync(new URL(name, here)) ? JSON.parse(readFileSync(new URL(name, here), 'utf8')) : otherwise)
  const save = (name: string, value: unknown) => { mkdirSync(here, { recursive: true }); writeFileSync(new URL(name, here), JSON.stringify(value, null, 1) + '\n', { mode: 0o600 }) }
  const state = (): State => ({ contracts: null, sent: [], uploads: {}, following: [], run: 1, ...load<Partial<State>>('state.json', {}) })
  const change = (edit: (s: State) => void) => { const s = state(); edit(s); save('state.json', s) }

  const read = (address: Address, abi: Abi | typeof courtAbi, functionName: string, args: unknown[] = []): Promise<any> => pub.readContract({ address, abi, functionName, args } as any)
  const contracts = (): Contracts => state().contracts ?? no('Our contracts are not on this chain yet.')
  const deal = (functionName: string, args: unknown[] = []) => read(contracts().deal, dealAbi, functionName, args)
  const list = (functionName: string, args: unknown[] = []) => read(contracts().list, listAbi, functionName, args)
  const court = (functionName: string, args: unknown[] = []) => read(COURT, courtAbi, functionName, args)

  /** Where a wallet of ours may send anything at all. Whatever is not here cannot be signed. */
  function allowed(who: Role, to: Address | undefined, data: Hex | undefined, value: bigint) {
    if (!to) return who === 'deployer' && !value
    if (who === 'main') return !data && roles.some((r) => r !== 'main' && isAddressEqual(addressOf(r), to)) // it only fills the other three
    const c = state().contracts
    if (c && isAddressEqual(to, c.deal)) return true
    if (c && isAddressEqual(to, c.list)) return who === 'deployer' && !value // the customer's own wallet never touches the list
    if (isAddressEqual(to, COURT)) return who === 'deployer' && !value // it only moves a case along
    return !data && isAddressEqual(to, addressOf('main'))
  }

  const nonces: Partial<Record<Role, number>> = {}
  interface Tx { to?: Address; data?: Hex; value?: bigint; step: string; words: string; run?: number | null }
  async function send(who: Role, { to, data, value = 0n, step, words, run = null }: Tx) {
    if (!allowed(who, to, data, value)) no(`The ${who} wallet may not send this, so it was not signed.`)
    const { address, signTransaction } = account(who)
    const [block, count, balance, tip] = await Promise.all([pub.getBlock(), pub.getTransactionCount({ address }), pub.getBalance({ address }), pub.estimateMaxPriorityFeePerGas().catch(() => 0n)])
    // The contract is asked first, so a refusal costs nothing and comes back with its reason.
    const gas = (await pub.estimateGas({ account: address, to, data, value })) * 13n / 10n
    const maxPriorityFeePerGas = tip > 1_000_000_000n ? tip : 1_000_000_000n // 1 gwei, so that the next block takes it
    const maxFeePerGas = (block.baseFeePerGas ?? 0n) * 2n + maxPriorityFeePerGas
    if (gas * maxFeePerGas > GAS_CAP) no(`The network is unusually expensive right now (${formatEther(gas * maxFeePerGas)} xDAI for one step). Nothing was sent.`)
    if (balance < value + gas * maxFeePerGas) no(`The ${who} wallet has ${formatEther(balance)} xDAI, and this step needs ${formatEther(value + gas * maxFeePerGas)}. Nothing was sent.`)
    const nonce = Math.max(count, nonces[who] ?? 0)
    const raw = await signTransaction({ chainId, type: 'eip1559', to, data, value, gas, maxFeePerGas, maxPriorityFeePerGas, nonce })
    const hash = keccak256(raw)
    change((s) => { s.sent.push({ step, words, run, who, from: address, to: to ?? null, hash }) }) // written down first, so a crash cannot hide it
    try { await pub.sendRawTransaction({ serializedTransaction: raw }) } catch (error) {
      // The line can drop after the network took it. The network's own record decides.
      if (!(await pub.waitForTransactionReceipt({ hash, timeout: practice ? 1_000 : 12_000 }).catch(() => null))) { change((s) => { s.sent = s.sent.filter((t) => t.hash !== hash) }); throw error }
    }
    const receipt = await pub.waitForTransactionReceipt({ hash, timeout: 120_000 })
    nonces[who] = nonce + 1
    const time = Number((await pub.getBlock({ blockNumber: receipt.blockNumber })).timestamp)
    const failed = receipt.status !== 'success'
    change((s) => Object.assign(s.sent.find((t) => t.hash === hash)!, { block: Number(receipt.blockNumber), time, gas: Number(receipt.gasUsed), ...(receipt.contractAddress ? { made: receipt.contractAddress } : {}), ...(failed ? { failed } : {}) }))
    if (failed) no(`The network refused this step: ${words}.`)
    console.log(`${new Date().toTimeString().slice(0, 8)}  ${words}  ${practice ? hash : `${EXPLORER}/tx/${hash}`}`)
    return receipt
  }
  const call = (who: Role, functionName: string, args: unknown[], more: { words: string; run?: number | null; value?: bigint; on?: 'deal' | 'list' | 'court' }) => {
    const on = more.on ?? 'deal'
    const [to, abi] = on === 'court' ? [COURT, courtAbi] : on === 'list' ? [contracts().list, listAbi] : [contracts().deal, dealAbi]
    return send(who, { to, data: encodeFunctionData({ abi, functionName, args } as any), value: more.value, step: functionName, words: more.words, run: more.run })
  }
  return { pub, url, chainId, practice, here, load, save, state, change, contracts, read, deal, list, court, send, call }
}
export type Net = Awaited<ReturnType<typeof connect>>
