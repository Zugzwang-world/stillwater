// The page's side of the practice chain in the worker: one chain for each tab, and it stays when the
// tab is loaded again.
import { tabName } from './keep.ts'

const waiting = new Map<number, { done: (result: any) => void; failed: (error: unknown) => void }>()
let worker: Worker | undefined
let count = 0

function request({ method, params }: { method: string; params?: unknown }): Promise<any> {
  if (!worker) {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data: { id, result, error } }) => {
      const { done, failed } = waiting.get(id)!
      waiting.delete(id)
      if (error) failed(Object.assign(new Error(error.message), { code: error.code, data: error.data })); else done(result)
    }
    worker.onerror = (event) => { for (const { failed } of waiting.values()) failed(new Error(`The practice chain stopped: ${event.message}`)); waiting.clear() }
  }
  return new Promise((done, failed) => { waiting.set(++count, { done, failed }); worker!.postMessage({ id: count, method, params }) })
}

const KEY = 'stillwater.tab'
/** A copied tab brings the name of the first one along. Only one of them may hold it. */
const hold = (name: string) => new Promise<boolean>((done) => {
  if (!navigator.locks) return done(true)
  navigator.locks.request(`stillwater ${name}`, { signal: AbortSignal.timeout(500) }, () => { done(true); return new Promise(() => {}) }).catch(() => done(false))
})
async function thisTab() {
  try {
    const before = sessionStorage.getItem(KEY)
    if (before && await hold(before)) return before
    const name = tabName()
    sessionStorage.setItem(KEY, name)
    void hold(name)
    return name
  } catch { return tabName() }
}

let started: Promise<any> | undefined
/** Starts the chain once, and says where the contracts are, in the words of /network.json. */
export const pageChain = () => (started ??= thisTab().then((name) => request({ method: 'page_start', params: [name] }))
  .catch((error) => { started = undefined; throw error })) // a lost connection can be tried again
/** Back to the first moment, with a new run. */
export async function freshPageChain() { await pageChain(); return (started = request({ method: 'page_reset' })) }
/** What was asked for and is not in the recording. Empty, unless a new flow needs a new recording. */
export const holes = (): Promise<string[]> => request({ method: 'page_holes' })
export { request }
