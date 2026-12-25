// A hard word with a thin dotted line. Press it, rest on it or reach it with the keyboard, and one plain
// line and a small picture say what it is. The card is in the top layer, so nothing cuts it off.
import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { terms, type Pic, type TermId } from './terms.ts'
import './term.css'

const water = <path d="M0 30 C10 26 20 26 30 30 S50 34 60 30 S80 26 90 30 S110 34 120 30" className="t-line" />
const fish = (x: number, y: number) => <path key={`${x} ${y}`} d={`M${x} ${y} l9 -7 l9 7 l-9 7 Z M${x + 1} ${y} l-7 -5 v10 Z`} className="t-fact" />
const gem = (x: number, y: number, r: number, cls = 't-proof') => <path key={x} d={`M${x} ${y - r} l${r} ${r} l${-r} ${r} l${-r} ${-r} Z`} className={cls} />
const tree = (lit: boolean) => <>
  <path d="M60 10 L32 28 M60 10 L88 28 M32 28 L18 47 M32 28 L46 47 M88 28 L74 47 M88 28 L102 47" className="t-line" />
  {lit && <path d="M46 47 L32 28 L60 10" className="t-lit" />}
  {[[32, 28], [88, 28], [18, 47], [46, 47], [74, 47], [102, 47]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" className={lit && x === 46 ? 't-fact' : 't-soft'} />)}
  <circle cx="60" cy="10" r="7" className="t-main" />
</>
const pics: Record<Pic, ReactNode> = {
  press: <>{[14, 30, 46].map((y) => fish(16, y))}<path d="M42 14 L66 28 M42 30 H66 M42 46 L66 32" className="t-line" />{gem(88, 30, 17, 't-main')}</>,
  root: tree(false), path: tree(true),
  under: <>{water}{[26, 54, 82].map((x) => fish(x, 47))}{gem(60, 13, 9)}</>,
  over: <>{water}{[24, 42, 60, 78, 96].map((x) => <circle key={x} cx={x} cy="13" r="5" className="t-main" />)}{fish(52, 47)}</>,
  proof: <>{[28, 60, 92].map((x) => gem(x, 30, 14))}</>,
  sum: <text x="60" y="37" textAnchor="middle" className="t-text">a × b = c</text>,
  balance: <><path d="M60 8 V50 M46 50 H74 M26 16 H94 M26 16 L14 34 M26 16 L38 34 M94 16 L82 34 M94 16 L106 34" className="t-line" /><path d="M14 34 A12 12 0 0 0 38 34 Z M82 34 A12 12 0 0 0 106 34 Z" className="t-main" /></>,
  curve: <><path d="M34 30 C34 14 48 16 60 20 S86 14 98 2 M34 30 C34 46 48 44 60 40 S86 46 98 58" className="t-line" /><circle cx="46" cy="17" r="4.5" className="t-main" /><circle cx="78" cy="43" r="4.5" className="t-fact" /></>,
  tag: <>{gem(38, 30, 15)}<path d="M54 30 H70" className="t-line" strokeDasharray="4 4" /><path d="M74 14 H104 V46 H74 Z M80 23 H98 M80 30 H98 M80 37 H91" className="t-line" /></>,
  coin: <><path d="M18 24 L60 6 L102 24 M30 26 V52 M90 26 V52 M20 52 H100" className="t-line" /><circle cx="60" cy="37" r="11" className="t-fact" /></>,
  chip: <><path d="M44 14 H76 V46 H44 Z M36 22 H44 M36 30 H44 M36 38 H44 M76 22 H84 M76 30 H84 M76 38 H84" className="t-line" /><path d="M52 22 H68 V38 H52 Z" className="t-main" /></>,
  copy: <><path d="M28 10 H62 V44 H28 Z" className="t-line" /><path d="M58 18 H92 V52 H58 Z" className="t-main" /></>,
  steps: <><path d="M20 30 H100" className="t-line" />{[20, 47, 74, 100].map((x, i) => <circle key={x} cx={x} cy="30" r="8" className={i === 1 ? 't-fact' : i ? 't-soft' : 't-main'} />)}</>,
  stop: <><path d="M18 30 H52" className="t-line" /><path d="M58 10 V50 M66 10 V50" className="t-line" /><path d="M80 20 L100 40 M100 20 L80 40" className="t-line" /></>,
  people: <>{[30, 60, 90].map((x) => <g key={x} className="t-main"><circle cx={x} cy="18" r="7" /><path d={`M${x - 12} 48 C${x - 12} 34 ${x - 7} 29 ${x} 29 S${x + 12} 34 ${x + 12} 48 Z`} /></g>)}</>,
  page: <path d="M40 6 H80 V54 H40 Z M47 16 H73 M47 25 H73 M47 34 H73 M47 43 H62" className="t-line" />,
  hand: <><path d="M14 12 H58 V36 H32 L22 46 V36 H14 Z M62 24 H78" className="t-line" />{gem(96, 24, 14, 't-main')}</>,
}

export function Term({ id, children }: { id: TermId; children?: ReactNode }) {
  const [name, says, pic] = terms[id]
  const card = useRef<HTMLSpanElement>(null), word = useRef<HTMLButtonElement>(null), wait = useRef(0)
  const [open, setOpen] = useState(false)
  const key = useId()
  useEffect(() => {
    const el = card.current!
    if (!open) return
    el.showPopover?.()
    const w = word.current!.getClientRects()[0] ?? word.current!.getBoundingClientRect(), [cw, ch] = [el.offsetWidth, el.offsetHeight]
    const top = w.top > ch + 20 ? w.top - ch - 10 : w.bottom + 10 // above the word, so that a finger does not cover it
    el.style.left = `${Math.max(10, Math.min(innerWidth - cw - 10, w.left + w.width / 2 - cw / 2))}px`
    el.style.top = `${Math.max(10, Math.min(innerHeight - ch - 10, top))}px`
    const inside = (e: Event) => word.current?.contains(e.target as Node) || el.contains(e.target as Node)
    const shut = () => setOpen(false)
    const press = (e: Event) => { if (!inside(e)) shut() }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); shut() } }
    addEventListener('scroll', shut, { capture: true, passive: true }); addEventListener('keydown', esc, true); addEventListener('pointerdown', press, true)
    return () => { removeEventListener('scroll', shut, true); removeEventListener('keydown', esc, true); removeEventListener('pointerdown', press, true); if (el.isConnected && el.matches(':popover-open')) el.hidePopover() }
  }, [open])
  useEffect(() => () => clearTimeout(wait.current), [])
  const soon = (to: boolean, ms: number) => (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; clearTimeout(wait.current); wait.current = window.setTimeout(() => setOpen(to), ms) }
  return (
    <>
      <button type="button" ref={word} className="term" aria-describedby={key} aria-expanded={open} onClick={(e) => { e.preventDefault(); e.stopPropagation(); clearTimeout(wait.current); setOpen((o) => !o) }}
        onPointerEnter={soon(true, 180)} onPointerLeave={soon(false, 220)} onBlur={() => setOpen(false)}>{children ?? name}</button>
      <span ref={card} id={key} popover="manual" className="term-card" role="tooltip" onPointerEnter={soon(true, 0)} onPointerLeave={soon(false, 220)}>
        <svg viewBox="0 0 120 60" aria-hidden="true">{pics[pic]}</svg><b>{name}</b><span>{says}</span>
      </span>
    </>
  )
}
