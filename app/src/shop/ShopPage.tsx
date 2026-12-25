// The working shop: one stage that changes from step to step. What happens is in flow.ts, what
// both sides see is in phones/, and this file puts the water, the two phones and the guide together.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useRoute } from '../App.tsx'
import { Dragonfly } from './art.tsx'
import { again, canOpen, enter, goTo, retry, skipProof, startFresh, STEPS, stepsOf, useFlow, type Flow, type StepId } from './flow.ts'
import { useSize } from './layout.ts'
import { Onward } from '../look/Onward.tsx'
import { Feed } from './phones/Feed.tsx'
import { Phones } from './phones/Phones.tsx'
import { Scene } from './Scene.tsx'
import { Sheets } from './Sheets.tsx'
import { Title } from './steps.tsx'
import { vendor } from '../vendor/vendor.ts'
import { useVoice } from '../voice/voice.ts'
import { useTalk } from './phones/talk.ts'
import { guide, isShirt } from './words.ts'
import './shop.css'
import './phones/phones.css'

const names = (f: Flow): Record<StepId, string> => ({ ask: 'Ask', facts: 'Vault', rules: 'Rules', buy: 'Buy', proof: 'Proof', parcel: isShirt(f) ? 'Parcel' : 'Ticket', court: 'Court', end: 'End' })

export default function ShopPage() {
  const route = useRoute()
  useEffect(() => { // every new address counts, also Back to the one that this page began with
    const [, one, two] = route
    const club = one === 'club', step = (club ? two : one) as StepId | undefined
    void enter(club ? 'club' : 'shirt', step && STEPS.includes(step) ? step : undefined)
  }, [route])
  const f = useFlow()
  const [ref, z] = useSize<HTMLDivElement>()
  return (
    <main className="shop" data-place={f.place} data-step={f.step} data-phase={f.phase || undefined} data-busy={f.busy || undefined} data-paying={f.paying || undefined} data-order={f.order && `${f.order.id}/${f.order.order.state}`}>
      <div className="s-stage" ref={ref} onClick={(e) => { if (!(e.target as Element).closest('button, a')) skipProof() }}>
        <Scene f={f} z={z} bare />
        <Rail f={f} />
        <Phones f={f} middle={<div className="p-mid"><div className="p-lead"><Title f={f} z={z} /><Guide f={f} /></div>{f.error && <Trouble f={f} />}<Feed f={f} /></div>} />
      </div>
      {f.step === 'end' && <Onward from="shop" />}
      <Sheets f={f} />
    </main>
  )
}

function Rail({ f }: { f: Flow }) {
  const steps = stepsOf(f.place), at = steps.indexOf(f.step)
  const label = names(f)
  return (
    <nav className="s-rail" aria-label="Steps" data-guide="rail">
      <ol>
        {steps.map((s, i) => (
          <li key={s} data-done={f.done.includes(s) || undefined}>
            <button type="button" aria-label={`${label[s]}, step ${i + 1} of ${steps.length}`} aria-current={s === f.step ? 'step' : undefined} disabled={!canOpen(s) || (f.busy !== '' && f.busy !== 'talking')} onClick={() => goTo(s)}><i aria-hidden="true" /><span>{label[s]}</span></button>
            {i < steps.length - 1 && <b aria-hidden="true" data-on={i < at || f.done.includes(steps[i + 1]) || undefined} />}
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
  const talk = useTalk(), voice = useVoice(), talks = f.step === 'ask' && (talk.lines.length > 0 || voice.state === 'listening')
  const [line, target] = talks ? ['Choose the red linen shirt.', ''] : guide(f)
  const turn = (to: boolean) => { setOn(to); localStorage.setItem('stillwater.guide', to ? 'on' : 'off') }
  if (talks && (talk.mode || talk.kept || talk.picked || voice.state === 'listening' || !talk.lines.some((l) => l.cards))) return null // the talk needs no hint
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
