// One real order on this tab's own practice chain, shared by the walkthrough and the diagram below it.
import { useCallback, useRef, useState } from 'react'
import type { Stage as RunStage } from '../chain/run.ts'
import { anasFacts, M } from '../layers/ana.ts'
export type Runs = Partial<Record<string, RunStage>>
export function useOrder() {
  const [runs, setRuns] = useState<Runs>({}), [addresses, setAddresses] = useState<Record<string, string>>({}), [trouble, setTrouble] = useState(''), [busy, setBusy] = useState(false)
  const going = useRef(false), done = useRef(false)
  /** Runs once. With `again`, a new order with a new secret. */
  const start = useCallback(async (again = false) => {
    if (going.current || (done.current && !again)) return
    going.current = true; setBusy(true); setTrouble('')
    if (again) setRuns({})
    try {
      const [{ runOrder, contractsOf }, { ownNet }] = await Promise.all([import('../chain/run.ts'), import('../net.ts')])
      const net = await ownNet()
      const more = await Promise.all(['verifier', 'core', 'resolver', 'evidence'].map(async (name) => [name, String(await net.s.deal.read(name))]))
      setAddresses({ ...contractsOf(net), ...Object.fromEntries(more) })
      await runOrder((s) => { if (s.state === 'done') setRuns((r) => ({ ...r, [s.id]: s })) }, undefined, net, { choice: M, facts: anasFacts })
      done.current = true
    } catch (e) { setTrouble(String((e as Error)?.message ?? e).split('\n')[0]) }
    going.current = false; setBusy(false)
  }, [])
  return { runs, addresses, trouble, busy, start }
}
export type Order = ReturnType<typeof useOrder>
