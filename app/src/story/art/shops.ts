// Shops along the water. Wood and plaster fronts of the old town, each with its own trade.
import { tint } from './things.ts'
import { art, dice, dot, line, mix, path, rect, type Art } from '../paint.ts'

export interface Front { wall: string; wall2: string; wood: string; wood2: string; roof: string; roof2: string; lit: string; lit2: string; awning: string; awning2: string; ink: string; pale: string }
export const night = (): Front => ({ wall: mix('water-2', 'sky-hour', 0.42), wall2: mix('water-2', 'sky-hour', 0.2), wood: mix('water-2', 'deep', 0.3), wood2: mix('water-2', 'deep', 0.6), roof: mix('water-2', 'deep', 0.1), roof2: mix('water-2', 'deep', 0.45), lit: mix('sky-sun', 'paper', 0.22), lit2: mix('sky-sun', 'sky-hour', 0.22), awning: mix('sky-hour', 'mist', 0.55), awning2: mix('sky-hour', 'mist', 0.12), ink: mix('ink', 'deep', 0.4), pale: mix('mist', 'sky-hour', 0.2) })
export const day = (): Front => ({ wall: mix('mist', 'paper', 0.35), wall2: mix('mist-2', 'sky-hour', 0.12), wood: mix('water', 'sky-first', 0.28), wood2: mix('water', 'water-2', 0.45), roof: mix('water', 'sky-first', 0.42), roof2: mix('water', 'sky-first', 0.2), lit: mix('sky-sun', 'paper', 0.5), lit2: mix('sky-sun', 'mist-2', 0.4), awning: mix('water', 'water-2', 0.2), awning2: mix('paper', 'mist', 0.2), ink: mix('ink', 'water', 0.08), pale: mix('paper', 'mist', 0.3) })

/** Fretwork under an eave, cut like the old teak houses. */
const lace = (x: number, y: number, w: number, c: string) => { let s = ''; for (let i = 0; i < w / 14 - 0.5; i++) s += path(`M${x + i * 14} ${y} h14 l-7 13 Z`, c); return s }
const awning = (x: number, y: number, w: number, a: string, b: string, h = 34) => {
  const n = Math.round(w / 26), s = w / n, out = 14
  let r = ''
  for (let i = 0; i < n; i++) {
    const x0 = x + i * s, x1 = x0 + s, f = (v: number) => x + w / 2 + (v - x - w / 2) * (1 + (out * 2) / w)
    r += path(`M${x0} ${y} L${x1} ${y} L${f(x1)} ${y + h} C${f(x1)} ${y + h + 11} ${f(x0)} ${y + h + 11} ${f(x0)} ${y + h} Z`, i % 2 ? b : a)
  }
  return r
}
const shutter = (x: number, y: number, w: number, h: number, c: Front, lit = false) => {
  let s = path(`M${x} ${y + h} V${y + 12} C${x} ${y - 4} ${x + w} ${y - 4} ${x + w} ${y + 12} V${y + h} Z`, lit ? c.lit : c.wood)
  if (!lit) for (let k = y + 16; k < y + h - 4; k += 8) s += rect(x + 4, k, w / 2 - 6, 3, c.wood2) + rect(x + w / 2 + 2, k, w / 2 - 6, 3, c.wood2)
  else s += rect(x + w / 2 - 1.5, y, 3, h, c.wood2) + rect(x, y + h * 0.42, w, 3, c.wood2)
  return s + rect(x - 4, y + h, w + 8, 5, c.pale)
}
const pot = (x: number, y: number, c: Front, leaf = mix('proof-2', 'water', 0.35)) => `${path(`M${x - 12} ${y - 22} H${x + 12} L${x + 9} ${y} H${x - 9} Z`, c.wood2)}${path(`M${x} ${y - 22} C${x - 24} ${y - 34} ${x - 24} ${y - 56} ${x - 16} ${y - 66} C${x - 12} ${y - 50} ${x - 4} ${y - 40} ${x} ${y - 22} C${x - 2} ${y - 46} ${x - 2} ${y - 66} ${x + 4} ${y - 78} C${x + 10} ${y - 62} ${x + 6} ${y - 40} ${x} ${y - 22} C${x + 8} ${y - 42} ${x + 18} ${y - 52} ${x + 26} ${y - 54} C${x + 26} ${y - 38} ${x + 14} ${y - 28} ${x} ${y - 22} Z`, leaf)}`

/** A house front with two floors. `goods` is drawn inside the window (44..250 by 236..352), the door is at 286..398. Box 440 by 372. */
const house = (c: Front, goods: string, o: { roof?: 'hip' | 'flat' | 'gable'; lit?: number; door?: string; plants?: boolean } = {}): Art => {
  const roof = o.roof === 'flat' ? `${rect(8, 40, 424, 22, c.roof)}${rect(0, 34, 440, 10, c.roof2)}${rect(330, 6, 44, 28, c.roof2)}${line('M352 6 V-6', c.roof2, 3)}`
    : o.roof === 'gable' ? `${path('M-4 66 L220 2 L444 66 Z', c.roof)}${path('M220 2 L444 66 H220 Z', c.roof2)}${line('M232 16 L206 -12 M208 16 L234 -12', c.roof2, 7)}`
      : `${path('M44 14 H396 L444 64 H-4 Z', c.roof)}${path('M396 14 L444 64 H330 L306 14 Z', c.roof2)}${line('M44 14 H396', c.roof2, 5)}`
  return art(440, 372, `<g transform="translate(0 14)">${rect(16, 60, 408, 298, c.wall)}${rect(330, 60, 94, 298, c.wall2)}${roof}${lace(2, 64, 436, c.roof2)}
    ${[0, 1, 2, 3].map((i) => shutter(44 + i * 94, 92, 58, 78, c, o.lit === i)).join('')}
    ${rect(16, 184, 408, 8, c.wood)}${rect(44, 226, 214, 124, c.wood2)}${rect(50, 232, 202, 112, c.lit)}${rect(50, 320, 202, 24, c.lit2)}${goods}${rect(149, 232, 4, 112, c.wood2)}
    ${rect(280, 222, 124, 136, c.wood2)}${o.door ?? `${rect(288, 230, 108, 128, c.lit)}${path('M288 358 L306 330 H378 L396 358 Z', c.lit2)}${path('M288 230 L312 238 V350 L288 358 Z', c.wood)}${path('M396 230 L372 238 V350 L396 358 Z', c.wood)}`}
    ${awning(22, 192, 396, c.awning, c.awning2)}${o.plants === false ? '' : pot(268, 358, c) + pot(418, 358, c)}</g>`)
}
const hanger = (x: number, y: number, k: number, a: string, b: string, i: string) => `<g transform="translate(${x} ${y}) scale(${k})">${line('M0 -14 C0 -20 8 -20 7 -13 C6 -8 0 -8 0 -2 L-24 10 M0 -2 L24 10', i, 2.4)}${path('M-14 4 L-30 12 L-42 40 L-28 46 L-24 38 V84 H24 V38 L28 46 L42 40 L30 12 L14 4 C10 12 -10 12 -14 4 Z', a)}${path('M0 11 C6 10 12 8 14 4 L30 12 L42 40 L28 46 L24 38 V84 H4 C6 60 6 30 0 11 Z', b)}</g>`
export const linenShop = (c: Front, o: { doorless?: boolean } = {}): Art => house(c, `${line('M56 246 H248', c.wood2, 3)}${hanger(88, 262, 0.82, mix(tint(), c.wood2, 0.12), mix(tint(), c.wood2, 0.42), c.wood2)}${hanger(200, 262, 0.82, mix('sky-hour', 'mist', 0.4), mix('sky-hour', 'mist', 0.16), c.wood2)}${path('M120 344 V324 H142 V344 Z M160 344 V316 H186 V344 Z', c.wood)}${rect(160, 324, 26, 4, c.pale)}${rect(120, 331, 22, 4, c.pale)}`, { lit: 2, door: o.doorless ? rect(288, 230, 108, 128, c.lit) : undefined })
export const bakery = (c: Front): Art => { const w = mix('sky-sun', 'agent', 0.3), k = mix('sky-hour', 'agent-2', 0.3); return house(c, `${path('M70 320 V288 H130 V320 Z', w)}${path('M70 288 C70 276 130 276 130 288 C124 298 118 298 113 290 C108 299 101 299 97 290 C91 299 84 299 80 290 C76 297 72 296 70 288 Z', c.pale)}${path('M82 288 V262 H118 V288 Z', c.pale)}${path('M98 262 V250 H102 V262 Z M100 240 l4 6 l-4 5 l-4 -5 Z', k)}${rect(62, 320, 76, 5, c.wood2)}${path('M172 320 C172 296 232 296 232 320 Z', k)}${path('M180 306 C186 298 218 298 224 306', 'none', `stroke="${c.pale}" stroke-width="4"`)}${rect(164, 320, 76, 5, c.wood2)}`, { roof: 'gable', lit: 0 }) }
export const office = (c: Front): Art => { const k = mix('sky-sun', 'leak-2', 0.26); return house(c, `${path('M60 320 V286 H104 V320 Z M66 286 V262 H96 V286 Z', k)}${rect(78, 262, 6, 24, c.pale)}${rect(80, 286, 6, 34, c.pale)}${path('M112 320 V296 H140 V320 Z', mix(k, 'paper', 0.3))}${path('M170 250 H240 V312 H170 Z', c.pale)}${path('M176 300 L194 270 L206 286 L216 276 L234 304 Z', mix('water', 'sky-first', 0.4))}${path('M206 258 C198 258 194 264 196 270 C198 277 206 286 206 286 C206 286 214 277 216 270 C218 264 214 258 206 258 Z', mix('water', 'water-2', 0.3))}`, { roof: 'flat', lit: 3 }) }

/** River Club: a low modern house on the water with a round door. Box 460 by 340. */
export const club = (c: Front): Art => {
  const a = mix('water-2', 'deep', 0.3), b = mix('water-2', 'deep', 0.62), lamp = mix('sky-hour', 'mist', 0.62), rim = mix('mist', 'paper', 0.4)
  let bars = '', steps = ''
  for (let i = 0; i < 11; i++) { const h = 40 + ((i * 37) % 60); bars += rect(34 + i * 13, 214 - h, 7, h, i % 3 === 1 ? lamp : mix(lamp, 'water-2', 0.5)) }
  for (let i = 0; i < 4; i++) steps += rect(262 + i * 7, 322 - i * 7 - 7, 156 - i * 14, 7, i % 2 ? b : mix(a, 'sky-hour', 0.3))
  return art(460, 340, `${path('M0 96 L60 66 H400 L460 96 V112 H0 Z', b)}${rect(14, 108, 432, 214, a)}${rect(330, 108, 116, 214, b)}${rect(0, 104, 460, 9, rim)}${bars}${rect(28, 236, 158, 50, c.lit2)}${rect(28, 236, 158, 6, b)}
    ${path('M52 286 V262 C52 252 66 252 66 262 V286 Z M84 286 V258 C84 247 99 247 99 258 V286 Z M122 286 V264 C122 254 136 254 136 264 V286 Z', a)}${dot(59, 250, 8, a)}${dot(91.5, 244, 8.5, a)}${dot(129, 252, 8, a)}
    <circle cx="340" cy="222" r="80" fill="${rim}"/><circle cx="340" cy="222" r="71" fill="${mix(lamp, 'water', 0.5)}"/>${path('M296 322 V222 C296 192 384 192 384 222 V322 Z', c.lit)}${path('M340 200 C362 200 384 206 384 222 V322 H340 Z', c.lit2)}${steps}${rect(0, 320, 460, 20, b)}`)
}
/** A coffee bar that opens to the street. Box 440 by 340. */
export const cafe = (c: Front): Art => {
  const green = mix('proof-2', 'water', 0.45), g2 = mix('proof-2', 'water-2', 0.6), tile = mix('mist', 'paper', 0.4), t2 = mix('mist-2', 'sky-hour', 0.15)
  let tiles = ''
  for (let i = 0; i < 15; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) tiles += rect(30 + i * 25, 262 + j * 25, 25, 25, t2)
  return art(440, 340, `${rect(20, 70, 400, 270, c.wall)}${rect(330, 70, 90, 270, c.wall2)}${path('M4 74 L40 34 H400 L436 74 Z', c.roof)}${path('M400 34 L436 74 H352 L328 34 Z', c.roof2)}${lace(8, 74, 424, c.roof2)}
    ${rect(40, 118, 360, 138, c.lit)}${rect(40, 118, 360, 26, c.lit2)}${line('M40 170 H190 M40 214 H150', c.wood2, 4)}
    ${path('M54 168 V148 H70 V168 Z M80 168 V140 H92 V168 Z M104 168 V152 H126 V168 Z M138 168 V144 H152 V168 Z M56 212 V194 H78 V212 Z M90 212 V188 H100 V212 Z M112 212 V196 H136 V212 Z', green)}
    ${path('M214 256 V196 H318 V256 Z', c.pale)}${path('M208 184 H324 V200 H208 Z', c.wood)}${rect(224, 222, 84, 6, c.wood2)}${path('M236 228 h14 v10 h-14 Z M282 228 h14 v10 h-14 Z', c.wood2)}${path('M232 184 C232 172 244 172 244 184 Z M256 184 C256 170 272 170 272 184 Z M284 184 C284 172 298 172 298 184 Z', c.wood2)}
    ${rect(26, 250, 388, 12, c.wood)}${rect(30, 262, 380, 78, tile)}${tiles}${rect(330, 262, 80, 78, 'none')}${awning(34, 84, 372, green, c.pale, 30)}
    ${pot(24, 340, c)}${pot(420, 340, c, g2)}`)
}
/** Scooters for rent. Box 460 by 340. */
export const rental = (c: Front): Art => {
  const roll = dice(3), sh = mix('mist-2', 'sky-hour', 0.3)
  let slats = '', plates = ''
  for (let i = 0; i < 6; i++) slats += rect(40, 112 + i * 9, 250, 6, i % 2 ? sh : mix(sh, 'paper', 0.3))
  for (let i = 0; i < 5; i++) plates += path(`M${318 + (i % 3) * 32} ${126 + Math.floor(i / 3) * 40} c-12 0 -14 12 -13 18 h26 c1 -8 -2 -18 -13 -18 Z`, roll() > 0.5 ? c.wood : mix('sky-hour', 'mist', 0.4))
  return art(460, 340, `${rect(16, 60, 428, 280, c.wall)}${rect(300, 60, 144, 280, c.wall2)}${rect(6, 52, 448, 14, c.roof2)}${path('M16 52 L30 30 H430 L444 52 Z', c.roof)}${rect(36, 104, 258, 236, c.wood2)}${rect(42, 164, 246, 176, c.lit)}${rect(42, 306, 246, 34, c.lit2)}${slats}
    ${rect(306, 152, 128, 5, c.wood)}${rect(306, 192, 128, 5, c.wood)}${plates}${path('M312 224 H428 V340 H312 Z', c.wood)}${rect(320, 232, 100, 60, c.lit2)}${rect(308, 292, 124, 12, c.pale)}${pot(446, 340, c)}`)
}
/** A scooter facing left. Box 170 by 124. */
export const scooter = (body: string, body2: string, dark: string, pale: string): Art => art(170, 124, `
  ${dot(32, 98, 24, dark)}${dot(32, 98, 11, pale)}${dot(138, 98, 24, dark)}${dot(138, 98, 11, pale)}
  ${path('M52 26 L40 78 C36 84 26 84 18 82 C22 70 34 64 40 62 L46 28 Z', body)}${path('M44 60 L40 82 C46 96 60 98 74 98 H104 C110 84 116 76 126 74 L160 74 C162 64 156 54 146 54 L96 54 C88 66 86 78 78 82 H62 C56 80 54 72 56 62 L62 36 L52 28 Z', body)}
  ${path('M96 54 L146 54 C156 54 162 64 160 74 L126 74 C116 76 110 84 104 98 H90 C94 80 100 66 96 54 Z', body2)}${path('M84 44 C84 38 90 36 96 37 L142 40 C150 41 154 46 153 54 L90 54 C86 52 84 48 84 44 Z', dark)}
  ${line('M54 28 L44 12 L26 14', dark, 6)}${line('M44 12 L38 2', dark, 3)}${path('M32 2 C36 -3 46 -2 48 4 C44 8 36 8 32 2 Z', dark)}${path('M36 24 C30 24 27 30 28 36 C34 38 42 38 46 36 L48 26 Z', pale)}`)
/** A clinic, a bank and a pay desk, for the lake at the end. */
export const clinic = (c: Front): Art => { const k = mix('water', 'sky-first', 0.3); return house(c, `${rect(66, 262, 26, 58, k)}${rect(72, 252, 14, 12, c.wood2)}${rect(104, 276, 22, 44, mix(k, 'paper', 0.4))}${rect(108, 268, 14, 10, c.wood2)}${path('M180 252 H204 V272 H224 V296 H204 V316 H180 V296 H160 V272 H180 Z', k)}`, { roof: 'flat', lit: 1 }) }
export const bank = (c: Front): Art => {
  let columns = ''
  for (let i = 0; i < 5; i++) columns += `${rect(48 + i * 78, 132, 34, 168, i > 3 ? c.wall2 : c.wall)}${rect(70 + i * 78, 132, 12, 168, c.wall2)}${rect(42 + i * 78, 124, 46, 12, c.pale)}${rect(42 + i * 78, 296, 46, 12, c.pale)}`
  return art(440, 340, `${path('M10 116 L220 24 L430 116 Z', c.roof)}${path('M220 24 L430 116 H220 Z', c.roof2)}${dot(220, 82, 17, c.pale)}${path('M220 72 L230 82 L220 92 L210 82 Z', c.wood2)}${rect(18, 112, 404, 14, c.pale)}${rect(34, 126, 372, 180, c.wood2)}${rect(174, 176, 92, 130, c.lit)}${rect(218, 176, 4, 130, c.wood2)}${columns}${rect(20, 306, 400, 16, c.wall)}${rect(6, 322, 428, 18, c.wall2)}`)
}
export const till = (c: Front): Art => art(360, 330, `${rect(40, 118, 280, 212, c.wall)}${rect(250, 118, 70, 212, c.wall2)}${rect(66, 166, 228, 92, c.wood2)}${rect(74, 174, 212, 84, c.lit)}${rect(74, 234, 212, 24, c.lit2)}${path('M112 258 V226 H168 V258 Z', c.wood)}${rect(120, 214, 40, 14, c.wood2)}${rect(54, 256, 252, 14, c.pale)}${rect(66, 286, 228, 8, c.wood)}${awning(40, 120, 280, c.awning, c.awning2, 30)}${rect(20, 104, 320, 18, c.roof)}${rect(172, 74, 16, 32, c.roof2)}${dot(180, 44, 42, c.roof2)}${dot(178, 42, 35, c.pale)}${path('M178 20 L194 42 L178 64 L162 42 Z', c.wood)}`)
