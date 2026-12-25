// Reads only. Where each order and its case stand, with links.
//   node real/watch.ts
import { STATES } from '../app/src/stillwater.ts'
import { clock, command, usdc } from './shared.ts'
import { APPEAL, answers, caseLink, caseOf, stands } from './kleros.ts'

await command(async (net) => {
  const [orders, now] = await Promise.all([net.orders(), net.now()])
  console.log(`${clock(now)}\n`)
  if (!orders.length) console.log('There is no order yet.')
  const cases = await Promise.all(orders.map(({ order }) => (order.disputeId ? caseOf(net, order) : null)))
  for (const [i, { id, order }] of orders.entries()) {
    console.log(`Order ${i + 1} (order ${id} in the contract): ${usdc(order.amount)}, ${STATES[order.state]}.`)
    if (order.state === 1) console.log(`  The shop has until ${clock(Number(order.deadline))} to pack.`)
    if (order.state === 2) console.log(`  The customer has until ${clock(Number(order.deadline))} to open a case.`)
    const c = cases[i]
    if (c) console.log(`  Kleros case ${c.id}: ${caseLink(c.id)}\n  ${order.state < 4 ? stands(c) : c.period < APPEAL ? 'The order was settled before any ruling.' : `The ruling: ${answers[c.ruling]}. The money has moved.`}`)
  }
  const { sent } = net.state()
  if (sent.length) console.log(`\nEvery transaction so far:\n${sent.map((t) => `  ${t.words}\n    ${net.link(t.hash)}`).join('\n')}`)
}, { sends: false })
