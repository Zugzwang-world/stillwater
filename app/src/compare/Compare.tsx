// The comparison, as one piece: the moment, the count, why, and what still works on ours.
import './compare.css'
import { Count } from './Count.tsx'
import { Moment } from './Moment.tsx'
import { Silly } from './Silly.tsx'
import { Proven } from './Proven.tsx'
import { Why } from './Why.tsx'

export function Compare() {
  return <div className="compare"><Moment /><Count /><Why /><Proven /><Silly /></div>
}
