// What changed. One lake, the shops around it, and four numbers. Made to stand in front of and talk to.
import { useEffect, useMemo, useRef, useState } from 'react'
import { inWords, longDate, useResults, type Results } from '../compare/data.ts'
import { ArbitrumMark, ClaudeMark, KlerosMark, StillwaterMark } from '../look/marks.tsx'
import { reducedMotion, useInView } from '../look/motion.ts'
import { Onward } from '../look/Onward.tsx'
import { Walk, type Beat } from '../look/Walk.tsx'
import { Lake } from './lake.ts'
import { Rulings, type Evening } from './Rulings.tsx'
import ruling from './ruling.json'
import './impact.css'

const beats = (r: Results | null): Beat[] => [
  { id: 'before', say: 'Without a vault, an AI carries all her facts into every shop.', real: 'Her sizes, her birthday, her PIN, her address, and a promise to keep quiet.', ms: 7800 },
  { id: 'now', say: 'Her AI made the deal. Her secrets stayed home.', real: 'The fish are her secrets. They stay in the water. Each shop gets one short answer.', ms: 9000 },
  { id: 'numbers', say: 'What it achieves, in four numbers.', real: `Our own test, ${longDate(r?.date ?? '2026-12-25')}, with our prompts${r ? `: ${inWords[r.tricks.length].toLowerCase()} tricks, ${r.times} tries each` : ''}.${r?.same ? ` Ours on ${ai(sonnet(r)).replace('Claude ', '')}: ${sonnet(r).value} of ${sonnet(r).tries} too.` : ''}`, ms: 12000 },
  { id: 'next', say: 'The same lake has room for more shops.', real: 'The shirt shop, the club and the payment work here today. The other four are next.', ms: 8500 },
  { id: 'light', say: 'Every ruling can light the way for the next deal.', real: `When AIs deal for more people, more deals will go wrong. Case ${ruling.case}, a test with sample data, is our first ruling from Kleros.`, ms: 9000 },
  { id: 'model', say: 'Next, an AI model learns from the rulings.', real: 'Not built yet. The next shop and the next customer ask it before they deal. The jurors still decide.', ms: 10000 },
  { id: 'aim', say: 'The goal is good rulings, not more cases.', real: 'Each one helps the customers and the honest shops after it. Her exact numbers were never in a ruling.', ms: 9500 },
  { id: 'close', say: 'Ordinary agents are asked to keep your secret.\nWe never gave ours the secret.', real: 'Practice copy of Arbitrum One. The jurors and the ID office are simulated.', ms: 7000 },
]

/** The bytes of a proof as the contract gets it: every coordinate on BLS12-381 takes two words of 32. The chain feed counts the same way. */
const PROOF_BYTES = (2 + 4 + 2) * 2 * 32
const sonnet = (r: Results) => r.ais.find((a) => a.ours)!
/** The AI inside ours, taken from its name in the results: "Ours (Claude Haiku 5.5 and a vault)". */
const ai = (a?: { full: string }) => /\((.+?) and/.exec(a?.full ?? '')?.[1] ?? 'Claude Haiku 5.5'

const evening = (id: string) => (['light', 'model', 'aim'].includes(id) ? (id as Evening) : undefined)

/** `under` means that another picture lies over the lake, so the lake can rest. */
function Water({ at, under }: { at: number; under: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null), lake = useRef<Lake | null>(null), [box, seen] = useInView<HTMLDivElement>('0px'), now = useRef(at)
  now.current = at
  useEffect(() => {
    const l = (lake.current = new Lake(canvas.current!)), fit = () => { void l.size().then(() => l.to(now.current)) }
    let watch: ResizeObserver | undefined, gone = false
    void Promise.race([document.fonts.load("700 24px 'Bai Jamjuree'"), new Promise((r) => setTimeout(r, 1200))]).then(() => { if (gone) return; watch = new ResizeObserver(fit); watch.observe(canvas.current!.parentElement!) })
    return () => { gone = true; watch?.disconnect(); l.end() }
  }, [])
  useEffect(() => { lake.current?.to(at) }, [at])
  useEffect(() => { const t = setTimeout(() => lake.current?.play(seen && !under), under ? 1000 : 0); return () => clearTimeout(t) }, [seen, under])
  return <div className="im-water" ref={box}><canvas ref={canvas} /></div>
}

/** A number that counts up when its turn comes. */
function Up({ to, on, wait = 0 }: { to: number; on: boolean; wait?: number }) {
  const [n, set] = useState(0)
  useEffect(() => {
    if (!on) return
    if (reducedMotion()) return set(to)
    let frame = 0; const from = performance.now() + wait
    const tick = (t: number) => { const q = Math.min(1, Math.max(0, (t - from) / 800)); set(Math.round(to * (1 - (1 - q) ** 3))); if (q < 1) frame = requestAnimationFrame(tick) }
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame)
  }, [on, to, wait])
  return <>{n}</>
}

/** The real ruling, as a line under the four numbers. It stays hidden until ruling.json holds a transaction. */
const Ruled = () => ruling.transaction ? <li className="im-ruling"><KlerosMark size={22} own /> <span>{ruling.sentence}</span> <a href={ruling.link} tabIndex={-1}>Transaction {ruling.transaction.slice(0, 10)}</a></li> : null

function Numbers({ on, r }: { on: boolean; r: Results | null }) {
  const ours = r ? r.same ?? sonnet(r) : undefined, told = r?.told
  return (
    <ul className="im-numbers" data-on={on || undefined}>
      <li><span className="im-marks"><StillwaterMark size={26} /><ClaudeMark size={26} own /></span><b>{ours?.value ?? 0} of {ours?.tries ?? 50}</b><p>tries got an exact number out of ours, on {ai(ours).replace('Claude ', '')}.</p>
        <p className="im-versus"><ClaudeMark size={20} own /> <span>{!r || r.same ? 'The same AI, told her facts:' : `Ordinary ${told?.full}:`} <strong><Up to={told?.value ?? 24} on={on} wait={500} /> of {told?.tries ?? 50}</strong></span></p></li>
      <li><span className="im-marks"><StillwaterMark size={26} /></span><b><Up to={PROOF_BYTES} on={on} wait={300} /> bytes</b><p>One proof answers four questions. She makes it on her own device, in seconds.</p></li>
      <li><span className="im-marks"><ArbitrumMark size={26} own /></span><b><Up to={1} on={on} wait={600} /> order</b><p>is all her proof can pay for. In a dispute, the ruling moves the money.</p></li>
      <li><span className="im-marks"><KlerosMark size={26} own /></span><b><Up to={4} on={on} wait={900} /> ranges</b><p>are all the court saw of her body. Never her exact measurements.</p></li>
      <Ruled />
    </ul>
  )
}

export function ImpactScene({ level = 1 }: { level?: 1 | 2 }) {
  const Title = `h${level}` as 'h1' | 'h2', root = useRef<HTMLDivElement>(null), r = useResults(), shown = useMemo(() => beats(r), [r])
  useEffect(() => { // the judges' guide waits for the end of the scene
    const walk = root.current!.querySelector('.walk')!, look = () => { root.current?.toggleAttribute('data-done', walk.getAttribute('data-state') === 'done') }
    const watch = new MutationObserver(look); watch.observe(walk, { attributes: true, attributeFilter: ['data-state'] }); return () => watch.disconnect()
  }, [])
  return (
    <div className="impact" ref={root}>
      <Title className="im-sr">Her AI made the deal. Her secrets stayed home.</Title>
      <ul className="im-sr">
        <li>For people: an AI that can deal for you without knowing your numbers. None of 50 tries got an exact number out of ours. The same AI, Claude Haiku 5.5, gave one in {r?.told.value ?? 24} of 50 when it was told her facts.</li>
        <li>For shops: a checked yes, and a payment already waiting. One proof of {PROOF_BYTES} bytes answers four questions, and no body measurements have to be looked after.</li>
        <li>For Kleros: a court that judges the shirt, not the person. It saw four ranges, and never her exact measurements. Its ruling moves the money.</li>
        <li>For the next idea: the same engine tells a club that she is 20 or over, without her birthday. It works here today. A café, a scooter rental, a clinic and a bank are next.</li>
        <li>For everyone after her: each ruling can help the next shop and the next customer. An AI model that learns from past rulings is what comes next. It is not built yet, and the jurors would still decide. The goal is good rulings, not more cases.</li>
        {ruling.transaction && <li>{ruling.sentence} <a href={ruling.link}>The transaction of the ruling</a></li>}
      </ul>
      <Walk id="impact" title="What changed" beats={shown} scene={(i) => <div className="im-stage" data-beat={shown[i].id}><Water at={i} under={Boolean(evening(shown[i].id))} /><Numbers on={i === 2} r={r} /><Rulings on={evening(shown[i].id)} /></div>} />
    </div>
  )
}
export default function Impact() { return <main className="im-page"><ImpactScene /><Onward from="impact" /></main> }
