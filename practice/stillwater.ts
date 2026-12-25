// Puts our contracts on a chain, with the example every practice run uses.
import type { Account, Address, Hex } from 'viem'
import { AGENTIC_COMMERCE_COURT, DISPUTE_RESOLVER, EVIDENCE_MODULE, JURORS, USDC, artifact, type Chain } from './chain.ts'
import { NOBODY, calls } from '../app/src/stillwater.ts'
import { madeUp, offerOf } from '../app/src/vendor/vendor.ts'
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
    AGENTIC_COMMERCE_COURT, JURORS, '/ipfs/practice-only', 3n * DAY, 3n * DAY])
  return calls(chain, { usdc: USDC, deal, list, checkedList }, proverFiles)
}

/** Made-up vaults, so that Ana's entry is one of several on the practice list. */
export const madeUpVault = (): Vault => ({ secret: newSecret(), facts: { 1: 1 }, pages: [] })

// ---------------------------------------------------------------- the example everything uses

/** Body measurements in millimetres. Ana and Linen House are invented. */
export const anasFacts = { 1: 983, 2: 812, 3: 451, 4: 612 }
/** The tests keep these numbers, whichever vendor's chart the site shows. */
export const shirtOffer = (size: string, price?: bigint) => offerOf(madeUp, size, price)
