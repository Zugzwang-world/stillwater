// Puts our contracts on a chain, and small helpers to call them. Used by every practice run.
import { privateKeyToAccount } from 'viem/accounts'
import { parseAbi, parseEventLogs, type Account, type Address, type Hex, type TransactionReceipt } from 'viem'
import { AGENTIC_COMMERCE_COURT, DISPUTE_RESOLVER, EVIDENCE_MODULE, USDC, artifact, type Chain } from './chain.ts'
import { factsSeal, newSecret, proverInput, rulesSeal, vaultKey, type Ask, type Vault } from '../zk/vault.ts'
import { prove, type Answer } from '../zk/prove.ts'

export const erc20 = parseAbi(['function approve(address, uint256) returns (bool)', 'function balanceOf(address) view returns (uint256)'])
const file = (name: string) => new URL(`../app/public/zk/${name}`, import.meta.url).pathname
export const proverFiles = { wasm: file('answer.wasm'), zkey: file('answer.zkey') }
const NO_ASKS = [0, 1, 2, 3].map(() => ({ fact: 0, low: 0, high: 0 }))
const DAY = 86_400n
export const zero: Address = '0x0000000000000000000000000000000000000000'

export interface Offer { price: bigint; title: string; pledge: string; jurorQuestion: string; asks: Ask[]; list?: Address }

export async function stillwater(chain: Chain, deployer: Account, issuer: Address = zero) {
  const { pub, wallet } = chain
  const done = async (request: Promise<Hex>): Promise<TransactionReceipt> => {
    const receipt = await pub.waitForTransactionReceipt({ hash: await request })
    if (receipt.status !== 'success') throw new Error(`Transaction failed: ${receipt.transactionHash}`)
    return receipt
  }
  const deploy = async (name: string, args: unknown[] = [], bytecode?: Hex) => {
    const { abi, bytecode: code } = artifact(name)
    const receipt = await done(wallet.deployContract({ account: deployer, abi, bytecode: bytecode ?? code, args } as any))
    return { address: receipt.contractAddress as Address, abi, gas: receipt.gasUsed }
  }
  const poseidon = await deploy('Poseidon')
  const linked = artifact('SharedList').bytecode.replace(/__\$[0-9a-f]{34}\$__/g, poseidon.address.slice(2)) as Hex
  const list = await deploy('SharedList', [zero], linked) // people vouch for themselves here
  const checkedList = await deploy('SharedList', [issuer], linked) // an issuer vouches here
  const verifier = await deploy('Verifier')
  const deal = await deploy('Deal', [USDC, DISPUTE_RESOLVER, EVIDENCE_MODULE, verifier.address,
    AGENTIC_COMMERCE_COURT, 1n, '/ipfs/practice-only', 3n * DAY, 3n * DAY])

  const caller = (c: { address: Address; abi: any }) => ({
    ...c,
    read: (functionName: string, args: unknown[] = []): Promise<any> =>
      pub.readContract({ address: c.address, abi: c.abi, functionName, args } as any),
    send: (account: Account, functionName: string, args: unknown[] = [], value = 0n) =>
      done(wallet.writeContract({ account, address: c.address, abi: c.abi, functionName, args, value } as any)),
  })
  const on = { deal: caller(deal), list: caller(list), checkedList: caller(checkedList) }
  const event = (receipt: TransactionReceipt, abi: any, eventName: string): any =>
    (parseEventLogs({ abi, logs: receipt.logs, eventName }) as any)[0].args

  return {
    ...on,
    done,
    usdcOf: (who: Address) => pub.readContract({ address: USDC, abi: erc20, functionName: 'balanceOf', args: [who] }),
    approve: (who: Account, amount: bigint) =>
      done(wallet.writeContract({ account: who, address: USDC, abi: erc20, functionName: 'approve', args: [deal.address, amount] } as any)),
    paidOrder: (receipt: TransactionReceipt): bigint => event(receipt, deal.abi, 'OrderPaid').orderId,
    postTerms: async (shop: Account, o: Offer): Promise<bigint> => {
      const offer = { ...o, asks: [...o.asks, ...NO_ASKS].slice(0, 4), list: o.list ?? list.address }
      return event(await on.deal.send(shop, 'postTerms', [offer]), deal.abi, 'TermsPosted').termsId
    },

    // The relayer sends list changes, so the wallet that pays never touches the list.
    join: async (relayer: Account, vault: Vault, on_ = on.list) => {
      const key = privateKeyToAccount(vaultKey(vault)).address
      const receipt = await on_.send(relayer, 'join', [factsSeal(vault), rulesSeal(vault), key])
      return { entry: Number(event(receipt, list.abi, 'Sealed').entry), gas: receipt.gasUsed }
    },
    reseal: async (relayer: Account, entry: number, vault: Vault, on_ = on.list) => {
      const seals = [BigInt(entry), factsSeal(vault), rulesSeal(vault)]
      const raw = await on_.read('changeMessage', seals)
      const signature = await privateKeyToAccount(vaultKey(vault)).signMessage({ message: { raw } })
      return on_.send(relayer, 'change', [...seals, signature])
    },
    place: async (entry: number, on_ = on.list) => {
      const [root, siblings] = await Promise.all([on_.read('root'), on_.read('siblings', [BigInt(entry)])])
      return { entry, root: root as bigint, siblings: siblings as bigint[] }
    },
    payWithProof: (buyer: Account, termsId: bigint, answer: Answer, keep = 15, number = 0n) =>
      on.deal.send(buyer, 'payWithProof', [termsId, keep, number, answer.tag, { root: answer.shown[1], ...answer.proof }]),
    /** Asks a vault to answer the terms' questions for one order. */
    answer: async function (vault: Vault, entry: number, termsId: bigint, buyer: Address, keep = 15, number = 0n, on_ = on.list) {
      const [question, order, terms] = await Promise.all([on.deal.read('questionFor', [termsId, keep]),
        on.deal.read('orderRef', [termsId, keep, buyer, number]), on.deal.read('terms', [termsId])])
      return prove(proverInput(vault, { shop: terms.shop, question, order }, await this.place(entry, on_)), proverFiles)
    },
  }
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
