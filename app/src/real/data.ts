// Reads the real run from /gnosis.json, again and again while something is still open, and says in words where it stands.
import { useEffect, useState } from 'react'
import type { Case, Happened, History, Run, Vote, Who } from '../../../gnosis/types.ts'
export type { Case, Happened, History, Run, Vote, Who }

/** none: there is no run yet. lost: no answer, so nobody can say. */
export type Answer = { is: 'wait' | 'none' | 'lost' } | { is: 'here'; history: History; stale: boolean; ahead: number }

const started = (r: Run) => r.state !== 'new'
const isOpen = (h: History) => h.runs.some((r) => started(r) && (r.state !== 'settled' || (r.case && !r.case.final)))
const seconds = () => Date.now() / 1000

/** Only in the dev server, and only with ?example in the address: a made-up run, moved to today. */
const EXAMPLE = (import.meta as unknown as { env: { DEV: boolean } }).env.DEV && new URLSearchParams(location.search).has('example')
let sample: History | undefined
async function example(): Promise<History> {
  if (sample) return sample
  const raw = (await import('./example.json')).default as unknown as History, by = Math.floor(seconds()) - raw.readAt
  const times = new Set(['readAt', 'time', 'openedAt', 'from', 'until'])
  return (sample = JSON.parse(JSON.stringify(raw), (key, value) => (times.has(key) && typeof value === 'number' ? value + by : value)))
}

async function read(): Promise<History | 'none' | 'lost'> {
  try {
    if (EXAMPLE) return await example()
    const r = await fetch('/gnosis.json', { cache: 'no-store', signal: AbortSignal.timeout(9000) })
    if (r.status === 404 || r.headers.get('content-type')?.includes('html')) return 'none' // the dev server sends its own page for a missing file
    if (!r.ok) return 'lost'
    const h = (await r.json()) as History
    return Array.isArray(h?.runs) && h.runs.some(started) ? h : 'none'
  } catch { return 'lost' }
}

export function useHistory(): Answer {
  const [answer, set] = useState<Answer>({ is: 'wait' })
  useEffect(() => {
    let next: ReturnType<typeof setTimeout>, gone = false, last: History | null = null
    const look = async () => {
      if (!document.hidden) {
        const got = await read()
        if (gone) return
        if (typeof got === 'object') { last = got; set({ is: 'here', history: got, stale: false, ahead: Math.max(0, got.readAt - seconds()) }) } // a copy of the chain can run ahead of our clock
        else if (last) set((a) => (a.is === 'here' ? { ...a, stale: true } : a))
        else set({ is: got })
      }
      next = setTimeout(look, last && !isOpen(last) ? 30_000 : 10_000)
    }
    void look()
    return () => { gone = true; clearTimeout(next) }
  }, [])
  return answer
}

/** The newest first. A run that is only planned has nothing on the chain, so it is left out. */
export const runsOf = (h: History) => h.runs.filter(started).sort((a, b) => b.n - a.n)

// ---------------------------------------------------------------- where it stands

export type Phase = 'offer' | 'paid' | 'packed' | 'opening-case' | 'evidence' | 'sealed' | 'opened' | 'answered' | 'closing' | 'final' | 'settled'
export function phaseOf(run: Run): Phase {
  const c = run.case
  if (c) return c.final ? 'final' : (['evidence', 'sealed', 'opened', 'answered', 'closing'] as const)[c.period]
  return run.state === 'court' ? 'opening-case' : run.state === 'new' ? 'offer' : run.state
}
/** The jury's answer counts only once the votes are closed. */
export const rulingOf = (run: Run) => (run.case && run.case.period >= 3 ? run.case.ruling : null)
export const verdict = ['Nobody won, so the money is split in half.', 'The shop kept its promise.', 'The shop broke its promise.'] as const
export const said = ['picks no side', 'the shop kept its promise', 'the shop broke its promise'] as const
export const some = (amount?: string | null) => Number(amount ?? 0) > 0
/** Adds amounts of xDAI as they are written, with as many decimals as they have. */
export const sum = (...amounts: (string | null | undefined)[]) => {
  const there = amounts.filter((a): a is string => Boolean(a)), places = Math.max(2, ...there.map((a) => a.split('.')[1]?.length ?? 0))
  return there.reduce((all, a) => all + Number(a), 0).toFixed(places)
}
const same = (a: string, b: string) => Math.abs(Number(a) - Number(b)) < 0.005

/** Where the money is, in one or two short sentences. */
export function money(run: Run): string {
  const e = run.ended, d = run.deposit, c = run.case
  if (!e) {
    if (run.state === 'offer' || run.state === 'new') return 'Nobody has paid yet.'
    return some(d) ? `The contract holds ${sum(run.price, d)} xDAI: her ${run.price} and the shop’s deposit of ${d}.` : `The contract holds her ${run.price} xDAI.`
  }
  if (some(e.toBuyer) && some(e.toShop)) return `The contract sent ${e.toBuyer} xDAI to her and ${e.toShop} xDAI to the shop.`
  if (some(e.toBuyer)) return `The contract sent her ${e.toBuyer} xDAI.${some(d) && same(e.toBuyer, sum(run.price, d)) ? ` The shop’s deposit ${c && same(c.fee, d!) ? 'pays her court fee back' : 'goes to her too'}.` : ''}`
  return `The contract sent the shop ${e.toShop} xDAI${some(d) ? ': the payment, and its own deposit back' : ''}.${c ? ' She does not get the court fee back.' : ''}`
}

export const isSealed = (v?: Vote) => Boolean(v && (v.sealed || v.choice !== null))
export const isOpened = (v?: Vote) => Boolean(v && v.choice !== null)
const count = (c: Case, of: (v: Vote) => boolean) => c.votes.filter(of).length
export const wallets = (c: Case) => new Set(c.votes.map((v) => v.juror.toLowerCase())).size

export function headline(run: Run): { say: string; more: string } {
  const c = run.case, r = rulingOf(run)
  const answer = r === null ? '' : `${r === 0 ? 'The jury picked no side.' : `The jury says ${said[r]}.`} `
  switch (phaseOf(run)) {
    case 'offer': return { say: 'The shop has made its promise.', more: 'Its price, its promise and its questions are fixed on the chain. Nobody has paid yet.' }
    case 'paid': return { say: 'She paid. The contract holds the money.', more: 'The shop cannot touch it yet.' }
    case 'packed': return { say: some(run.deposit) ? 'The shop packed, and locked a deposit.' : 'The shop packed the order.', more: `${money(run)} She can still go to court.` }
    case 'opening-case': return { say: 'The case is going to Kleros.', more: money(run) }
    case 'evidence': return { say: 'The court takes evidence.', more: `Both sides can add files to the case. ${money(run)}` }
    case 'sealed': return { say: 'Votes are sealed.', more: `${count(c!, isSealed)} of ${c!.jurors} votes are in. The chain shows only their seals until they are opened. ${money(run)}` }
    case 'opened': return { say: 'The votes are being opened.', more: `${count(c!, isOpened)} of ${c!.jurors} are open. ${money(run)}` }
    case 'answered': return { say: 'The jury has answered, and Kleros’ own appeal hour is still open.', more: `${answer}${money(run)}` }
    case 'closing': return { say: 'The appeal hour is over. Kleros still has to close the case.', more: `${answer}${money(run)}` }
    case 'final': return { say: `Final. ${r === null ? '' : verdict[r]}`, more: money(run) }
    case 'settled': return { say: 'Settled, without a court.', more: `${money(run)}${run.ended ? ` The reason on the chain: ${run.ended.reason}.` : ''}` }
  }
}

/** The four periods of a case, and what the clock counts to. */
export const periods = [
  { name: 'Evidence', what: 'both sides can add files', until: 'until the evidence closes' },
  { name: 'Sealed votes', what: 'the chain shows only seals', until: 'until the sealed votes close' },
  { name: 'Opened votes', what: 'everybody can read them', until: 'until the opening closes' },
  { name: 'Appeal hour', what: 'Kleros’ own wait', until: 'until the appeal hour is over' },
] as const

const did = (happened: Happened[], run: Run, step: RegExp) => happened.find((h) => h.run === run.n && step.test(h.step))
export const payment = (happened: Happened[], run: Run) => did(happened, run, /^pay/)

/** The way of the money so far, step by step. The scene plays these and stops at the truth. */
export interface Step { key: 'offer' | 'paid' | 'packed' | 'court' | 'sealed' | 'opened' | 'out'; say: string; time?: number }
export function way(run: Run, happened: Happened[]): Step[] {
  const c = run.case, e = run.ended, steps: Step[] = []
  steps.push({ key: 'offer', say: `The shop fixes its promise and its price: ${run.price} xDAI.`, time: happened.findLast((h) => /^postTerms/.test(h.step) && (h.run ?? run.n) === run.n)?.time })
  if (run.state !== 'offer' && run.state !== 'new') steps.push({ key: 'paid', say: `She pays. The contract holds her ${run.price} xDAI.`, time: payment(happened, run)?.time })
  if (some(run.deposit)) steps.push({ key: 'packed', say: `The shop packs, and locks a deposit of ${run.deposit} xDAI.`, time: did(happened, run, /^pack/)?.time })
  if (c) {
    steps.push({ key: 'court', say: `She goes to Kleros and pays the court ${c.fee} xDAI from her own wallet.`, time: c.openedAt })
    const sealed = count(c, isSealed), opened = count(c, isOpened)
    if (sealed) steps.push({ key: 'sealed', say: `${sealed} of ${c.jurors} seats vote, sealed.` })
    if (opened) {
      const most = ([2, 1, 0] as const).map((v) => [count(c, (x) => x.choice === v), v] as const).sort((a, b) => b[0] - a[0])[0]
      steps.push({ key: 'opened', say: `The votes open: ${most[0]} of ${c.jurors} ${most[0] === 1 ? 'seat' : 'seats'} say ${most[1] ? said[most[1]] : 'neither side'}.` })
    }
  }
  if (e) steps.push({ key: 'out', say: `${some(e.toBuyer) && some(e.toShop) ? 'Both gates open.' : 'One gate opens.'} ${money(run)}`, time: e.time })
  return steps
}

// ---------------------------------------------------------------- small words

export const at = (time: number, withSeconds = false) => new Date(time * 1000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', ...(withSeconds && { second: '2-digit' }) })
export const day = (time: number) => new Date(time * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
export const short = (hex: string, n = 4) => (hex.length > 2 * n + 4 ? `${hex.slice(0, n + 2)}…${hex.slice(-n)}` : hex)
export const clock = (left: number) => {
  const s = Math.max(0, Math.floor(left)), h = Math.floor(s / 3600), two = (n: number) => String(n).padStart(2, '0')
  return h ? `${h}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`
}
export const lasted = (s: number) => { const m = Math.max(1, Math.round(s / 60)), h = Math.floor(m / 60); return h ? `${h} h ${m % 60} min` : `${m} min` }
