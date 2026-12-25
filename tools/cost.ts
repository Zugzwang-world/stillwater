// What it costs to pay with a proof on Arbitrum One right now, written into zk/numbers.json.
//   node tools/cost.ts
// The gas comes from a real payment on a practice chain. The price of gas, the part for Ethereum's
// data and the price of ETH are read from Arbitrum One. It only reads there: nothing is sent.
import { readFileSync, writeFileSync } from 'node:fs'
import { createPublicClient, http, parseAbi } from 'viem'
import { arbitrum } from 'viem/chains'
import { giveUsdc, people, startPracticeChain } from '../practice/chain.ts'
import { anasFacts, madeUpVault, shirtOffer, stillwater } from '../practice/stillwater.ts'
import { newSecret } from '../zk/vault.ts'

const file = new URL('../zk/numbers.json', import.meta.url)
const chain = await startPracticeChain(8621)
const { deployer, ana, shop } = people
const s = await stillwater(chain, deployer)
await giveUsdc(chain, ana.address, 50_000_000n)
await s.approve(ana, 50_000_000n)
const offer = shirtOffer('M')
await s.join(deployer, madeUpVault())
const vault = { secret: newSecret(), facts: anasFacts, pages: [{ shop: shop.address, switches: { 1: 'prove', 2: 'prove', 3: 'prove', 4: 'prove' } as const, questions: offer.asks }] }
const { entry } = await s.join(deployer, vault)
const terms = await s.postTerms(shop, offer)
// The first payment into the contract, as in practice/proof.ts. Later ones need about 17,000 gas less.
const receipt = await s.payWithProof(ana, terms, await s.answer(vault, entry, terms, ana.address))
const { input } = await chain.pub.getTransaction({ hash: receipt.transactionHash })
await chain.stop()

const real = createPublicClient({ chain: arbitrum, transport: http('https://arb1.arbitrum.io/rpc') })
const NODE = '0x00000000000000000000000000000000000000C8' // Arbitrum's own window on its fees
const FEED = '0x639Fe6ab55C921f74e7fac1ee960C0B6293ba612' // Chainlink, ETH in dollars
const [{ result: [dataGas] }, gasPrice, [, answer, , at], block] = await Promise.all([
  real.simulateContract({ address: NODE, abi: parseAbi(['function gasEstimateL1Component(address to, bool contractCreation, bytes data) payable returns (uint64 gasEstimateForL1, uint256 baseFee, uint256 l1BaseFeeEstimate)']), functionName: 'gasEstimateL1Component', args: [s.deal.address, false, input] }),
  real.getGasPrice(),
  real.readContract({ address: FEED, abi: parseAbi(['function latestRoundData() view returns (uint80, int256, uint256, uint256, uint80)']), functionName: 'latestRoundData' }),
  real.getBlockNumber(),
])
if (Date.now() / 1000 - Number(at) > 2 * 86_400) throw new Error('The price of ETH is old')
const gas = Number(receipt.gasUsed) + Number(dataGas)
const ethUsd = Number(answer) / 1e8
const eth = (gas * Number(gasPrice)) / 1e18
const costToPayWithProof = {
  usdCents: Number((eth * ethUsd * 100).toPrecision(3)),
  gas, gasForRunning: Number(receipt.gasUsed), gasForData: Number(dataGas), calldataBytes: (input.length - 2) / 2,
  gasPriceGwei: Number(gasPrice) / 1e9, ethUsd: Math.round(ethUsd * 100) / 100,
  measured: new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 16).replace('T', ' ') + ' Chiang Mai time', arbitrumBlock: Number(block),
  how: 'Gas of a real payment on a practice copy, plus Arbitrum One\'s own estimate for the data part (NodeInterface), at its gas price and the Chainlink price of ETH at that moment. Only reads, nothing was sent.',
}
writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), costToPayWithProof }, null, 2) + '\n')
console.log(costToPayWithProof)
process.exit(0)
