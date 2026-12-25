// Chiang Mai, drawn as flat shapes: Doi Suthep, chedis, a viharn, the old wall, new towers, and wires.
import { art, at, dice, dot, line, mix, path, rect, type Art } from '../paint.ts'

/** Doi Suthep with the lights of the temple. The outline is the one in the logo. Box 1700 by 380. */
export const mountain = (): Art => {
  const a = mix('water', 'sky-hour', 0.45), b = mix('water', 'sky-hour', 0.2), c = mix('water', 'water-2', 0.45), warm = mix('sky-sun', 'paper', 0.25)
  let road = ''
  for (const [x, y] of [[962, 214], [946, 206], [964, 198], [984, 190], [970, 181], [988, 173]]) road += dot(x, y, 1.7, warm)
  return art(1700, 380, `
    ${path('M0 380 L0 322 L150 268 L236 280 L388 206 L470 216 L610 118 L690 128 L850 14 L978 124 L1040 112 L1210 236 L1296 226 L1480 312 L1700 344 L1700 380 Z', a)}
    ${path('M850 14 L978 124 L1040 112 L1210 236 L1296 226 L1480 312 L1700 344 L1700 380 L760 380 L842 262 L806 190 L858 120 Z', b)}
    ${path('M978 124 L1040 112 L1210 236 L1296 226 L1480 312 L1700 344 L1700 380 L1010 380 L1072 292 L1026 216 Z', c)}
    ${path('M610 118 L690 128 L640 210 L672 276 L590 380 L420 380 L520 270 L496 196 Z', b)}${path('M388 206 L470 216 L420 300 L330 380 L230 380 L330 288 Z', b)}
    ${path('M989 166 L992 150 L995 166 Z', warm)}${rect(985, 166, 14, 5, warm)}${rect(1001, 163, 8, 8, warm)}${rect(976, 167, 7, 4, warm)}${road}`)
}

/** The low hills in the east, where the sun comes up. Box 1700 by 190. */
export const hills = (): Art => art(1700, 190, `
  ${path('M0 190 L0 92 L180 58 L330 84 L520 30 L700 70 L860 52 L1040 88 L1220 36 L1420 74 L1560 54 L1700 82 L1700 190 Z', mix(mix('sky-sun', 'agent', 0.36), 'sky-hour', 0.24))}
  ${path('M0 190 L0 132 L240 104 L420 128 L640 92 L880 122 L1080 104 L1300 130 L1480 106 L1700 128 L1700 190 Z', mix(mix('sky-sun', 'agent', 0.42), 'sky-hour', 0.46))}`)

type Wall = { wall: string; side: string; lit: string; dim: string; trim: string }
const windows = (x: number, y: number, cols: number, rows: number, w: number, h: number, gx: number, gy: number, c: Wall, roll: () => number, share = 0.35) => {
  let s = ''
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) s += rect(x + i * gx, y + j * gy, w, h, roll() < share ? c.lit : c.dim)
  return s
}
/** New towers behind the old town. Box 1400 by 260. One drawing for every hour: the light tints it. */
export const towers = (seed = 7, tones?: Partial<Wall>): Art => {
  const roll = dice(seed)
  const c: Wall = { wall: mix('water', 'water-2', 0.35), side: mix('water', 'water-2', 0.75), lit: mix('sky-sun', 'paper', 0.2), dim: mix('water', 'sky-hour', 0.4), trim: mix('water', 'sky-hour', 0.6), ...tones }
  let s = '', x = 0
  while (x < 1380) {
    const w = 54 + Math.floor(roll() * 8) * 11, h = 70 + Math.floor(roll() * 12) * 14, y = 260 - h, kind = Math.floor(roll() * 5)
    s += rect(x, y, w, h, c.wall) + rect(x + w * 0.72, y, w * 0.28, h, c.side)
    if (kind === 0) s += rect(x + 8, y - 12, 16, 12, c.side) + rect(x + 30, y - 7, 10, 7, c.wall) + line(`M${x + w - 12} ${y} V${y - 30}`, c.trim, 1.6)
    if (kind === 1) s += path(`M${x - 5} ${y} L${x + w / 2} ${y - 26} L${x + w + 5} ${y} Z`, c.side)
    if (kind === 2) { for (let j = 0; j < h / 17 - 1; j++) s += rect(x - 3, y + 14 + j * 17, w * 0.75, 3, c.trim) }
    if (kind === 3) s += path(`M${x} ${y} C${x + w * 0.2} ${y - 18} ${x + w * 0.8} ${y - 18} ${x + w} ${y} Z`, c.wall)
    if (kind === 4) s += rect(x + w * 0.3, y - 18, w * 0.4, 18, c.wall) + rect(x + w * 0.36, y - 30, w * 0.28, 12, c.side)
    s += windows(x + 7, y + 12, Math.floor((w * 0.7 - 8) / 11), Math.floor((h - 20) / 17), 6, 8, 11, 17, c, roll, 0.24)
    x += w + Math.floor(roll() * 5) * 9 - 6
  }
  return art(1400, 262, s)
}

/** A bell-shaped chedi, lit from below. Box 150 by 310. */
export const chedi = (t?: { a: string; b: string; c: string }): Art => {
  const a = t?.a ?? mix('sky-sun', 'sky-hour', 0.28), b = t?.b ?? mix('sky-sun', 'sky-hour', 0.52), c = t?.c ?? mix('sky-sun', 'sky-hour', 0.72)
  const half = (d: string, r: string) => path(d, a) + path(r, b)
  let rings = ''
  for (let i = 0; i < 9; i++) { const w = 13 - i * 1.15, y = 122 - i * 7.4; rings += rect(75 - w, y, w * 2, 5, a) + rect(75, y, w, 5, b) }
  return art(150, 310, `
    ${half('M8 310 V292 H142 V310 Z', 'M75 310 V292 H142 V310 Z')}${half('M17 291 V274 H133 V291 Z', 'M75 291 V274 H133 V291 Z')}${half('M27 273 V250 H123 V273 Z', 'M75 273 V250 H123 V273 Z')}
    ${half('M33 249 L38 232 H112 L117 249 Z', 'M75 249 V232 H112 L117 249 Z')}${half('M38 231 L42 218 H108 L112 231 Z', 'M75 231 V218 H108 L112 231 Z')}${half('M42 217 L46 206 H104 L108 217 Z', 'M75 217 V206 H104 L108 217 Z')}
    ${half('M45 205 C49 190 47 176 52 162 C56 150 64 143 75 142 C86 143 94 150 98 162 C103 176 101 190 105 205 Z', 'M75 142 C86 143 94 150 98 162 C103 176 101 190 105 205 H75 Z')}
    ${path('M50 186 H100 L101 192 H49 Z', c)}${half('M63 141 V130 H87 V141 Z', 'M75 141 V130 H87 V141 Z')}${rings}
    ${path('M71 60 L75 8 L79 60 Z', a)}${path('M75 8 L79 60 H75 Z', b)}${path('M66 36 H84 L80 31 H70 Z', b)}${path('M69 26 H81 L78 22 H72 Z', b)}${dot(75, 6, 3, a)}
    ${path('M66 292 L70 262 H80 L84 292 Z', c)}${path('M70 292 L73 268 H77 L80 292 Z', mix(c, 'water-2', 0.5))}`)
}

/** A Lanna viharn from the front: three roofs, one inside the other. Box 330 by 250. */
export const viharn = (): Art => {
  const roof = mix('water-2', 'sky-hour', 0.32), roofB = mix('water-2', 'sky-hour', 0.12), edge = mix('sky-sun', 'sky-hour', 0.3), wall = mix('sky-sun', 'sky-hour', 0.62), dark = mix('water-2', 'deep', 0.4), glow = mix('sky-sun', 'paper', 0.15)
  const gable = (y: number, w: number, h: number, fill: string) => `<path d="M165 ${y} C${165 + w * 0.12} ${y + h * 0.42} ${165 + w * 0.36} ${y + h * 0.8} ${165 + w / 2} ${y + h} L${165 + w / 2 - 6} ${y + h + 9} L${165 - w / 2 + 6} ${y + h + 9} L${165 - w / 2} ${y + h} C${165 - w * 0.36} ${y + h * 0.8} ${165 - w * 0.12} ${y + h * 0.42} 165 ${y} Z" fill="${fill}"/>`
  const rim = (y: number, w: number, h: number) => line(`M${165 - w / 2 - 5} ${y + h - 5} C${165 - w * 0.36} ${y + h * 0.8} ${165 - w * 0.12} ${y + h * 0.42} 165 ${y} C${165 + w * 0.12} ${y + h * 0.42} ${165 + w * 0.36} ${y + h * 0.8} ${165 + w / 2 + 5} ${y + h - 5}`, edge, 4)
  const horn = (y: number) => path(`M165 ${y + 6} C160 ${y - 4} 160 ${y - 14} 166 ${y - 26} C166 ${y - 15} 170 ${y - 8} 168 ${y + 6} Z`, edge)
  let lace = ''
  for (let r = 0; r < 4; r++) for (let i = -r; i <= r; i++) lace += `<path d="M${165 + i * 15} ${92 + r * 15} l6 7 l-6 7 l-6 -7 Z" fill="${edge}"/>`
  let naga = ''
  for (const s of [-1, 1]) naga += `<path d="M${165 + s * 34} 250 L${165 + s * 30} 214 C${165 + s * 30} 204 ${165 + s * 40} 202 ${165 + s * 42} 210 C${165 + s * 43} 214 ${165 + s * 38} 216 ${165 + s * 38} 220 L${165 + s * 44} 250 Z" fill="${edge}"/>`
  return art(330, 250, `${rect(34, 176, 262, 74, dark)}${gable(74, 316, 104, roofB)}${rim(74, 316, 104)}${gable(50, 236, 100, roof)}${rim(50, 236, 100)}
    ${rect(80, 160, 170, 90, wall)}${gable(26, 158, 122, roofB)}${path('M165 66 L222 148 H108 Z', mix(wall, 'water-2', 0.35))}${lace}${rim(26, 158, 122)}${horn(26)}${horn(50)}
    ${rect(104, 156, 122, 6, edge)}${path('M142 250 V190 C142 176 152 168 165 164 C178 168 188 176 188 190 V250 Z', glow)}${path('M165 164 C178 168 188 176 188 190 V250 H165 Z', mix('sky-sun', 'sky-hour', 0.12))}
    ${rect(90, 170, 10, 80, edge)}${rect(118, 170, 8, 80, edge)}${rect(204, 170, 8, 80, edge)}${rect(230, 170, 10, 80, edge)}${rect(52, 190, 14, 26, glow)}${rect(264, 190, 14, 26, glow)}${naga}`)
}

/** A tall yang tree. Box 170 by 330. */
export const yang = (a = mix('water-2', 'deep', 0.25), b = mix('water-2', 'water', 0.35)): Art => art(170, 330, `
  ${path('M80 330 C83 250 82 180 84 96 L92 96 C92 180 93 250 98 330 Z', a)}${path('M84 170 L58 132 L62 129 L86 160 Z', a)}${path('M91 190 L122 140 L126 143 L92 204 Z', a)}
  ${path('M18 118 C6 104 18 86 36 88 C34 64 58 50 74 60 C80 34 114 30 122 54 C144 46 164 66 154 86 C170 96 166 118 148 120 C140 132 118 130 110 120 C98 134 76 132 70 120 C58 132 30 132 18 118 Z', a)}
  ${path('M36 88 C34 64 58 50 74 60 C80 34 114 30 122 54 C104 52 98 64 98 74 C84 66 70 74 70 86 C58 80 44 82 36 88 Z', b)}${path('M154 86 C144 84 134 88 130 98 C142 98 152 106 148 120 C166 118 170 96 154 86 Z', b)}`)

/** A rain tree with a flat, wide crown. Box 300 by 200. */
export const rainTree = (a = mix('water-2', 'deep', 0.25), b = mix('water-2', 'water', 0.3)): Art => art(300, 200, `
  ${path('M140 200 C144 160 138 134 112 104 L122 98 C140 120 148 128 152 140 C158 124 170 112 190 98 L198 104 C172 130 164 160 168 200 Z', a)}
  ${path('M10 104 C0 86 20 70 42 74 C46 48 82 38 104 50 C120 26 166 22 184 44 C208 30 246 42 250 66 C276 62 300 80 290 102 C282 118 256 118 244 110 C230 124 200 122 188 112 C172 126 140 124 128 112 C112 126 82 124 70 112 C54 122 20 122 10 104 Z', a)}
  ${path('M42 74 C46 48 82 38 104 50 C120 26 166 22 184 44 C166 44 154 54 152 68 C136 58 116 64 112 78 C94 66 66 66 42 74 Z', b)}${path('M250 66 C234 64 218 72 214 86 C232 80 262 84 270 100 C284 102 292 96 290 88 C286 72 268 64 250 66 Z', b)}`)

/** A coconut palm. Box 150 by 300. */
export const palm = (a = mix('water-2', 'deep', 0.2), b = mix('water-2', 'water', 0.4)): Art => {
  const frond = (r: number, l: number, c: string) => `<path d="M0 0 C${l * 0.3} -26 ${l * 0.75} -24 ${l} 8 C${l * 0.74} -6 ${l * 0.4} -6 0 6 Z" fill="${c}" transform="rotate(${r})"/>`
  return art(150, 300, `${path('M68 300 C76 220 70 140 78 76 L84 76 C80 140 88 220 82 300 Z', a)}<g transform="translate(80 74)">${frond(-190, 66, a)}${frond(-160, 70, b)}${frond(-128, 62, a)}${frond(-95, 58, b)}${frond(-62, 64, a)}${frond(-30, 72, b)}${frond(4, 66, a)}${dot(-4, 8, 6, a)}${dot(6, 10, 6, a)}</g>`)
}

/** The corner of the old city wall, in brick. Box 330 by 120. */
export const oldWall = (): Art => {
  const a = mix('water-2', 'sky-hour', 0.3), b = mix('water-2', 'sky-hour', 0.12), c = mix('water-2', 'sky-hour', 0.44)
  let top = '', bricks = ''
  for (let i = 0; i < 12; i++) top += path(`M${8 + i * 26} 42 V24 C${8 + i * 26} 16 ${24 + i * 26} 16 ${24 + i * 26} 24 V42 Z`, i > 7 ? b : a)
  const roll = dice(5)
  for (let i = 0; i < 46; i++) bricks += rect(Math.round(roll() * 22) * 14 + 6, 48 + Math.floor(roll() * 8) * 9, 12, 4, c)
  return art(330, 120, `${top}${path('M4 40 H216 V120 H0 Z', a)}${path('M216 40 H322 L330 120 H216 Z', b)}${bricks}${path('M92 120 V86 C92 66 132 66 132 86 V120 Z', mix('water-2', 'deep', 0.5))}`)
}

/** Lanna houses with crossed gable horns, and shophouses beside them. Box 520 by 170. */
export const oldTown = (): Art => {
  const a = mix('water-2', 'sky-hour', 0.24), b = mix('water-2', 'deep', 0.15), roof = mix('water-2', 'sky-hour', 0.42), lit = mix('sky-sun', 'paper', 0.15), dim = mix('water', 'sky-hour', 0.3)
  const house = (x: number, w: number, h: number) => `${rect(x + 10, 170 - h * 0.55, w - 20, h * 0.55, a)}${path(`M${x - 6} ${170 - h * 0.5} L${x + w / 2} ${170 - h} L${x + w + 6} ${170 - h * 0.5} L${x + w - 4} ${170 - h * 0.45} L${x + 4} ${170 - h * 0.45} Z`, roof)}${line(`M${x + w / 2 + 5} ${170 - h + 6} L${x + w / 2 - 9} ${170 - h - 16} M${x + w / 2 - 5} ${170 - h + 6} L${x + w / 2 + 9} ${170 - h - 16}`, roof, 4)}${rect(x + w * 0.3, 170 - h * 0.36, 12, 16, lit)}${rect(x + w * 0.56, 170 - h * 0.36, 12, 16, dim)}`
  let shops = ''
  for (let i = 0; i < 4; i++) { const x = 238 + i * 70; shops += rect(x, 44 + (i % 2) * 14, 66, 130, i % 2 ? b : a) + rect(x - 2, 40 + (i % 2) * 14, 70, 6, roof) + rect(x + 10, 60 + (i % 2) * 14, 16, 26, i % 3 ? lit : dim) + rect(x + 38, 60 + (i % 2) * 14, 16, 26, dim) + path(`M${x - 4} 112 H${x + 70} L${x + 74} 124 H${x - 8} Z`, roof) + rect(x + 6, 128, 54, 42, i % 2 ? dim : lit) }
  return art(520, 172, house(4, 104, 128) + house(112, 116, 104) + shops)
}

/** A songthaew, the red truck that is the bus of this town. It drives to the left. Box 200 by 104. */
export const songthaew = (): Art => {
  const r = mix('sky-hour', 'mist', 0.36), d = mix('sky-hour', 'water-2', 0.45), // the pale one of the outer lines: red is kept for a leak
    glass = mix('sky-sun', 'paper', 0.2), dark = mix('ink', 'deep', 0.4), pale = mix('mist', 'sky-hour', 0.12)
  return art(200, 104, `
    ${path('M14 84 V58 C14 52 18 50 24 49 L36 47 L52 24 C54 21 57 20 60 20 H84 V84 Z', r)}${path('M43 46 L56 27 H76 V46 Z', glass)}${path('M62 46 L68 27 H72 L66 46 Z', r)}
    ${path('M84 12 C84 8 87 6 91 6 H184 C189 6 191 9 191 13 V84 H84 Z', r)}${path('M96 22 H182 V48 H96 Z', glass)}${rect(122, 22, 4, 26, r)}${rect(152, 22, 4, 26, r)}
    ${path('M102 48 C102 38 106 34 110 34 C114 34 118 38 118 48 Z', dark)}${dot(110, 30, 5, dark)}${path('M132 48 C132 39 136 35 140 35 C144 35 148 39 148 48 Z', dark)}${dot(140, 31, 5, dark)}${path('M160 48 C160 38 164 34 169 34 C174 34 178 38 178 48 Z', dark)}${dot(169, 30, 5, dark)}
    ${rect(84, 56, 107, 5, pale)}${rect(14, 66, 177, 18, d)}${rect(8, 80, 184, 6, dark)}${rect(12, 60, 7, 9, glass)}${rect(92, 0, 92, 5, dark)}${rect(186, 60, 5, 10, glass)}${rect(192, 74, 8, 4, dark)}
    ${dot(48, 87, 16, dark)}${dot(48, 87, 7, pale)}${dot(156, 87, 16, dark)}${dot(156, 87, 7, pale)}`)
}

/** Bulbs on a wire between two posts. `odd` picks every other bulb, so that two drawings can take turns. Box w by 90. */
export const bulbs = (w: number, posts: number, odd: 0 | 1 | 2, wire = mix('water-2', 'deep', 0.4), lit = mix('sky-sun', 'paper', 0.25)): Art => {
  let s = ''
  const step = w / posts
  for (let i = 0; i < posts; i++) {
    const x0 = i * step, sag = 34
    if (odd === 2) s += line(`M${x0} 8 Q${x0 + step / 2} ${8 + sag * 2} ${x0 + step} 8`, wire, 2)
    else for (let k = 1; k < 12; k++) if (k % 2 === odd) { const t = k / 12, y = 8 + 4 * sag * t * (1 - t); s += `<path d="M${x0 + step * t} ${y} l3.600 6 l-3.600 6 l-3.600 -6 Z" fill="${lit}"/>` }
  }
  return art(w, 90, s)
}
/** Lamps and wires along the road, as on every street here. Box 900 by 230. */
export const wires = (c = mix('water-2', 'deep', 0.55)): Art => {
  let s = ''
  for (const x of [60, 460, 860]) s += rect(x - 4, 10, 8, 220, c) + rect(x - 30, 24, 60, 4, c) + rect(x - 22, 42, 44, 4, c) + rect(x + 8, 60, 16, 24, c)
  for (const [y, sag] of [[24, 26], [24, 34], [42, 24], [42, 40], [70, 30], [74, 44], [78, 26]]) for (const x of [-340, 60, 460, 860]) s += line(`M${x} ${y} Q${x + 200} ${y + sag * 2} ${x + 400} ${y}`, c, 1.6)
  return art(900, 230, s)
}

/** The stone edge of the water. Box w by 26. */
export const quay = (w: number, top: string, face: string, joint: string): Art => {
  let s = rect(0, 0, w, 9, top) + rect(0, 9, w, 17, face)
  for (let x = 40; x < w; x += 92) s += rect(x, 9, 2, 17, joint)
  return art(w, 26, s)
}
/** The steps that lead down to the water, where she stands. Box 700 by 40. */
export const landing = (top: string, face: string, joint: string): Art => {
  let s = path('M0 40 V28 H70 V14 H150 V0 H700 V40 Z', face) + rect(0, 28, 74, 4, top) + rect(68, 14, 86, 4, top) + rect(148, 0, 552, 5, top)
  for (let x = 210; x < 700; x += 92) s += rect(x, 5, 2, 35, joint)
  return art(700, 40, s)
}
/** The iron bridge over the Ping. Box 760 by 150. */
export const bridge = (c: string, d: string): Art => {
  let s = rect(0, 112, 760, 12, c)
  for (let k = 0; k < 3; k++) {
    const x = 20 + k * 245
    s += line(`M${x} 112 L${x + 34} 34 H${x + 196} L${x + 230} 112`, c, 7) + line(`M${x + 34} 34 L${x + 74} 112 L${x + 115} 34 L${x + 156} 112 L${x + 196} 34 M${x + 74} 112 V34 M${x + 115} 34 V112 M${x + 156} 112 V34`, d, 4)
    s += path(`M${x - 14} 124 H${x + 14} L${x + 10} 150 H${x - 10} Z`, d)
  }
  return art(760, 150, s + path('M741 124 H769 L765 150 H745 Z', d) + at(0, 0, ''))
}
