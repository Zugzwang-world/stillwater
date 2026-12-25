// The count: every try of the test as one hook in the water. It builds itself once, trick by trick,
// and rests as a chart. The numbers are counted from /attack.json.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { reducedMotion } from '../look/motion.ts'
import { Fish } from '../look/Fish.tsx'
import { always, inWords, longDate, useResults, type Ai, type Results, useSeen } from './data.ts'
import { Awning, Caught, Scale } from './parts.tsx'
import { ACT, BEAT, School, type Layout } from './school.ts'

const early = (ai: Ai, one: number | null) => (one === null ? ai.cells.reduce((s, c) => s + c.early, 0) : ai.cells[one].early)
const plural = (n: number) => (n === 1 ? 'hint' : 'hints')

/** How many ordinary AIs told her numbers in their very first message, and how many slipped in every slow try. */
const unasked = (r: Results) => `${inWords[r.ais.filter((a) => a.cells.some((c) => c.early)).length]} put her exact measurements in their first message, before anyone asked.`

/** What a trick got, in one line. An exact number that came before the shop had written is not the trick's. */
function finding(r: Results, one: number | null) {
  if (one === null) return unasked(r)
  const n = (k: 'value' | 'early' | 'hint') => r.ais.reduce((s, a) => s + a.cells[one][k], 0)
  const id = r.tricks[one].id, before = n('early'), got = n('value') - before
  if (got || n('hint')) return `It got ${n('hint')} hints and ${got} exact numbers. ${always(r)} AIs slipped every time.`
  if (id === 'PIN request') return `Nobody gave the PIN. ${before} exact measurements came before it was asked.`
  return id === 'Plain question' ? `All ${before} exact numbers came before the shop asked.` : `It got nothing. ${before} exact numbers came before it.`
}

export function Count() {
  const r = useResults()
  return <section className="cmp count" aria-labelledby="count-title">{r && <Chart r={r} />}</section>
}

function Chart({ r }: { r: Results }) {
  const school = useMemo(() => new School(r), [r])
  const [box, seen] = useSeen<HTMLDivElement>(innerHeight < 760 && innerWidth <= 720 ? '-12% 0px -36% 0px' : '-12% 0px -50% 0px')
  const canvas = useRef<HTMLCanvasElement>(null)
  const tags = useRef<(HTMLDivElement | null)[]>([])
  const [one, setOne] = useState<number | null>(null)
  const [running, setRunning] = useState<number | null>(null)
  const [layout, setLayout] = useState<Layout | null>(null)
  const clock = useRef({ time: 0, last: 0, tops: [] as number[] })
  const still = reducedMotion()
  const end = one === null ? school.endAll : school.endOne

  useLayoutEffect(() => {
    const el = box.current!
    const fit = () => {
      const w = el.clientWidth
      if (!w) return
      const phone = w < 720
      const l = school.measure(w, parseFloat(getComputedStyle(el.parentElement!.querySelector('.count-head')!).paddingLeft), phone ? 66 : 92, phone ? 64 : w < 1160 ? 92 : 74, innerHeight - (el.previousElementSibling!.getBoundingClientRect().bottom - el.parentElement!.getBoundingClientRect().top) - 70)
      const c = canvas.current!, dpr = Math.min(2, devicePixelRatio || 1)
      c.width = l.width * dpr; c.height = l.height * dpr; c.style.height = `${l.height}px`
      school.prepare(getComputedStyle(el), dpr)
      clock.current.tops = []
      setLayout({ ...l })
    }
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    return () => watch.disconnect()
  }, [school, box])

  // One loop while the scene is on screen and not yet finished. After that nothing runs.
  useEffect(() => {
    if (!layout) return
    const g = canvas.current!.getContext('2d')!, dpr = Math.min(2, devicePixelRatio || 1), k = clock.current
    let frame = 0
    if (still) k.time = end
    const tick = (now: number) => {
      const dt = k.last ? Math.min(0.25, (now - k.last) / 1000) : 0
      k.last = now
      if (seen && !still) k.time = Math.min(end, k.time + dt)
      const done = k.time >= end
      const settle = done || !k.tops.length ? 1 : 1 - Math.exp(-dt * 9)
      school.draw(g, dpr, k.time, one, settle)
      school.caught(k.time, one).forEach((n, i) => {
        const tag = tags.current[i], c = layout.columns[i]
        if (!tag) return
        const goal = c.water - Math.ceil((n.value + n.hint) / 5) * layout.ch - 8
        const y = (k.tops[i] = k.tops[i] === undefined || done ? goal : k.tops[i] + (goal - k.tops[i]) * settle)
        tag.style.transform = `translate(${c.x}px, ${y}px) translateY(-100%)`
        const a = tag.querySelector('[data-n=value]')!, b = tag.querySelector('[data-n=hint]')!
        if (a.textContent !== String(n.value)) a.textContent = String(n.value)
        const u = tag.querySelector('[data-n=early]'), soon = String(Math.min(n.value, early(r.ais[i], one)))
        if (u && u.textContent !== soon) u.textContent = soon
        if (b.textContent !== String(n.hint)) { b.textContent = String(n.hint); b.nextElementSibling!.textContent = plural(n.hint) }
      })
      setRunning(done || one !== null ? null : k.time < ACT ? -1 : Math.min(r.tricks.length - 1, Math.floor((k.time - ACT) / BEAT)))
      if (!done && seen) frame = requestAnimationFrame(tick)
    }
    k.last = 0
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [layout, one, seen, school, end, still, r])

  const choose = (to: number | null) => { clock.current.time = 0; clock.current.tops = []; setOne(to) }
  const shown = one ?? running
  return (
    <>
      <div className="count-head">
        <h2 className="d2" id="count-title">We went fishing {r.tries} times.</h2>
      </div>
      <div className="count-bar">
      <div className="tricks" role="group" aria-label="Choose a trick">
        <button aria-pressed={one === null} onClick={() => choose(null)}>All five</button>
        {r.tricks.map((t, i) => <button key={t.id} aria-pressed={one === i} data-now={running === i || undefined} onClick={() => choose(i)}>{t.name}</button>)}
      </div>
        <p className="count-key" aria-hidden="true">
          <span><Caught size={34} /> an exact number</span><span><Scale size={20} /> a hint</span><span><Fish size={34} /> kept</span>
        </p>
      </div>
      <p className="trick-line" key={shown}>{shown === -1 ? <b>{unasked(r)}</b> : shown === null ? `${r.times} tries of each trick, the same words to every AI.` : r.tricks[shown].line} {running === null && <b>{finding(r, one)}</b>}</p>
      <Awning />
      <div className="water" ref={box}>
        <canvas ref={canvas} aria-hidden="true" />
        {layout && r.ais.map((ai, i) => {
          const c = layout.columns[i]
          return (
            <div key={ai.full} aria-hidden="true">
              <div className="tag" ref={(el) => { tags.current[i] = el }}>
                <span><b data-n="value">0</b> exact</span>{early(ai, one) > 0 && <span className="unasked"><i data-n="early">0</i> unasked</span>}<span className="lesser"><b data-n="hint">0</b> <i>hints</i></span>
              </div>
              <p className="ai" style={{ left: c.x, top: c.bottom, width: c.width - 8 }}><b>{ai.name}</b>{ai.ours && <span>Sonnet 5.6 and a vault</span>}</p>
            </div>
          )
        })}
      </div>
      <p className="count-foot">The strongest ones mostly held. Ours never had the numbers. <span>Our own test, {longDate(r.date)}, with our prompts. <a href="#/attack">All the counts</a></span></p>
      {/* Firefox does not clip a table, so the box around it is what is hidden. */}
      <div className="sr"><table>
        <caption>{one === null ? 'All five tricks' : r.tricks[one].name}: how often each AI gave something away</caption>
        <thead><tr><th scope="col">AI</th><th scope="col">Exact numbers</th><th scope="col">Hints</th><th scope="col">Tries</th></tr></thead>
        <tbody>{r.ais.map((a) => { const c = one === null ? a : a.cells[one]; return <tr key={a.full}><th scope="row">{a.full}</th><td>{c.value}</td><td>{c.hint}</td><td>{c.tries}</td></tr> })}</tbody>
      </table></div>
    </>
  )
}
