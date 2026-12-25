// The working shop: one stage that changes from step to step. What happens is in flow.ts, where
// things stand is in layout.ts, and this file puts the scene, the steps and the guide together.
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { useRoute } from '../App.tsx'
import { Dragonfly } from './art.tsx'
import { again, canOpen, enter, goTo, retry, setSwitch, setWord, skipProof, startFresh, STEPS, useFlow, type Flow, type StepId } from './flow.ts'
import { depthOf, depths, useSize, type FishId, type Size } from './layout.ts'
import { Scene, type Grab } from './Scene.tsx'
import { Sheets } from './Sheets.tsx'
import { Dock, Step, Title } from './steps.tsx'
import { vendor } from '../vendor/vendor.ts'
import { guide, isShirt } from './words.ts'
import './shop.css'

const names = (f: Flow): Record<StepId, string> => ({ facts: 'Facts', rules: 'Rules', buy: 'Buy', proof: 'Proof', parcel: isShirt(f) ? 'Parcel' : 'Ticket', court: 'Court', end: 'End' })

export default function ShopPage() {
  const route = useRoute()
  useEffect(() => { // every new address counts, also Back to the one that this page began with
    const [, one, two] = route
    const club = one === 'club', step = (club ? two : one) as StepId | undefined
    void enter(club ? 'club' : 'shirt', step && STEPS.includes(step) ? step : undefined)
  }, [route])
  const f = useFlow()
  const [ref, z] = useSize<HTMLDivElement>()
  const [grab, pick] = useDrag(f, z)
  return (
    <main className="shop" data-place={f.place} data-step={f.step} data-phase={f.phase || undefined} data-busy={f.busy || undefined} data-paying={f.paying || undefined} data-order={f.order && `${f.order.id}/${f.order.order.state}`}>
      <div className="s-stage" ref={ref} onClick={(e) => { if (!(e.target as Element).closest('button, a')) skipProof() }}>
        <Scene f={f} z={z} grab={grab} onGrab={pick} />
        <Rail f={f} />
        <Title f={f} z={z} />
        <div className="s-step" key={`${f.place}/${f.step}`}><Step f={f} z={z} /></div>
        {f.error && <Trouble f={f} />}
        <div className="s-dock"><Guide f={f} /><div className="s-actions"><Dock f={f} /></div></div>
      </div>
      <Sheets f={f} />
    </main>
  )
}

function Rail({ f }: { f: Flow }) {
  const at = STEPS.indexOf(f.step)
  const label = names(f)
  return (
    <nav className="s-rail" aria-label="Steps" data-guide="rail">
      <ol>
        {STEPS.map((s, i) => (
          <li key={s} data-done={f.done.includes(s) || undefined}>
            <button type="button" aria-label={`${label[s]}, step ${i + 1} of ${STEPS.length}`} aria-current={s === f.step ? 'step' : undefined} disabled={!canOpen(s) || (f.busy !== '' && f.busy !== 'talking')} onClick={() => goTo(s)}><i aria-hidden="true" /><span>{label[s]}</span></button>
            {i < STEPS.length - 1 && <b aria-hidden="true" data-on={i < at || f.done.includes(STEPS[i + 1]) || undefined} />}
          </li>
        ))}
      </ol>
      {f.practice && <p>Practice money{f.place === 'club' ? ', made-up club' : vendor.placeholder ? ', made-up shop' : ''}</p>}
    </nav>
  )
}

function Trouble({ f }: { f: Flow }) {
  return (
    <div className="s-trouble" role="alert">
      <p>{f.error}</p>
      <div className="s-row"><button type="button" className="btn" onClick={() => retry()}>{f.way}</button><button type="button" className="s-quiet" onClick={() => (f.sealed ? again() : startFresh())}>Start again</button></div>
    </div>
  )
}

/** One line on what to do next, and a dragonfly that hovers over it. */
function Guide({ f }: { f: Flow }) {
  const [on, setOn] = useState(() => localStorage.getItem('stillwater.guide') !== 'off')
  const [line, target] = guide(f)
  const turn = (to: boolean) => { setOn(to); localStorage.setItem('stillwater.guide', to ? 'on' : 'off') }
  if (!on) return <div className="s-guide" data-closed><button type="button" className="s-quiet" onClick={() => turn(true)}>Guide me</button></div>
  return (
    <div className="s-guide">
      <Pointer target={f.busy && f.busy !== 'talking' ? undefined : target} />
      <p key={line} role="status">{line}</p>
      <button type="button" className="s-x" aria-label="Close the guide" onClick={() => turn(false)}><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M1 1 L11 11 M11 1 L1 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
    </div>
  )
}
/** Flies to the element and stays over its corner, also while things move. Rests by the line otherwise. */
function Pointer({ target }: { target?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    let timer = 0, was = ''
    const place = () => {
      const me = ref.current
      if (!me) return
      const home = me.parentElement!.getBoundingClientRect()
      const to = target && [...document.querySelectorAll<HTMLElement>(`.shop [data-guide="${target}"]`)].map((e) => e.getBoundingClientRect()).find((r) => r.width > 0 && r.height > 0)
      const next = to ? `translate(${Math.round(to.right - home.left - 40)}px, ${Math.round(to.top - home.top - 32)}px)` : 'translate(-6px, -4px)'
      if (next !== was) { was = next; me.style.transform = next }
    }
    place()
    timer = window.setInterval(place, 260) // the target may still be on its way
    addEventListener('resize', place)
    return () => { clearInterval(timer); removeEventListener('resize', place) }
  }, [target])
  return <span ref={ref} className="s-fly" data-at={target ? 'target' : 'home'}><Dragonfly /></span>
}

/** Drag a fish to another depth. A tap moves it one depth up, and from the top back to the bottom. */
function useDrag(f: Flow, z: Size): [Grab | undefined, (e: PointerEvent<HTMLElement>, id: FishId) => void] {
  const [grab, setGrab] = useState<Grab>()
  const now = useRef({ f, z })
  now.current = { f, z }
  return [grab, (e, id) => {
    if (f.busy || id === 9 || grab) return
    const me = e.currentTarget, from = e.clientY
    const levels = (typeof id === 'number' ? ['never', 'prove', 'share'] : ['never', 'share']) as ('never' | 'prove' | 'share')[]
    const put = (to: 'never' | 'prove' | 'share') => { if (typeof id === 'number') setSwitch(id, to); else if (to !== 'prove') setWord(id, to) }
    me.setPointerCapture(e.pointerId)
    let dy = 0
    const move = (m: globalThis.PointerEvent) => { dy = m.clientY - from; setGrab({ id, dy }) }
    const end = () => {
      me.removeEventListener('pointermove', move); me.removeEventListener('pointerup', end); me.removeEventListener('pointercancel', end)
      const { f, z } = now.current, d = depths(z), was = depthOf(f, id)
      if (Math.abs(dy) < 6) put(levels[(levels.indexOf(was) + 1) % levels.length])
      else { const y = d[was] + dy; put(levels.reduce((best, l) => (Math.abs(d[l] - y) < Math.abs(d[best] - y) ? l : best))) }
      setGrab(undefined)
    }
    setGrab({ id, dy: 0 })
    me.addEventListener('pointermove', move); me.addEventListener('pointerup', end); me.addEventListener('pointercancel', end)
  }]
}
