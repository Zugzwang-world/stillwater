// Records the practice chain that runs inside the web page, so that the site needs no server:
//   npm run snapshot
// It takes a few minutes. It starts a copy of Arbitrum One, puts our contracts on it with the page's own EVM, and then plays
// everything a visitor can do. Whatever was read on the way goes into app/public/chain.json.
// Run it again after a change to a contract or to a shop's offers.
import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { Account, bytesToHex, hexToBytes, type PrefixedHexString } from '@ethereumjs/util'
import { encodeAbiParameters, keccak256 } from 'viem'
import { USDC, startPracticeChain } from './chain.ts'
import { playEndings } from './endings.ts'
import { draw, lineTo, manyCases, people, visit } from './flows.ts'
import { seed } from './seed.ts'
import { startEngine } from '../app/src/chain/engine.ts'
import { trimmed, type Base, type Recorded, type Snapshot } from '../app/src/chain/state.ts'

console.error = () => {} // the prover names the line that fails when a vault gives no proof, which is wanted here
const started = Date.now()
const say = (words: string) => console.log(`${words}  [${((Date.now() - started) / 1000).toFixed(0)} s]`)
const PORT = 8641
const ROUNDS = 200
const copy = await startPracticeChain(PORT)
const ask = (method: string, params: unknown[]): Promise<any> => copy.pub.request({ method, params } as never)

// ---------------------------------------------------------------- a base that writes down every read

const accounts = new Map<string, { nonce: bigint; balance: bigint; code: Uint8Array }>()
const slots = new Map<string, Map<string, Uint8Array>>()
async function known(address: string) {
  const found = accounts.get(address)
  if (found) return found
  const at = [`0x${address}`, 'latest']
  const [balance, nonce, code] = await Promise.all([ask('eth_getBalance', at), ask('eth_getTransactionCount', at), ask('eth_getCode', at)])
  const account = { nonce: BigInt(nonce), balance: BigInt(balance), code: hexToBytes(code) }
  accounts.set(address, account)
  return account
}
const recorder: Base = {
  async account(address) {
    const { nonce, balance, code } = await known(address)
    const account = new Account(nonce, balance, undefined, keccak256(code, 'bytes'))
    return account.isEmpty() ? undefined : account
  },
  code: async (address) => (await known(address)).code,
  async slot(address, slot) {
    const mine = slots.get(address) ?? new Map<string, Uint8Array>()
    slots.set(address, mine)
    const value = mine.get(slot) ?? (guessing ? new Uint8Array(0) : await fetched(address, slot))
    if (guessing && !mine.has(slot)) guessed.add(`${address}/${slot}`); else mine.set(slot, value)
    return value
  },
}
const fetched = async (address: string, slot: string) => trimmed(hexToBytes(await ask('eth_getStorageAt', [`0x${address}`, `0x${slot}`, 'latest'])))

// Asking for one slot at a time takes hours. Nearly all that a new case reads is empty, so a flow is
// first played with every unknown slot taken as empty. Then all of them are fetched at once, and if
// one was not empty the flow is played again, until no guess was wrong.
let guessing = false
const guessed = new Set<string>()
async function quickly<T>(play: () => Promise<T>): Promise<T> {
  for (;;) {
    guessing = true
    const result = await play().then((value) => ({ value }), (error) => ({ error }))
    guessing = false
    engine.restore(seeded)
    const all = [...guessed]
    guessed.clear()
    let wrong = 0
    await Promise.all(Array.from({ length: 40 }, async () => {
      for (let next = all.pop(); next; next = all.pop()) {
        const [address, slot] = next.split('/')
        const value = await fetched(address, slot)
        if (value.length) wrong++
        slots.get(address)!.set(slot, value)
      }
    }))
    if (wrong) continue
    if ('error' in result) throw result.error
    return result.value
  }
}
const { number, timestamp } = await copy.pub.getBlock()
const engine = startEngine({ base: recorder, block: Number(number), time: Math.max(Number(timestamp), Math.floor(Date.now() / 1000)), run: 'recording' })
const chain = lineTo({
  request(call) {
    if (call.method !== 'anvil_dealERC20') return engine.request(call)
    const [to, , amount] = call.params // USDC keeps its balances in slot 9
    return engine.request({ method: 'anvil_setStorageAt', params: [USDC, keccak256(encodeAbiParameters([{ type: 'address' }, { type: 'uint256' }], [to, 9n])), amount] })
  },
})

// ---------------------------------------------------------------- the start, and then every flow

const { s, deployment } = await seed(chain, people)
if (await s.usdcOf(people.ana.address) !== 500_000_000n) throw new Error('Ana did not get her play money')
const seeded = engine.save()
say(`Our contracts are on it, and ${Object.values(deployment.offers).flatMap((o) => Object.values(o)).length} offers are posted.`)
const played = async (what: string, play: () => Promise<unknown>) => { await quickly(play); say(`Played: ${what}`) }

await played('three cases', () => manyCases(chain, s, 3)) // first, because it takes no proofs and so is quick to repeat
await played('a whole visit', () => visit(chain, s, deployment.offers))
await played('the ten endings', () => playEndings(chain, people, s, BigInt(deployment.offers['linen-house'].M), BigInt(deployment.offers['linen-house'].L), () => {}))
await played('24 cases in a row', () => manyCases(chain, s, 24))
const jurors = new Map<string, number>()
for (let i = 0; i < ROUNDS; i++) {
  for (const juror of await quickly(() => manyCases(chain, s, 16, draw(`round ${i}`), false))) jurors.set(juror, (jurors.get(juror) ?? 0) + 1)
}
say(`Played: ${ROUNDS * 16} cases with other draws, which met ${jurors.size} jurors, the rarest ${Math.min(...jurors.values())} times`)

// ---------------------------------------------------------------- the file

const codes: string[] = []
const codeNumber = (code: Uint8Array) => {
  if (!code.length) return undefined
  const text = bytesToHex(code).slice(2)
  if (!codes.includes(text)) codes.push(text)
  return codes.indexOf(text)
}
const out: Record<string, Recorded> = {}
for (const address of new Set([...accounts.keys(), ...slots.keys(), ...[...seeded.changes.accounts.keys()].map((a) => a.slice(2))])) {
  const key: PrefixedHexString = `0x${address}`
  const own = seeded.changes.codes.get(key)
  const was = accounts.get(address)
  const { nonce, balance } = seeded.changes.accounts.get(key) ?? was ?? { nonce: 0n, balance: 0n }
  const now = own ? new Map<string, Uint8Array>() : new Map(slots.get(address))
  for (const [slot, value] of seeded.changes.slots) if (slot.startsWith(`${key}_`)) now.set(slot.slice(45), trimmed(value))
  const two = (n: number) => n.toString(16).padStart(2, '0')
  const full = [...now].filter(([, v]) => v.length).sort(([a], [b]) => (a < b ? -1 : 1))
  const empty = own ? [] : [...now].filter(([, v]) => !v.length).map(([slot]) => slot.slice(0, 8)).sort()
  out[address] = {
    ...(balance ? { b: `0x${balance.toString(16)}` } : {}), ...(nonce ? { n: Number(nonce) } : {}), c: codeNumber(own ?? was?.code ?? new Uint8Array(0)),
    ...(own ? { whole: 1 as const } : {}),
    ...(full.length ? { s: full.map(([slot, v]) => slot + two(v.length) + bytesToHex(v).slice(2)).join('') } : {}),
    ...(empty.length ? { z: [...new Set(empty)].join('') } : {}),
  }
}
const head = seeded.blocks.at(-1)!
const snapshot: Snapshot = { block: head.number, time: head.time, deployment, codes, accounts: out }
const text = JSON.stringify(snapshot)
writeFileSync(new URL('../app/public/chain.json', import.meta.url), text)
const count = (full: boolean) => [...slots.values()].flatMap((m) => [...m.values()]).filter((v) => Boolean(v.length) === full).length
say(`Wrote app/public/chain.json: ${(text.length / 1024).toFixed(0)} KB, ${(gzipSync(text).length / 1024).toFixed(0)} KB compressed. ${Object.keys(out).length} accounts, ${codes.length} contracts, ${count(true)} slots with something in them, ${count(false)} empty ones.`)
await copy.stop()
process.exit(0)
