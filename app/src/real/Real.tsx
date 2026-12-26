// It really ran: one purchase on Gnosis Chain, taken to Kleros' court, read from the chain. Made to stand in front of.
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { GnosisMark, KlerosMark, Mark, StillwaterMark } from '../look/marks.tsx'
import { at, clock, day, headline, isOpened, isSealed, lasted, payment, periods, phaseOf, rulingOf, runsOf, said, short, useHistory, verdict, wallets, type Case, type Happened, type History, type Run, type Who } from './data.ts'
import { Lock } from './Lock.tsx'
import './real.css'

const useNow = (ahead = 0) => {
  const [now, set] = useState(() => Date.now() / 1000)
  useEffect(() => { const t = setInterval(() => set(Date.now() / 1000), 1000); return () => clearInterval(t) }, [])
  return now + ahead
}
const Arrow = () => <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true"><path d="M2 11 L11 2 M4 2 H11 V9" fill="none" stroke="currentColor" strokeWidth="2" /></svg>

/** An address or a transaction. On a rehearsal there is nothing to open, so it stays plain text. */
function On({ h, kind, hex, n = 4 }: { h: History; kind: 'tx' | 'address'; hex: string; n?: number }) {
  const real = h.network === 'gnosis' && /^https:\/\//.test(h.explorer)
  return real ? <a className="rl-hex" href={`${h.explorer.replace(/\/+$/, '')}/${kind}/${hex}`} target="_blank" rel="noreferrer"><code>{short(hex, n)}</code><Arrow /></a> : <code className="rl-hex">{short(hex, n)}</code>
}
const CaseLink = ({ h, c, children, className }: { h: History; c: Case; children: ReactNode; className?: string }) => (h.network === 'gnosis' && /^https:\/\//.test(c.link) ? <a className={className} href={c.link} target="_blank" rel="noreferrer">{children}<Arrow /></a> : <>{children}</>)

/** The one clock on the page. It counts to the end of the period the case is in. */
function Clock({ run, happened, now }: { run: Run; happened: Happened[]; now: number }) {
  const c = run.case, p = c && !c.final && c.period < 4 ? c.periods.find((x) => x.period === c.period) : undefined
  if (c && p?.until) {
    const left = p.until - now
    return <div className="rl-clock" role="timer"><b>{clock(left)}</b><span>{left > 0 ? periods[c.period as 0 | 1 | 2 | 3].until : 'The time is up. The court can move on at any moment.'}</span></div>
  }
  const from = payment(happened, run)?.time
  return run.ended && from ? <div className="rl-clock"><b className="long">{lasted(run.ended.time - from)}</b><span>from her payment to the payout</span></div> : null
}

function TimeLine({ c, now }: { c: Case; now: number }) {
  return (
    <ol className="rl-line" aria-label="The case, period by period">
      {periods.map((p, i) => {
        const t = c.periods.find((x) => x.period === i), state = c.period > i || c.final ? 'done' : c.period === i ? 'now' : 'later'
        const share = state === 'done' ? 1 : state === 'now' && t?.until ? Math.min(1, Math.max(0.02, (now - t.from) / (t.until - t.from))) : 0
        return <li key={p.name} data-state={state} aria-current={state === 'now' ? 'step' : undefined}><i><u style={{ transform: `scaleX(${share})` }} /></i><b>{p.name}</b><span>{t ? <>{state === 'later' ? 'from about ' : ''}{at(t.from)}{t.until ? ` to ${at(t.until)}` : ''}</> : 'later'}</span><small>{p.what}</small></li>
      })}
      <li className="rl-end" data-state={c.final ? 'done' : 'later'}><i><u style={{ transform: `scaleX(${c.final ? 1 : 0})` }} /></i><b>Final</b><small>{c.final ? 'Kleros carried its ruling to the contract' : 'not yet'}</small></li>
    </ol>
  )
}

const Mini = ({ vote, sealed }: { vote: number | null; sealed: boolean }) => <svg className="rl-mini" width="34" height="34" viewBox="-22 -22 44 44" aria-hidden="true">
  <path d="M0 -20 L20 0 L0 20 L-20 0 Z" fill={vote !== null ? 'var(--paper)' : sealed ? 'var(--sky-hour)' : 'none'} stroke={vote === null && !sealed ? 'var(--on-water-soft)' : 'none'} strokeWidth="2" strokeDasharray="4 4" />
  {vote !== null ? <path d={['M-8 0 H8', 'M-9 0 L-2 7 L10 -7', 'M-7 -7 L7 7 M7 -7 L-7 7'][vote]} stroke={['var(--soft)', 'var(--proof-2)', 'var(--leak)'][vote]} strokeWidth="5" fill="none" /> : sealed && <path d="M-6 0 H6 V7 H-6 Z M-4 0 V-3 A4 4 0 0 1 4 -3 V0" fill="none" stroke="var(--on-water)" strokeWidth="2.4" />}
</svg>

function Seats({ h, run, c }: { h: History; run: Run; c: Case }) {
  const r = rulingOf(run), k = wallets(c)
  return (
    <section className="rl-jury" aria-label="The jury">
      <h2>{c.jurors} {c.jurors === 1 ? 'seat' : 'seats'}{k ? `, ${k} ${k === 1 ? 'wallet' : 'different wallets'}` : ''}</h2>
      <p className="rl-soft">{c.court.name}. The jurors here are AIs. One juror can hold several seats.</p>
      <ol>{Array.from({ length: c.jurors }, (_, i) => {
        const v = c.votes[i]
        return <li key={i}><Mini vote={v?.choice ?? null} sealed={isSealed(v)} /><b>{!v ? 'Nobody drawn yet' : isOpened(v) ? (v.choice ? said[v.choice as 1 | 2] : said[0]).replace(/^./, (x) => x.toUpperCase()) : c.period >= 3 ? 'Did not open a vote' : v.sealed ? 'Sealed vote' : 'Has not voted yet'}</b>{v && <On h={h} kind="address" hex={v.juror} />}</li>
      })}</ol>
      {r !== null && <p className="rl-ruling" data-ruling={r}><span>{c.final ? 'The ruling' : 'The jury’s answer, not final yet'}</span><b>{verdict[r]}</b></p>}
      <p className="rl-case"><KlerosMark size={24} own /> <CaseLink h={h} c={c}>Case {c.id} at Kleros</CaseLink></p>
    </section>
  )
}

function Story({ run }: { run: Run }) {
  const from = Math.min(...run.proven.map((q) => q.low)) - 12, all = Math.max(...run.proven.map((q) => q.high)) + 12 - from, share = (cm: number) => `${(100 * cm) / all}%`
  return (
    <section className="rl-story" aria-label="What it is about">
      {run.sample && <p className="rl-made">Sample data, made up for this test. There is no real shirt.</p>}
      {run.promise && <div><h3><Mark of="linen" size={30} own />The shop promised</h3><p>{run.promise}</p></div>}
      {run.proven.length > 0 && <div><h3><StillwaterMark size={28} />Her vault answered yes</h3><ul>{run.proven.map((q) => <li key={q.fact}><span>{q.fact}</span><i><u style={{ left: share(q.low - from), width: share(q.high - q.low) }} /></i><b>{q.low} to {q.high} cm</b></li>)}</ul><p className="rl-soft">The court sees these ranges. Her exact measurements never reach it.</p></div>}
      {run.claim && <div><h3><Mark of="ana" size={30} own />The customer says</h3><p>{run.claim}</p></div>}
      {run.question && run.case && <div><h3><KlerosMark size={28} own />The jurors are asked</h3><p>{run.question}</p></div>}
    </section>
  )
}

const people: Record<Who, [string, ReactNode]> = {
  main: ['Our main wallet', <StillwaterMark size={24} />], deployer: ['Stillwater', <StillwaterMark size={24} />], customer: ['Customer', <Mark of="ana" size={26} own />],
  garment: ['The shop', <Mark of="linen" size={26} own />], juror: ['A juror', <Mark of="court" size={22} />], kleros: ['Kleros', <KlerosMark size={24} own />],
}
const Rows = ({ h, list }: { h: History; list: Happened[] }) => (
  <ol className="rl-rows">{list.map((x) => <li key={x.hash + x.step}><time dateTime={new Date(x.time * 1000).toISOString()}>{at(x.time, true)}</time><span className="who">{people[x.who]?.[1]}{people[x.who]?.[0] ?? x.who}</span><span className="what">{x.words}<small>{x.step}</small></span><span className="block">block {x.block.toLocaleString('en-US')}</span><On h={h} kind="tx" hex={x.hash} n={5} /></li>)}</ol>
)

function Record({ h, mine, run }: { h: History; mine: Happened[]; run: Run }) {
  const shared = h.happened.filter((x) => x.run === null)
  const places: [string, string][] = [...(h.contracts ? [['The contract that held the money', h.contracts.deal], ['The list of sealed vaults', h.contracts.list], ['The proof checker', h.contracts.verifier], ['Kleros’ court', h.contracts.court]] as [string, string][] : []), ['Customer’s wallet', h.wallets.customer], ['Shop’s wallet', h.wallets.garment], ['Stillwater’s wallet', h.wallets.deployer]]
  return (
    <section className="rl-record" id="rl-record">
      <h2>{mine.length} {h.network === 'gnosis' ? 'real ' : 'practice '}{mine.length === 1 ? 'transaction' : 'transactions'}</h2>
      {mine[0] && <p className="rl-soft">{run.title}{run.sample ? ' (sample data)' : ''}, run {run.n}. {day(mine[0].time)}, in your local time.</p>}
      <Rows h={h} list={mine} />
      {shared.length > 0 && <><h3>Contracts and offers, for every run</h3><Rows h={h} list={shared} /></>}
      <h3>Contracts and wallets</h3>
      <ul className="rl-places">{places.map(([name, hex]) => <li key={name}><span>{name}</span><On h={h} kind="address" hex={hex} n={6} /></li>)}</ul>
    </section>
  )
}

function Photos({ run }: { run: Run }) {
  const shown = run.photos.filter((p) => p.image)
  return shown.length ? <section className="rl-photos" aria-label="Photos in the case">{shown.map((p) => <figure key={p.path}><img src={p.image} alt={p.shows} loading="lazy" /><figcaption><b>{p.side === 'customer' ? 'From the customer' : 'From the shop'}{run.sample ? ', sample data' : ''}</b>{p.shows}</figcaption></figure>)}</section> : null
}

/** `sample` comes from the run that is on screen. Without a run, or without the shirt's own file (then its promise is empty), nothing is said about the shirt. */
const Honest = ({ is, sample }: { is: 'gnosis' | 'practice' | 'none'; sample?: boolean }) => (
  <section className="rl-honest" aria-label="To be clear">
    <ul>
      <li>{{ gnosis: 'This is Gnosis Chain, with real money.', practice: 'This is a rehearsal on a copy of Gnosis. No real money moved and no real juror voted.', none: 'It will run on Gnosis Chain.' }[is]}</li>
      <li>The same contract design is configured for Arbitrum One with Kleros V2. It runs on a practice copy in your browser: that is the rest of this site.</li>
      <li>One team {is === 'none' ? 'plays' : 'played'} both buyer and shop.</li>
      {is === 'gnosis' && sample === true && <li>A test with sample data: no real shirt. The money, the court and the ruling are real.</li>}
      {is === 'gnosis' && sample === false && <li>The shirt, its label and its measurements are real.</li>}
    </ul>
    <a className="btn fact" href="#/shop">Try the practice copy</a>
  </section>
)

function Empty({ lost }: { lost: boolean }) {
  return (
    <main className="real" data-phase="none">
      <section className="rl-top">
        <div className="rl-head"><div><p className="rl-kicker"><b>The real run</b><span>Gnosis Chain</span><span>Kleros court 21, AI jurors</span></p>
          <h1>{lost ? 'We could not read the run just now.' : 'The real run has not started yet.'}</h1>
          <p className="rl-more">{lost ? 'This page tries again every few seconds.' : 'When it does, this page fills by itself: real money, a real case, and every transaction with its link.'}</p></div></div>
        <Lock run={null} />
      </section>
      {!lost && <Honest is="none" />}
    </main>
  )
}

function Shown({ h, stale, ahead }: { h: History; stale: boolean; ahead: number }) {
  const runs = useMemo(() => runsOf(h), [h]), [pick, setPick] = useState<number | null>(null)
  // Without a choice, a finished run stands first, because it shows the whole way.
  const run = runs.find((r) => r.n === pick) ?? runs.find((r) => r.state === 'settled') ?? runs[0], c = run.case, now = useNow(ahead), practice = h.network !== 'gnosis'
  const mine = useMemo(() => h.happened.filter((x) => x.run === run.n), [h, run.n]), { say, more } = headline(run), phase = phaseOf(run)
  const toRecord = () => document.getElementById('rl-record')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  return (
    <main className="real" data-phase={phase} data-paid={run.state === 'settled' && c ? c.ruling ?? undefined : undefined} data-practice={practice || undefined}>
      {practice && <p className="rl-practice" role="note"><b>Rehearsal on a copy of Gnosis, nothing here is real</b></p>}
      <section className="rl-top">
        <div className="rl-head">
          <div>
            <div className="rl-kicker"><b>{practice ? 'A rehearsal' : phase === 'final' || phase === 'settled' ? 'It really ran' : 'Running for real'}</b><span className="rl-chain"><GnosisMark size={20} own /> {practice ? 'Copy of Gnosis' : 'Gnosis Chain'}</span>{c && <span>Kleros court {c.court.id}, AI jurors</span>}{run.sample && !practice && <span className="rl-sample">A test with sample data, no real shirt</span>}
              {runs.length > 1 && <span className="rl-runs" role="group" aria-label="Runs">{runs.map((r) => <button key={r.n} aria-pressed={r === run} onClick={() => setPick(r.n)}>Run {r.n}{r.state === 'settled' ? '' : r.case ? ', open: live now' : ', open'}</button>)}</span>}
            </div>
            <h1 aria-live="polite" data-long={say.length > 44 || undefined}>{say}</h1>
            <p className="rl-more">{more}</p>
            <ul className="rl-facts">
              <li><b>{run.price} xDAI</b>{practice ? 'practice money' : 'real money, worth about the same in dollars'}</li>
              {c && <li><b><CaseLink h={h} c={c}>Case {c.id}</CaseLink></b>at Kleros</li>}
              <li><button onClick={toRecord}><b>{mine.length}</b>{mine.length === 1 ? 'transaction' : 'transactions'}, see them</button></li>
            </ul>
          </div>
          <Clock run={run} happened={h.happened} now={now} />
        </div>
        <Lock key={run.n} run={run} happened={h.happened}>{c && <TimeLine c={c} now={now} />}</Lock>
      </section>
      <section className="rl-deep"><Story run={run} />{c && <Seats h={h} run={run} c={c} />}</section>
      <Photos run={run} />
      <Record h={h} mine={mine} run={run} />
      <p className="rl-read">{stale ? 'No answer just now. This was ' : ''}{stale ? 'read' : 'Read'} from the chain at {at(h.readAt, true)}.</p>
      <Honest is={practice ? 'practice' : 'gnosis'} sample={run.promise ? run.sample : undefined} />
    </main>
  )
}

export default function Real() {
  const a = useHistory()
  if (a.is === 'here') return <Shown h={a.history} stale={a.stale} ahead={a.ahead} />
  return a.is === 'wait' ? <main className="wait" data-door="real" aria-busy="true" aria-label="Loading" /> : <Empty lost={a.is === 'lost'} />
}
