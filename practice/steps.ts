// What only a practice copy can do: play the jurors, skip time, and vouch as an ID office. The Mac
// offers these at /practice/..., and the chain inside the web page calls them directly.
import type { Account } from 'viem'
import { passTime, type Chain } from './clients.ts'
import { court } from './jurors.ts'
import type { Stillwater } from '../app/src/stillwater.ts'

export interface StepInputs {
  jurors: { caseId: string; answer: number } // 0 refuses to rule, 1 the shop kept its promise, 2 it broke it
  wait: { seconds: number }
  vouch: { seal: string }
}
export type StepName = keyof StepInputs
export type PracticeSteps = { [N in StepName]: (input: StepInputs[N]) => Promise<{ ok: true }> }

/** Without an issuer the list's own is used, which only a chain that takes any sender allows. */
export function practiceSteps(chain: Chain, s: Stillwater, issuer?: Account): PracticeSteps {
  let judges: ReturnType<typeof court> | undefined
  return {
    // Simulated jurors: real Kleros contracts, made-up votes. The app says so wherever it shows them.
    jurors: async ({ caseId, answer }) => {
      judges ??= s.deal.read('core').then((core) => court(chain, core))
      await (await judges).vote(BigInt(caseId), BigInt(answer), 'Simulated vote on a practice chain')
      return { ok: true }
    },
    wait: async ({ seconds }) => { await passTime(chain, Number(seconds)); return { ok: true } },
    // Simulated ID office: on a real network it would look at the card before vouching for the seal.
    vouch: async ({ seal }) => { await s.checkedList.send(issuer ?? await s.checkedList.read('issuer'), 'vouch', [BigInt(seal)]); return { ok: true } },
  }
}
