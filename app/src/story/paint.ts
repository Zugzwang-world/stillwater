// Colours for the drawings. Every one comes from look/tokens.css, straight or mixed from two of them.
type Name = 'mist' | 'mist-2' | 'paper' | 'ink' | 'soft' | 'line' | 'water' | 'water-2' | 'deep' | 'bottom' | 'on-water' | 'on-water-soft'
  | 'fact' | 'fact-2' | 'proof' | 'proof-2' | 'leak' | 'leak-2' | 'agent' | 'agent-2' | 'sky-hour' | 'sky-night' | 'sky-first' | 'sky-sun'
export type RGB = [number, number, number]

let css: CSSStyleDeclaration | undefined
const known: Record<string, string> = {}
export const tone = (name: Name): string => (known[name] ??= (css ??= getComputedStyle(document.documentElement)).getPropertyValue(`--${name}`).trim() || '#000000')

const parts = (hex: string): RGB => {
  const h = hex.replace('#', '')
  const f = h.length === 3 ? [...h].map((c) => c + c).join('') : h
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255) as RGB
}
/** A token by name, or a mixed colour that is already a hex value, as three numbers from 0 to 1. */
export const rgb = (c: Name | (string & {})): RGB => parts(c.startsWith('#') ? c : tone(c as Name))
/** `t` of the second colour in the first. */
export const mix = (a: Name | (string & {}), b: Name | (string & {}), t: number): string => {
  const [x, y] = [rgb(a), rgb(b)]
  return '#' + x.map((v, i) => Math.round((v + (y[i] - v) * t) * 255).toString(16).padStart(2, '0')).join('')
}
export const blend = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

// Small pens for writing SVG by hand.
export const rect = (x: number, y: number, w: number, h: number, fill: string, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${more}/>`
export const path = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`
export const line = (d: string, stroke: string, width = 2, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
export const dot = (x: number, y: number, r: number, fill: string, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`
export const at = (x: number, y: number, inner: string, more = '') => `<g transform="translate(${x} ${y}) ${more}">${inner}</g>`
/** The same picture every time: a small random generator with a seed. */
export const dice = (seed: number) => () => { seed = (seed * 16807 + 11) % 2147483647; return (seed & 0xfffffff) / 0x10000000 }
/** A drawing with its size in world units. One unit is a thousandth of the screen's height. */
export interface Art { svg: string; w: number; h: number; box: string }
export const art = (w: number, h: number, inner: string, box = `0 0 ${w} ${h}`): Art => ({ svg: inner, w, h, box })
