// Kleros' own bot moves cases along. When it is late, anybody may do its step, and this does.
//   node real/nudge.ts [order number, 1 or 2] [go]
import { encodeFunctionData, type Address } from 'viem'
import { Refused, addressOf, command, coreAbi, orderNumber, pick, sortitionAbi } from './shared.ts'
import { EVIDENCE, FINAL, caseOf, stands, type Case } from './kleros.ts'

interface Step { name: string; words: string; to: Address; abi: any; args: bigint[] }

await command(async (net, words) => {
  const slot = orderNumber(words)
  const { order } = await pick(net, slot)
  if (!order.disputeId) throw new Refused('This order has no case at Kleros.')
  const from = addressOf('deployer')

  /** The first step Kleros would take right now. Asked from Kleros itself, without sending. */
  async function due(c: Case): Promise<Step | null> {
    const undrawn = c.period === EVIDENCE && c.drawn < c.votes
    const steps: Step[] = undrawn ? [
      { name: 'draw', words: 'let Kleros draw the jurors', to: c.core, abi: coreAbi, args: [c.id, BigInt(c.votes * 4)] },
      { name: 'passPhase', words: 'move the Kleros draw to its next step', to: c.sortition, abi: sortitionAbi, args: [] },
    ] : c.period < FINAL ? [{ name: 'passPeriod', words: 'move the case to its next period', to: c.core, abi: coreAbi, args: [c.id] }] : []
    for (const step of steps) {
      const { name: functionName, to: address, abi, args } = step
      const answer = await net.pub.simulateContract({ account: from, address, abi, functionName, args } as any).then((r) => r, () => null)
      if (answer && (functionName !== 'draw' || Number(answer.result) > c.drawn)) return step
    }
    return null
  }

  let c = await caseOf(net, order)
  let step = await due(c)
  console.log(`${stands(c)}\n`)
  if (!step) return console.log(c.period === FINAL ? 'Nothing to do here. Run accept to move the money.' : 'Nothing is due right now. Kleros is waiting for the clock, for the jurors, or for its random number. Try again in a few minutes.')
  if (!await net.plan('deployer', [step.words, 'and the step after it, if that one is due by then'], [step.name, 'passPhase', 'draw', 'passPeriod'])) return
  for (let i = 0; step && i < 4; i++) {
    await net.send('deployer', { to: step.to, data: encodeFunctionData({ abi: step.abi, functionName: step.name, args: step.args }) })
    c = await caseOf(net, order)
    step = await due(c)
  }
  console.log(`\n${stands(c)}`)
})
