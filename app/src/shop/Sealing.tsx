// The proof, as one moment. Her fish swim up through their gates: the two posts are the limits the shop
// asked about. In the gate the number goes dark. Each fish leaves a ring on the surface and sinks back to
// her. The rings become one, it rises, turns into the seal and lands on the contract. Transform and
// opacity only, played from one table of times. The seal lands when the contract has really accepted.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { facts } from '../facts.ts'
import { reducedMotion } from '../look/motion.ts'
import { FactFish } from './art.tsx'
import { givenIn, type Flow } from './flow.ts'
import { depthOf, fishAt, fishName, isPhone, lineY, spot, type Size } from './layout.ts'

/** Milliseconds. Fish i sets out at `first + i * each`, and the last ring is open when `risen` is over. */
export const first = 300, each = 400, up = 1100, risen = (n: number) => first + each * (n - 1) + up + 360, joined = 1250
/** How near the camera goes, and how much further down it looks. */
export const lean = (z: Size) => (isPhone(z) ? { by: 1.05, down: 12 } : { by: 1.11, down: 24 })
const EASE = 'cubic-bezier(.2,.7,.2,1)', HEAVY = 'cubic-bezier(.6,0,.9,.35)', SOFT = 'cubic-bezier(.45,0,.35,1)'

export function Sealing({ f, z }: { f: Flow; z: Size }) {
  const box = useRef<HTMLDivElement>(null)
  const live = useRef(false), playing = useRef<Animation[]>([])
  const [over, setOver] = useState(false)
  const phone = isPhone(z), line = lineY(z, 'proof'), c = spot(z, 'proof', 'contract')
  if (f.phase === 'rising' || f.phase === 'ring') live.current = true
  const on = live.current && !over

  const rules = givenIn(f), choice = f.shop.choices.find((x) => x.key === rules.choice) ?? f.shop.choices[0]
  const asks = choice.offer.asks.filter((q) => depthOf(f, q.fact) !== 'never'), n = asks.length
  const size = phone ? 52 : Math.min(92, z.w * .062), half = size / 2 + (phone ? 5 : 9)
  const step = phone ? Math.min(92, (z.w - 24) / n) : Math.min(168, z.w * .118)
  const gate = (i: number) => c.x + (i - (n - 1) / 2) * step
  const top = line + (phone ? 40 : 50), tall = phone ? 56 : 76
  const ring = phone ? 74 : 124, seal = 84 * c.s

  useLayoutEffect(() => {
    const el = box.current
    if (!on || !el || reducedMotion()) return
    const all = (name: string) => [...el.querySelectorAll<HTMLElement>(name)]
    const run = (e: Element | null | undefined, frames: Keyframe[], delay: number, duration: number, easing = EASE) => { if (e) playing.current.push(e.animate(frames, { delay, duration, easing, fill: 'both' })) }
    if (f.phase === 'rising') {
      asks.forEach((q, i) => {
        const at = first + i * each, rest = fishAt(z, { ...f, phase: 'held' }, q.fact), k = rest.size / size, turn = rest.flip ? -1 : 1
        const surface = line + size * .27 + 6, below = top + tall + size * .75, door = top + tall * .46 + size * .27 + (phone ? 24 : 32)
        const go = (x: number, y: number) => `translate(${x}px, ${y}px)`
        run(all('.s-swims')[i], [
          { transform: go(rest.x, rest.y), easing: 'cubic-bezier(.3,0,.3,1)' }, { transform: go(gate(i), below), offset: .19, easing: 'cubic-bezier(.4,0,.3,1)' },
          { transform: go(gate(i), door), offset: .29, easing: 'linear' }, { transform: go(gate(i), door - 3), offset: .375, easing: 'cubic-bezier(.6,0,.4,1)' }, { transform: go(gate(i), surface), offset: .47, easing: 'ease-out' }, { transform: go(gate(i), surface + 7), offset: .54, easing: SOFT }, { transform: go(rest.x, rest.y) }], at, 2400, 'linear')
        run(all('.s-swims > span')[i], [
          { transform: `scale(${k * turn}, ${k})`, opacity: .42 }, { transform: `scale(${(k + 1) / 2}) rotate(-8deg)`, opacity: 1, offset: .07 }, { transform: 'scale(1) rotate(-6deg)', offset: .2 }, { transform: 'scale(1.06) rotate(-14deg)', offset: .4 },
          { transform: 'scale(1)', offset: .52 }, { transform: 'scale(-.94, .94) rotate(-10deg)', offset: .62 }, { transform: `scale(${k * turn}, ${k})`, opacity: .42 }], at, 2400, 'linear')
        run(all('.s-number')[i], [{ opacity: 0 }, { opacity: 1, offset: .14 }, { opacity: 1, offset: .43 }, { opacity: 0, offset: .49 }, { opacity: 0 }], at, 2400, 'linear')
        run(all('.s-gate')[i], [{ opacity: 0, transform: `translateY(${tall * .5}px) scaleY(.2)` }, { opacity: 1, transform: 'none' }], at - 220, 460)
        for (const door of all('.s-gate')[i].querySelectorAll('.door')) run(door, [{ transform: 'none' }, { transform: 'scaleX(0)' }], at + 850, 200)
        for (const lit of all('.s-gate')[i].querySelectorAll('.lit')) run(lit, [{ opacity: 0 }, { opacity: 1 }], at + 870, 180)
        run(all('.s-ripple')[i], [{ transform: 'scale(.12)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'scale(1.12)', offset: .7 }, { transform: 'none', opacity: 1 }], at + up - 40, 560)
      })
    }
    const one = el.querySelector('.s-one'), turning = el.querySelector('.s-turn'), pose = (y: number, x: number, turned: number, s: number) => `translate(${c.x}px, ${line - y * c.s}px) perspective(900px) rotateX(${x}deg) rotateY(${turned}deg) scale(${s})`
    if (f.phase === 'ring') {
      all('.s-ripple').forEach((e, i) => run(e, [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .8 }, { transform: `translateX(${c.x - gate(i)}px) scale(${1.1})`, opacity: 0 }], 0, 430, 'cubic-bezier(.6,0,.4,1)'))
      all('.s-gate').forEach((e) => run(e, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(26px)' }], 60, 380))
      run(one, [{ opacity: 0 }, { opacity: 1 }], 330, 120)
      run(turning, [
        { transform: pose(0, 73, 0, ring / seal * .9) }, { transform: pose(0, 73, 0, ring / seal * 1.15), offset: .13, easing: 'cubic-bezier(.5,0,.4,1)' },
        { transform: pose(96, 34, 40, 1.25), offset: .5, easing: 'linear' }, { transform: pose(172, 6, 100, 1.2), offset: .74, easing: EASE }, { transform: pose(210, 0, 180, 1.2) }], 330, 920, 'linear')
      run(el.querySelector('.s-splash'), [{ transform: 'scale(.5)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: 'scale(2)', opacity: 0 }], 470, 760)
      all('.s-drop').forEach((e, i) => { const x = c.x + [-.42, .3, -.12, .44, .08, -.3, .2][i] * seal * 1.1, high = line - (54 + 20 * (i % 4)) * c.s
        run(e, [{ transform: `translate(${x}px, ${high}px) scaleY(.8)`, opacity: 0 }, { opacity: 1, offset: .18 }, { transform: `translate(${x}px, ${line - 2}px) scaleY(1.5)`, opacity: 1, offset: .94 }, { transform: `translate(${x}px, ${line}px) scaleY(.1)`, opacity: 0 }], 640 + i * 62, 430, 'cubic-bezier(.5,0,.9,.6)') })
    }
    if (f.phase === 'shut') { // it did not go through: nothing lands
      if (!f.asked) all('.s-ripple').forEach((e) => run(e, [{ opacity: .7 }, { transform: 'translateY(70px) scale(.7)', opacity: 0 }], 0, 700))
      run(one, [{ opacity: f.asked ? 1 : 0 }, { opacity: f.asked ? 1 : 0, offset: .7 }, { opacity: 0 }], 80, 760, 'linear')
      run(turning, [{ transform: pose(210, 0, 180, 1.2) }, { transform: pose(-46, 60, 230, .7) }], 0, 800, 'cubic-bezier(.5,0,.85,.6)')
    }
    if (f.phase === 'held') {
      const HIT = 300, stage = el.parentElement
      run(one, [{ opacity: 1 }, { opacity: 1, offset: .62 }, { opacity: 0 }], 0, HIT / .6, 'linear')
      run(turning, [{ transform: pose(210, 0, 180, 1.2), easing: 'ease-out' }, { transform: pose(228, 0, 180, 1.42), offset: .27, easing: HEAVY }, { transform: pose(145, 0, 180, .95), offset: .6, easing: 'ease-out' }, { transform: `${pose(145, 0, 180, 1)} scale(2.2, .5)` }], 0, HIT / .6, 'linear')
      const pavilion = stage?.querySelector('[data-who=contract] > .s-contract') // not its reflection
      run(pavilion, [{ transform: 'none' }, { transform: 'translateY(7px) scale(1.012, .972)', offset: .2, easing: 'ease-out' }, { transform: 'translateY(-2px) scale(.997, 1.006)', offset: .6 }, { transform: 'none' }], HIT, 420, 'linear')
      run(pavilion?.querySelector('.s-eave'), [{ transform: 'scaleX(.1)', opacity: 0 }, { transform: 'scaleX(.3)', opacity: 1, offset: .06 }, { transform: 'none', opacity: 1 }], HIT, 520)
      run(pavilion?.querySelector('.s-glow'), [{ transform: 'scaleX(0)' }, { transform: 'none' }], HIT + 140, 560)
      run(stage?.querySelector('.s-coin[data-on] > span'), [{ transform: 'translateY(-150%)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'none', offset: .55, easing: 'ease-out' }, { transform: 'translateY(-14%)', offset: .74, easing: 'ease-in' }, { transform: 'none', opacity: 1 }], HIT + 260, 620, HEAVY)
      all('.s-surge i').forEach((e, i) => run(e, [{ transform: 'scale(.06)', opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: .8, offset: .5 }, { transform: 'none', opacity: 0 }], HIT + i * 150, 1250, 'cubic-bezier(.15,.6,.4,1)'))
      const done = setTimeout(() => setOver(true), 2100)
      return () => clearTimeout(done)
    }
  }, [f.phase, on]) // the places of this moment stay as they were when it began
  useEffect(() => { if (f.hurry) playing.current.forEach((a) => { if (a.playState !== 'finished') a.playbackRate = 6 }) }, [f.hurry, f.phase])
  useEffect(() => () => playing.current.forEach((a) => a.cancel()), [])

  if (!on) return null
  const show = (fact: number, value: number) => facts[fact].show(value).replace(/\.0\b/, '').replace(' cm', '')
  return (
    <div ref={box} className="s-sealing" data-phase={f.phase} aria-hidden="true">
      {asks.map((q, i) => {
        const low = q.low > 1 ? show(q.fact, q.low) : '', high = q.high < (1 << 20) - 1 ? show(q.fact, q.high) : ''
        return (
          <div key={q.fact}>
            <i className="s-ripple" style={{ left: gate(i) - ring / 2, top: line - ring * .15, width: ring, height: ring * .3 }} />
            <div className="s-gate" style={{ left: gate(i) - half, top, width: half * 2, height: tall }}>
              <i /><i className="r" /><i className="lit" /><i className="lit r" /><u className="door" /><u className="door r" />
              {low ? <b>{low}</b> : null}<b className={low ? 'r' : 'only'}>{low ? high : `by ${high}`}</b>
            </div>
          </div>
        )
      })}
      {asks.map((q, i) => (
        <div key={q.fact} className="s-swims"><span style={{ left: -size / 2, top: -size * .27 }}><FactFish fact={fishName[q.fact]} size={size} empty={false} /></span>
          <Number_ text={show(q.fact, Number(f.typed[q.fact] && facts[q.fact].read(f.typed[q.fact])))} at={first + i * each + 560} keep={depthOf(f, q.fact) === 'share'} hurry={f.hurry} top={-size * .27 - (phone ? 20 : 27)} /></div>
      ))}
      <i className="s-splash" style={{ left: c.x - ring / 2, top: line - ring * .15, width: ring, height: ring * .3 }} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <i key={i} className="s-drop" />)}
      <div className="s-one"><div className="s-turn" style={{ width: seal, height: seal, margin: -seal / 2 }}>
        <i /><svg viewBox="-42 -42 84 84"><circle r="40" fill="var(--proof)" stroke="var(--ink)" strokeWidth="3" /><circle r="31" fill="none" stroke="var(--ink)" strokeWidth="2" strokeDasharray="3 4.500" /><path d="M-13 1 L-4 11 L15 -11" fill="none" stroke="var(--ink)" strokeWidth="6.500" /></svg>
      </div></div>
      <div className="s-surge" style={{ top: line }}><i /><i /></div>
    </div>
  )
}

/** Her number, until the gate. There its digits run and go dark. A number she shares stays readable. */
function Number_({ text, at, keep, hurry, top }: { text: string; at: number; keep: boolean; hurry: boolean; top: number }) {
  const [now, setNow] = useState(text), [dark, setDark] = useState(false)
  useEffect(() => {
    if (keep) return
    const end = () => { setNow(text.replace(/[\da-z]/gi, '•')); setDark(true) }
    if (hurry || reducedMotion()) return end()
    let turn = 0, each = 0
    const wait = setTimeout(() => { each = window.setInterval(() => { if (++turn > 7) { clearInterval(each); end() } else setNow(text.replace(/\d/g, () => String(Math.floor(Math.random() * 10)))) }, 42) }, at)
    return () => { clearTimeout(wait); clearInterval(each) }
  }, [hurry])
  return <b className="s-number" data-dark={dark || undefined} style={{ top }}>{now}</b>
}
