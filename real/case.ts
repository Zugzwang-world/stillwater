// The customer takes the order to Kleros and pays the fee.
//   node real/case.ts [order number, 1 or 2] "<what is wrong, in one or two sentences>" [go]
import { FEE_CAP, JURORS, Refused, addressOf, badCharacter, command, eth, orderNumber, pick } from './shared.ts'
import { caseLink } from './kleros.ts'

await command(async (net, words) => {
  const slot = orderNumber(words)
  const [statement] = words
  const s = net.stillwater()
  const { id, order } = await pick(net, slot)
  if (order.disputeId) return console.log(`Already done. Order ${slot} is Kleros case ${order.disputeId}: ${caseLink(order.disputeId)}`)
  if (order.state !== 2) throw new Refused(order.state === 1 ? 'The parcel is not packed yet. Run pack first.' : 'This order is already settled, so there is nothing to take to Kleros.')
  if (!statement?.trim()) throw new Refused('Say what is wrong, between quotes after the command.')
  if (badCharacter(statement)) throw new Refused('The contract refuses this text. Leave out straight double quotes, backslashes, curly brackets and line breaks.')

  const [fee, spent, text] = await Promise.all([s.deal.read('caseFee') as Promise<bigint>, net.feesSpent(), s.deal.read('caseText', [id])])
  if (spent + fee > FEE_CAP) throw new Refused(`Kleros fees so far are ${eth(spent)}. Another ${eth(fee)} would go over the limit of ${eth(FEE_CAP)}. Nothing was sent.`)
  JSON.parse(text) // the case text the contract writes has to be readable for Kleros
  const go = await net.plan('customer', [
    `open a real case at Kleros about order ${slot}, with ${JURORS} jurors. It is public and stays public`,
    `the customer says: ${statement}`,
    `pay the jurors ${eth(fee)}. That money does not come back. Kleros fees so far: ${eth(spent)} of ${eth(FEE_CAP)} allowed`,
  ], ['openCase'], { eth: fee })
  if (!go) return
  await s.deal.send(addressOf('customer'), 'openCase', [id, statement], fee)
  const { disputeId } = await s.order(id)
  console.log(`\nThis is Kleros case ${disputeId}: ${caseLink(disputeId)}\nAdd the photos now with evidence. The jurors start voting about 10 minutes from now.`)
})
