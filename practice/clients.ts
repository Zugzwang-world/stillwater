// What a practice chain is to the rest of the code, wherever it runs: anvil on this computer, or the
// small one inside a web page. No Node imports here, because the browser loads this file too.
import { createPublicClient, createTestClient, createWalletClient, type Address, type Transport } from 'viem'
import { foundry } from 'viem/chains'

export const USDC: Address = '0xaf88d065e77c8cC2239327C5EDb3A432268e5831'
export const DISPUTE_RESOLVER: Address = '0xb5526D022962A1fFf6eD32C93e8b714c901F4323'
export const EVIDENCE_MODULE: Address = '0x48e052B4A6dC4F30e90930F1CeaAFd83b3981EB3'
export const AGENTIC_COMMERCE_COURT = 34n
export const JURORS = 3n // as in the real run

export function clients(transport: Transport) {
  const pub = createPublicClient({ chain: foundry, transport, pollingInterval: 50 })
  const wallet = createWalletClient({ chain: foundry, transport })
  const test = createTestClient({ chain: foundry, transport, mode: 'anvil' })
  return { pub, wallet, test }
}
export type Chain = ReturnType<typeof clients>

export async function passTime(chain: Chain, seconds: number) {
  await chain.test.increaseTime({ seconds })
  await chain.test.mine({ blocks: 1 })
}
