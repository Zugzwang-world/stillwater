// The whole real run, played on a practice copy of Arbitrum One: the same command files, started the
// same way, with made-up keys. It also proves what the commands refuse, and it measures the gas that
// `check` counts with. Everything named here is test material.
//   node real/rehearsal.ts
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createPublicClient, createWalletClient, encodeFunctionData, http, keccak256, parseAbi, parseEther, toHex, type Address, type Hex } from 'viem'
import { foundry } from 'viem/chains'
import abis from '../app/src/abi.json' with { type: 'json' }
import { calls } from '../app/src/stillwater.ts'
import { DISPUTE_RESOLVER, USDC, giveUsdc, passTime, startPracticeChain } from '../practice/chain.ts'
import { court } from '../practice/jurors.ts'
import { ARBITRUM, PRACTICE, addressOf, codeNow, keyName, roles, tooEarly, usdcAbi, type Measured, type Role, type Sent } from './shared.ts'
import { signer } from './signer.ts'

const started = Date.now()
process.on('SIGINT', () => process.exit(1)) // so that the clean-up below runs
const check = (fine: unknown, problem: string) => { if (!fine) throw new Error(problem) }
const title = (words: string) => console.log(`\n${words}  [${((Date.now() - started) / 1000).toFixed(0)} s]`)

// Keys for this practice copy only. They are made from these words, so everybody has them.
const keys = Object.fromEntries(roles.map((role) => [keyName(role), keccak256(toHex(`stillwater rehearsal, not a real key: ${role}`))]))
Object.assign(process.env, keys) // also when real keys were in the environment
const address = Object.fromEntries(roles.map((r) => [r, addressOf(r)])) as Record<Role, Address>

const statePath = new URL(`.state/${PRACTICE}/`, import.meta.url)
rmSync(statePath, { recursive: true, force: true })
const chain = await startPracticeChain(8620)
check(await chain.pub.getChainId() === PRACTICE, 'This is not a practice chain')
process.env.STILLWATER_RPC = chain.url

/** Starts a command file the way a person does, and returns what it printed. */
function run(line: string[], rpc = chain.url): Promise<{ code: number; text: string }> {
  const [name, ...args] = line
  // Only these variables go along, so nothing from this computer can leak into a run.
  const child = spawn(process.execPath, [new URL(`${name}.ts`, import.meta.url).pathname, ...args], { env: { PATH: process.env.PATH, ...keys, STILLWATER_RPC: rpc } })
  let text = ''
  child.stdout.on('data', (d) => { text += d }); child.stderr.on('data', (d) => { text += d })
  return new Promise((done) => child.on('close', (code) => done({ code: code ?? 1, text })))
}
let show = true
// An almost empty practice chain lets the network price fall to nothing. The funding is only tested at the real one.
const gasPrice = (await chain.pub.getBlock()).baseFeePerGas!
async function holdPrice() {
  await chain.test.setNextBlockBaseFeePerGas({ baseFeePerGas: gasPrice })
  await chain.test.mine({ blocks: 1 })
}
async function does(...line: string[]): Promise<string> {
  await holdPrice()
  const { code, text } = await run(line)
  if (code) throw new Error(`${line.join(' ')} failed:\n${text}`)
  for (const key of Object.values(keys)) check(!text.includes(key.slice(2)), 'A key was printed')
  if (show) console.log(`> ${line.join(' ')}\n${text.trim().replace(/^/gm, '    ')}`)
  return text
}
/** Shows the plan first, checks that the plan alone sent nothing, does it, then checks that a second go does nothing. */
async function step(...line: string[]) {
  const sentBefore = state().sent.length
  await does(...line)
  check(state().sent.length === sentBefore, `${line[0]} sent something without go`)
  show = false
  await does(...line, 'go')
  const sent = state().sent.length
  check(sent > sentBefore, `${line[0]} did nothing`)
  const again = await does(...line, 'go')
  check(state().sent.length === sent && /Already done|Nothing/.test(again), `${line[0]} was not safe to run twice:\n${again}`)
  show = true
  console.log(`    done with go, and a second go did nothing`)
}
async function refuses(what: string, line: string[], by: RegExp, rpc?: string) {
  const { code, text } = await run(line, rpc)
  check(code !== 0 && by.test(text), `Not refused as expected: ${what}\n${text}`)
  console.log(`  refused: ${what}\n    ${text.trim().split('\n')[0]}`)
}
const stateFile = new URL('state.json', statePath)
const state = (): { fees: Record<string, string>; sent: Sent[] } => { try { return JSON.parse(readFileSync(stateFile, 'utf8')) } catch { return { fees: {}, sent: [] } } }

// ---------------------------------------------------------------- the opening time

title('Nothing is sent on Arbitrum One before the event opens')
const opens = Date.parse('2026-12-26T02:00:00Z') / 1000
check(tooEarly(ARBITRUM, opens - 1) && !tooEarly(ARBITRUM, opens) && !tooEarly(PRACTICE, 0), 'The opening time is wrong')
// An empty chain on this computer that calls itself Arbitrum One, one second before the time.
const early = spawn('anvil', ['--port', '8621', '--chain-id', String(ARBITRUM), '--timestamp', String(opens - 60), '--silent'], { stdio: 'ignore' })
process.on('exit', () => early.kill())
const earlyUrl = 'http://127.0.0.1:8621'
const earlyPub = createPublicClient({ transport: http(earlyUrl) })
for (let i = 0; await earlyPub.getChainId().then(() => false, () => i < 50); i++) await new Promise((r) => setTimeout(r, 100))

const PHOTO = (word: string) => `/ipfs/Qm${`${word}NotReaL`.repeat(9).slice(0, 44)}` // a test address, with no file behind it
const POLICY = PHOTO('TestRuLes')
const EXAMPLE = new URL('offer.example.json', import.meta.url).pathname
await Promise.all([['deploy', POLICY], ['offer', EXAMPLE], ['pay'], ['pack'], ['case', 'x'], ['evidence', 'customer', 'x', POLICY], ['nudge'], ['accept'], ['home', address.main]]
  .flatMap((line) => [refuses(`${line[0]}, before 9:00`, line, /Too early/, earlyUrl), refuses(`${line[0]} go, before 9:00`, [...line, 'go'], /Too early/, earlyUrl)]))
check((await earlyPub.getBlockNumber()) === 0n, 'Something was sent too early')

// ---------------------------------------------------------------- the run

title('Funding the practice wallets with the amounts planned for the real ones')
const funded: Partial<Record<Role, bigint>> = { deployer: parseEther('0.0008'), garment: parseEther('0.0002'), customer: parseEther('0.002') }
for (const role of roles) await chain.test.setBalance({ address: address[role], value: funded[role] ?? 0n })
for (const role of roles) await giveUsdc(chain, address[role], role === 'customer' ? 6_000_000n : 0n)
await does('check')

title('Putting the contracts up')
await refuses('the practice placeholder as the rules for the jurors', ['deploy', '/ipfs/practice-only', 'go'], /placeholder/)
await refuses('deploy without rules for the jurors', ['deploy', 'go'], /rules for the jurors are missing/)
const measuredBefore = readFileSync(new URL('gas.json', import.meta.url), 'utf8')
// This run is what allows the present contracts to go out, so it accepts them before it measures.
writeFileSync(new URL('gas.json', import.meta.url), JSON.stringify({ ...JSON.parse(measuredBefore), code: codeNow() }))
process.on('exit', (code) => { if (code) writeFileSync(new URL('gas.json', import.meta.url), measuredBefore) })
await step('deploy', POLICY)
const { addresses } = JSON.parse(readFileSync(new URL('arbitrum.json', statePath), 'utf8'))
const { deal, list } = addresses
const read = (functionName: string, args: unknown[] = []): Promise<any> => chain.pub.readContract({ address: deal, abi: abis.deal, functionName, args } as any)
check(await read('courtData') === `0x${[34n, 3n, 1n].map((n) => n.toString(16).padStart(64, '0')).join('')}`, 'Wrong court or number of jurors')

title('The offer, from a made-up chart')
const broken = new URL('broken-offer.json', statePath).pathname
const example = JSON.parse(readFileSync(EXAMPLE, 'utf8'))
writeFileSync(broken, JSON.stringify({ ...example, price: 300, colour: 'white', body: { chest: [940, 1020], waist: [80, 81], hips: [90, 95] }, garment: 'a "nice" shirt' }))
const mistakes = (await run(['offer', broken])).text
check((mistakes.match(/^ {2}- /gm) ?? []).length === 7, `Not every mistake was named:\n${mistakes}`)
console.log(mistakes.trim().replace(/^/gm, '    '))
await step('offer', EXAMPLE)

title('Order 1: paid with a proof, packed, taken to Kleros')
await step('pay')
await step('pack')
await refuses('text that could rewrite the case', ['case', 'x","question":"Refund?', 'go'], /straight double quotes/)
const reserve = (fee: string | null) => { const s = state(); if (fee) s.fees.test = fee; else delete s.fees.test; writeFileSync(stateFile, JSON.stringify(s)) }
reserve(String(parseEther('0.0072')))
await refuses('a case that goes over the 0.008 ETH for Kleros fees', ['case', 'x', 'go'], /over the limit/)
reserve(null)
await step('case', "TEST. The shirt measures 99 cm around the chest. The shop's chart says 106 to 110 cm.")
// Kleros' own check of a case text, from its SDK. A case that fails it cannot be shown to jurors.
const klerosCheck = createRequire(import.meta.url)('../node_modules/@kleros/kleros-sdk/lib/src/dataMappings/utils/disputeDetailsSchema.js').default
klerosCheck.parse(JSON.parse(await read('caseText', [1n])))
await step('evidence', 'customer', 'TEST photo: the tape around the chest reads 99 cm.', PHOTO('TestTape'), 'TEST photo: the label says size M.', PHOTO('TestLabeL'))
await step('evidence', 'garment', 'TEST photo: the shirt as it was packed.', PHOTO('TestShirt'))
await refuses('accepting before there is a ruling', ['accept', 'go'], /no ruling yet/)
await refuses('going home while an order is open', ['home', address.main, 'go'], /still open/)

title('The keeper bot is late, so nudge does its steps. The jurors and the random number are simulated')
const judges = await simulatedJurors()
await does('nudge', 'go') // the draw starts, and Kleros asks for a random number
await judges.randomNumber()
await does('nudge', 'go') // the jurors are drawn
await does('nudge') // nothing is due while the evidence period runs
await passTime(chain, 601)
await does('nudge', 'go')
await judges.sealVotes()
await passTime(chain, 2701)
await does('nudge', 'go')
await judges.openVotes()
await does('watch')
await step('accept') // closes the voting as well
check((await read('order', [1n])).state === 4, 'Order 1 is not settled')

title('Order 2: the shop does not accept, so the ruling becomes final by itself')
show = false
for (const line of [['pay', '2'], ['pack', '2'], ['case', '2', 'TEST. The chest measures 99 cm.'], ['evidence', '2', 'customer', 'TEST photo: the tape.', PHOTO('TestTape')]]) await does(...line, 'go')
const { disputeId } = await read('order', [2n])
const { appealSeconds } = await (await court(chain, await read('core'))).vote(disputeId, 2n, 'Simulated vote on a practice chain')
await passTime(chain, appealSeconds / 2 + 1)
await does('nudge', '2', 'go')
show = true
await step('accept', '2')
const kept = state()
writeFileSync(stateFile, JSON.stringify({ ...kept, fees: {} })) // the file is lost, and the chain still knows
check(/Paid to Kleros so far: 0.00162 ETH/.test((await run(['check'])).text), 'The Kleros fees were not found on the chain')
writeFileSync(stateFile, JSON.stringify(kept))
console.log('  With the local file gone, the Kleros fees are still counted from the chain: 0.00162 ETH')

// ---------------------------------------------------------------- the app's signer

title('The signer for the app')
await holdPrice()
const server = createServer(signer()).listen(8622, '127.0.0.1')
const ask = async (method: string, params: unknown[] = [], headers: Record<string, string> = {}): Promise<any> =>
  (await fetch('http://127.0.0.1:8622', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })).json()
const accounts: string[] = (await ask('eth_accounts')).result
check(accounts.length === 5 && !accounts.includes(address.main), 'The signer lists the wrong wallets')
check(BigInt((await ask('eth_chainId')).result) === BigInt(PRACTICE), 'The signer does not pass questions on')
const approve = (who: Address, amount: bigint) => encodeFunctionData({ abi: usdcAbi, functionName: 'approve', args: [who, amount] })
const from = address.customer
// The way the app does it: its own contract calls, with an address instead of a key.
const line = http('http://127.0.0.1:8622')
const app = calls({ pub: createPublicClient({ chain: foundry, transport: line, pollingInterval: 50 }) as any, wallet: createWalletClient({ chain: foundry, transport: line }) }, addresses, { wasm: '', zkey: '' })
await app.approve(from, 1n)
await app.approve(from, 0n) // and taken back
const reason = await app.approve(from, 10_000_001n).then(() => '', (e) => String(e.details))
check(/not allowed/.test(reason), `The app does not hear why: ${reason}`)
const sentThen = state().sent.length
const no = async (what: string, by: RegExp, answer: Promise<any>) => {
  const { error } = await answer
  check(by.test(String(error?.message ?? error)), `The signer did not refuse: ${what} (${JSON.stringify(error)})`)
  console.log(`  refused: ${what}`)
}
const tx = (t: object) => ask('eth_sendTransaction', [{ from, ...t }])
const join = encodeFunctionData({ abi: abis.list, functionName: 'join', args: [1n, 1n, from] } as any)
await no('a contract that is not ours', /not one of our contracts/, tx({ to: DISPUTE_RESOLVER, data: '0x12345678' }))
await no('ETH to somebody', /not one of our contracts/, tx({ to: address.club, value: '0x1' }))
await no('ETH to the main wallet, which only home may send', /not one of our contracts/, tx({ to: address.main, value: '0x1' }))
await no('USDC approved for somebody else', /only be approved/, tx({ to: USDC, data: approve(address.club, 1n) }))
await no('USDC sent away', /only be approved/, tx({ to: USDC, data: encodeFunctionData({ abi: usdcAbi, functionName: 'transfer', args: [address.club, 1n] }) }))
await no('a very large approval', /not allowed/, tx({ to: USDC, data: approve(deal, 10_000_001n) }))
await no('the customer wallet on the list', /never touches/, tx({ to: list, data: join }))
await no('a new contract', /may not put contracts/, tx({ data: '0x00' }))
await no('a wallet it has no key for', /no key/, ask('eth_sendTransaction', [{ from: address.main, to: deal, data: '0x' }]))
await no('a transaction signed elsewhere', /not possible here/, ask('eth_sendRawTransaction', ['0x00']))
await no('a call from another web page', /Only the app/, ask('eth_accounts', [], { origin: 'https://example.com' }))
await no('a call passed on from another computer', /Only the app/, ask('eth_accounts', [], { 'x-forwarded-for': '192.0.2.1' }))
check(state().sent.length === sentThen, 'The signer sent something it had refused')
process.env.STILLWATER_RPC = earlyUrl
const earlySigner = createServer(signer()).listen(8623, '127.0.0.1')
await no('anything before 9:00', /Too early/, fetch('http://127.0.0.1:8623', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: 1, method: 'eth_sendTransaction', params: [{ from, to: USDC, data: approve(deal, 1n) }] }) }).then((r) => r.json()))
server.close(); earlySigner.close()

// ---------------------------------------------------------------- everything home

title('Everything goes home')
await refuses('home to a wrong address', ['home', address.club, 'go'], /not the main wallet/)
await refuses('home to a look-alike of the main address', ['home', `${address.main.slice(0, 8).toLowerCase()}${'0'.repeat(28)}${address.main.slice(-6).toLowerCase()}`, 'go'], /not the main wallet/)
await step('home', address.main)

const { sent } = state()
const balance = (who: Address) => chain.pub.getBalance({ address: who })
const dollars = (who: Address) => chain.pub.readContract({ address: USDC, abi: usdcAbi, functionName: 'balanceOf', args: [who] })
const left = await Promise.all(roles.filter((r) => r !== 'main').map(async (r) => [r, await balance(address[r]), await dollars(address[r])] as const))
for (const [role, e, u] of left) check(u === 0n && e < parseEther('0.000002'), `The ${role} wallet still holds ${e} wei and ${u} USDC units`)
check(await dollars(address.main) === 6_000_000n, 'Not all the USDC came home') // both cases were won by the customer
check(await dollars(deal) === 0n && await balance(deal) === 0n, 'Money was left in the contract')
const gasPaid = sent.reduce((sum, t) => sum + BigInt(t.cost ?? 0), 0n)
const juryFees = 2n * 3n * 270_000_000_000_000n
const total = Object.values(funded).reduce((a, b) => a + b, 0n)
const dust = left.reduce((sum, [, e]) => sum + e, 0n)
check(await balance(address.main) + dust + gasPaid + juryFees === total, 'The ETH does not add up')
console.log(`  Every wei is accounted for: ${total} funded = ${await balance(address.main)} home + ${juryFees} for the jurors + ${gasPaid} for the network + ${dust} left behind`)

// ---------------------------------------------------------------- what it used, for `check`

const measured: Measured = { code: codeNow(), steps: {}, wallets: {} }
for (const t of sent.filter((t) => t.words.indexOf('0.00 USDC') < 0)) {
  measured.steps[t.step] = Math.max(measured.steps[t.step] ?? 0, t.gas!)
  const w = (measured.wallets[t.who] ??= { gas: 0, bytes: 0, count: 0 })
  w.gas += t.gas!; w.count++
  w.bytes += ((await chain.pub.getTransaction({ hash: t.hash })).input.length - 2) / 2
}
writeFileSync(new URL('gas.json', import.meta.url), JSON.stringify(measured, null, 1) + '\n')
title(`REHEARSAL PASSED. ${sent.length} practice transactions, none on a real network.`)
early.kill()
await chain.stop()
process.exit(0)

// ---------------------------------------------------------------- simulated jurors, one step at a time

/** practice/jurors.ts plays a whole vote at once. Here `nudge` does the steps between, so the jurors wait for it. */
async function simulatedJurors() {
  const core: Address = await read('core')
  const abi = parseAbi(['function sortitionModule() view returns (address)', 'function rng() view returns (address)', 'function s_vrfCoordinator() view returns (address)',
    'function lastRequestId() view returns (uint256)', 'function rawFulfillRandomWords(uint256, uint256[])', 'function disputeKits(uint256) view returns (address)',
    'function getVoteInfo(uint256, uint256, uint256) view returns (address, bytes32, uint256, bool)', 'function hashVote(uint256, uint256, string) view returns (bytes32)',
    'function castCommit(uint256, uint256[], bytes32)', 'function castVote(uint256, uint256[], uint256, uint256, string)'])
  const get = (at: Address, functionName: string, args: unknown[] = []): Promise<any> => chain.pub.readContract({ address: at, abi, functionName, args } as any)
  // Sends in somebody else's name, which only a practice chain allows.
  const as = async (who: Address, at: Address, functionName: string, args: unknown[]) => {
    await chain.test.impersonateAccount({ address: who })
    await chain.test.setBalance({ address: who, value: parseEther('1') })
    const { status } = await chain.pub.waitForTransactionReceipt({ hash: await chain.wallet.writeContract({ account: who, address: at, abi, functionName, args, gas: 5_000_000n } as any) })
    check(status === 'success', `${functionName} failed on the practice chain`)
  }
  const rng: Address = await get(await get(core, 'sortitionModule'), 'rng')
  const kit: Address = await get(core, 'disputeKits', [1n])
  const id: bigint = (await read('order', [1n])).disputeId
  const [NO, SALT, WHY] = [2n, 7n, 'TEST. Simulated vote on a practice chain'] // 2: the shop did not keep its promise
  const ballots = async () => {
    const jurors: Address[] = await Promise.all([0n, 1n, 2n].map(async (v) => (await get(kit, 'getVoteInfo', [id, 0n, v]))[0]))
    return [...new Set(jurors)].map((j) => [j, jurors.flatMap((k, i) => (k === j ? [BigInt(i)] : []))] as const)
  }
  return {
    randomNumber: async () => as(await get(rng, 's_vrfCoordinator'), rng, 'rawFulfillRandomWords', [await get(rng, 'lastRequestId'), [BigInt(keccak256(toHex('rehearsal')))]]),
    sealVotes: async () => { const hash = await get(kit, 'hashVote', [NO, SALT, WHY]); for (const [j, votes] of await ballots()) await as(j, kit, 'castCommit', [id, votes, hash]) },
    openVotes: async () => { for (const [j, votes] of await ballots()) await as(j, kit, 'castVote', [id, votes, NO, SALT, WHY]) },
  }
}
