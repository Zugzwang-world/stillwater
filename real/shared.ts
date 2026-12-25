// What all the real-run commands share. Every transaction, from a command or from the app, goes
// through `send` below. It keeps the opening time, the limits and the log in one place.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { ContractFunctionRevertedError, ContractFunctionZeroDataError, BaseError, createPublicClient, decodeFunctionData, encodeFunctionData, formatEther, getContractAddress, http, isAddressEqual, keccak256, parseAbi, parseEther, type Address, type Hex, type WalletClient } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { arbitrum, foundry } from 'viem/chains'
import abis from '../app/src/abi.json' with { type: 'json' }
import type { Deployment } from '../app/src/net.ts'
import { calls, type Order } from '../app/src/stillwater.ts'
import { USDC, artifact } from '../practice/chain.ts'
import { proverFiles } from '../practice/stillwater.ts'

export const ARBITRUM = 42161
export const PRACTICE = 31337
const OPENS = Date.parse('2026-12-26T02:00:00Z') / 1000 // 9:00 in Chiang Mai
export const tooEarly = (chainId: number, seconds: number) => chainId === ARBITRUM && seconds < OPENS

export const JURORS = 3n // one who does not show up must not decide a case
export const FEE_CAP = parseEther('0.008') // for all Kleros cases together, over all runs
const GAS_CAP = parseEther('0.0005') // the most one transaction may cost the network fee
const APPROVE_CAP = 10_000_000n // 10 USDC

export const roles = ['main', 'customer', 'cafe', 'garment', 'club', 'deployer'] as const
export type Role = (typeof roles)[number]
export const keyName = (role: Role) => `ZK_STILLWATER_ARB1_${role.toUpperCase()}_PRIVATE_KEY`

/** A "no" that is meant for a person. */
export class Refused extends Error {}
const no = (why: string): never => { throw new Refused(why) }

function account(role: Role) {
  const key = process.env[keyName(role)]?.trim() || no(`There is no key for the ${role} wallet. Put ${keyName(role)} in the environment.`)
  try { return privateKeyToAccount((key.startsWith('0x') ? key : `0x${key}`) as Hex) } catch { return no(`${keyName(role)} is not a private key.`) }
}
export const addressOf = (role: Role): Address => account(role).address
export const hasKey = (role: Role) => !!process.env[keyName(role)]?.trim()

export const usdc = (n: bigint) => `${(Number(n) / 1e6).toFixed(2)} USDC`
/** Always rounded up, so a cost is never shown smaller than it is. */
export const eth = (wei: bigint) => `${(Math.ceil(Number(wei) / 1e10) / 1e8).toFixed(8).replace(/0{1,4}$/, '')} ETH`
export const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms))
export const clock = (seconds: number) =>
  new Date(seconds * 1000).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Quotes, backslashes, braces and line breaks could rewrite the case text, so the contract refuses them. */
export const badCharacter = (text: string) => text.match(/["\\{}\x00-\x1f]/)?.[0]
const CID = /^(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{58,})(\/[\w.-]+)*$/
/** Kleros shows a file only when its address looks like /ipfs/<content id>. */
export function ipfs(uri: string): string {
  const path = uri.trim().replace(/^ipfs:\/\//, '').replace(/^\/?ipfs\//, '')
  return CID.test(path) ? `/ipfs/${path}` : no(`This is not a file on IPFS: ${uri}. It should look like /ipfs/Qm... or /ipfs/bafy...`)
}

export const coreAbi = parseAbi([
  'function sortitionModule() view returns (address)',
  'function disputes(uint256) view returns (uint96 courtId, address arbitrated, uint8 period, bool ruled, uint256 lastPeriodChange)',
  'function getTimesPerPeriod(uint96) view returns (uint256[4])',
  'function getRoundInfo(uint256, uint256) view returns ((uint256 disputeKitID, uint256 pnkAtStakePerJuror, uint256 totalFeesForJurors, uint256 nbVotes, uint256 repartitions, uint256 pnkPenalties, address[] drawnJurors, uint256 sumFeeRewardPaid, uint256 sumPnkRewardPaid, address feeToken, uint256 drawIterations))',
  'function currentRuling(uint256) view returns (uint256 ruling, bool tied, bool overridden)',
  'function draw(uint256 disputeId, uint256 iterations) returns (uint256)',
  'function passPeriod(uint256 disputeId)',
  'error EvidenceNotPassedAndNotAppeal()', 'error DisputeStillDrawing()', 'error CommitPeriodNotPassed()', 'error VotePeriodNotPassed()', 'error AppealPeriodNotPassed()',
])
export const sortitionAbi = parseAbi(['function phase() view returns (uint8)', 'function passPhase()'])
export const usdcAbi = parseAbi(['function approve(address, uint256) returns (bool)', 'function transfer(address, uint256) returns (bool)',
  'function allowance(address, address) view returns (uint256)', 'function balanceOf(address) view returns (uint256)'])

export interface Tx { to?: Address; data?: Hex; value?: bigint; name?: string; everything?: boolean } // name: of a new contract. everything: all the ETH that is left
export interface Sent { hash: Hex; who: Role; step: string; words: string; data: Hex; made?: Address; gas?: number; cost?: string }
interface State { fees: Record<string, string>; sent: Sent[] }
/** What the last rehearsal used, per step and per wallet. */
export interface Measured { code: Hex; steps: Record<string, number>; wallets: Record<string, { gas: number; bytes: number; count: number }> }

export const measured: Measured = JSON.parse(readFileSync(new URL('gas.json', import.meta.url), 'utf8'))
/** Changes when a contract does. A changed contract has to be rehearsed again before it goes out. */
export const codeNow = () => keccak256(`0x${['Poseidon', 'SharedList', 'Verifier', 'Deal'].map((n) => artifact(n).bytecode.slice(2).replace(/__\$\w{34}\$__/g, '0'.repeat(40))).join('')}`)

export async function connect() {
  const url = process.env.STILLWATER_RPC ?? 'https://arb1.arbitrum.io/rpc'
  // Arbitrum's public node answers "too many requests" to more than a few questions at once.
  const transport = http(url, { batch: { batchSize: 10 }, timeout: 60_000, retryCount: 8, retryDelay: 250 })
  const chainId = await createPublicClient({ transport }).getChainId()
  const practice = chainId === PRACTICE && ['127.0.0.1', 'localhost'].includes(new URL(url).hostname)
  if (!practice && chainId !== ARBITRUM) no(`These commands are for Arbitrum One. This connection is to chain ${chainId}.`)
  const chain = practice ? foundry : arbitrum
  const pub = createPublicClient({ chain, transport, pollingInterval: practice ? 50 : 500 })

  // Practice and real never share a file. The folder is gitignored: it holds the customer's vault.
  const here = new URL(`.state/${chainId}/`, import.meta.url)
  const file = (name: string) => new URL(name, here)
  const load = <T>(path: URL, otherwise: T): T => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : otherwise)
  const save = (path: URL, value: unknown) => {
    mkdirSync(here, { recursive: true })
    writeFileSync(path, JSON.stringify(value, null, 1) + '\n', { mode: 0o600 })
  }
  const state = (): State => load(file('state.json'), { fees: {}, sent: [] })
  const change = (edit: (s: State) => void) => { const s = state(); edit(s); save(file('state.json'), s) }
  const deploymentFile = practice ? file('arbitrum.json') : new URL('../app/public/arbitrum.json', import.meta.url)
  const deployment = (): Deployment | null => load(deploymentFile, null)
  const deployed = (): Deployment => deployment() ?? no('Our contracts are not on this chain yet. Run deploy first.')
  const link = (hash: Hex) => (practice ? `practice transaction ${hash}` : `https://arbiscan.io/tx/${hash}`)

  /** Seconds on the chain's own clock. */
  const now = async () => Number((await pub.getBlock()).timestamp)
  async function refuseIfEarly() {
    // Both clocks have to agree, so a wrong clock on this computer changes nothing.
    if (tooEarly(chainId, Math.min(Date.now() / 1000, await now()))) no(`Too early. Nothing is sent on Arbitrum One before ${clock(OPENS)} (9:00 in Chiang Mai).`)
  }

  // ---------------------------------------------------------------- our contracts and their orders

  const read = (address: Address, abi: any, functionName: string, args: unknown[] = []): Promise<any> =>
    pub.readContract({ address, abi, functionName, args } as any)

  const notDeals = new Set<string>()
  /** Every deal contract the deployer wallet ever made, worked out from its own key and counter. */
  async function deals(): Promise<{ address: Address; orders: Order[] }[]> {
    const from = addressOf('deployer')
    const made = Array.from({ length: await pub.getTransactionCount({ address: from }) }, (_, n) => getContractAddress({ from, nonce: BigInt(n) }))
    const current = deployment()?.addresses.deal
    if (current && !made.some((a) => isAddressEqual(a, current))) made.push(current)
    const found = await Promise.all(made.filter((a) => !notDeals.has(a)).map(async (address) => {
      try {
        const [, count] = await read(address, abis.deal, 'counts')
        return { address, orders: await Promise.all(Array.from({ length: Number(count) }, (_, i) => read(address, abis.deal, 'order', [BigInt(i)]) as Promise<Order>)) }
      } catch (error) {
        // Only "this is not a deal contract" may be skipped. A lost connection may not.
        if (error instanceof BaseError && error.walk((e) => e instanceof ContractFunctionZeroDataError || e instanceof ContractFunctionRevertedError)) { notDeals.add(address); return null }
        throw error
      }
    }))
    return found.filter((d) => d !== null)
  }

  /** Paid to Kleros so far. The chain is the truth; the file adds what was about to be sent. */
  async function feesSpent(): Promise<bigint> {
    const fees = new Map(Object.entries(state().fees).map(([order, fee]) => [order, BigInt(fee)]))
    for (const { address, orders } of await deals()) {
      const core = orders.some((o) => o.disputeId > 0n) ? await read(address, abis.deal, 'core') : null
      await Promise.all(orders.map(async (o, i) => {
        if (o.disputeId > 0n) fees.set(caseKey(address, i), (await read(core, coreAbi, 'getRoundInfo', [o.disputeId, 0n])).totalFeesForJurors)
      }))
    }
    return [...fees.values()].reduce((sum, fee) => sum + fee, 0n)
  }
  const caseKey = (deal: Address, order: bigint | number) => `${deal.toLowerCase()}:${order}`

  // ---------------------------------------------------------------- what may be sent, in plain words

  /** Names a transaction, or refuses it. Whatever is not listed here cannot be signed. */
  async function explain(who: Role, tx: Tx, by: 'command' | 'app'): Promise<{ step: string; words: string; order?: bigint }> {
    const value = tx.value ?? 0n
    const from = `The ${who} wallet`
    if (who === 'main') no('The main wallet only receives. Nothing here signs for it.')
    if (!tx.to) return by === 'command' && who === 'deployer' && !value ? { step: `deploy ${tx.name}`, words: `${from} puts the ${tx.name} contract on the chain` } : no('Only the deploy command may put a contract on the chain.')
    const is = (address?: Address) => !!address && isAddressEqual(tx.to!, address)
    const decode = (abi: any): { functionName: string; args: readonly any[] } => {
      try { return decodeFunctionData({ abi, data: tx.data ?? '0x' }) as any } catch { return no('This call is not one of ours, so it is not signed.') }
    }
    const main = by === 'command' && hasKey('main') ? addressOf('main') : undefined
    if (is(main) && (tx.data ?? '0x') === '0x') return { step: 'send ETH home', words: `${from} sends its ETH to the main wallet` }

    const ours = deployment()?.addresses
    if (is(USDC)) {
      const { functionName, args } = decode(usdcAbi)
      if (value) no('USDC calls carry no ETH.')
      if (functionName === 'approve' && ours && isAddressEqual(args[0], ours.deal)) {
        return args[1] <= APPROVE_CAP ? { step: 'approve', words: `${from} lets our contract take ${usdc(args[1])}` } : no(`Approving more than ${usdc(APPROVE_CAP)} is not allowed.`)
      }
      if (functionName === 'transfer' && main && isAddressEqual(args[0], main)) return { step: 'send USDC home', words: `${from} sends ${usdc(args[1])} to the main wallet` }
      return no('USDC may only be approved for our own contract, or sent to the main wallet by the home command.')
    }
    if (is(ours?.deal)) {
      const { functionName, args } = decode(abis.deal)
      if (value && functionName !== 'openCase') no('Only opening a case carries ETH.')
      const words: Record<string, () => string> = {
        postTerms: () => `posts the offer: ${args[0].title}, ${usdc(args[0].price)}`,
        pay: () => `pays for offer ${args[0]}`,
        payWithProof: () => `pays for offer ${args[0]}, with a proof that the size fits`,
        pack: () => `says the parcel for order ${args[0]} is packed`,
        confirmArrival: () => `confirms that order ${args[0]} arrived`,
        refund: () => `refunds order ${args[0]}`,
        settleByTime: () => `settles order ${args[0]}, because the time is over`,
        openCase: () => `opens a Kleros case about order ${args[0]} and pays ${eth(value)} to Kleros`,
        addEvidence: () => `adds evidence to the case about order ${args[0]}: ${args[1]}`,
        acceptRuling: () => `accepts the jurors' ruling on order ${args[0]}`,
        settleByRuling: () => `settles order ${args[0]} by the final ruling`,
      }
      return { step: functionName, words: `${from} ${(words[functionName] ?? (() => no('This call is not one of ours, so it is not signed.')))()}`, order: args[0] }
    }
    if (is(ours?.list) || is(ours?.checkedList)) {
      if (value) no('The lists take no ETH.')
      if (who === 'customer') no('The customer wallet never touches the lists, so nobody can link the two.')
      const { functionName } = decode(abis.list)
      const words: Record<string, string> = { join: 'adds a sealed vault to the list', change: 'updates a sealed vault on the list', vouch: 'vouches for a sealed vault' }
      return { step: functionName, words: `${from} ${words[functionName] ?? no('This call is not one of ours, so it is not signed.')}` }
    }
    if (by === 'command' && ours) {
      const core: Address = await read(ours.deal, abis.deal, 'core')
      const sortition: Address = await read(core, coreAbi, 'sortitionModule')
      if (!value && (is(core) || is(sortition))) {
        const { functionName } = decode(is(core) ? coreAbi : sortitionAbi)
        const words: Record<string, string> = { passPhase: 'moves the Kleros draw to its next step', draw: 'lets Kleros draw the jurors', passPeriod: 'moves the case to its next period' }
        if (words[functionName]) return { step: functionName, words: `${from} ${words[functionName]}` }
      }
    }
    return no(`${tx.to} is not one of our contracts, so nothing is signed for it.`)
  }

  // ---------------------------------------------------------------- sending

  let budget: bigint | null = null // what the plan on screen said it costs at most
  const nonces: Partial<Record<Role, number>> = {}

  async function send(who: Role, tx: Tx, by: 'command' | 'app' = 'command'): Promise<Hex> {
    await refuseIfEarly()
    const { step, words, order } = await explain(who, tx, by)
    const { address, signTransaction } = account(who)
    const [block, count, balance] = await Promise.all([pub.getBlock(), pub.getTransactionCount({ address }), pub.getBalance({ address })])
    const { to, data = '0x' } = tx
    const price = block.baseFeePerGas!
    // An answer with some room: the part Arbitrum pays Ethereum moves a little between two blocks.
    const gas = (await pub.estimateGas({ account: address, to, data, value: tx.everything ? 1n : tx.value })) * 13n / 10n
    const maxFeePerGas = tx.everything ? price * 5n / 4n : price * 2n // the chain takes the real price, not this limit
    const most = gas * maxFeePerGas
    const value = tx.everything ? balance - most : tx.value ?? 0n
    if (most > GAS_CAP || (budget !== null && most > budget)) no(`The network is unusually expensive right now (${eth(most)} for one step). Nothing was sent. Try again later.`)
    if (value < 0n || balance < value + most) no(`The ${who} wallet has ${eth(balance)} and this step needs up to ${eth(value + most)}.`)

    if (step === 'openCase') {
      const key = caseKey(tx.to!, order!)
      const spent = (await feesSpent()) - BigInt(state().fees[key] ?? 0)
      if (spent + value > FEE_CAP) no(`Kleros fees so far are ${eth(spent)}. Another ${eth(value)} would go over the limit of ${eth(FEE_CAP)}.`)
      change((s) => { s.fees[key] = String(value) }) // written down first, so a crash cannot hide it
    }

    const nonce = Math.max(count, nonces[who] ?? 0)
    const raw = await signTransaction({ chainId, type: 'eip1559', to, data, value, gas, maxFeePerGas, maxPriorityFeePerGas: 0n, nonce })
    const hash = keccak256(raw)
    change((s) => { s.sent.push({ hash, who, step, words, data: keccak256(data), ...(to ? {} : { made: getContractAddress({ from: address, nonce: BigInt(nonce) }) }) }) })
    try { await pub.sendRawTransaction({ serializedTransaction: raw }) } catch (error) {
      // The line can drop after the network took it. The network's own record decides.
      if (!(await pub.waitForTransactionReceipt({ hash, timeout: practice ? 1_000 : 8_000 }).catch(() => null))) throw error
    }
    const receipt = await pub.waitForTransactionReceipt({ hash, timeout: 90_000 })
    nonces[who] = nonce + 1
    const cost = receipt.gasUsed * receipt.effectiveGasPrice
    if (budget !== null) budget -= cost
    change((s) => Object.assign(s.sent.find((t) => t.hash === hash)!, { gas: Number(receipt.gasUsed), cost: String(cost) }))
    if (receipt.status !== 'success') {
      if (step === 'openCase') change((s) => { delete s.fees[caseKey(tx.to!, order!)] })
      no(`The network refused this step: ${words}. ${link(hash)}`)
    }
    console.log(`Done: ${words}.\n      ${link(hash)}`)
    if (!practice) await sleep(1_500) // public nodes can be a moment behind each other
    return hash
  }

  /** Two runs at once could do a step twice, so the second one waits. */
  async function alone<T>(work: () => Promise<T>): Promise<T> {
    mkdirSync(here, { recursive: true })
    const lock = file('lock')
    for (let i = 0; ; i++) {
      try { writeFileSync(lock, String(process.pid), { flag: 'wx' }); break } catch {
        const holder = Number(existsSync(lock) && readFileSync(lock, 'utf8'))
        const running = () => { try { return process.kill(holder, 0) } catch { return false } }
        if (holder && !running()) rmSync(lock, { force: true })
        else if (i > 240) no('Another command is still running. Wait for it to finish, then try again.')
        else await sleep(250)
      }
    }
    try { return await work() } finally { rmSync(lock, { force: true }) }
  }

  /** The app's own contract calls, signed by the wallet with that address and by nothing else. */
  function stillwater() {
    const wallet = { writeContract: ({ account, address, abi, functionName, args, value }: any) => {
      const from: Address = account.address ?? account
      const who = roles.find((r) => hasKey(r) && isAddressEqual(addressOf(r), from)) ?? no(`There is no key for ${from}.`)
      return send(who, { to: address, data: encodeFunctionData({ abi, functionName, args }), value })
    } } as unknown as WalletClient
    return calls({ pub: pub as any, wallet }, deployed().addresses, proverFiles)
  }

  /** The customer's orders at the garment shop, oldest first. The first one is "order 1" on screen. */
  async function orders(): Promise<{ id: bigint; order: Order }[]> {
    const s = stillwater()
    const [customer, garment] = [addressOf('customer'), addressOf('garment')]
    const [, count] = await s.deal.read('counts')
    const all = await Promise.all(Array.from({ length: Number(count) }, async (_, i) => ({ id: BigInt(i), order: await s.order(BigInt(i)) })))
    const mine = all.filter(({ order }) => order.state > 0 && isAddressEqual(order.buyer, customer))
    const shops = await Promise.all(mine.map(({ order }) => s.terms(order.termsId)))
    return mine.filter((_, i) => isAddressEqual(shops[i].shop, garment))
  }

  /** Opens a public file the way the jurors will, and says so in one line. */
  async function opens(path: string): Promise<string> {
    if (practice) return `${path} (practice, so nobody opens it)`
    const url = `https://cdn.kleros.link${path}`
    const answer = await fetch(url, { signal: AbortSignal.timeout(15_000) }).catch(() => null)
    return answer?.ok ? `${url} opens fine` : `CAREFUL: ${url} did not open. Look at it in a browser before you go on`
  }

  /** Says what will happen and what it costs at most. True when it should happen now. */
  async function plan(who: Role, lines: string[], steps: string[], pays: { eth?: bigint; usdc?: bigint } = {}): Promise<boolean> {
    const address = addressOf(who)
    const [block, holds, dollars] = await Promise.all([pub.getBlock(), pub.getBalance({ address }), read(USDC, usdcAbi, 'balanceOf', [address])])
    const likely = BigInt(steps.reduce((sum, step) => sum + (measured.steps[step] ?? 1_000_000), 0)) * block.baseFeePerGas!
    budget = likely * 4n
    const go = process.argv.includes('go')
    console.log(`${go ? 'Doing this now' : 'This will'}:\n${lines.map((l) => `  - ${l}`).join('\n')}`)
    console.log(`From the ${who} wallet ${address}, which holds ${eth(holds)} and ${usdc(dollars)}.`)
    console.log(`Cost: about ${eth(likely)} for the network, ${eth(budget)} at most.${pays.eth ? ` Kleros fee: ${eth(pays.eth)}.` : ''}${pays.usdc ? ` Payment: ${usdc(pays.usdc)}.` : ''}`)
    if (holds < budget + (pays.eth ?? 0n)) console.log(`Careful: this wallet may not have enough ETH for that.`)
    if (dollars < (pays.usdc ?? 0n)) no(`The ${who} wallet has ${usdc(dollars)} and needs ${usdc(pays.usdc!)}. Nothing was sent.`)
    if (!go) console.log('\nNothing has been sent. To do it, run the same line again with the word go at the end.')
    else console.log()
    return go
  }

  return { pub, chainId, practice, file, load, save, state, change, deployment, deploymentFile, deployed, link, now, refuseIfEarly, read, deals, feesSpent, send, alone, stillwater, orders, opens, plan }
}
export type Net = Awaited<ReturnType<typeof connect>>

/** Contract reasons in words, for the ones a person can meet here. */
const reasons: Record<string, string> = {
  NoRulingYet: 'The jurors have not finished. There is no ruling yet.',
  NotAllowed: 'This wallet may not do that.',
  WrongState: 'The order is not at that step.',
  TooLate: 'Too late: the time for this step is over.',
  UnsafeText: 'The contract refuses this text. Leave out straight quotes, backslashes and curly brackets.',
  BadAsk: 'The contract refuses these ranges.',
  ProofRefused: 'The contract does not accept the proof.',
  OldProof: 'The list changed in between. Run the same line again.',
}
const plain = (error: any): string => {
  if (error instanceof Refused) return error.message
  const name = String(error).match(/Error: (\w+)\(/)?.[1]
  return reasons[name ?? ''] ?? `Something went wrong, and this step did not finish. Run the same line again; finished steps are not repeated.\n(${name ?? error?.shortMessage ?? String(error).split('\n')[0]})`
}

/** Takes the order number off the front of the words: 1 unless the line says 2. */
export const orderNumber = (words: string[]) => (/^[1-9]$/.test(words[0] ?? '') ? Number(words.shift()) : 1)

/** Runs one command. */
export async function command(work: (net: Net, words: string[]) => Promise<void>, { sends = true } = {}) {
  const words = process.argv.slice(2).filter((a) => a !== 'go')
  try {
    const net = await connect()
    if (sends) await net.refuseIfEarly()
    await (sends ? net.alone(() => work(net, words)) : work(net, words))
    process.exit(0) // the prover keeps helpers running that would hold the window open
  } catch (error) {
    console.error(plain(error))
    process.exit(1)
  }
}

/** The order a command is about. */
export async function pick(net: Net, slot: number) {
  return (await net.orders())[slot - 1] ?? no(`There is no order ${slot} yet. Run pay first.`)
}
