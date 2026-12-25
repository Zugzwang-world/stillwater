// A practice copy of Arbitrum One on this computer. It starts from the real chain's current state,
// so the real Kleros and USDC contracts are there, and nothing done here reaches the real network.
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createPublicClient, createTestClient, createWalletClient, http, type Abi, type Address, type Hex } from 'viem'
import { mnemonicToAccount } from 'viem/accounts'
import { foundry } from 'viem/chains'

export const USDC: Address = '0xaf88d065e77c8cC2239327C5EDb3A432268e5831'
export const DISPUTE_RESOLVER: Address = '0xb5526D022962A1fFf6eD32C93e8b714c901F4323'
export const EVIDENCE_MODULE: Address = '0x48e052B4A6dC4F30e90930F1CeaAFd83b3981EB3'
export const AGENTIC_COMMERCE_COURT = 34n

// Practice wallets come from the well-known test phrase. They hold play money on this copy only.
const phrase = 'test test test test test test test test test test test junk'
export const people = {
  deployer: mnemonicToAccount(phrase, { addressIndex: 0 }),
  ana: mnemonicToAccount(phrase, { addressIndex: 1 }),
  shop: mnemonicToAccount(phrase, { addressIndex: 2 }),
  stranger: mnemonicToAccount(phrase, { addressIndex: 3 }),
  issuer: mnemonicToAccount(phrase, { addressIndex: 4 }),
}

export async function startPracticeChain(port = 8545) {
  const url = `http://127.0.0.1:${port}`
  // Chain ID 31337, not Arbitrum's, so nothing signed in practice is valid on the real network.
  // The block is fixed so that anvil can keep what it has fetched, which makes later runs quick.
  // This public node still serves old blocks. Arbitrum's own drops them after a few hours.
  const args = ['--fork-url', process.env.ARBITRUM_RPC ?? 'https://arbitrum-one.public.blastapi.io', '--chain-id', '31337',
    '--fork-block-number', process.env.ARBITRUM_BLOCK ?? String(536460900 + (port % 100)), // one block per run, so runs side by side keep their own cache
    '--port', String(port), '--hardfork', 'prague', '--silent']
  const node = spawn('anvil', args, { stdio: 'ignore' })
  process.on('exit', () => node.kill('SIGINT')) // SIGINT lets anvil save what it fetched
  const chain = connect(url)
  for (let i = 0; ; i++) {
    try { await chain.pub.getChainId(); break } catch {
      if (i > 150 || node.exitCode !== null) throw new Error('The practice chain did not start (is anvil installed?)')
      await new Promise((r) => setTimeout(r, 200))
    }
  }
  return { ...chain, url, stop: () => new Promise<void>((done) => { node.once('exit', () => done()); node.kill('SIGINT') }) }
}

export function connect(url: string) {
  const transport = http(url, { timeout: 60_000 })
  const pub = createPublicClient({ chain: foundry, transport, pollingInterval: 50 })
  const wallet = createWalletClient({ chain: foundry, transport })
  const test = createTestClient({ chain: foundry, transport, mode: 'anvil' })
  return { pub, wallet, test }
}
export type Chain = ReturnType<typeof connect>

export function artifact(name: string): { abi: Abi; bytecode: Hex } {
  const contract = name === 'Verifier' ? 'Groth16Verifier' : name // snarkjs picks that name
  const file = new URL(`../contracts/out/${name}.sol/${contract}.json`, import.meta.url)
  const json = JSON.parse(readFileSync(file, 'utf8'))
  return { abi: json.abi, bytecode: json.bytecode.object }
}

export async function giveUsdc(chain: Chain, to: Address, amount: bigint) {
  await chain.test.request({ method: 'anvil_dealERC20', params: [to, USDC, `0x${amount.toString(16)}`] } as never)
}

export async function passTime(chain: Chain, seconds: number) {
  await chain.test.increaseTime({ seconds })
  await chain.test.mine({ blocks: 1 })
}
