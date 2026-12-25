// Either side adds photos to the case, each with one line that says what it shows.
//   node real/evidence.ts [order number, 1 or 2] customer|garment "<line>" <ipfs address> ["<line>" <ipfs address> ...] [go]
import { parseAbiItem } from 'viem'
import { EVIDENCE_MODULE } from '../practice/chain.ts'
import { Refused, addressOf, badCharacter, command, ipfs, orderNumber, pick } from './shared.ts'

const event = parseAbiItem('event Evidence(uint256 indexed _externalDisputeID, address indexed _party, string _evidence)')

await command(async (net, words) => {
  const slot = orderNumber(words)
  const [who, ...rest] = words
  if (who !== 'customer' && who !== 'garment') throw new Refused('Say first who adds this: customer or garment.')
  if (!rest.length || rest.length % 2) throw new Refused('Each photo needs two things: a line in quotes that says what it shows, then its address on IPFS.')
  const items = rest.flatMap((line, i) => (i % 2 ? [] : [{ line: line.trim(), uri: ipfs(rest[i + 1]) }]))
  for (const { line } of items) {
    if (!line || line.length > 300) throw new Refused('The line for each photo needs between 1 and 300 characters.')
    if (badCharacter(line)) throw new Refused(`The contract refuses this text: ${line}\nLeave out straight double quotes, backslashes, curly brackets and line breaks.`)
  }
  const s = net.stillwater()
  const { id, order } = await pick(net, slot)
  if (order.state !== 3) throw new Refused(order.state < 3 ? 'There is no case yet. Run case first.' : 'This order is settled, so its case takes no more evidence.')

  // What is already in the case is not added twice. Others may write to this group too, so only what our contract added counts.
  const logs = await net.pub.getLogs({ address: EVIDENCE_MODULE, event, args: { _externalDisputeID: order.localId, _party: s.deal.address }, fromBlock: BigInt(net.deployed().block) })
  const there = logs.map((l) => JSON.parse(l.args._evidence!))
  const side = who === 'customer' ? 'What the buyer says' : 'What the shop says'
  const left = items.filter(({ line, uri }) => !there.some((e) => e.name === side && e.description === line && e.fileURI === uri))
  if (!left.length) return console.log(`Already done. All ${items.length} are in the case.`)

  const go = await net.plan(who, await Promise.all(left.map(async ({ line, uri }) => `add to the case, for everybody to see: ${line}\n    ${await net.opens(uri)}`)), left.map(() => 'addEvidence'))
  if (!go) return
  for (const { line, uri } of left) await s.deal.send(addressOf(who), 'addEvidence', [id, line, uri])
})
