// The shop says that the parcel is packed, with the item that was ordered.
//   node real/pack.ts [order number, 1 or 2] [go]
import { addressOf, clock, command, orderNumber, pick } from './shared.ts'

await command(async (net, words) => {
  const slot = orderNumber(words)
  const s = net.stillwater()
  const { id, order } = await pick(net, slot)
  if (order.state > 1) return console.log(`Already done. Order ${slot} was packed.`)
  const go = await net.plan('garment', [`say that the parcel for order ${slot} is packed, with the item that was ordered`], ['pack'])
  if (!go) return
  await s.deal.send(addressOf('garment'), 'pack', [id, order.termsId])
  console.log(`\nThe customer has until ${clock(Number((await s.order(id)).deadline))} to open a case. After that the shop can take the money.`)
})
