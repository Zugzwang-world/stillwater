// Where everything stands on the stage, in pixels, for each step. One place for all of it, so the
// fish, their tags and their switches always line up, on a phone and on a wide screen.
import { useEffect, useRef, useState, type RefObject } from 'react'
import { BIRTHDAY, CHEST, PIN, SHOULDERS, SLEEVE, WAIST } from '../facts.ts'
import type { FactName } from '../look/Fish.tsx'
import type { Shop } from '../shops.ts'
import type { Word } from '../vaultStore.ts'
import { givenIn, type Flow, type StepId } from './flow.ts'

export type FishId = number | Word
export const fishName: Record<string, FactName> = { [CHEST]: 'chest', [WAIST]: 'waist', [SHOULDERS]: 'shoulders', [SLEEVE]: 'sleeve', [BIRTHDAY]: 'birthday', [PIN]: 'PIN', name: 'name', address: 'address' }
export const shortName: Record<string, string> = { [CHEST]: 'Chest', [WAIST]: 'Waist', [SHOULDERS]: 'Shoulders', [SLEEVE]: 'Sleeve', [BIRTHDAY]: 'Birthday', [PIN]: 'PIN', name: 'Name', address: 'Address' }
export const school: FishId[] = [CHEST, WAIST, SHOULDERS, SLEEVE, BIRTHDAY, PIN, 'name', 'address']
/** The fish she can move for this shop, then the ones it never asks about. */
export const movable = (shop: Shop): FishId[] => [...shop.asks, ...(shop.delivers ? ['name', 'address'] as Word[] : [])]
/** Where she keeps a fact. After the purchase: where she kept it for this order. */
export const depthOf = (f: Flow, id: FishId): 'never' | 'prove' | 'share' => {
  const rules = f.step === 'facts' || f.step === 'rules' || f.step === 'buy' ? f.rules : givenIn(f)
  return (typeof id === 'number' ? rules.switches[id] : rules.words[id]) ?? 'never'
}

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
/** Where the scene stands. When the money has moved at the parcel, a phone shows the two houses again. */
type Stage = StepId | 'paid'
export const stage = (f: Flow): Stage => (f.step === 'parcel' && f.order?.order.state === 4 ? 'paid' : f.step)
type Table = Record<Stage, { line: number } & Spots>
const parcel = { line: .64, contract: [.195, .84], agent: [.065, .8], shop: [.85, .86] } as { line: number } & Spots
/** A window 900 px high, and under it a laptop with little room, 700. */
const wide: Table = {
  facts: { line: .3, shop: [.84, .5] },
  rules: { line: .46, shop: [.82, .98] },
  buy: { line: .62, agent: [.19, 1.14], shop: [.77, 1.04] },
  proof: { line: .6, agent: [.15, .92], contract: [.5, 1.32], shop: [.85, .86] },
  parcel, paid: parcel,
  court: { line: .66, contract: [.2, .84], agent: [.065, .84], court: [.5, 1.42], shop: [.86, .72] },
  end: { line: .54, agent: [.13, .98], shop: [.84, .74], court: [.62, .95], contract: [.37, .84] },
}
const parcelLow = { line: .64, contract: [.195, .84], agent: [.065, .8], shop: [.85, .86] } as { line: number } & Spots
const wideLow: Table = {
  facts: { line: .3, shop: [.84, .4] },
  rules: { line: .46, shop: [.82, .84] },
  buy: { line: .62, agent: [.18, 1.1], shop: [.78, 1] },
  proof: { line: .52, agent: [.15, .86], contract: [.5, 1], shop: [.85, .76] },
  parcel: parcelLow, paid: parcelLow,
  court: { line: .62, contract: [.181, .84], agent: [.065, .84], court: [.5, 1.34], shop: [.86, .72] },
  end: { line: .5, agent: [.13, .82], shop: [.84, .64], court: [.62, .8], contract: [.37, .74] },
}
/** A phone with nothing around the page, 844 px high, and a phone with its browser bars, 640. */
const phone: Table = {
  facts: { line: .215, shop: [.82, .3] },
  rules: { line: .475 },
  buy: { line: .56, agent: [.17, .66], shop: [.68, .62] },
  proof: { line: .5, contract: [.5, .98] },
  parcel: { line: .54 }, paid: { line: .54, contract: [.13, .32], agent: [.33, .46], shop: [.9, .24] },
  court: { line: .56, contract: [.13, .32], agent: [.325, .48], court: [.61, .64], shop: [.9, .22] },
  end: { line: .47, agent: [.13, .46], shop: [.375, .25], court: [.63, .34], contract: [.87, .3] },
}
const short: Table = {
  facts: { line: .27, shop: [.82, .3] },
  rules: { line: .457 },
  buy: { line: .56, agent: [.17, .56], shop: [.68, .5] },
  proof: { line: .53, contract: [.5, .66] },
  parcel: { line: .55 }, paid: { line: .55, contract: [.13, .3], agent: [.33, .42], shop: [.9, .24] },
  court: { line: .57, contract: [.13, .3], agent: [.325, .42], court: [.61, .6], shop: [.9, .22] },
  end: { line: .5, agent: [.13, .4], shop: [.375, .24], court: [.63, .32], contract: [.87, .28] },
}
export const isPhone = (z: Size) => z.w < 900
/** A length between the low and the high screen, on a phone or on a laptop. */
export const tall = (z: Size, low: number, high: number) => Math.round(between(z, low, high))
export const side = (z: Size) => Math.min(80, Math.max(20, z.w * .05))
const between = (z: Size, a: number, b: number) => a + (b - a) * Math.min(1, Math.max(0, isPhone(z) ? (z.h - 640) / 204 : (z.h - 720) / 160))
const tables = (z: Size) => (isPhone(z) ? [short, phone] : [wideLow, wide])
export const lineY = (z: Size, step: Stage) => { const [low, high] = tables(z); return Math.round(z.h * between(z, low[step].line, high[step].line)) }
export function spot(z: Size, step: Stage, who: Actor): Spot {
  const [low, high] = tables(z)
  const at = high[step][who], small = low[step][who]
  // An actor that is not in this scene waits just outside, where it will come from.
  const [x, s] = at ?? (who === 'agent' ? [-.12, .8] : who === 'shop' ? [1.2, .8] : who === 'contract' ? [.5, .8] : [.5, .8])
  return { x: (small ? between(z, small[0], x) : x) * z.w, s: (small ? between(z, small[1], s) : s) * (isPhone(z) ? 1 : Math.min(1.12, Math.max(.72, z.h / 900))), on: Boolean(at) }
}

/** How far her agent goes along the water towards the shop while the two talk. */
export const reach = (z: Size) => (isPhone(z) ? 48 : 120)
/** Where proven facts touch the surface, one after the other, and where their rings join. */
export const touchAt = (z: Size, i: number, n: number) => z.w * (isPhone(z) ? .32 + (i - (n - 1) / 2) * .15 : .375 + (i - (n - 1) / 2) * .062)

export interface Place { x: number; y: number; size: number; flip?: boolean; dim?: boolean; off?: boolean; after?: number }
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
  return { share: line - (p ? tall(z, 28, 44) : 64), prove: line + (p ? tall(z, 40, 58) : 54), never: floor(z) - (p ? tall(z, 96, 112) : 62) }
}
export function column(z: Size, shop: Shop, id: FishId): { x: number; w: number } {
  const ids = [...movable(shop), PIN]
  const p = isPhone(z)
  const from = p ? 12 : side(z) + 200, to = p ? z.w - 12 : z.w * .645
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
    if (!at) return { x: z.w * (.68 + .08 * (i % 4)), y: low - (p ? -10 : 6) + (i % 2) * 22, size: p ? 34 : 64, dim: true, off: p || z.h < 1000, flip: i % 2 === 1 }
    const c = column(z, f.shop, id)
    return { x: c.x, y: depths(z)[depthOf(f, id)], size: Math.min(c.w - 6, p ? 46 : 118) }
  }
  const asked = f.shop.asks.indexOf(id as number)
  const proven = asked >= 0 && depthOf(f, id) !== 'never' // what she shares is proven as well
  if (f.step === 'proof' && proven && f.phase !== 'held') {
    // The proven ones rise one by one and touch the surface from below, on the way to the contract.
    const size = p ? 56 : Math.min(96, z.w * .062)
    return { x: touchAt(z, asked, f.shop.asks.length), y: line + size * .27 + 8, size, after: f.phase === 'rising' ? asked : 0 }
  }
  if (f.step === 'end') {
    if (depthOf(f, id) === 'share') { // she shared this one, so it is with the shop
      const shop = spot(z, 'end', 'shop')
      const there = (['name', 'address', ...f.shop.asks] as FishId[]).filter((x) => depthOf(f, x) === 'share').indexOf(id)
      const k = depthOf(f, 'name') === 'share' ? there : there + 1, left = k % 2 === 0
      return { x: shop.x + (left ? -1 : 1) * (p ? 34 : 210 * shop.s), y: line - (p ? 14 : 34) - (k >> 1) * (p ? 21 : 44), size: p ? 34 : 70, flip: !left }
    }
    const home = school.filter((x) => depthOf(f, x) !== 'share'), n = home.length, k = home.indexOf(id)
    const span = Math.min(z.w - 2 * side(z), n * (p ? 47 : 132))
    return { x: z.w / 2 + ((k + .5) / n - .5) * span, y: low - (p ? 28 : 40) + [6, -14, 10, -6, 12, -10, 4, -12][i] * (p ? .8 : 1.6), size: p ? 44 : 104, flip: k % 3 === 1 }
  }
  // Everywhere else they rest near the bottom, out of the way.
  const x = i % 2 ? .97 - .06 * (i >> 1) : .035 + .06 * (i >> 1)
  return { x: z.w * x, y: low - (p ? 4 : 16) - [0, 34, 12, 44, 26, 6, 40, 18][i] * (p ? .6 : 1), size: p ? 34 : 64, dim: true, flip: i % 2 === 0, off: p && (z.h < 760 || f.step === 'buy' || f.step === 'parcel' || f.step === 'court') }
}

export interface CoinPlace { x: number; y: number; size: number; half?: boolean; on: boolean }
/** The money: hers, in the contract, with the shop, or shared after a refusal. */
export function coinsAt(z: Size, f: Flow): [CoinPlace, CoinPlace] {
  const line = lineY(z, f.step), p = isPhone(z)
  const c = spot(z, stage(f), 'contract'), s = spot(z, stage(f), 'shop')
  // Hers lands above the hand that she holds out.
  const a = spot(z, stage(f), 'agent'), k = a.s * 200 / 172, big = p ? 46 : Math.min(72, z.h * .08)
  const hers = { x: a.x + (p ? 4 : 34 * k + big * .28), y: line - (p ? 188 : 130) * k - big * .5, size: big }
  const inside = { x: c.x, y: line - 79 * c.s, size: 50 * c.s }
  const sold = { x: s.x, y: line - 96 * s.s, size: p ? 46 : 72 }
  const o = f.order
  if (!o || f.step === 'end') return [{ ...(f.step === 'end' ? inside : hers), on: false }, { ...inside, on: false }]
  if (f.step === 'proof' || f.step === 'parcel' || f.step === 'court') {
    if (o.order.state !== 4 || !o.ending || f.paying === 'ready') return [{ ...inside, on: f.phase === 'held' && c.on }, { ...inside, on: false }]
    const { toBuyer, toShop } = o.ending
    if (toBuyer && toShop) return [{ ...hers, half: true, on: true }, { ...sold, half: true, on: true }]
    return [{ ...(toBuyer ? hers : sold), on: true }, { ...inside, on: false }]
  }
  return [{ ...inside, on: false }, { ...inside, on: false }]
}
