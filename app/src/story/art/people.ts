// The woman and her agent: one body, two sets of colours. She faces left. Her feet stand on y = 552.
import { art, dot, line, mix, path, rect, type Art } from '../paint.ts'

export interface Dress { hair: string; hairLight: string; skin: string; skinDark: string; top: string; topDark: string; skirt: string; skirtDark: string; band: string; bandInk: string; stripe: string; scarf: string; scarfDark: string; flower: string; heart: string; strap: string; slices?: boolean }
const linen = () => mix('paper', 'mist', 0.12)
export const dress = {
  /** Ana, as on every page: a white top over a navy pha sin with a striped hem. */
  ana: (): Dress => ({ hair: mix('ink', 'bottom', 0.25), hairLight: mix('ink', 'sky-hour', 0.5), skin: mix('sky-sun', 'fact-2', 0.42), skinDark: mix(mix('sky-sun', 'fact-2', 0.62), 'agent-2', 0.24), top: linen(), topDark: mix('mist-2', 'sky-hour', 0.2), skirt: mix('water-2', 'water', 0.12), skirtDark: mix('water-2', 'deep', 0.5), band: mix('sky-hour', 'water', 0.1), bandInk: mix('sky-hour', 'mist', 0.62), stripe: mix('water-2', 'sky-hour', 0.42), scarf: mix('sky-hour', 'mist', 0.5), scarfDark: mix('sky-hour', 'mist', 0.2), flower: linen(), heart: mix('sky-sun', 'paper', 0.2), strap: mix('ink', 'bottom', 0.2) }),
  agent: (): Dress => ({ hair: mix('agent-2', 'deep', 0.3), hairLight: mix('agent-2', 'agent', 0.4), skin: mix('agent', 'paper', 0.5), skinDark: mix('agent', 'paper', 0.16), top: mix('agent', 'paper', 0.72), topDark: mix('agent', 'paper', 0.4), skirt: mix('agent', 'agent-2', 0.06), skirtDark: mix('agent', 'agent-2', 0.55), band: mix('agent-2', 'agent', 0.08), bandInk: mix('agent', 'paper', 0.5), stripe: mix('agent', 'agent-2', 0.4), scarf: mix('agent', 'paper', 0.3), scarfDark: mix('agent', 'agent-2', 0.3), flower: mix('paper', 'agent', 0.08), heart: mix('agent', 'paper', 0.3), strap: mix('on-water', 'agent', 0.1), slices: true }),
  /** Somebody else, who comes after Ana. */
  next: (): Dress => ({ ...dress.ana(), hair: mix('leak-2', 'ink', 0.72), hairLight: mix('leak-2', 'ink', 0.5), top: mix('fact', 'paper', 0.24), topDark: mix('fact-2', 'paper', 0.12), skirt: mix('sky-hour', 'mist', 0.42), skirtDark: mix('sky-hour', 'mist', 0.16), band: mix('paper', 'mist', 0.4), bandInk: mix('sky-hour', 'mist', 0.2), scarf: mix('paper', 'mist', 0.2), scarfDark: mix('mist-2', 'sky-hour', 0.3), flower: mix('agent', 'paper', 0.3) }),
}

const flower = (x: number, y: number, r: number, c: string, heart: string) => {
  let s = ''
  for (let i = 0; i < 5; i++) s += `<path d="M0 0 C${-r * 0.62} ${-r * 0.35} ${-r * 0.5} ${-r} ${r * 0.05} ${-r * 1.08} C${r * 0.55} ${-r * 0.95} ${r * 0.42} ${-r * 0.3} 0 0 Z" fill="${c}" transform="rotate(${i * 72})"/>`
  return `<g transform="translate(${x} ${y})">${s}${dot(0, 0, r * 0.24, heart)}</g>`
}
/** A reflection is made of slices, like the mountain in the logo. */
const sliced = (inner: string, w: number, h: number, cuts: [number, number][]) => {
  const gaps = cuts.map(([y, t]) => `<path d="M-20 ${y} C${w * 0.2} ${y - 4} ${w * 0.35} ${y + 4} ${w * 0.5} ${y} S${w * 0.8} ${y - 4} ${w + 20} ${y} L${w + 20} ${y + t} C${w * 0.8} ${y + t - 4} ${w * 0.65} ${y + t + 4} ${w * 0.5} ${y + t} S${w * 0.2} ${y + t - 4} -20 ${y + t} Z" fill="black"/>`).join('')
  return `<mask id="m" maskUnits="userSpaceOnUse" x="-20" y="-20" width="${w + 40}" height="${h + 40}"><rect x="-20" y="-20" width="${w + 40}" height="${h + 40}" fill="white"/>${gaps}</mask><g mask="url(#m)">${inner}</g>`
}

/** Head and shoulders to the waist, without the near arm. Box 200 by 250; the waist ends at y = 236. */
export const upper = (d: Dress, opts: { bow?: number; far?: string; part?: 'head' | 'body' } = {}): Art => {
  const head = `<g transform="rotate(${opts.bow ?? -17} 104 88)">
    ${path('M75 27 C69 34 67 40 67 45 C66 49 61 55 58.5 59 C58 61 62 62 63.5 63 C62.5 65 61.8 66.5 63 68 C62.5 69.5 62.6 71 64 72.5 C63 76 64 82 69 85 C76 88 86 88 93 83 L104 74 L104 30 Z', d.skin)}
    ${path('M88 86 C98 80 104 70 104 58 L108 92 L88 104 Z', d.skinDark)}
    ${path('M71 33 C73 15 92 6 108 12 C126 19 133 38 128 56 C125 67 118 74 110 79 C105 74 102 67 102 60 C96 60 91 55 90 47 C86 44 78 42 71 33 Z', d.hair)}
    ${line('M80 25 C92 16 106 18 114 28', d.hairLight, 2.4)}${line('M92 38 C102 34 112 38 118 48', d.hairLight, 2)}
    ${path('M106 14 C102 0 114 -13 129 -11 C145 -9 152 6 146 20 C141 31 126 34 116 28 C110 25 107 20 106 14 Z', d.hair)}${line('M115 6 C119 -3 131 -4 137 4', d.hairLight, 2.2)}
    ${path('M97 56 C102 54 105 59 102 64 C100 67 97 65 97 62 Z', d.skin)}${dot(100, 69, 2.4, d.heart)}
    ${flower(118, 27, 10, d.flower, d.heart)}</g>`
  const body = `${opts.far ?? ''}
    ${path('M86 78 L112 76 C112 90 116 100 124 108 L104 128 L80 112 C86 104 88 92 86 78 Z', d.skinDark)}${path('M86 80 L98 84 C99 96 97 108 92 118 L80 112 C86 104 88 92 86 80 Z', d.skin)}
    ${path('M82 108 C74 120 67 134 67 148 C67 172 76 190 78 208 C78 220 74 230 71 238 L136 240 C134 226 128 214 130 200 C137 176 141 150 134 128 C131 117 127 110 122 105 C112 116 94 118 82 108 Z', d.top)}
    ${path('M122 105 C127 110 131 117 134 128 C141 150 137 176 130 200 C128 214 134 226 136 240 L98 239 C104 214 112 196 110 172 C108 150 112 128 122 105 Z', d.topDark)}`
  const inner = `<g transform="translate(0 30)">${opts.part === 'head' ? '' : body}${opts.part === 'body' ? '' : head}</g>`
  return art(200, 280, d.slices ? sliced(inner, 200, 280, [[60, 2.5], [126, 3], [170, 3], [206, 4], [244, 4]]) : inner)
}

/** From the waist to the ankles. Box 200 by 330; it hangs from y = 8. */
export const skirt = (d: Dress): Art => {
  let pattern = ''
  for (let i = 0; i < 9; i++) pattern += `<path d="M${64 + i * 11} 282 l5.5 -9 l5.5 9 l-5.5 9 Z" fill="${d.bandInk}"/><path d="M${69.5 + i * 11} 299 l2.8 -4 l2.8 4 l-2.8 4 Z" fill="${d.bandInk}"/>`
  let stripes = ''
  for (const [y, t] of [[58, 2], [64, 1], [112, 2], [118, 1], [166, 2], [172, 1], [216, 2], [222, 1]]) stripes += rect(40, y, 130, t, d.stripe)
  const shape = 'M76 4 C70 22 67 40 67 56 C67 92 58 130 60 160 C62 200 74 250 71 306 C92 313 122 313 145 304 C146 250 138 204 140 160 C141 118 150 84 146 50 C144 32 138 16 131 2 Z'
  const inner = `<clipPath id="s"><path d="${shape}"/></clipPath><g clip-path="url(#s)">${rect(30, 0, 150, 330, d.skirt)}${stripes}
    ${path('M112 0 C104 40 116 90 106 150 C98 210 114 260 108 330 L180 330 L180 0 Z', d.skirtDark)}
    ${rect(30, 262, 150, 60, d.band)}${rect(30, 262, 150, 3, d.bandInk)}${rect(30, 305, 150, 2, d.bandInk)}${pattern}</g>`
  return art(200, 330, d.slices ? sliced(inner, 200, 330, [[24, 4], [70, 4], [124, 4], [186, 3.5], [250, 3]]) : inner)
}

/** One bare foot, pointing left. Box 60 by 44, the sole at the bottom. */
export const foot = (d: Dress, back = false): Art => art(60, 44, path('M28 0 C28 14 27 22 22 28 C15 34 6 35 2 40 C1 42 2 43.5 5 43.5 L44 43.5 C48 43 48 36 47 28 C46 18 47 8 47 0 Z', back ? d.skinDark : d.skin))

/** The near arm at her side, sandals in her hand. Box 70 by 230, the shoulder at (38, 14). */
export const armDown = (d: Dress, empty = false): Art => art(70, 230, `
  ${path('M24 30 C24 58 30 80 32 98 C29 120 26 140 24 158 C22 168 24 176 28 178 C33 179 36 174 36 166 C40 142 48 122 50 98 C51 72 51 50 48 28 Z', d.skin)}
  ${path('M40 30 C44 60 42 84 40 100 C38 124 34 146 33 176 C36 174 36 170 36 166 C40 142 48 122 50 98 C51 72 51 50 48 28 Z', d.skinDark)}
  ${empty ? '' : `${line('M30 172 C22 182 18 190 16 198', d.strap, 2)}${line('M31 174 C33 184 35 192 36 200', d.strap, 2)}
  ${path('M8 196 C14 190 21 191 23 196 C24 206 22 216 17 224 C12 226 7 222 6 214 C5 206 6 200 8 196 Z', d.strap)}${path('M29 198 C34 193 41 194 43 199 C44 209 42 218 37 226 C32 228 27 224 26 216 C26 208 27 202 29 198 Z', d.strap)}`}
  ${path('M20 14 C18 36 19 54 21 68 C31 72 44 71 53 66 C54 46 52 24 44 6 C36 2 26 4 20 14 Z', d.top)}${path('M44 6 C52 24 54 46 53 66 C49 68.5 45 69.5 40 70 C44 48 42 26 36 4 C39 4 42 4.5 44 6 Z', d.topDark)}`)

/** The far arm with an open hand, to wave with. It hangs down from its shoulder like the near one. Box 70 by 230, the shoulder at (38, 14). */
export const armWave = (d: Dress): Art => art(70, 230, `
  ${path('M24 30 C24 58 30 80 31 98 C29 120 26 138 24 156 C21 164 20 172 22 180 C26 188 36 188 40 180 C42 172 40 164 38 156 C42 138 48 120 50 98 C51 72 51 50 48 28 Z', d.skin)}
  ${line('M24 178 L19 201 M29 183 L27 209 M34 183 L36 208 M39 178 L45 199', d.skin, 6.4)}${line('M24 164 L12 178', d.skin, 6.4)}
  ${path('M20 14 C18 36 19 54 21 68 C31 72 44 71 53 66 C54 46 52 24 44 6 C36 2 26 4 20 14 Z', d.topDark)}`)

/** The near arm bent, a phone in her hand. Box 110 by 130, the shoulder at (78, 16). */
export const armPhone = (d: Dress): Art => art(110, 130, `
  ${path('M14 14 C13 11 15 9 18 9 L32 13 C35 14 36 16 35 19 L26 52 C25 55 23 56 20 55 L7 51 C4 50 3 48 4 45 Z', d.strap)}
  ${path('M62 40 C64 62 68 78 74 90 C62 86 50 74 42 58 C38 50 34 44 28 42 C22 40 16 42 17 47 C18 51 22 52 24 56 C32 78 50 100 72 110 C82 114 92 110 93 99 C94 80 93 60 90 40 Z', d.skin)}
  ${path('M80 40 C84 60 86 80 84 96 C80 104 70 102 58 94 C50 88 40 78 34 66 C42 84 56 102 72 110 C82 114 92 110 93 99 C94 80 93 60 90 40 Z', d.skinDark)}
  ${path('M60 16 C56 34 56 50 58 64 C70 70 84 69 95 64 C96 46 93 26 84 8 C76 2 66 6 60 16 Z', d.top)}${path('M84 8 C93 26 96 46 95 64 C90 67 85 68 80 68.500 C85 48 83 28 76 5 C79 5 82 6 84 8 Z', d.topDark)}`)

/** Both arms held out to carry something. Box 150 by 110, the shoulder at (128, 16), the palms near (22, 74). */
export const armsOut = (d: Dress): Art => art(150, 110, `
  ${path('M112 22 C106 44 98 56 88 64 C68 70 46 70 26 68 C16 66 8 68 8 73 C9 79 18 81 28 81 C52 84 78 84 98 78 C112 68 124 48 134 30 Z', d.skin)}
  ${path('M98 78 C112 68 124 48 134 30 L126 26 C116 48 104 62 90 70 C70 78 48 77 28 77 C20 77 12 77 8.5 75 C10 79.5 19 81 28 81 C52 84 78 84 98 78 Z', d.skinDark)}
  ${path('M112 8 C106 20 100 34 96 48 C104 56 116 58 126 54 C134 42 140 26 142 12 C134 2 120 0 112 8 Z', d.top)}${path('M130 3 C130 22 122 42 112 56 C117 57 122 56 126 54 C134 42 140 26 142 12 C139 8 135 5 130 3 Z', d.topDark)}`)

/** One arm raised to give or take. Box 150 by 120, the shoulder at (128, 96). */
export const armReach = (d: Dress): Art => art(150, 120, `
  ${path('M116 84 C104 86 92 80 80 70 C62 56 44 42 28 34 C20 30 12 27 9 31 C7 36 14 40 22 44 C38 54 54 68 70 82 C86 96 104 106 122 108 Z', d.skin)}
  ${path('M112 76 C104 78 96 76 90 72 C84 80 82 90 84 96 C96 106 112 112 128 112 C140 110 144 98 140 86 C134 76 122 72 112 76 Z', d.top)}`)

/** A light cloth from the shoulder down her back. Box 60 by 260; it hangs from the top. */
export const scarf = (d: Dress): Art => art(60, 260, `${path('M14 0 C30 26 42 70 42 120 C42 170 50 214 46 254 L18 258 C24 214 14 172 16 122 C17 74 12 34 2 10 Z', d.scarf)}${path('M14 0 C30 26 42 70 42 120 C42 170 50 214 46 254 L34 256 C38 212 30 170 31 122 C32 76 24 30 8 5 Z', d.scarfDark)}`)

/** Someone behind a counter: head, neck and shoulders. Box 150 by 150, facing left. */
export const keeper = (c: { hair: string; skin: string; skinDark: string; top: string; topDark: string }, kind = 0): Art => art(150, 150, `
  ${path('M60 62 L92 62 L94 96 L58 96 Z', c.skinDark)}
  ${path('M20 150 C20 116 38 98 58 92 C68 102 84 102 94 92 C116 98 134 116 134 150 Z', c.top)}${path('M94 92 C116 98 134 116 134 150 L96 150 C100 128 100 108 94 92 Z', c.topDark)}
  ${path('M50 34 C48 42 46 46 42 52 C42 55 46 55 47 57 C46 60 47 62 47 65 C46 72 52 78 62 78 C78 78 90 68 92 52 L90 24 L58 20 Z', c.skin)}
  ${kind === 0 ? path('M48 38 C42 14 68 4 86 10 C104 16 106 40 96 60 C92 62 88 60 88 54 C80 52 78 44 78 36 C68 38 56 36 48 38 Z', c.hair)
    : kind === 1 ? path('M48 36 C44 18 62 6 80 10 C98 14 104 34 100 54 C108 72 104 92 92 98 C86 86 88 70 86 58 C78 52 74 42 74 34 C64 34 56 32 48 36 Z', c.hair)
      : path('M46 34 C50 8 92 4 98 34 L100 40 L36 41 C38 36 42 35 46 34 Z', c.hair)}`)
