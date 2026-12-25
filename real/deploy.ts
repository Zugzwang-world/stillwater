// Puts our contracts on the chain.
//   node real/deploy.ts <policy address on IPFS> [hours to pack] [hours to complain] [go]
import { encodeDeployData, isAddressEqual, keccak256, type Address, type Hex } from 'viem'
import abis from '../app/src/abi.json' with { type: 'json' }
import { AGENTIC_COMMERCE_COURT, DISPUTE_RESOLVER, EVIDENCE_MODULE, USDC, artifact } from '../practice/chain.ts'
import type { Deployment } from '../app/src/net.ts'
import { NOBODY } from '../app/src/stillwater.ts'
import { JURORS, Refused, addressOf, codeNow, command, ipfs, measured, type Net } from './shared.ts'

await command(async (net, words) => {
  const given = words.find((w) => /\D/.test(w)) ?? process.env.STILLWATER_POLICY_URI
  const [pack, complain] = [...words.filter((w) => /^\d+$/.test(w)).map(Number), 72, 72]
  if (!given || /practice/.test(given)) throw new Refused('The rules for the jurors are missing. Give their address on IPFS, not the practice placeholder: node real/deploy.ts /ipfs/... ')
  const policy = ipfs(given)
  if (pack < 1 || complain < 1) throw new Refused('Both waiting times need at least one hour.')
  if (measured.code !== codeNow()) throw new Refused('The contracts have changed since the last rehearsal. Run node real/rehearsal.ts first, then this again.')

  const old = net.deployment() as (Deployment & { code?: Hex }) | null
  if (old?.code === codeNow() && await same(net, old.addresses.deal, policy, pack, complain)) {
    return console.log(`Already done. Our contracts are on the chain with these settings.\n  Deal ${old.addresses.deal}`)
  }
  if ((await net.deals()).some((d) => d.orders.some((o) => o.state > 0 && o.state < 4))) throw new Refused('An order on the present contract is still open. Finish it before putting up a new contract.')
  console.log(`The rules for the jurors: ${await net.opens(policy)}.\n`) // fixed for good once the contract is up

  // The issuer who vouches for facts on the second list is the deployer wallet, which also sends
  // every other list change. The customer's wallet stays out of both lists.
  const issuer = addressOf('deployer')
  const names = ['Poseidon', 'SharedList', 'checked SharedList', 'Verifier', 'Deal']
  const go = await net.plan('deployer', [
    'put five contracts on the chain: the hash function, two lists for sealed vaults, the proof checker and the deal contract',
    `cases go to Kleros court ${AGENTIC_COMMERCE_COURT} with ${JURORS} jurors, who follow the rules at ${policy}`,
    `the shop has ${pack} hours to pack, then the customer has ${complain} hours to complain`,
  ], names.map((n) => `deploy ${n}`))
  if (!go) return

  const block = await net.pub.getBlockNumber()
  const put = async (name: string, data: Hex): Promise<Address> => {
    // Cut off halfway last time? The same contract with the same settings is not put up twice.
    const before = net.state().sent.filter((t) => t.made && t.data === keccak256(data))
    for (const { made } of before) if (await net.pub.getCode({ address: made! })) return made!
    const hash = await net.send('deployer', { data, name })
    return (await net.pub.getTransactionReceipt({ hash })).contractAddress!
  }
  const code = (name: string, args: unknown[] = [], bytecode?: Hex) => {
    const { abi, bytecode: built } = artifact(name)
    return encodeDeployData({ abi, bytecode: bytecode ?? built, args } as any)
  }
  const poseidon = await put('Poseidon', code('Poseidon'))
  const linked = artifact('SharedList').bytecode.replace(/__\$[0-9a-f]{34}\$__/g, poseidon.slice(2).toLowerCase()) as Hex
  const list = await put('SharedList', code('SharedList', [NOBODY], linked))
  const checkedList = await put('checked SharedList', code('SharedList', [issuer], linked))
  const verifier = await put('Verifier', code('Verifier'))
  const deal = await put('Deal', code('Deal', [USDC, DISPUTE_RESOLVER, EVIDENCE_MODULE, verifier, AGENTIC_COMMERCE_COURT, JURORS, policy,
    BigInt(pack) * 3600n, BigInt(complain) * 3600n]))

  // Public addresses only, in the form the app reads.
  net.save(net.deploymentFile, {
    network: 'arbitrum', chainId: net.chainId, run: deal, block: String(block),
    addresses: { usdc: USDC, deal, list, checkedList },
    people: { ana: addressOf('customer'), relayer: addressOf('deployer'), shops: { 'linen-house': addressOf('garment'), 'river-club': addressOf('club') } },
    offers: {}, code: codeNow(),
  })
  console.log(`\nOur contracts are on the chain.\n  Deal ${deal}\n  List ${list}\n  Checked list ${checkedList}`)
})

async function same(net: Net, deal: Address, policy: string, pack: number, complain: number): Promise<boolean> {
  if (!(await net.pub.getCode({ address: deal }))) return false
  const [uri, p, c, usdc] = await Promise.all(['policyURI', 'packWithin', 'complainWithin', 'usdc'].map((f) => net.read(deal, abis.deal, f)))
  return uri === policy && p === BigInt(pack) * 3600n && c === BigInt(complain) * 3600n && isAddressEqual(usdc, USDC)
}
