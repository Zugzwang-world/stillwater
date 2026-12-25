// Who and what appears in more than one scene, put together from the drawings.
import type { FactName } from '../look/Fish.tsx'
import { vendor } from '../vendor/vendor.ts'
import { fishArt, outlineFish } from './art/fish.tsx'
import { armDown, armPhone, armReach, armsOut, armWave, dress, foot, scarf, skirt, upper } from './art/people.ts'
import { bowlBack, bowlFront, bowlTop, bowlWater, hook } from './art/things.ts'
import { mix, rgb } from './paint.ts'
import type { Kit } from './stage.ts'
import { clamp, wave } from './time.ts'
import { Piece } from './world.ts'

/** The top of the stone edge, above the water. */
export const QUAY = 26
export const display = (px: number, weight = 700) => `${weight} ${px}px 'Bai Jamjuree', 'Anuphan Variable', sans-serif`
export const plain = (px: number, weight = 500) => `${weight} ${px}px 'Anuphan Variable', sans-serif`

export interface Person extends Piece { step(phase: number, much: number): void; breathe(now: number): void; body: Piece; arm: Piece; head?: Piece; far?: Piece }
/** A standing or walking figure, 552 high before scaling, her feet at the origin, facing left. */
export function person(k: Kit, who: keyof typeof dress, arms: 'phone' | 'empty' | 'out' | 'reach', p: Partial<Piece> = {}, alive = false): Person {
  const d = dress[who](), n = (s: string) => `${who}-${s}`
  const root = new Piece({ sx: 0.74, sy: 0.74, ...p }) as Person
  const back = k.piece(n('foot-back'), () => foot(d, true), { x: -16, y: 0, ax: 0, ay: 0 })
  const front = k.piece(n('foot'), () => foot(d), { x: -58, y: 0, ax: 0, ay: 0 })
  const body = new Piece({ x: 0, y: 0 })
  const cloth = k.piece(n('scarf'), () => scarf(d), { x: 16, y: 444, ax: 0.18, ay: 1, bendKind: 1, bend: 5 })
  const sk = k.piece(n('skirt'), () => skirt(d), { x: 0, y: 332, ax: 0.52, ay: 1, bendKind: 1, bend: 1.5 })
  const up = k.piece(n('upper'), () => upper(d), { x: 0, y: 312, ax: 0.52, ay: 10 / 280 })
  const arm = arms === 'out' ? k.piece(n('arms-out'), () => armsOut(d), { x: 8, y: 430, ax: 128 / 150, ay: 1 - 16 / 110 })
    : arms === 'reach' ? k.piece(n('arm-reach'), () => armReach(d), { x: 8, y: 430, ax: 128 / 150, ay: 1 - 96 / 120 })
      : arms === 'phone' ? k.piece(n('arm-phone'), () => armPhone(d), { x: 8, y: 432, ax: 78 / 110, ay: 1 - 16 / 130 })
        : k.piece(n('arm-empty'), () => armDown(d, true), { x: 8, y: 432, ax: 38 / 70, ay: 1 - 14 / 230 })
  const top = new Piece({ x: 0, y: 0 })
  if (alive) { // the head turns on its own, and the other arm can wave
    const torso = k.piece(n('torso'), () => upper(d, { part: 'body' }), { x: 0, y: 312, ax: 0.52, ay: 10 / 280 })
    root.head = k.piece(n('head'), () => upper(d, { part: 'head' }), { x: 0, y: 464, ax: 0.52, ay: 162 / 280 })
    root.far = k.piece(n('arm-wave'), () => armWave(d), { x: 16, y: 430, ax: 38 / 70, ay: 1 - 14 / 230 })
    top.add(cloth, root.far, torso, root.head, arm)
  } else top.add(cloth, up, arm)
  body.add(sk, top); root.add(back, front, body)
  root.body = top; root.arm = arm
  root.step = (phase, much) => {
    const s = Math.sin(phase), c = Math.cos(phase)
    front.x = -58 + (c * 24) * much; front.y = Math.max(0, s) * 13 * much; front.r = Math.max(0, s) * 0.16 * much
    back.x = -16 - (c * 24) * much; back.y = Math.max(0, -s) * 13 * much; back.r = Math.max(0, -s) * 0.16 * much
    body.y = Math.abs(s) * 4 * much
    sk.bend = 1.5 + 7 * much; sk.beat = phase; cloth.bend = 5 + 16 * much; top.r = 0.03 * much
  }
  root.breathe = (now) => { cloth.beat = now * 1.3; sk.beat = now * 0.9; top.r = 0.006 * wave(now, 5.2); if (arms === 'phone' || arms === 'empty') arm.r = 0.02 * wave(now, 4.6, 0.2) }
  return root
}

/** One fact. `swim` moves its tail. The value stays readable whichever way the fish looks. */
export interface FishPiece extends Piece { swim(now: number, much?: number): void; look(dir: 1 | -1): void; body: Piece; label?: Piece; seed: number }
export function fish(k: Kit, fact: FactName, value: string | null, p: Partial<Piece> = {}, size = 132): FishPiece {
  const root = new Piece({ under: true, ...p }) as FishPiece
  const s = size / 124
  root.body = k.piece(`fish-${fact}`, () => fishArt(fact), { w: size, h: 80 * s, ax: 68 / 124, ay: 0.5, bend: 5 }, 1.1)
  root.seed = fact.length * 1.7 + size * 0.01
  root.add(root.body)
  if (value) {
    const long = value.length > 9, px = long ? 21 : 27, wide = 230
    const tex = k.words(`value-${value}`, wide, 60, (c, w, h) => {
      c.font = display(px); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'
      c.strokeStyle = mix('sky-sun', 'paper', 0.8); c.lineWidth = 9; c.fillStyle = mix('ink', 'ink', 0)
      const rows = value.length > 14 ? [value.slice(0, value.lastIndexOf(' ', 15)), value.slice(value.lastIndexOf(' ', 15) + 1)] : [value]
      rows.forEach((r, i) => { const y = h / 2 + (i - (rows.length - 1) / 2) * px * 0.98; c.strokeText(r, w / 2, y); c.fillText(r, w / 2, y) })
    }, 1.2)
    root.label = new Piece({ tex, x: 0, y: 0, ax: 0.5, ay: 0.5, w: wide * s * 0.9, h: 60 * s * 0.9 })
    root.add(root.label)
  }
  root.swim = (now, much = 1) => { root.body.bend = 5.5 * much * s; root.body.beat = now * 3.1 + root.seed }
  root.look = (dir) => { root.body.sx = Math.abs(root.body.sx) * dir; if (dir < 0) root.body.ax = 1 - 68 / 124; else root.body.ax = 68 / 124 }
  return root
}
export const hint = (k: Kit, p: Partial<Piece> = {}, size = 132) => k.piece('fish-outline', () => outlineFish(), { w: size, h: size * 80 / 124, ax: 68 / 124, ay: 0.5, ...p })

/** A hook that hangs from above. Its origin is the bend of the hook. */
export const hookPiece = (k: Kit, p: Partial<Piece> = {}) => k.piece('hook', () => hook(), { ax: 0.5, ay: 18.6 / 1400, ...p })

export interface Bowl extends Piece { level(v: number): void; inside: Piece }
/** The glass bowl. `level` 1 is full, 0 is empty. */
export function bowl(k: Kit, p: Partial<Piece> = {}): Bowl {
  const root = new Piece(p) as Bowl
  const water = k.piece('bowl-water', () => bowlWater(), { a: 0.96 }), top = k.piece('bowl-top', () => bowlTop())
  root.inside = new Piece()
  root.add(k.piece('bowl-back', () => bowlBack()), water, root.inside, top, k.piece('bowl-front', () => bowlFront()))
  root.level = (v) => {
    const l = clamp(v), y = 12 + l * 106 // height of the surface over the foot of the bowl
    water.top = 1 - y / 160; top.y = y - 10; top.a = l > 0.01 ? 1 : 0
    const mid = (y - 70) / 84; top.sx = Math.sqrt(Math.max(0.05, 1 - mid * mid)) * 0.99
  }
  root.level(1)
  return root
}
export const hue = rgb

/** The name over the door of the clothing shop. `x` is the middle of the front, `size` the size of the house. The name comes from the vendor's file. */
export function nameSign(k: Kit, dark: boolean, p: Partial<Piece>, size: number): Piece {
  const name = vendor.shop, wide = Math.min(k.tall ? 212 : 300, 34 + name.length * 13.4) // a long name gets smaller letters, not a longer sign
  const tex = k.words(`sign-${dark}-${name}-${Math.round(wide)}`, wide, 34, (c, w, h) => {
    const e = dark ? 0 : 3 // by day the wall is white too, so the plate gets a frame
    c.fillStyle = mix('water', 'water-2', 0.35); c.fillRect(0, 0, w, h); c.fillStyle = mix('paper', 'mist', 0.12); c.fillRect(e, e, w - 2 * e, h - 2 * e); c.fillStyle = mix('ink', 'water', 0.06)
    let px = 23; do c.font = display(px); while (c.measureText(name).width > w - 24 && --px > 10)
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, w / 2, h / 2 + 1.5)
  }, 1.6 * size)
  return new Piece({ tex, ay: 0.5, y: QUAY - 2 + 176 * size, sx: size, sy: size, ...p })
}
