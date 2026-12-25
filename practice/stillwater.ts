// Puts our contracts on a chain, and small helpers to call them. Used by every practice run.
import { privateKeyToAccount } from 'viem/accounts'
import { parseAbi, parseEventLogs, type Account, type Address, type Hex, type TransactionReceipt } from 'viem'
import { AGENTIC_COMMERCE_COURT, DISPUTE_RESOLVER, EVIDENCE_MODULE, USDC, artifact, type Chain } from './chain.ts'
import { newSecret, packQuestion, proverInput, sealedEntry, vaultKey, type Ask, type Vault } from '../zk/vault.ts'
import { prove } from '../zk/prove.ts'

export const erc20 = parseAbi(['function approve(address, uint256) returns (bool)', 'function balanceOf(address) view returns (uint256)'])
const file = (name: string) => new URL(`../app/public/zk/${name}`, import.meta.url).pathname
export const proverFiles = { wasm: file('answer.wasm'), zkey: file('answer.zkey') }
export const NO_ASKS = [0, 1, 2, 3].map(() => ({ fact: 0, low: 0, high: 0 }))
export const fourAsks = (asks: Ask[]) => [...asks, ...NO_ASKS].slice(0, 4)

export async function stillwater(chain: Chain, deployer: Account, jurors = 1n, policy = '/ipfs/practice-only') {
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
  const [list, verifier] = [await deploy('SharedList', [], linked), await deploy('Verifier')]
  const deal = await deploy('Deal', [USDC, DISPUTE_RESOLVER, EVIDENCE_MODULE, list.address, verifier.address,
    AGENTIC_COMMERCE_COURT, jurors, policy])

  const caller = (c: { address: Address; abi: any }) => ({
    ...c,
    read: (functionName: string, args: unknown[] = []): Promise<any> =>
      pub.readContract({ address: c.address, abi: c.abi, functionName, args } as any),
    send: (account: Account, functionName: string, args: unknown[] = [], value = 0n) =>
      done(wallet.writeContract({ account, address: c.address, abi: c.abi, functionName, args, value } as any)),
  })
  const on = { deal: caller(deal), list: caller(list), verifier: caller(verifier) }
  const event = (receipt: TransactionReceipt, abi: any, eventName: string): any =>
    (parseEventLogs({ abi, logs: receipt.logs, eventName }) as any)[0].args

  return {
    ...on,
    done,
    usdcOf: (who: Address) => pub.readContract({ address: USDC, abi: erc20, functionName: 'balanceOf', args: [who] }),
    approve: (who: Account, amount: bigint) =>
      done(wallet.writeContract({ account: who, address: USDC, abi: erc20, functionName: 'approve', args: [deal.address, amount] } as any)),
    paidOrder: (receipt: TransactionReceipt): bigint => event(receipt, deal.abi, 'OrderPaid').orderId,
    postTerms: async (shop: Account, t: { price: bigint; title: string; pledge: string; jurorQuestion: string; asks: Ask[] }): Promise<bigint> =>
      event(await on.deal.send(shop, 'postTerms', [t.price, t.title, t.pledge, t.jurorQuestion, fourAsks(t.asks)]), deal.abi, 'TermsPosted').termsId,

    // The relayer sends list changes, so the wallet that pays never touches the list.
    join: async (relayer: Account, vault: Vault) => {
      const receipt = await on.list.send(relayer, 'join', [sealedEntry(vault), privateKeyToAccount(vaultKey(vault)).address])
      return { entry: Number(event(receipt, list.abi, 'Sealed').entry), gas: receipt.gasUsed }
    },
    reseal: async (relayer: Account, entry: number, vault: Vault) => {
      const leaf = sealedEntry(vault)
      const message = await on.list.read('changeMessage', [BigInt(entry), leaf])
      const signature = await privateKeyToAccount(vaultKey(vault)).signMessage({ message: { raw: message } })
      return on.list.send(relayer, 'change', [BigInt(entry), leaf, signature])
    },
    place: async (entry: number) => {
      const [root, siblings] = await Promise.all([on.list.read('root'), on.list.read('siblings', [BigInt(entry)])])
      return { entry, root: root as bigint, siblings: siblings as bigint[] }
    },
    /** Asks a vault to answer the terms' questions for one order. */
    answer: async function (vault: Vault, entry: number, termsId: bigint, buyer: Address, keep = 15, number = 0n) {
      const [question, order, terms] = await Promise.all([on.deal.read('questionFor', [termsId, keep]),
        on.deal.read('orderRef', [termsId, keep, buyer, number]), on.deal.read('terms', [termsId])])
      return prove(proverInput(vault, { shop: terms.shop, question, order }, await this.place(entry)), proverFiles)
    },
  }
}

/** Made-up vaults, so that Ana's entry is one of several on the practice list. */
export const madeUpVault = (): Vault => ({ secret: newSecret(), facts: { 1: 1 }, pages: [] })
export { packQuestion }
