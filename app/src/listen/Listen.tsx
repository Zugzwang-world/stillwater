// The voice of the website: the button in the bar, the subtitles along the bottom, and the light on what is being explained.
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { boxes, goOn, letGo, open, shut, step, useGuide } from './guide.ts'
import { script } from './pages.ts'
import { getVoice as getTalk } from '../voice/voice.ts'
import { at, hush, say, spoken, turn, useVoice, type Spoken } from './voice.ts'
import './listen.css'

const Icon = ({ d, size = 22 }: { d: string; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={d} fill="currentColor" /></svg>
const icons = { back: 'M17 4 L8 12 L17 20 Z M5 4 H8 V20 H5 Z', next: 'M7 4 L16 12 L7 20 Z M16 4 H19 V20 H16 Z', pause: 'M6 5 H10 V19 H6 Z M14 5 H18 V19 H14 Z', play: 'M7 4 L20 12 L7 20 Z', off: 'M6.500 4.500 L12 10 L17.500 4.500 L19.500 6.500 L14 12 L19.500 17.500 L17.500 19.500 L12 14 L6.500 19.500 L4.500 17.500 L10 12 L4.500 6.500 Z' }
export const Speaker = ({ on, size = 20 }: { on?: boolean; size?: number }) => <svg className="ls-speaker" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-on={on || undefined}>
  <path d="M3 9 H7 L13 4 V20 L7 15 H3 Z" fill="currentColor" /><path className="w" d="M16.200 8.500 A5 5 0 0 1 16.200 15.500 M18.800 5.600 A9 9 0 0 1 18.800 18.400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
</svg>

/** Two lines at most stand on the screen. A line of the script is cut where the voice takes a breath. */
function phrases(line: Spoken, most: number) {
  const out: [from: number, to: number][] = []
  let from = 0, long = 0
  line.words.forEach(([w], i) => {
    long += w.length + 1
    const last = i === line.words.length - 1, rest = line.words.slice(i + 1).reduce((n, [x]) => n + x.length + 1, 0)
    if (last || (/[.?!]$/.test(w) && long > most * .35 && rest > 26) || (/[,:]$/.test(w) && long > most * .6 && rest > 26) || long > most) { out.push([from, i + 1]); from = i + 1; long = 0 }
  })
  return out
}
function Words({ id, all }: { id: string; all?: boolean }) {
  const line = spoken[id], cut = useMemo(() => phrases(line, innerWidth < 720 ? 74 : 124), [line]), [now, set] = useState(0)
  useEffect(() => {
    let frame = 0
    const look = () => { const t = at() + 0.04; let n = 0; while (n + 1 < line.words.length && line.words[n + 1][1] <= t) n++; set(n); frame = requestAnimationFrame(look) }
    look(); return () => cancelAnimationFrame(frame)
  }, [line])
  const [from, to] = cut.find(([, end]) => now < end) ?? cut[cut.length - 1]
  return <p className="ls-words" key={from}>{line.words.slice(from, to).map(([w], i) => <Fragment key={from + i}><span data-said={all || from + i <= now || undefined}>{w}</span>{' '}</Fragment>)}</p>
}

/** The light follows what it stands on, on every frame, and glides when that changes. */
function Light() {
  const { goal } = useGuide()
  useEffect(() => { document.documentElement.classList.toggle('lit', Boolean(goal)); return () => document.documentElement.classList.remove('lit') }, [goal])
  const box = useRef<HTMLDivElement>(null), now = useRef<number[] | null>(null)
  useEffect(() => {
    let frame = 0
    const follow = () => {
      frame = requestAnimationFrame(follow)
      const e = box.current, all = boxes(goal)
      if (!e) return
      if (!all.length) { e.dataset.on = 'false'; now.current = null; return }
      const r = all.map((x) => x.getBoundingClientRect()), room = goal!.room ?? 14
      const to = [Math.max(6, Math.min(...r.map((x) => x.left)) - room), Math.max(6, Math.min(...r.map((x) => x.top)) - room), Math.min(innerWidth - 6, Math.max(...r.map((x) => x.right)) + room), Math.max(...r.map((x) => x.bottom)) + room]
      const was = now.current ?? to, k = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0.16
      const is = (now.current = was.map((v, i) => (Math.abs(to[i] - v) < 0.4 ? to[i] : v + (to[i] - v) * k)))
      e.dataset.on = 'true'
      e.style.transform = `translate3d(${is[0]}px, ${is[1]}px, 0)`; e.style.width = `${is[2] - is[0]}px`; e.style.height = `${is[3] - is[1]}px`
    }
    follow(); return () => cancelAnimationFrame(frame)
  }, [goal])
  return <div className="ls-light" ref={box} aria-hidden="true" />
}

/** Subtitles, and the keys of the guide. The judges' tour has keys of its own, so there only the words stand here. */
function Bar({ keys, stays, next }: { keys: boolean; stays?: boolean; next?: ReactNode }) {
  const v = useVoice(), g = useGuide(), last = useRef<string>(undefined)
  if (v.id) last.current = v.id
  return (
    <section className="ls-bar" aria-label="Voice and subtitles" data-over={g.over || undefined}>
      {keys && <div className="ls-keys">
        <button type="button" aria-label="Back" disabled={!g.at} onClick={() => step(-1)}><Icon d={icons.back} /></button>
        <button type="button" className="main" aria-label={g.over ? 'Again' : v.held ? 'Go on' : 'Pause'} onClick={goOn}><Icon d={g.over || v.held ? icons.play : icons.pause} /></button>
        <button type="button" aria-label="Next" disabled={g.at >= g.ids.length - 1} onClick={() => step(1)}><Icon d={icons.next} /></button>
      </div>}
      <div className="ls-text" aria-live="off">{g.over && next ? next : v.id && spoken[v.id] ? <Words id={v.id} key={v.id} /> : stays && last.current ? <Words id={last.current} all key="last" /> : keys && v.held ? <p className="ls-words"><span data-said>Look around. Press play, and I go on.</span></p> : null}</div>
      {keys && <ol className="ls-dots" aria-hidden="true">{g.ids.map((id, i) => <li key={id} data-is={g.over || i < g.at ? 'past' : i === g.at ? 'now' : undefined} />)}</ol>}
      <button type="button" className="ls-off" onClick={() => turn(false)}><Icon d={icons.off} size={18} /><span>Sound off</span></button>
    </section>
  )
}

export function Listen({ door }: { door: string }) {
  const v = useVoice(), page = script(door), tour = door === 'judge'
  // The guide of a page begins when the page stands, and ends when somebody leaves it.
  useEffect(() => {
    if (!v.on || tour || !page) return
    if (page.follows) { // never while Ana or her AI speaks
      let last: string | undefined, waits = 0
      const busy = () => { const t = getTalk(); return Boolean(t.speaking) || t.state === 'listening' }
      const look = () => {
        if (busy()) { hush(); waits = 4; return }
        const id = page.follows!()
        if (id === last || !id || !spoken[id] || document.querySelector('.tide-on') || waits-- > 0) return
        last = id; void say(id)
      }
      const t = setInterval(look, 250)
      return () => { clearInterval(t); shut() }
    }
    let gone = false, t = 0
    const look = () => { if (gone) return; if (document.querySelector('main:not(.wait)') && !document.querySelector('.tide-on')) open(page.goals, page.ids()); else t = window.setTimeout(look, 120) }
    t = window.setTimeout(look, 500)
    return () => { gone = true; clearTimeout(t); shut() }
  }, [v.on, page, tour])
  // Somebody who scrolls wants to look for themselves: the voice waits.
  useEffect(() => {
    if (!v.on || tour || page?.follows) return
    const stop = (e: Event) => { if (!(e.target as Element).closest?.('.ls-bar')) letGo() }
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as Element).closest?.('input, textarea, select, [contenteditable]')) return
      if (e.key === 'Escape') turn(false)
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); step(e.key === 'ArrowRight' ? 1 : -1) }
      else if (e.key === ' ' && !(e.target as Element).closest?.('button, a')) { e.preventDefault(); e.stopPropagation(); goOn() }
    }
    addEventListener('wheel', stop, { passive: true }); addEventListener('touchmove', stop, { passive: true }); addEventListener('keydown', key, true)
    return () => { removeEventListener('wheel', stop); removeEventListener('touchmove', stop); removeEventListener('keydown', key, true) }
  }, [v.on, tour, page])
  useEffect(() => { document.documentElement.classList.toggle('hears', v.on && Boolean(page)) }, [v.on, page])
  if (!v.on || !page) return null
  return createPortal(<>{!tour && <Light />}<Bar key={door} stays={Boolean(page?.follows)} keys={!tour && Boolean(page) && !page?.follows} next={page?.next && <a className="btn fact" href={page.next[0]}>{page.next[1]}</a>} /></>, document.body)
}

export function ListenButton({ door }: { door: string }) {
  const { on } = useVoice()
  if (!script(door)) return null
  return <button type="button" className="ls-turn" aria-pressed={on} onClick={() => turn(!on)} title={on ? 'Turn the voice off' : 'A voice explains this page, with subtitles'}><Speaker on={on} /><span>{on ? 'Sound on' : 'Listen'}</span></button>
}
