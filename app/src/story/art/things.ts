// The things of the story: fish, bowl, hook, parcel, shirt, chart, tape, scales, coin and raft.
import { USDC } from '../../look/marks.tsx'
import { vendor } from '../../vendor/vendor.ts'
import { art, dot, line, mix, path, rect, type Art, tone } from '../paint.ts'

/** The glass bowl. Three drawings so that the water can fall inside it. Each box 170 by 160; the water fills y 40 to 150. */
const round = 'M44 22 C16 38 4 62 6 90 C8 126 40 154 85 154 C130 154 162 126 164 90 C166 62 154 38 126 22 Z'
export const bowlBack = (): Art => art(170, 160, `${path(round, mix('on-water', 'sky-hour', 0.2), 'opacity=".24"')}<ellipse cx="85" cy="22" rx="42" ry="8" fill="${mix('on-water', 'sky-hour', 0.5)}" opacity=".5"/>`)
export const bowlWater = (c = mix('water', 'sky-hour', 0.12)): Art => art(170, 160, `<clipPath id="b"><path d="${round}"/></clipPath><g clip-path="url(#b)">${rect(0, 0, 170, 160, c)}${path('M0 160 V112 C40 122 60 104 100 112 C130 118 150 108 170 114 V160 Z', mix('water-2', 'water', 0.3))}${path('M0 160 V138 C50 146 90 130 170 140 V160 Z', mix('water-2', 'deep', 0.5))}</g>`)
export const bowlFront = (): Art => art(170, 160, `<path d="${round}" fill="none" stroke="${mix('on-water', 'paper', 0.4)}" stroke-width="3.5" opacity=".95"/><ellipse cx="85" cy="22" rx="42" ry="8" fill="none" stroke="${mix('on-water', 'paper', 0.6)}" stroke-width="3.5"/>
  ${path('M24 60 C16 76 16 98 24 114 C22 96 24 78 32 62 Z', mix('paper', 'mist', 0.1), 'opacity=".75"')}${path('M136 44 C144 52 148 60 150 70 C144 62 138 56 130 50 Z', mix('paper', 'mist', 0.1), 'opacity=".55"')}`)
/** The surface inside the bowl. Box 160 by 20. */
export const bowlTop = (): Art => art(160, 20, `<ellipse cx="80" cy="10" rx="78" ry="7" fill="${mix('water', 'on-water', 0.42)}"/>`)

/** A fishing hook on its line. Box 40 by 620, the hook at the bottom. */
export const hook = (thread = mix('on-water', 'sky-hour', 0.25), steel = mix('mist', 'paper', 0.4)): Art => art(40, 1400, `${line('M20 0 V1346', thread, 1.8)}<circle cx="20" cy="1350" r="5" fill="none" stroke="${steel}" stroke-width="3.4"/>${line('M20 1355 V1376 C20 1392 2 1392 3 1376 L4 1370', steel, 4.4)}${path('M4 1362 L-1 1374 L10 1372 Z', steel)}`)

/** The shirt. `wide` is how much too big it is. Box 260 by 250. */
export const shirt = (c: string, d: string, stitch: string, o: { ghost?: boolean } = {}): Art => {
  const body = 'M84 20 L40 40 L8 118 L50 136 L62 108 V236 H198 V108 L210 136 L252 118 L220 40 L176 20 C166 44 94 44 84 20 Z'
  if (o.ghost) return art(260, 250, `<path d="${body}" fill="none" stroke="${c}" stroke-width="5" stroke-dasharray="14 10" stroke-linejoin="round"/>`)
  return art(260, 250, `${path(body, c)}${path('M130 38 C150 38 168 32 176 20 L220 40 L252 118 L210 136 L198 108 V236 H140 C150 170 146 100 130 38 Z', d)}${path('M84 20 C94 44 166 44 176 20 L166 14 C156 28 104 28 94 14 Z', stitch)}${line('M130 40 V228', stitch, 2)}${[64, 96, 128, 160, 192].map((y) => dot(130, y, 3.2, stitch)).join('')}${line('M62 108 C60 98 58 92 56 88 M198 108 C200 98 202 92 204 88', stitch, 2)}${rect(156, 84, 26, 30, 'none', `stroke="${stitch}" stroke-width="2"`)}`)
}

/** The real shirt in its own colour, which comes from the vendor's file. A wrong one is told by the tape and the votes, not by its colour. */
export const tint = () => vendor.tint ?? '#9b1b3c'
export const ownShirt = (): Art => shirt(tint(), mix(tint(), 'ink', 0.3), mix(tint(), 'paper', 0.42))

/** A parcel in brown paper; the lid is its own drawing. Box 150 by 92, lid 162 by 30. */
const kraft = () => mix(mix('sky-sun', 'leak-2', 0.26), 'mist', 0.24)
export const parcel = (): Art => { const k = kraft(), s = mix(k, 'ink', 0.24), t = mix(k, 'paper', 0.45); return art(150, 92, `${rect(0, 0, 150, 92, k)}${rect(104, 0, 46, 92, s)}${rect(44, 0, 16, 92, t)}${path('M70 52 h26 v24 h-26 Z', mix('paper', 'mist', 0.2))}${line('M75 60 h16 M75 67 h11', mix('ink', 'sky-hour', 0.4), 2)}`) }
export const lid = (): Art => { const k = mix(kraft(), 'paper', 0.14), s = mix(k, 'ink', 0.22); return art(162, 30, `${rect(0, 0, 162, 30, k)}${rect(110, 0, 52, 30, s)}${rect(50, 0, 16, 30, mix(k, 'paper', 0.45))}`) }

/** The shop's size chart on a board. Box 130 by 160. */
export const chartBoard = (): Art => {
  const p = mix('paper', 'mist', 0.25), i = mix('ink', 'water', 0.5), s = mix('mist-2', 'sky-hour', 0.4)
  return art(130, 160, `${rect(6, 10, 118, 144, p)}${rect(44, 2, 42, 16, i)}${path('M44 32 L30 40 L22 64 L34 69 L38 60 V92 H92 V60 L96 69 L108 64 L100 40 L86 32 C82 40 48 40 44 32 Z', 'none', `stroke="${i}" stroke-width="3" stroke-dasharray="6 4"`)}${line('M38 100 H92 M38 95 V105 M92 95 V105', i, 2.4)}${rect(20, 116, 90, 6, s)}${rect(20, 128, 90, 6, s)}${rect(20, 140, 62, 6, s)}`)
}
/** A tape measure, half unrolled. Box 170 by 80. */
export const tape = (): Art => { const c = mix('mist', 'sky-sun', 0.34), i = mix('ink', 'water', 0.5); let m = ''; for (let k = 0; k < 11; k++) m += line(`M${64 + k * 9} 64 V${k % 5 === 0 ? 50 : 56}`, i, 2); return art(170, 80, `${rect(40, 48, 124, 18, c)}${m}${rect(160, 44, 6, 26, i)}${dot(38, 40, 30, mix('ink', 'water', 0.5))}${dot(38, 40, 20, c)}${dot(38, 40, 8, i)}`) }

/** Kleros' scales. The beam and the pans are their own drawings, so that they can weigh. */
const steel = () => mix('water', 'sky-hour', 0.2), shade = () => mix('water-2', 'water', 0.2)
export const post = (): Art => { const a = steel(), b = shade(); return art(150, 420, `${path('M68 30 H82 L86 350 H64 Z', a)}${path('M75 30 H82 L86 350 H75 Z', b)}${path('M52 350 H98 L104 372 H46 Z', a)}${path('M30 372 H120 L134 420 H16 Z', a)}${path('M75 350 H98 L104 372 L120 372 L134 420 H75 Z', b)}${path('M75 4 L91 24 L75 44 L59 24 Z', a)}${path('M75 4 L91 24 L75 44 Z', b)}`) }
export const beam = (): Art => { const a = steel(), b = shade(); return art(560, 60, `${path('M10 30 C120 6 220 14 280 16 C340 14 440 6 550 30 C440 26 340 40 280 42 C220 40 120 26 10 30 Z', a)}${path('M280 16 C340 14 440 6 550 30 C440 26 340 40 280 42 Z', b)}${dot(12, 30, 9, a)}${dot(548, 30, 9, b)}${path('M280 12 L294 29 L280 46 L266 29 Z', tone('fact'))}`) }
export const pan = (): Art => { const a = steel(), b = shade(); return art(240, 190, `${line('M120 4 L20 148 M120 4 L220 148 M120 4 L120 146', b, 2.4)}${path('M4 146 H236 C228 176 180 188 120 188 C60 188 12 176 4 146 Z', a)}${path('M120 146 H236 C228 176 180 188 120 188 Z', b)}`) }

/** The sign of USDC on a round face, 35 wide from the middle. */
export const usdc = (x: number, y: number) => path(USDC, mix('water', 'ink', 0.12), `transform="translate(${x - 34.4} ${y - 34.4}) scale(2.15)"`)
/** Practice money, and the raft it waits on: a woven leaf boat like those of Loy Krathong. */
export const coin = (): Art => { const a = mix('mist', 'paper', 0.5), b = mix('mist-2', 'proof-2', 0.24); return art(80, 80, `${dot(40, 40, 38, b)}${dot(37, 38, 35, a)}${usdc(37, 38)}`) }
export const raft = (): Art => {
  const a = mix('proof-2', 'mist', 0.34), b = mix('proof-2', 'ink', 0.2), c = mix('proof-2', 'mist', 0.62)
  let leaves = ''
  for (let i = 0; i < 9; i++) leaves += path(`M${14 + i * 20} 44 L${24 + i * 20} 16 L${34 + i * 20} 44 Z`, i % 2 ? c : a)
  let weave = ''
  for (let i = 0; i < 10; i++) weave += path(`M${10 + i * 20} 54 l10 -9 l10 9 l-10 9 Z`, i % 2 ? a : c)
  return art(214, 84, `${leaves}${path('M4 42 H210 C204 66 176 82 107 82 C38 82 10 66 4 42 Z', b)}${weave}`)
}

/** A sign that hangs from a shop. Box w by h with two cords. */
export const sign = (w: number, h: number, c: string, edge: string): Art => art(w, h + 34, `${line(`M${w * 0.22} 0 V36 M${w * 0.78} 0 V36`, edge, 3)}${rect(0, 34, w, h, edge)}${rect(5, 39, w - 10, h - 10, c)}`)
export const passport = (): Art => { const a = mix('leak-2', 'ink', 0.5), g = mix('sky-sun', 'paper', 0.2); return art(80, 110, `${path('M4 4 H70 C74 4 76 6 76 10 V100 C76 104 74 106 70 106 H4 Z', a)}${rect(4, 4, 8, 102, mix(a, 'ink', 0.4))}<circle cx="44" cy="46" r="17" fill="none" stroke="${g}" stroke-width="3"/>${path('M44 34 L52 46 L44 58 L36 46 Z', g)}${rect(28, 76, 32, 4, g)}${rect(32, 86, 24, 4, g)}`) }
export const key = (): Art => { const a = mix('water', 'sky-hour', 0.2), b = mix('agent', 'agent-2', 0.4); return art(60, 110, `<circle cx="30" cy="24" r="17" fill="none" stroke="${a}" stroke-width="8"/>${rect(26, 40, 8, 58, a)}${rect(34, 74, 12, 7, a)}${rect(34, 88, 9, 7, a)}${path('M30 0 l6 6 l-6 6 l-6 -6 Z', b)}`) }

/** One vote, as on the page inside Kleros: a white stone with a red cross, because the shirt does not match. */
export const vote = (): Art => art(56, 56, `${path('M28 1 L55 28 L28 55 L1 28 Z', mix('paper', 'mist', 0.12))}${path('M28 1 L55 28 L28 55 Z', mix('mist', 'mist-2', 0.4))}${line('M19 19 L37 37 M37 19 L19 37', tone('leak'), 7)}`)
/** Three jurors on their bench, the same figures as on the pages inside. Box 240 by 86. */
export const jurors = (): Art => {
  const skin = mix('sky-sun', 'fact-2', 0.5), white = mix('paper', 'mist', 0.12), one = (x: number, robe: string) => `${path(`M${x - 24} 72 C${x - 24} 42 ${x - 14} 27 ${x} 27 C${x + 14} 27 ${x + 24} 42 ${x + 24} 72 Z`, robe)}${path(`M${x - 8} 28 L${x} 50 L${x + 8} 28 Z`, white)}${dot(x, 14, 13, skin)}`
  return art(240, 86, one(52, mix('water', 'sky-hour', 0.5)) + one(120, mix('water', 'water-2', 0.2)) + one(188, mix('water', 'sky-hour', 0.5)) + rect(0, 70, 240, 16, mix('water-2', 'deep', 0.4)))
}

/** A paper lantern of Yi Peng, open at its foot. Box 56 by 74. */
export const lantern = (): Art => {
  const a = mix('sky-sun', 'paper', 0.34), b = mix('sky-sun', 'agent', 0.3), c = mix('fact', 'sky-sun', 0.3), d = mix('fact-2', 'agent-2', 0.3)
  return art(56, 74, `${path('M5 17 C7 3 49 3 51 17 L45 62 H11 Z', a)}${path('M31 6.6 C42 7 50 10 51 17 L45 62 H33 Z', b)}${path('M9.200 48 H46.800 L45 62 H11 Z', c)}${path('M32.600 48 H46.800 L45 62 H33 Z', mix('fact', 'agent', 0.24))}
    ${line('M19 7.500 L21 62 M43 9.500 L39 62', mix('sky-sun', 'fact-2', 0.34), 1.2)}${path('M11 62 H45 L43 67 H13 Z', d)}${path('M28 51 C32.500 57 33.500 61 31.500 65 H24.500 C22.500 61 23.500 57 28 51 Z', mix('paper', 'sky-sun', 0.2))}`)
}
/** One drop of water. Box 24 by 38. */
export const drop = (c: string): Art => art(24, 38, path('M12 1 C15 13 23 19 23 27 C23 33.500 18 37 12 37 C6 37 1 33.500 1 27 C1 19 9 13 12 1 Z', c))
