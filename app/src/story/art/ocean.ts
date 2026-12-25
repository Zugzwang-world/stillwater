// Ana is an ocean. Each creature is one fact about her, woven from two colours like the fish of look/Fish.tsx. All face right.
import { art, dot, line, mix, path, type Art } from '../paint.ts'

/** A silhouette, filled with a weave of diamonds. */
const woven = (id: string, w: number, h: number, body: string, a: string, b: string, cx: number, cy: number, inner = '', more = ''): Art => {
  let c = ''
  for (let y = 0; y <= h + cy; y += cy) for (let x = 0; x <= w + cx; x += cx) c += `M${x} ${y - cy / 2} l${cx / 2} ${cy / 2} l${-cx / 2} ${cy / 2} l${-cx / 2} ${-cy / 2} Z`
  return art(w, h, `<clipPath id="${id}"><path d="${body}"/></clipPath>${path(body, a)}<g clip-path="url(#${id})">${path(c, b)}${inner}</g>${more}`)
}
const flip = (w: number, a: Art): Art => ({ ...a, svg: `<g transform="translate(${w} 0) scale(-1 1)">${a.svg}</g>` })

/** Her birthday. The back is dark, the belly light. The tip of its fin is at (316, 4) from the right side. */
export const shark = (): Art => flip(620, woven('oc-shark', 620, 262,
  'M6 160 C70 116 170 94 258 93 L300 6 C318 0 336 8 342 22 L360 98 C430 108 500 128 548 144 L604 72 C614 76 616 86 612 96 L584 156 L606 218 C608 228 602 236 592 236 L546 172 C480 192 420 202 360 204 L330 254 C320 258 308 254 306 244 L312 206 C210 210 90 204 6 160 Z',
  mix('ink', 'agent-2', 0.22), mix('fact', 'agent', 0.16), 44, 32,
  `${path('M0 164 C90 176 250 190 360 180 C440 172 500 164 560 158 L560 262 H0 Z', mix('fact', 'paper', 0.5), 'opacity=".72"')}`,
  `${line('M20 168 C46 180 74 182 98 178', mix('ink', 'water', 0.1), 4)}${line('M168 128 C160 142 160 156 168 170 M184 126 C176 141 176 157 184 172 M200 124 C192 140 192 158 200 174', mix('ink', 'water', 0.1), 4)}${dot(76, 142, 9, mix('paper', 'mist', 0.2))}${dot(74, 142, 5.5, mix('ink', 'water', 0.05))}`))
/** Her home. */
export const ray = (): Art => flip(340, woven('oc-ray', 340, 170,
  'M8 84 C44 62 70 50 96 40 C120 18 150 6 176 4 C172 28 176 44 188 60 C204 72 214 78 226 80 L336 82 L226 90 C214 92 204 98 188 110 C176 126 172 142 176 166 C150 164 120 152 96 130 C70 120 44 108 8 84 Z',
  mix('agent', 'on-water', 0.5), mix('water', 'sky-hour', 0.35), 32, 24, '', `${dot(48, 74, 5, mix('ink', 'water', 0.05))}${dot(48, 95, 5, mix('ink', 'water', 0.05))}`))
/** Her health record. It lies so deep that one hardly sees it. */
export const whale = (): Art => flip(1100, woven('oc-whale', 1100, 380,
  'M10 210 C20 110 150 60 330 58 C540 56 720 110 860 170 C920 150 960 110 990 66 C1006 60 1016 70 1014 86 C1010 120 1000 146 984 166 C1020 160 1050 164 1086 184 C1090 196 1080 204 1066 204 C1010 210 960 220 900 224 C780 290 600 340 420 340 L380 376 C340 380 320 360 322 332 C160 326 30 290 10 210 Z',
  mix('water', 'water-2', 0.45), mix('water', 'sky-hour', 0.16), 64, 46,
  path('M0 236 C160 268 420 280 640 250 L640 380 H0 Z', mix('water', 'sky-hour', 0.42), 'opacity=".5"'), `${dot(150, 206, 8, mix('on-water', 'sky-hour', 0.3))}${line('M20 226 C70 244 120 248 176 242', mix('water', 'deep', 0.4), 4)}`))
/** Weeds on the ground, for the small one that hides. */
export const weeds = (): Art => { const a = mix('water', 'water-2', 0.7), b = mix('water', 'sky-hour', 0.12); return art(240, 210, `${path('M20 210 C34 150 6 110 28 40 C52 100 38 150 52 210 Z', a)}${path('M62 210 C52 130 88 90 74 6 C116 80 88 140 100 210 Z', b)}${path('M118 210 C130 150 112 120 134 62 C156 120 142 160 148 210 Z', a)}${path('M160 210 C152 140 186 110 176 34 C212 100 190 150 196 210 Z', b)}${path('M200 210 C208 170 200 140 218 96 C234 140 226 180 232 210 Z', a)}`) }
/** Only the fin. This much of a fact comes up to a shop. */
export const fin = (a = mix('ink', 'agent-2', 0.22), b = mix('fact', 'agent', 0.16)): Art => woven('oc-fin', 96, 86, 'M3 86 C18 42 44 8 84 2 C90 1 92 5 90 11 C82 34 82 60 93 86 Z', a, b, 24, 18)
