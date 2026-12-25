// The diagram, used twice: small beside the walkthrough, and large with boxes that open.
import type { CSSProperties, KeyboardEvent } from 'react'
import { BOX, boxes, edges, H, lanes, type BoxId, type EdgeId } from './map.ts'
type Entry = [BoxId, (typeof boxes)[BoxId]]
export interface Busy { edge: EdgeId; back?: boolean }
/** Goes inside an svg of W by H. */
export function Diagram({ busy = [], on, bad, pick, turn, marks, tip = 'h-tip' }: { busy?: Busy[]; on?: BoxId | null; bad?: boolean; pick?: (id: BoxId) => void; turn?: number; marks?: Partial<Record<BoxId, number[]>>; tip?: string }) {
  return <>
    <defs><marker id={tip} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 8 4 0 8Z" fill="var(--on-water-soft)" /></marker></defs>
    {lanes.map((l) => <g key={l.name} className="lane"><rect x={l.x - 9} y="1" width={BOX.w + 18} height={H - 2} rx="4" /><text x={l.x + 2} y="19">{l.name}</text></g>)}
    {(Object.entries(edges) as [EdgeId, (typeof edges)[EdgeId]][]).map(([id, e]) => { const i = busy.findIndex((b) => b.edge === id), back = busy[i]?.back, w = e.label.length * 6.35 + 10; return (
      <g key={id} className="edge" data-on={i >= 0 ? '' : undefined} data-private={e.private || undefined} data-bad={(i >= 0 && bad) || undefined} style={i >= 0 ? { '--i': i } as CSSProperties : undefined}>
        <path d={e.d} markerEnd={`url(#${tip})`} />
        {i >= 0 && <><path key={turn} d={e.d} pathLength={100} className="flow" data-back={back || undefined} /><rect key={`p${turn}`} className="load" x="-5" y="-5" width="10" height="10" style={{ offsetPath: `path("${e.d}")` }} data-back={back || undefined} /></>}
        <rect x={e.at[0] - w / 2} y={e.at[1] - 8} width={w} height="16" className="plate" /><text x={e.at[0]} y={e.at[1] + 3.5}>{e.label}</text>
      </g>) })}
    {(Object.entries(boxes) as Entry[]).map(([id, b]) => <g key={id} className="box" data-on={on === id ? '' : undefined} data-bad={(on === id && bad) || undefined}
      {...(pick && { role: 'button', tabIndex: 0, 'aria-label': `${b.name}: ${b.what}`, onClick: () => pick(id), onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(id) } } })}>
      <rect x={b.x} y={b.y} width={BOX.w} height={BOX.h} rx="3" /><text x={b.x + 12} y={b.y + 21} className="name">{b.name}</text><text x={b.x + 12} y={b.y + 39}>{b.sub}</text>
      {marks?.[id]?.map((n, i) => <g key={n} className="mark" transform={`translate(${b.x + BOX.w - 16 - i * 28} ${b.y})`} style={{ '--d': `${0.5 + n * 0.22}s` } as CSSProperties}><circle r="13" /><text y="5">{n}</text></g>)}
    </g>)}
  </>
}
