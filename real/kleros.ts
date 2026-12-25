// Where a case stands at Kleros, read from its own contracts.
import type { Address } from 'viem'
import abis from '../app/src/abi.json' with { type: 'json' }
import type { Order } from '../app/src/stillwater.ts'
import { clock, coreAbi, sortitionAbi, type Net } from './shared.ts'

export const caseLink = (id: bigint) => `https://v2.kleros.builders/#/cases/${id}/overview`
export const EVIDENCE = 0, SEALED = 1, OPENING = 2, APPEAL = 3, FINAL = 4
export const answers = ['the jurors refused to rule, so the money is split', 'the shop kept its promise, so the shop is paid', 'the shop did not keep its promise, so the customer is refunded']

export async function caseOf(net: Net, { disputeId: id }: Order) {
  const core: Address = await net.read(net.deployed().addresses.deal, abis.deal, 'core')
  const read = (name: string, args: unknown[] = []) => net.read(core, coreAbi, name, args)
  const [[court, , period, ruled, since], round, [ruling], sortition, now] = await Promise.all([
    read('disputes', [id]), read('getRoundInfo', [id, 0n]), read('currentRuling', [id]), read('sortitionModule'), net.now()])
  const [times, phase] = await Promise.all([read('getTimesPerPeriod', [court]), net.read(sortition, sortitionAbi, 'phase')])
  const ends = period < FINAL ? Number(since + times[period]) : null
  return {
    id, core, sortition: sortition as Address, period: period as number, ruled: ruled as boolean, ruling: Number(ruling), now, ends,
    phase: phase as number, votes: Number(round.nbVotes), drawn: round.drawnJurors.length as number,
    halfway: period === APPEAL ? Number(since + times[APPEAL] / 2n) : null,
  }
}
export type Case = Awaited<ReturnType<typeof caseOf>>

const until = (c: Case, end: number) => (end > c.now ? `until ${clock(end)}, in ${Math.ceil((end - c.now) / 60)} minutes` : `until ${clock(end)}, which has passed`)

/** One or two sentences a person can read. */
export function stands(c: Case): string {
  if (c.period === EVIDENCE && c.drawn < c.votes) return `Kleros is drawing jurors: ${c.drawn} of ${c.votes} so far. Real cases on 18 December waited 8 to 10 minutes. Evidence can be added now.`
  if (c.period === EVIDENCE) return `All ${c.votes} jurors are drawn. They read the evidence ${until(c, c.ends!)}.`
  if (c.period === SEALED) return `The jurors are voting in secret ${until(c, c.ends!)}.`
  if (c.period === OPENING) return `The jurors are opening their votes ${until(c, c.ends!)}.`
  if (c.period === APPEAL) return `RULING: ${answers[c.ruling]}. The losing side can accept it now, and the money moves at once. It can also appeal ${until(c, c.halfway!)}. If nobody does, the ruling is final then.`
  return `FINAL RULING: ${answers[c.ruling]}.`
}
