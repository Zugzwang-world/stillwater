// Where the contracts are, and a line to them. The page never holds a wallet key: it asks the
// connection to send, and whoever runs the connection signs (the practice chain, or the Mac's signer).
import { createPublicClient, createWalletClient, defineChain, http, type Address } from 'viem'
import { calls, type Addresses, type Stillwater } from './stillwater.ts'

export interface Deployment {
  network: 'practice' | 'arbitrum'
  chainId: number
  run: string // a new practice copy is a new run, and nothing from the last one is on it
  block: string // where our contracts begin
  addresses: Addresses
  people: { ana: Address; relayer: Address; shops: Record<string, Address> }
  offers: Record<string, Record<string, number>>
}

export interface Net { deployment: Deployment; s: Stillwater }

export async function connect(): Promise<Net> {
  const response = await fetch('/practice.json', { cache: 'no-store' })
  if (!response.ok || !response.headers.get('content-type')?.includes('json')) throw new Error('The practice copy is not running.')
  const deployment: Deployment = await response.json()
  const chain = defineChain({
    id: deployment.chainId, name: deployment.network, nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: { default: { http: ['/rpc'] } },
  })
  const transport = http(`${location.origin}/rpc`, { timeout: 60_000 })
  const pub = createPublicClient({ chain, transport, pollingInterval: 100 })
  const wallet = createWalletClient({ chain, transport })
  return { deployment, s: calls({ pub, wallet }, deployment.addresses, { wasm: '/zk/answer.wasm', zkey: '/zk/answer.zkey' }) }
}

export async function post(path: string, body: unknown): Promise<any> {
  const response = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const data = await response.json().catch(() => ({ error: `No answer (${response.status})` }))
  if (!response.ok) throw new Error(data.error ?? `No answer (${response.status})`)
  return data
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
export const errorName = (error: unknown) => String(error).match(/Error: (\w+)\(/)?.[1]
export const inWords = (error: unknown) => reasons[errorName(error) ?? ''] ?? (error as Error)?.message?.split('\n')[0] ?? String(error)
export const usdc = (amount: bigint) => `${(Number(amount) / 1e6).toFixed(2)} USDC`
