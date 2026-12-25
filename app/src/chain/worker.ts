// Runs the practice chain beside the page, so that checking a proof never makes the screen stutter.
import { startEngine, type Engine, type Saved } from './engine.ts'
import { keep, kept } from './keep.ts'
import { Recording, type Snapshot } from './state.ts'

let engine: Engine
let recording: Recording
let fresh: Saved
let snapshot: Snapshot
let name = ''
const newRun = () => `page-${Date.now()}`
const about = () => ({ ...snapshot.deployment, run: engine.run() })
const store = async () => keep(name, { made: snapshot.time, saved: await engine.inLine(engine.save) })

const own: Record<string, (...params: any[]) => unknown> = {
  async page_start(tab: string) {
    name = tab
    const [recorded, before] = await Promise.all([fetch('/chain.json').then((r) => { if (!r.ok) throw new Error('The practice chain is missing on this site.'); return r.json() }), kept(tab)])
    snapshot = recorded
    recording = new Recording(snapshot)
    engine = startEngine({ base: recording, block: snapshot.block, time: snapshot.time, run: newRun() })
    fresh = engine.save()
    if (before?.made === snapshot.time) engine.restore(before.saved) // the same tab, loaded again
    else void store()
    return about()
  },
  async page_reset() {
    await engine.inLine(() => engine.restore({ ...fresh, run: newRun() }))
    await store()
    return about()
  },
  page_holes: () => [...recording.holes],
}
const changing = /^(eth_send|anvil_|evm_)/

addEventListener('message', async ({ data: { id, method, params = [] } }) => {
  try {
    const result = await (own[method] ? own[method](...params) : engine.request({ method, params }))
    if (changing.test(method)) await store() // before the page hears of it, so that a reload never loses it
    postMessage({ id, result })
  } catch (error: any) {
    postMessage({ id, error: { code: error?.code ?? -32603, message: String(error?.message ?? error), data: error?.data } })
  }
})
