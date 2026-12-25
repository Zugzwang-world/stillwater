// Puts our contracts on a chain, with the example every practice run uses.
import type { Account, Address, Hex } from 'viem'
import { AGENTIC_COMMERCE_COURT, DISPUTE_RESOLVER, EVIDENCE_MODULE, USDC, artifact, type Chain } from './chain.ts'
import { NOBODY, calls, type Offer } from '../app/src/stillwater.ts'
import { newSecret, type Vault } from '../zk/vault.ts'

const file = (name: string) => new URL(`../app/public/zk/${name}`, import.meta.url).pathname
export const proverFiles = { wasm: file('answer.wasm'), zkey: file('answer.zkey') }
const DAY = 86_400n

export async function stillwater(chain: Chain, deployer: Account, issuer: Address = NOBODY) {
  const deploy = async (name: string, args: unknown[] = [], bytecode?: Hex) => {
    const { abi, bytecode: code } = artifact(name)
    const hash = await chain.wallet.deployContract({ account: deployer, abi, bytecode: bytecode ?? code, args } as any)
    const receipt = await chain.pub.waitForTransactionReceipt({ hash })
    if (receipt.status !== 'success') throw new Error(`${name} could not be deployed`)
    return receipt.contractAddress as Address
  }
  const poseidon = await deploy('Poseidon')
  const linked = artifact('SharedList').bytecode.replace(/__\$[0-9a-f]{34}\$__/g, poseidon.slice(2)) as Hex
  const list = await deploy('SharedList', [NOBODY], linked) // people vouch for themselves here
  const checkedList = await deploy('SharedList', [issuer], linked) // an issuer vouches here
  const verifier = await deploy('Verifier')
  const deal = await deploy('Deal', [USDC, DISPUTE_RESOLVER, EVIDENCE_MODULE, verifier,
    AGENTIC_COMMERCE_COURT, 1n, '/ipfs/practice-only', 3n * DAY, 3n * DAY])
  return calls(chain, { usdc: USDC, deal, list, checkedList }, proverFiles)
}

/** Made-up vaults, so that Ana's entry is one of several on the practice list. */
export const madeUpVault = (): Vault => ({ secret: newSecret(), facts: { 1: 1 }, pages: [] })

// ---------------------------------------------------------------- the example everything uses

/** Body measurements in millimetres. Ana and Linen House are invented. */
export const anasFacts = { 1: 983, 2: 812, 3: 451, 4: 612 }
const chart: Record<string, { body: [number, number][]; shirt: string }> = {
  S: { body: [[860, 940], [700, 780], [390, 430], [560, 600]], shirt: 'chest 98 to 102 cm, length 68 to 70 cm, shoulders 42 to 44 cm, sleeves 59 to 61 cm' },
  M: { body: [[940, 1020], [780, 860], [430, 470], [590, 640]], shirt: 'chest 106 to 110 cm, length 70 to 73 cm, shoulders 45 to 47 cm, sleeves 62 to 64 cm' },
  L: { body: [[1020, 1100], [860, 940], [470, 510], [630, 680]], shirt: 'chest 114 to 118 cm, length 73 to 76 cm, shoulders 48 to 50 cm, sleeves 65 to 67 cm' },
}
export type Size = 'S' | 'M' | 'L'
export const sizes: Size[] = ['S', 'M', 'L']
export const shirtOffer = (size: Size, price = 12_500_000n): Offer => ({
  price,
  title: `Linen shirt, size ${size}`,
  pledge: `A new linen shirt that matches our size ${size}. Laid flat and measured around: ${chart[size].shirt}.`,
  jurorQuestion: `Does the delivered shirt match the shop's own chart for size ${size}?`,
  asks: chart[size].body.map(([low, high], i) => ({ fact: i + 1, low, high })),
})
