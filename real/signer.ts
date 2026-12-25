// Lets the app use the real wallets without ever seeing a key. The app talks to this as if it were
// a node on Arbitrum One: it signs for our own contracts here on this computer, and passes
// everything else on. Mount the returned function at one path of a node http server.
import type { IncomingMessage, ServerResponse } from 'node:http'
import { BaseError, isAddressEqual, type Address, type Hex } from 'viem'
import { Refused, addressOf, connect, hasKey, roles, sleep, type Net } from './shared.ts'

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/
const MOST_BYTES = 1_000_000
// A transaction signed somewhere else would pass by our limits, and nothing here signs plain messages.
const NEVER = /^(eth_sendRaw|eth_sendBundle|eth_sign|personal_|wallet_|anvil_|hardhat_|evm_|debug_|admin_|miner_)/

interface Call { jsonrpc?: string; id?: unknown; method: string; params?: any[] }

/** Any web page can call an address on this computer, so the page has to be ours as well. */
function fromHere(request: IncomingMessage): boolean {
  const { host = '', origin, 'sec-fetch-site': site } = request.headers
  const near = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.socket.remoteAddress ?? '')
  const passedOn = Object.keys(request.headers).some((h) => h === 'forwarded' || h.startsWith('x-forwarded'))
  return near && !passedOn && LOCAL.test(host) && (!origin || origin === `http://${host}`) && (!site || site === 'same-origin' || site === 'none')
}

export function signer() {
  let net: Promise<Net> | null = null
  const ready = () => (net ??= connect().catch((error) => { net = null; throw error }))
  // The main wallet only receives, so the app cannot even ask for it.
  const mine = roles.filter((r) => r !== 'main' && hasKey(r))
  const upstream = process.env.STILLWATER_RPC ?? 'https://arb1.arbitrum.io/rpc'

  async function send(tx: { from?: Address; to?: Address; data?: Hex; input?: Hex; value?: Hex } = {}): Promise<Hex> {
    const who = mine.find((r) => tx.from && isAddressEqual(addressOf(r), tx.from))
    if (!who) throw new Refused('There is no key for that wallet here.')
    if (!tx.to) throw new Refused('The app may not put contracts on the chain.')
    const n = await ready()
    await n.refuseIfEarly()
    // One at a time, also with the commands, so that no limit is counted twice or missed.
    return n.alone(() => n.send(who, { to: tx.to, data: tx.data ?? tx.input ?? '0x', value: BigInt(tx.value ?? 0) }, 'app'))
  }

  async function answer(call: Call): Promise<object> {
    const reply = { jsonrpc: '2.0', id: call?.id ?? null }
    try {
      if (typeof call?.method !== 'string') throw new Refused('This is not a call.')
      if (call.method === 'eth_accounts' || call.method === 'eth_requestAccounts') return { ...reply, result: mine.map(addressOf) }
      if (call.method === 'eth_sendTransaction') return { ...reply, result: await send(call.params?.[0]) }
      if (NEVER.test(call.method)) return { ...reply, error: { code: -32601, message: `${call.method} is not possible here.` } } // "no such method"
      const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method: call.method, params: call.params ?? [] })
      const question = () => fetch(upstream, { method: 'POST', headers: { 'content-type': 'application/json' }, body })
      let response = await question()
      for (let wait = 250; response.status === 429 && wait < 5_000; wait *= 2) { await sleep(wait); response = await question() } // the public node is busy
      const { result, error } = await response.json() as { result?: unknown; error?: unknown }
      return error ? { ...reply, error } : { ...reply, result: result ?? null }
    } catch (error) {
      const message = error instanceof Refused ? error.message : error instanceof BaseError ? error.shortMessage : 'The network did not answer.'
      if (call?.method === 'eth_sendTransaction') console.log(`Not sent: ${message}`)
      return { ...reply, error: { code: -32603, message } }
    }
  }

  return async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    const end = (status: number, body: unknown) => { response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body)) }
    if (!fromHere(request)) return end(403, { error: 'Only the app on this computer may ask.' })
    if (request.method !== 'POST' || !request.headers['content-type']?.startsWith('application/json')) return end(400, { error: 'This takes JSON calls only.' })
    try {
      let text = ''
      for await (const part of request) { text += part; if (text.length > MOST_BYTES) return end(413, { error: 'Too long' }) }
      const calls: Call | Call[] = JSON.parse(text)
      if (!Array.isArray(calls)) return end(200, await answer(calls))
      const all: object[] = []
      for (const call of calls) all.push(await answer(call)) // in order, so an approval lands before its payment
      end(200, all)
    } catch { end(400, { error: 'This call is not readable.' }) }
  }
}
