// The shop's stilt house, the same one as on the shop page, set on the waterline: (0,0) is the middle
// of its foot, up is below zero. Its sign and its shirt come from the vendor's file.
import type { ReactNode } from 'react'
import { Shirt, Shopfront } from '../shop/art.tsx'
import { vendor } from '../vendor/vendor.ts'

const S = 0.76, FOOT = 286 // the size on this page, and where the water stands in the shop's own drawing
const set = `scale(${S}) translate(-180 ${-FOOT})`
const forSale = <g><path d="M46 0 V9" stroke="var(--ink)" strokeWidth="3" /><g transform="translate(0 2) scale(.62)"><Shirt size={150} mark={vendor.thisShirt} /></g></g>

/** Where a delivery goes in: the counter. */
export const COUNTER: [number, number] = [66, -72]
/** The rail with the shirts, for a room that hangs its own on it: from, to and height. */
export const RAIL = { from: (62 - 180) * S, to: (226 - 180) * S, y: (148 - FOOT) * S }

export const House = ({ sells = forSale, open }: { sells?: ReactNode; open?: boolean }) => (
  <g transform={set} className={open ? 'l-rail' : undefined}><Shopfront name={vendor.shop} sells={sells} /></g>
)
/** What the water shows of it: only the outline, in the soft colour of the water. */
export const HouseShade = () => (
  <g transform={set} fill="var(--on-water-soft)">
    {[44, 132, 222, 310].map((x) => <rect key={x} x={x} y="264" width="8" height="42" />)}
    <path d="M10 250 H350 V264 H10 Z M34 130 H46 V250 H34 Z M314 130 H326 V250 H314 Z M232 201 H310 V250 H232 Z M26 118 H334 V136 H26 Z" />
    <path fillRule="evenodd" d="M-10 124 L172 24 H188 L370 124 L356 128 L336 118 H24 L4 128 Z M96 78 V108 H264 V78 Z" />
    <path d="M188 30 L160 -8 C158 -14 164 -18 168 -14 L198 24 Z M172 30 L200 -8 C202 -14 196 -18 192 -14 L162 24 Z" />
  </g>
)
