// Every call the app makes to our contracts. The browser and the practice runs share this file.
import { privateKeyToAccount } from 'viem/accounts'
import { parseAbi, parseEventLogs, type Account, type Address, type Hex, type PublicClient, type TransactionReceipt, type WalletClient } from 'viem'
import abis from './abi.json' with { type: 'json' }
import { factsSeal, proverInput, rulesSeal, vaultKey, type Ask, type Vault } from '../../zk/vault.ts'
import { NoProof, prove, type Answer } from '../../zk/prove.ts'

export const erc20 = parseAbi(['function approve(address, uint256) returns (bool)', 'function balanceOf(address) view returns (uint256)'])
const courtAbi = parseAbi([
  'function disputes(uint256) view returns (uint96 courtId, address arbitrated, uint8 period, bool ruled, uint256 lastPeriodChange)',
  'function currentRuling(uint256) view returns (uint256 ruling, bool tied, bool overridden)',
])
export const NOBODY: Address = '0x0000000000000000000000000000000000000000'
const NO_ASKS = [0, 1, 2, 3].map(() => ({ fact: 0, low: 0, high: 0 }))

export interface Addresses { usdc: Address; deal: Address; list: Address; checkedList: Address }
export interface Offer { price: bigint; title: string; pledge: string; jurorQuestion: string; asks: Ask[]; list?: Address }
export interface Terms { shop: Address; price: bigint; title: string; pledge: string; jurorQuestion: string; asks: bigint; list: Address }
export interface Order {
  buyer: Address; state: number; buyerAccepted: number; shopAccepted: number; deadline: bigint; amount: bigint
  termsId: bigint; proven: bigint; disputeId: bigint; localId: bigint
}
export const STATES = ['none', 'paid', 'packed', 'in court', 'settled'] as const
/** One run of the prover, for whoever wants to show it. Without an answer the vault refused. */
export interface Made { ms: number; answer?: Answer; asked: { list: bigint; shop: bigint; question: bigint; order: bigint } }
/** Whoever signs: an account held here, or an address whose keys are held behind the connection. */
type Signer = Account | Address

export function calls(net: { pub: PublicClient; wallet: WalletClient }, addresses: Addresses, files: { wasm: string; zkey: string }, onProof?: (made: Made) => void) {
  const { pub, wallet } = net
  const done = async (request: Promise<Hex>): Promise<TransactionReceipt> => {
    const receipt = await pub.waitForTransactionReceipt({ hash: await request })
    if (receipt.status !== 'success') throw new Error(`Transaction failed: ${receipt.transactionHash}`)
    return receipt
  }
  const caller = (address: Address, abi: any) => ({
    address, abi,
    read: (functionName: string, args: unknown[] = []): Promise<any> =>
      pub.readContract({ address, abi, functionName, args } as any),
    send: async (account: Signer, functionName: string, args: unknown[] = [], value = 0n) => {
      // Asked first as a question, so a refusal comes back with the contract's own reason.
      const { request } = await pub.simulateContract({ account, address, abi, functionName, args, value } as any)
      return done(wallet.writeContract(request as any))
    },
  })
  const deal = caller(addresses.deal, abis.deal)
  const list = caller(addresses.list, abis.list)
  const checkedList = caller(addresses.checkedList, abis.list)
  const usdc = caller(addresses.usdc, erc20)
  const event = (receipt: TransactionReceipt, abi: any, eventName: string): any =>
    (parseEventLogs({ abi, logs: receipt.logs, eventName }) as any)[0].args

  return {
    deal, list, checkedList, done,
    usdcOf: (who: Address): Promise<bigint> => usdc.read('balanceOf', [who]),
    approve: (who: Signer, amount: bigint) => usdc.send(who, 'approve', [deal.address, amount]),
    paidOrder: (receipt: TransactionReceipt): bigint => event(receipt, deal.abi, 'OrderPaid').orderId,
    postTerms: async (shop: Signer, o: Offer): Promise<bigint> => {
      const offer = { ...o, asks: [...o.asks, ...NO_ASKS].slice(0, 4), list: o.list ?? list.address }
      return event(await deal.send(shop, 'postTerms', [offer]), deal.abi, 'TermsPosted').termsId
    },
    /** How an order ended: who got what, and why. */
    ending: async (orderId: bigint, fromBlock: bigint): Promise<{ toBuyer: bigint; toShop: bigint; reason: string } | undefined> =>
      ((await pub.getContractEvents({ address: deal.address, abi: deal.abi, eventName: 'Settled', args: { orderId }, fromBlock } as any)) as any[])[0]?.args,
    /** Where a case stands at Kleros. Period: 0 evidence, 1 sealed votes, 2 opening, 3 appeal, 4 final. */
    courtCase: async (caseId: bigint) => {
      const core = caller(await deal.read('core'), courtAbi)
      const [, , period, ruled] = await core.read('disputes', [caseId])
      const [ruling] = period >= 3 ? await core.read('currentRuling', [caseId]) : [undefined]
      return { period: period as number, ruled: ruled as boolean, ruling: ruling as bigint | undefined }
    },
    terms: (termsId: bigint): Promise<Terms> => deal.read('terms', [termsId]),
    order: (orderId: bigint): Promise<Order> => deal.read('order', [orderId]),

    // The relayer sends list changes, so the wallet that pays never touches the list.
    join: async (relayer: Signer, vault: Vault, on = list) => {
      const key = privateKeyToAccount(vaultKey(vault)).address
      const receipt = await on.send(relayer, 'join', [factsSeal(vault), rulesSeal(vault), key])
      return { entry: Number(event(receipt, list.abi, 'Sealed').entry), gas: receipt.gasUsed }
    },
    reseal: async (relayer: Signer, entry: number, vault: Vault, on = list) => {
      const seals = [BigInt(entry), factsSeal(vault), rulesSeal(vault)]
      const raw = await on.read('changeMessage', seals)
      const signature = await privateKeyToAccount(vaultKey(vault)).signMessage({ message: { raw } })
      return on.send(relayer, 'change', [...seals, signature])
    },
    place: async (entry: number, on = list) => {
      const [root, siblings] = await Promise.all([on.read('root'), on.read('siblings', [BigInt(entry)])])
      return { entry, root: root as bigint, siblings: siblings as bigint[] }
    },
    payWithProof: (buyer: Signer, termsId: bigint, answer: Answer, keep = 15, number = 0n) =>
      deal.send(buyer, 'payWithProof', [termsId, keep, number, answer.tag, { root: answer.shown[1], ...answer.proof }]),
    /** Allows this price and nothing more, then pays. On a shared practice chain every visitor is Ana with
     *  the same wallet, so another one can use up the allowance in between. Then it is given once more. */
    approveAndPay: async function (buyer: Signer, price: bigint, termsId: bigint, answer: Answer, keep = 15, number = 0n, onPay = () => {}) {
      for (let tries = 0; ; tries++) {
        await this.approve(buyer, price)
        if (!tries) onPay()
        try { return await this.payWithProof(buyer, termsId, answer, keep, number) } catch (error) {
          if (tries === 7 || !/exceeds allowance/.test(String(error))) throw error
          await new Promise((r) => setTimeout(r, Math.random() * 150 * (tries + 1)))
        }
      }
    },
    /** Whether the contract would take this answer now. Asks only, and pays nothing. */
    refusal: async (buyer: Address, termsId: bigint, answer: Answer, keep = 15, number = 0n): Promise<string | null> => {
      const args = [termsId, keep, number, answer.tag, { root: answer.shown[1], ...answer.proof }]
      const error = await pub.simulateContract({ account: buyer, address: deal.address, abi: deal.abi, functionName: 'payWithProof', args } as any)
        .then(() => null, (e) => e)
      const name = String(error ?? '').match(/Error: (\w+)\(/)?.[1]
      return name && ['OldProof', 'ProofRefused', 'AnswerAlreadyUsed', 'ProofNeeded'].includes(name) ? name : null // the payment itself comes after these checks
    },
    /** Asks a vault to answer the terms' questions for one order. */
    answer: async function (vault: Vault, entry: number, termsId: bigint, buyer: Address, keep = 15, number = 0n, on = list) {
      const [question, order, terms] = await Promise.all([deal.read('questionFor', [termsId, keep]),
        deal.read('orderRef', [termsId, keep, buyer, number]), deal.read('terms', [termsId])])
      const place = await this.place(entry, on)
      const asked = { list: place.root, shop: BigInt(terms.shop), question: BigInt(question), order: BigInt(order) }
      const input = proverInput(vault, { shop: terms.shop, question, order }, place)
      const started = performance.now()
      const made = (answer?: Answer) => onProof?.({ ms: performance.now() - started, answer, asked })
      return prove(input, files).then((answer) => { made(answer); return answer }, (error) => { if (error instanceof NoProof) made(); throw error })
    },
  }
}
export type Stillwater = ReturnType<typeof calls>
