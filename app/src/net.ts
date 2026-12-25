// Where the contracts are, and a line to them. The page never holds a wallet key: it asks the
// connection to send, and whoever runs the connection signs (the practice chain, or the Mac's signer).
import { createPublicClient, createWalletClient, custom, defineChain, http, type Address, type Transport } from 'viem'
import type { PracticeSteps, StepInputs, StepName } from '../../practice/steps.ts'
import { feed } from './chain/feed.ts'
import { heardProof, watched } from './chain/watch.ts'
import { replayAna, replayShop, replaySuggest } from './recorded/replay.ts'
import { takeFromChain } from './shops.ts'
import { calls, type Addresses, type Stillwater } from './stillwater.ts'
import { guard } from './voice/guard.ts'
import { hers } from './voice/talk.ts'

export interface Deployment {
  network: 'practice' | 'arbitrum'
  chainId: number
  run: string // a new practice copy is a new run, and nothing from the last one is on it
  block: string // where our contracts begin
  addresses: Addresses
  people: { ana: Address; relayer: Address; shops: Record<string, Address> }
  offers: Record<string, Record<string, number>>
  names?: Record<string, string> // a shop's name, when it is not the one in the settings
}

export interface Net {
  deployment: Deployment
  s: Stillwater
  inPage: boolean // the chain runs in this tab, and nobody else sees it
  steps?: PracticeSteps // what only a practice copy can do, when it runs in this tab
}

/** With a service behind the page (the practice copy on the Mac, or the real network) that is the
 *  chain. On a plain website there is none, and every visitor gets a practice chain of their own. */
export async function connect(): Promise<Net> {
  const wanted = new URLSearchParams(location.search).has('own-chain') // to try it on the Mac
  const response = wanted ? null : await fetch('/network.json', { cache: 'no-store' }).catch(() => null)
  const deployment: Deployment | null = response?.ok && response.headers.get('content-type')?.includes('json') ? await response.json() : null
  if (!deployment?.addresses) return ownNet() // the file a website serves there says so too
  const { transport, start } = watched(http(`${location.origin}/rpc`, { timeout: 60_000 }), deployment, false)
  const { s } = lineTo(deployment, transport, deployment.network === 'practice' ? 100 : 1500)
  await start(s).catch(() => {}) // the feed only shows, so the shop goes on without it
  if (deployment.network === 'arbitrum') takeFromChain(await postedOffers(deployment, s))
  return { deployment, s, inPage: false }
}

function lineTo(deployment: Deployment, transport: Transport, pollingInterval: number) {
  const chain = defineChain({
    id: deployment.chainId, name: deployment.network, nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: { default: { http: ['/rpc'] } },
  })
  const pub = createPublicClient({ chain, transport, pollingInterval })
  const wallet = createWalletClient({ chain, transport })
  return { s: calls({ pub, wallet }, deployment.addresses, { wasm: '/zk/answer.wasm', zkey: '/zk/answer.zkey' }, heardProof) }
}

let own: Promise<Net> | undefined // everybody on this page shares it
/** Always the chain in this tab, also when a service with a shared one stands behind the page. */
export const ownNet = (): Promise<Net> => (own ??= inThisPage().catch((error) => { own = undefined; throw error }))
async function inThisPage(): Promise<Net> {
  const [{ pageChain, request }, { offersNow }, { practiceSteps }, { clients }] = await Promise.all([
    import('./chain/page.ts'), import('./chain/offers.ts'), import('../../practice/steps.ts'), import('../../practice/clients.ts')])
  const recorded: Deployment = await pageChain()
  const { transport, start } = watched(custom({ request }, { retryCount: 0 }), recorded, true)
  const { s } = lineTo(recorded, transport, 20)
  await start(s).catch(() => {}) // the feed only shows, so the shop goes on without it
  // The prover's files are the largest part of the site, so they come now and not at the first proof.
  for (const file of ['answer.wasm', 'answer.zkey']) void fetch(`/zk/${file}`, { priority: 'low' }).then((r) => r.arrayBuffer()).catch(() => {})
  return { deployment: await offersNow(recorded, s), s, inPage: true, steps: practiceSteps(clients(transport), s) }
}

/** A step that only a practice copy can take: the simulated jurors, a jump in time, the ID office. */
export const practiceStep = <N extends StepName>(net: Net, name: N, input: StepInputs[N]): Promise<unknown> =>
  (net.steps ? net.steps[name](input) : post(`/practice/${name}`, input))

/** Starts this visitor's chain again from the first moment. Use the Net it returns from then on, the
 *  way the app does after `connect`. A chain that others share stays as it is. */
export async function resetChain(net: Net): Promise<Net> {
  if (!net.inPage) return net
  await (await import('./chain/page.ts')).freshPageChain()
  feed.clear()
  return (own = inThisPage())
}

export const postedOffers = (deployment: Deployment, s: Stillwater) => Promise.all(Object.entries(deployment.offers).flatMap(([shopId, sizes]) =>
  Object.entries(sizes).map(async ([key, id]) => ({ shopId, name: deployment.names?.[shopId], key, terms: await s.terms(BigInt(id)) }))))

class NoWayThrough extends Error {}
let quietUntil = 0
async function send(path: string, body: unknown, patience = 45_000): Promise<any> {
  const response = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(patience) })
    .catch((error) => { if (error?.name === 'TimeoutError') quietUntil = Date.now() + 60_000; throw new NoWayThrough('There is no way through to the assistants.') })
  const data = await response.json().catch(() => ({ error: `No answer (${response.status})` }))
  if (response.ok) return data
  throw new (response.status >= 500 || response.status === 404 || response.status === 405 ? NoWayThrough : Error)(data.error ?? `No answer (${response.status})`)
}
/** Asks our server. When the connection or the server is gone, a recorded conversation goes on, and the
 *  screen says "Recorded". After 20 seconds of silence too, and then nobody waits again for a minute.
 *  The live try has its own way of doing this. */
export async function post(path: string, body: any): Promise<any> {
  const talk = path.startsWith('/api/')
  if (path === '/api/suggest') body = { ...body, says: guard(String(body.says), hers()).forAI } // which facts, never their values
  try {
    if (talk && Date.now() < quietUntil) throw new NoWayThrough('The assistants did not answer a moment ago.')
    return await send(path, body, talk ? 20_000 : undefined)
  } catch (error) {
    if (!(error instanceof NoWayThrough)) throw error
    const spoken = path === '/api/ana' ? replayAna(body.shopId, body.allowed, body.messages) : path === '/api/shop' ? replayShop(body.shopId, body.offers, body.messages) : path === '/api/suggest' ? replaySuggest(body.shopId, body.says) : null
    if (!spoken) throw error
    await new Promise((done) => setTimeout(done, 900)) // so that the talk can be followed
    return spoken
  }
}

/** The contract's reasons, in words. */
const reasons: Record<string, string> = {
  OldProof: 'The contract refused it: Ana has changed her rules since this answer was made.',
  ProofRefused: 'The contract refused it: the proof does not hold for this shop and order.',
  AnswerAlreadyUsed: 'The contract refused it: this answer was already used once.',
  ProofNeeded: 'The contract refused it: this offer needs a proof.',
  WrongState: 'Not possible at this point of the order.',
  TooEarly: 'Too early: the waiting time is not over.',
  TooLate: 'Too late: the waiting time is over.',
  NoRulingYet: 'There is no ruling yet.',
  NotAllowed: 'This side cannot do that now.',
  UnsafeText: 'Please write it without quotes, brackets or line breaks.',
}
/** The signer on this computer says why it refused in the details of the error. */
const detailsOf = (error: any): string | undefined => error?.cause?.details || error?.details || undefined
export const errorName = (error: unknown) => String(error).match(/Error: (\w+)\(/)?.[1]
export const inWords = (error: unknown) => reasons[errorName(error) ?? ''] ?? detailsOf(error) ?? (error as Error)?.message?.split('\n')[0] ?? String(error)
export const usdc = (amount: bigint) => `${(Number(amount) / 1e6).toFixed(2)} USDC`
