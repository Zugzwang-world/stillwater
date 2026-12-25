// Reads only. Who holds what, what the whole run needs, and what is missing.
//   node real/check.ts [price in USDC]
import { encodeAbiParameters, formatGwei, parseAbi, toHex, type Address } from 'viem'
import { AGENTIC_COMMERCE_COURT, USDC, artifact } from '../practice/chain.ts'
import { FEE_CAP, JURORS, addressOf, codeNow, command, eth, hasKey, keyName, measured, roles, usdc, usdcAbi, type Role } from './shared.ts'

const ORDERS = 2n // the rehearsal that measured the gas plays two orders with a case each
const KLEROS: Address = '0x991d2df165670b9cac3B022f4B68D65b664222ea' // KlerosCore on Arbitrum One
const courtData = encodeAbiParameters([{ type: 'uint256' }, { type: 'uint256' }, { type: 'uint256' }], [AGENTIC_COMMERCE_COURT, JURORS, 1n])
const MARGIN = 3n // the network price can jump, and everything left over comes home
const nodeInterface = parseAbi(['function gasEstimateL1Component(address to, bool contractCreation, bytes data) payable returns (uint64 gas, uint256 baseFee, uint256 l1BaseFee)'])

await command(async (net, [price = '3']) => {
  const { pub } = net
  const each = BigInt(Math.round(Number(price) * 1e6))
  const missing = roles.filter((r) => !hasKey(r))
  if (missing.length) console.log(`No key in the environment for: ${missing.map(keyName).join(', ')}\n`)
  const known = roles.filter(hasKey)

  // What Arbitrum adds for posting data to Ethereum, asked for bytes that do not compress at all.
  const dataGas = async (bytes: number): Promise<number> => net.practice ? 0 : Number((await pub.simulateContract({
    address: '0x00000000000000000000000000000000000000C8', abi: nodeInterface, functionName: 'gasEstimateL1Component',
    args: [USDC, false, toHex(crypto.getRandomValues(new Uint8Array(bytes)))],
  }).then((r) => r.result, () => [NaN] as const))[0])
  const deployer = known.includes('deployer') ? addressOf('deployer') : USDC
  const [block, none, tenThousand, fee, estimates, holdings] = await Promise.all([
    pub.getBlock(), dataGas(0), dataGas(10_000),
    net.read(KLEROS, parseAbi(['function arbitrationCost(bytes) view returns (uint256)']), 'arbitrationCost', [courtData]) as Promise<bigint>,
    // Two steps Arbitrum One can price itself before anything of ours is there.
    Promise.all(['Poseidon', 'Verifier'].map((n) => pub.estimateGas({ account: deployer, data: artifact(n).bytecode }).then(Number))),
    Promise.all(known.map(async (r) => ({ role: r, eth: await pub.getBalance({ address: addressOf(r) }), usdc: await net.read(USDC, usdcAbi, 'balanceOf', [addressOf(r)]) as bigint }))),
  ])
  const gasPrice = block.baseFeePerGas!
  const need = (role: Role) => {
    const w = measured.wallets[role]
    if (!w) return { gas: 0, eth: 0n, usdc: 0n }
    const gas = w.gas + w.count * none + Math.ceil(w.bytes * (tenThousand - none) / 10_000)
    const fees = role === 'customer' ? fee * ORDERS : 0n
    return { gas, eth: BigInt(gas) * gasPrice * MARGIN + fees, usdc: role === 'customer' ? each * ORDERS : 0n }
  }

  console.log(`Network price now: ${formatGwei(gasPrice)} gwei. One Kleros case with ${JURORS} jurors: ${eth(fee)}.`)
  console.log(`The run is counted as ${ORDERS} orders of ${usdc(each)} with a case each, from the first command to the last.\n`)
  let [ethNeeded, usdcNeeded] = [0n, 0n]
  for (const h of holdings) {
    console.log(`${h.role.padEnd(9)} ${addressOf(h.role)}`)
    console.log(`          holds ${eth(h.eth)} and ${usdc(h.usdc)}`)
    if (h.role === 'main') continue
    const n = need(h.role)
    if (!n.gas) { console.log('          needs nothing for these commands'); continue }
    const short = { eth: n.eth > h.eth ? n.eth - h.eth : 0n, usdc: n.usdc > h.usdc ? n.usdc - h.usdc : 0n }
    ethNeeded += short.eth; usdcNeeded += short.usdc
    console.log(`          needs ${eth(n.eth)}${n.usdc ? ` and ${usdc(n.usdc)}` : ''} (${(n.gas / 1e6).toFixed(2)} million gas, with ${MARGIN} times the network cost as margin)`)
    console.log(short.eth || short.usdc ? `          MISSING ${[short.eth && eth(short.eth), short.usdc && usdc(short.usdc)].filter(Boolean).join(' and ')}` : '          has enough')
  }
  const main = holdings.find((h) => h.role === 'main')
  if (main && (ethNeeded || usdcNeeded)) {
    const enough = main.eth > ethNeeded && main.usdc >= usdcNeeded
    console.log(`\nTo fund the others, ${eth(ethNeeded)} and ${usdc(usdcNeeded)} have to leave the main wallet. It ${enough ? 'holds enough for that' : 'does NOT hold enough for that'}.`)
  } else if (main) console.log('\nEvery wallet has what it needs.')
  if (hasKey('deployer')) console.log(`Paid to Kleros so far: ${eth(await net.feesSpent())} of ${eth(FEE_CAP)} allowed.`)

  const rehearsed = [measured.steps['deploy Poseidon'], measured.steps['deploy Verifier']]
  const off = Math.max(...estimates.map((g, i) => Math.abs(g / rehearsed[i] - 1) * 100))
  console.log(`\nHow sure: the gas was measured in the rehearsal. For the two steps the network can price by itself, its own figure is within ${off.toFixed(1)}% of ours. The price per gas can change, and the margin is for that.`)
  if (measured.code !== codeNow()) console.log('CAREFUL: the contracts have changed since the last rehearsal. Run node real/rehearsal.ts again.')
}, { sends: false })
