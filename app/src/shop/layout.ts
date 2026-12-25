// Where everything stands on the stage, in pixels, for each step. One place for all of it, so the
// fish, their tags and their switches always line up, on a phone and on a wide screen.
import { useEffect, useRef, useState, type RefObject } from 'react'
import { BIRTHDAY, CHEST, PIN, SHOULDERS, SLEEVE, WAIST } from '../facts.ts'
import type { FactName } from '../look/Fish.tsx'
import type { Shop } from '../shops.ts'
import type { Word } from '../vaultStore.ts'
import type { Flow, StepId } from './flow.ts'

export type FishId = number | Word
export const fishName: Record<string, FactName> = { [CHEST]: 'chest', [WAIST]: 'waist', [SHOULDERS]: 'shoulders', [SLEEVE]: 'sleeve', [BIRTHDAY]: 'birthday', [PIN]: 'PIN', name: 'name', address: 'address' }
export const shortName: Record<string, string> = { [CHEST]: 'Chest', [WAIST]: 'Waist', [SHOULDERS]: 'Shoulders', [SLEEVE]: 'Sleeve', [BIRTHDAY]: 'Birthday', [PIN]: 'PIN', name: 'Name', address: 'Address' }
export const school: FishId[] = [CHEST, WAIST, SHOULDERS, SLEEVE, BIRTHDAY, PIN, 'name', 'address']
/** The fish she can move for this shop, then the ones it never asks about. */
export const movable = (shop: Shop): FishId[] => [...shop.asks, ...(shop.delivers ? ['name', 'address'] as Word[] : [])]
export const depthOf = (f: Flow, id: FishId): 'never' | 'prove' | 'share' =>
  (typeof id === 'number' ? f.rules.switches[id] : f.rules.words[id]) ?? 'never'

export interface Size { w: number; h: number }
export function useSize<T extends HTMLElement>(): [RefObject<T | null>, Size] {
  const ref = useRef<T>(null)
  const [size, setSize] = useState<Size>(() => ({ w: innerWidth, h: Math.max(innerHeight, 660) }))
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }))
    if (ref.current) watch.observe(ref.current)
    return () => watch.disconnect()
  }, [])
  return [ref, size]
}

export type Actor = 'shop' | 'agent' | 'contract' | 'court'
export interface Spot { x: number; s: number; on: boolean }
type Spots = Partial<Record<Actor, [x: number, s: number]>>
const wide: Record<StepId, { line: number } & Spots> = {
  facts: { line: .3, shop: [.84, .5] },
  rules: { line: .46, shop: [.82, .98] },
  buy: { line: .62, agent: [.25, 1.1], shop: [.76, 1.15] },
  proof: { line: .6, agent: [.14, .86], contract: [.5, 1.3], shop: [.85, .86] },
  parcel: { line: .64, contract: [.12, .95], shop: [.85, .86] },
  court: { line: .66, contract: [.14, .95], court: [.5, 1.2], shop: [.86, .72] },
  end: { line: .54, agent: [.14, .95], shop: [.38, .78], court: [.64, .78], contract: [.87, .92] },
}
const phone: Record<StepId, { line: number } & Spots> = {
  facts: { line: .215, shop: [.82, .3] },
  rules: { line: .43 },
  buy: { line: .56, agent: [.17, .66], shop: [.68, .62] },
  proof: { line: .5, agent: [.13, .44], contract: [.5, .92], shop: [.86, .3] },
  parcel: { line: .56, contract: [.13, .42], shop: [.83, .32] },
  court: { line: .53, contract: [.12, .42], court: [.52, .72], shop: [.9, .22] },
  end: { line: .47, agent: [.13, .44], shop: [.385, .28], court: [.64, .3], contract: [.88, .44] },
}
export const isPhone = (z: Size) => z.w < 760
export const side = (z: Size) => Math.min(80, Math.max(20, z.w * .05))
export const lineY = (z: Size, step: StepId) => Math.round(z.h * (isPhone(z) ? phone : wide)[step].line)
export function spot(z: Size, step: StepId, who: Actor): Spot {
  const table = isPhone(z) ? phone : wide
  const at = table[step][who]
  // An actor that is not in this scene waits just outside, where it will come from.
  const [x, s] = at ?? (who === 'agent' ? [-.12, .8] : who === 'shop' ? [1.2, .8] : who === 'contract' ? [.5, .8] : [.5, .8])
  return { x: x * z.w, s: s * (isPhone(z) ? 1 : Math.min(1.12, Math.max(.72, z.h / 900))), on: Boolean(at) }
}

export interface Place { x: number; y: number; size: number; flip?: boolean; dim?: boolean; off?: boolean }
/** The part of the water that is free for the scene: above the dock with the guide and the buttons. */
export const floor = (z: Size) => z.h - (isPhone(z) ? 142 : 116)

/** Step 1: a loose shoal, two rows on a wide screen and four on a phone. */
export function factCell(z: Size, i: number): Place & { cell: number } {
  const p = isPhone(z)
  const cols = p ? 2 : 4, rows = p ? 4 : 2
  const top = lineY(z, 'facts') + (p ? 26 : 34), room = floor(z) - top
  const cell = Math.min(p ? 200 : 300, (z.w - 2 * side(z)) / cols)
  const left = (z.w - cell * cols) / 2
  const col = i % cols, row = Math.floor(i / cols)
  const drift = p ? 0 : [0, 22, -8, 18, 14, -10, 20, 0][i]
  const size = p ? Math.min(92, room / rows * .72) : Math.min(180, room / rows * .72)
  return { x: left + cell * (col + .5), y: top + (room / rows) * (row + .36) + drift, size, cell, flip: row % 2 === 1 }
}

/** Step 2: one column for each fact, three depths. */
export function depths(z: Size) {
  const line = lineY(z, 'rules'), p = isPhone(z)
  return { share: line - (p ? 44 : 64), prove: line + (p ? 42 : 54), never: floor(z) - (p ? 104 : 62) }
}
export function column(z: Size, shop: Shop, id: FishId): { x: number; w: number } {
  const ids = [...movable(shop), PIN]
  const p = isPhone(z)
  const from = p ? 12 : side(z) + 92, to = p ? z.w - 12 : z.w * .63
  const w = Math.min(p ? 96 : 150, (to - from) / ids.length)
  const i = ids.indexOf(id)
  return { x: from + ((to - from) - w * ids.length) * (p ? .5 : 0) + w * (i + .5), w }
}

/** Where a fish is in each step. */
export function fishAt(z: Size, f: Flow, id: FishId): Place {
  const i = school.indexOf(id), p = isPhone(z)
  if (f.step === 'facts') return factCell(z, i)
  const line = lineY(z, f.step), low = floor(z)
  if (f.step === 'rules') {
    const at = [...movable(f.shop), PIN].includes(id)
    if (!at) return { x: z.w * (.68 + .08 * (i % 4)), y: low - (p ? -10 : 6) + (i % 2) * 22, size: p ? 34 : 64, dim: true, off: p, flip: i % 2 === 1 }
    const c = column(z, f.shop, id)
    return { x: c.x, y: depths(z)[depthOf(f, id)], size: Math.min(c.w - 6, p ? 62 : 118) }
  }
  const asked = f.shop.asks.indexOf(id as number)
  const proven = asked >= 0 && depthOf(f, id) === 'prove'
  if (f.step === 'proof' && proven && f.phase !== 'held') {
    // The proven ones rise together and touch the surface from below, under the contract.
    const n = f.shop.asks.length
    return { x: z.w * .5 + (asked - (n - 1) / 2) * (p ? 44 : 74), y: line + (p ? 26 : 36) + Math.abs(asked - (n - 1) / 2) * (p ? 9 : 14), size: p ? 62 : 104 }
  }
  if (f.step === 'end') {
    const n = school.length, span = Math.min(z.w - 2 * side(z), 1060)
    return { x: z.w / 2 + ((i + .5) / n - .5) * span, y: low - (p ? 28 : 40) + [6, -14, 10, -6, 12, -10, 4, -12][i] * (p ? .8 : 1.6), size: p ? 44 : 104, flip: i % 3 === 1 }
  }
  // Everywhere else they rest near the bottom, out of the way.
  const span = z.w - 2 * side(z)
  return { x: side(z) + span * ((i * .37 + .06) % 1), y: low + (p ? 4 : 28) - (i % 3) * (p ? 10 : 22), size: p ? 34 : 64, dim: true, flip: i % 2 === 0, off: p && (f.step === 'buy' || f.step === 'parcel' || f.step === 'court') }
}

export interface CoinPlace { x: number; y: number; half?: boolean; on: boolean }
/** The money: hers, in the contract, with the shop, or shared after a refusal. */
export function coinsAt(z: Size, f: Flow): [CoinPlace, CoinPlace] {
  const line = lineY(z, f.step), p = isPhone(z)
  const c = spot(z, f.step, 'contract'), s = spot(z, f.step, 'shop')
  const hers = { x: p ? z.w * .5 : z.w * .36, y: line + (p ? 60 : 90) }
  const inside = { x: c.x, y: line - 140 * c.s }
  const sold = { x: s.x, y: line - 96 * s.s }
  const o = f.order
  if (!o || f.step === 'end') return [{ ...(f.step === 'end' ? inside : hers), on: false }, { ...inside, on: false }]
  if (f.step === 'proof' || f.step === 'parcel' || f.step === 'court') {
    if (o.order.state !== 4 || !o.ending) return [{ ...inside, on: f.phase === 'held' }, { ...inside, on: false }]
    const { toBuyer, toShop } = o.ending
    if (toBuyer && toShop) return [{ ...hers, half: true, on: true }, { ...sold, half: true, on: true }]
    return [{ ...(toBuyer ? hers : sold), on: true }, { ...inside, on: false }]
  }
  return [{ ...inside, on: false }, { ...inside, on: false }]
}
