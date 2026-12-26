// The evening after the case. Every ruling rises as a lantern, and the lanterns light the way for the next shop and the next customer.
// Case 1158 is the only one that is real. The model that reads the rulings is not built, and the picture says so.
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { KlerosMark } from '../look/marks.tsx'
import { chedi, mountain, palm, quay, rainTree } from '../story/art/city.ts'
import { keeper } from '../story/art/people.ts'
import { bank, cafe, club, day, linenShop, night, rental, type Front } from '../story/art/shops.ts'
import { chartBoard, lantern, parcel, raft, ownShirt } from '../story/art/things.ts'
import { figure } from '../story/Flat.tsx'
import { mix, path, rect, tone, type Art } from '../story/paint.ts'
import ruling from './ruling.json'
import './rulings.css'

export type Evening = 'light' | 'model' | 'aim'
type Spot = [x: number, y: number, size: number]
/** Puts a drawing on its foot. `x` is its middle, `y` counts down from the water's edge. */
const put = (a: Art, x: number, y: number, s = 1, flip = false) => { const [bx, by, bw, bh] = a.box.split(' ').map(Number); return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s}) translate(${-a.w / 2} ${-a.h}) scale(${a.w / bw} ${a.h / bh}) translate(${-bx} ${-by})">${a.svg}</g>` }

/** Two pictures: a wide one, and one for a phone that stands upright. The first lantern is case 1158, the next ones rise from the shops with a dispute. */
const plans = {
  wide: { high: 640, wide: 1200, foot: 178, bank: 66, gap: 172, shop: 0.46, shops: [-520, -262, 0, 262, 520], from: 1, wrong: [0, 3, 4], person: 0.44, at: 398, first: [0, -300, 1.5] as Spot,
    others: [[-172, -330, 0.86], [168, -338, 0.8], [-96, -232, 0.62], [104, -240, 0.66], [-300, -286, 0.7], [298, -292, 0.74], [-412, -336, 0.52], [416, -342, 0.5], [-226, -372, 0.42], [236, -374, 0.44]] as Spot[], sign: -170 },
  phone: { high: 600, wide: 390, foot: 196, bank: 72, gap: 14, shop: 0.29, shops: [-128, 0, 128], from: 1, wrong: [0, 2], person: 0.31, at: 142, first: [0, -262, 1.12] as Spot,
    others: [[-84, -290, 0.6], [86, -296, 0.56], [-62, -206, 0.44], [66, -212, 0.46], [-146, -246, 0.48], [148, -252, 0.5], [-134, -330, 0.36], [140, -336, 0.36]] as Spot[], sign: -158 },
}
/** Which lanterns are joined. 0 is case 1158. */
const threads = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [2, 6], [3, 4], [5, 3], [6, 4], [5, 7], [6, 8], [1, 9], [2, 10], [7, 9], [8, 10]]
const nextCustomer = () => figure('next', 'phone')

export function Rulings({ on }: { on?: Evening }) {
  const box = useRef<HTMLDivElement>(null), [size, set] = useState<[number, number]>([0, 0])
  useLayoutEffect(() => { const e = box.current!, fit = () => set([e.clientWidth, e.clientHeight]), watch = new ResizeObserver(fit); fit(); watch.observe(e); return () => watch.disconnect() }, [])
  const [W, H] = size, tall = W / Math.max(1, H) < 1.05, p = plans[tall ? 'phone' : 'wide'], k = Math.min(H / p.high, W / p.wide) || 1
  const w = W / k, h = H / k, top = p.foot - h, half = w / 2
  const art = useMemo(() => {
    const town = (c: Front) => { const all = tall ? [cafe(c), linenShop(c), rental(c)] : [cafe(c), linenShop(c), club(c), rental(c), bank(c)]; return all.map((a, i) => put(a, p.shops[i], -22, (p.shop * 440) / a.w)).join('') }
    const back = (a: string, b: string) => put(rainTree(a, b), -0.36 * (tall ? 390 : 1100), -20, tall ? 0.42 : 0.8) + put(palm(a, b), 0.12 * (tall ? 390 : 1100), -20, tall ? 0.5 : 0.84) + put(palm(a, b), 0.355 * (tall ? 390 : 1100), -20, tall ? 0.46 : 0.94)
    const stone = (c: string, d: string, e: string) => put(quay(3000, c, d, e), 0, 2)
    const man = { hair: mix('ink', 'water', 0.1), skin: mix('sky-sun', 'fact-2', 0.5), skinDark: mix('sky-sun', 'leak-2', 0.34), top: mix('water', 'sky-hour', 0.5), topDark: mix('water', 'water-2', 0.3) }, wood = mix('sky-hour', 'mist', 0.3)
    return {
      night: back(mix('water-2', 'deep', 0.3), mix('water-2', 'water', 0.2)) + (tall ? '' : put(chedi({ a: mix('sky-hour', 'agent-2', 0.2), b: mix('sky-hour', 'water-2', 0.4), c: mix('water-2', 'deep', 0.2) }), -392, -20, 0.62)) + town(night()) + stone(mix('water-2', 'sky-hour', 0.52), mix('water-2', 'deep', 0.15), mix('water-2', 'deep', 0.35)),
      dawn: back(mix('proof-2', 'water', 0.5), mix('proof-2', 'sky-first', 0.35)) + (tall ? '' : put(chedi(), -392, -20, 0.62)) + town(day()) + stone(mix('paper', 'mist', 0.3), mix('mist-2', 'sky-hour', 0.24), mix('mist-2', 'sky-hour', 0.5)),
      mountain: put(mountain(), 0, 0), lamp: put(lantern(), 0, 37),
      wrong: path('M0 -21 L21 0 L0 21 L-21 0 Z', tone('leak')) + path('M-8 -8 L8 8 M8 -8 L-8 8', 'none', `stroke="${tone('paper')}" stroke-width="5"`),
      // Behind the counter: the next shop, and the size chart it checks before it sells.
      shop: put(keeper(man, 0), 0, -52, 0.94, true) + rect(-92, -58, 196, 58, wood) + rect(-98, -66, 208, 10, mix(wood, 'paper', 0.4)) + put(chartBoard(), 70, -66, 0.66),
      her: put(nextCustomer(), 0, 0), raft: put(raft(), 0, 10, 0.5) + put(parcel(), 0, -13, 0.46), shirt: put(ownShirt(), 0, 0, 0.4),
    }
  }, [tall, p])
  const spots: Spot[] = [p.first, ...p.others], put2 = (html: string) => ({ __html: html }), place = (x: number, y: number): CSSProperties => ({ left: (x + half) * k, top: (y - top) * k })
  const sky = (c: string[], y: number) => c.map((b, i) => (i ? <ellipse key={i} cx="0" cy={y + 30} rx={(tall ? 520 : 1560) - i * (tall ? 60 : 200)} ry={h * (0.86 - i * 0.145)} fill={b} /> : <rect key={i} x={-half} y={top} width={w} height={h} fill={b} />))
  const bankTop = p.bank, edge = p.gap / 2, stand = Math.min(p.at, half - (tall ? 53 : 130))
  return (
    <div className="ru" ref={box} data-on={on} data-tall={tall || undefined}>
      {W > 0 && <svg viewBox={`${-half} ${top} ${w} ${h}`} width={W} height={H}>
        <g>{sky([mix('sky-night', 'water-2', 0.3), mix('water-2', 'sky-night', 0.42), mix('water-2', 'sky-hour', 0.12), mix('water-2', 'sky-hour', 0.4), mix('sky-hour', 'agent-2', 0.2)], 0)}</g>
        <g className="ru-dawn">{sky([mix('sky-night', 'water-2', 0.3), mix('sky-hour', 'agent-2', 0.34), mix(mix('agent', 'paper', 0.45), 'sky-hour', 0.28), mix('agent', 'sky-sun', 0.62), tone('sky-sun')], 0)}</g>
        <g transform={`translate(0 -14) scale(${Math.max(tall ? 0.5 : 0.82, w / 1660)} ${tall ? 0.5 : 0.82})`} dangerouslySetInnerHTML={put2(art.mountain)} />
        <rect x={-half} y="0" width={w} height={p.foot} fill={mix('water-2', 'deep', 0.35)} /><rect className="ru-dawn" x={-half} y="0" width={w} height={p.foot} fill={mix('water', 'water-2', 0.35)} />
        <g className="ru-mirror"><use href="#ru-night" /></g><g className="ru-dawn"><g className="ru-mirror"><use href="#ru-day" /></g></g>
        {/* The light of the lanterns on the water, and the light that falls on the two who come next. */}
        <g className="ru-path" fill={mix('sky-sun', 'fact', 0.2)}>{[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} cx={i % 2 ? 7 : -5} cy={14 + i * (tall ? 18 : 24)} rx={(tall ? 26 : 54) - i * 4} ry={tall ? 2.4 : 3.6} style={{ animationDelay: `${-i * 0.7}s` }} />)}</g>
        <g id="ru-night" dangerouslySetInnerHTML={put2(art.night)} /><g className="ru-dawn"><g id="ru-day" dangerouslySetInnerHTML={put2(art.dawn)} /></g>
        <g className="ru-beams" fill={mix('sky-sun', 'paper', 0.3)}>{[-1, 1].map((s) => <path key={s} d={`M${s * 8} ${p.first[1] + 40} L${s * (stand - (tall ? 44 : 120))} ${bankTop} L${s * (stand + (tall ? 48 : 120))} ${bankTop} Z`} />)}</g>
        <g className="ru-threads" stroke={mix('sky-sun', 'paper', 0.4)}>{threads.filter(([, b]) => b < spots.length).map(([a, b], i) => <path key={i} d={`M${spots[a][0]} ${spots[a][1]} L${spots[b][0]} ${spots[b][1]}`} pathLength={1} style={{ transitionDelay: `${1.2 + i * 0.07}s` }} />)}</g>
        {spots.map(([x, y, s], i) => {
          const from = i ? p.shops[p.wrong[(i - 1) % p.wrong.length]] : p.shops[p.from], roof = -22 - p.shop * 372
          return <g key={i} className="ru-lamp" data-first={!i || undefined} style={{ '--x': `${x}px`, '--y': `${y}px`, '--s': s, '--fx': `${from}px`, '--fy': `${roof}px`, transitionDelay: i ? `${(i - 1) * 0.11}s` : '.5s' } as CSSProperties}>
            <g style={{ animationDelay: `${-i * 1.3}s` }}>{[70, 50, 34].map((r, n) => <circle key={r} className="ru-glow" r={r} fill={tone('sky-sun')} opacity={[0.1, 0.13, 0.2][n]} />)}<g dangerouslySetInnerHTML={put2(art.lamp)} /></g>
          </g>
        })}
        {p.wrong.map((s, i) => <g key={s} className="ru-wrong" style={{ '--x': `${p.shops[s]}px`, '--y': `${-22 - p.shop * 372 - (tall ? 22 : 28)}px`, '--s': tall ? 0.7 : 1, transitionDelay: `${0.9 + i * 0.28}s` } as CSSProperties} dangerouslySetInnerHTML={put2(art.wrong)} />)}
        <g className="ru-raft" style={{ '--from': `${-edge - (tall ? 60 : 130)}px`, '--to': `${tall ? edge + 60 : stand - 118}px`, '--y': `${tall ? 40 : 36}px`, '--s': tall ? 0.8 : 1.05 } as CSSProperties} dangerouslySetInnerHTML={put2(art.raft)} />
        {/* The two who come next, each on their own bank. */}
        {[-1, 1].map((s) => <g key={s} className="ru-bank" style={{ '--down': `${p.foot - bankTop + 260}px`, transitionDelay: s < 0 ? '.25s' : '.5s' } as CSSProperties}>
          <rect x={s < 0 ? -half - 40 : edge} y={bankTop} width={half - edge + 40} height={p.foot - bankTop + 4} fill={mix('sky-hour', 'water-2', 0.42)} /><rect x={s < 0 ? -half - 40 : edge} y={bankTop} width={half - edge + 40} height={tall ? 4 : 5} fill={mix('sky-sun', 'fact', 0.15)} />
          <g transform={`translate(${s * stand} ${bankTop + 1}) scale(${s < 0 ? (tall ? 0.72 : 1.16) : p.person})`} dangerouslySetInnerHTML={put2(s < 0 ? art.shop : art.her)} />
        </g>)}
      </svg>}
      {W > 0 && <>
        <p className="ru-tag ru-case" style={place(p.first[0], p.first[1] + (tall ? 58 : 76))}><b><KlerosMark size={tall ? 18 : 24} own />Case {ruling.case}</b><i>our first ruling</i></p>
        <p className="ru-tag ru-model" style={place(0, p.sign)}><b>An AI model reads them all</b><i>next</i></p>
        {(['shop', 'buyer'] as const).map((who) => <div key={who} className={`ru-who ru-${who}`} style={who === 'shop' ? { left: 0, width: (half - edge) * k, height: (p.foot - bankTop) * k - 5 } : { right: 0, width: (half - edge) * k, height: (p.foot - bankTop) * k - 5 }}>
          <b>{who === 'shop' ? 'The next shop' : 'The next customer'}</b>
          <span className="ru-ask">{who === 'shop' ? 'checks its size chart before it sells.' : 'knows what to ask before she pays.'}</span><span className="ru-got">{who === 'shop' ? 'sells what it promised.' : 'gets what she chose.'}</span>
        </div>)}
      </>}
    </div>
  )
}
