// The light of the story, from the blue hour over Doi Suthep to the sunrise on the other side of town.
import { blend, mix, rgb, type RGB } from './paint.ts'
import { clamp, lerp } from './time.ts'
import type { Light } from './world.ts'

const set = (l: { sky: string[]; sea: string[]; line: string; discC: string } & Pick<Light, 'sun' | 'ref' | 'stars' | 'disc'>): Light => ({ ...l, sky: l.sky.map(rgb), sea: l.sea.map(rgb), line: rgb(l.line), discC: rgb(l.discC) })

/** 0 blue hour, 1 night, 2 first light, 3 sunrise. */
export const lights = (): Light[] => [
  set({
    sky: [mix('sky-sun', 'agent', 0.06), mix('sky-sun', 'agent', 0.36), mix(mix('sky-hour', 'agent', 0.4), 'mist', 0.2), mix('sky-hour', 'mist', 0.2), 'sky-hour', mix('sky-hour', 'water-2', 0.45), mix('sky-hour', 'water-2', 0.85)],
    sea: [mix('water', 'sky-hour', 0.55), 'water', mix('water', 'water-2', 0.6), 'water-2', mix('water-2', 'deep', 0.55), 'deep'],
    line: mix('mist', 'sky-hour', 0.12), sun: [150, 40, 118, 0.5], ref: [0.92, 0.5, 620, 0.2], stars: 0.35, disc: [560, 380, 0, 0], discC: 'paper',
  }),
  set({
    sky: [mix('sky-night', 'sky-hour', 0.7), mix('sky-night', 'sky-hour', 0.46), mix('sky-night', 'sky-hour', 0.32), mix('sky-night', 'sky-hour', 0.2), mix('sky-night', 'sky-hour', 0.1), 'sky-night', mix('sky-night', 'bottom', 0.6)],
    sea: [mix('water-2', 'deep', 0.2), mix('water-2', 'deep', 0.45), mix('water-2', 'deep', 0.7), 'deep', mix('deep', 'bottom', 0.5), 'bottom'],
    line: mix('on-water-soft', 'water', 0.25), sun: [430, 330, 150, 0.72], ref: [0.85, 0.42, 560, 0.14], stars: 1, disc: [430, 330, 34, 1], discC: mix('mist', 'sky-sun', 0.2),
  }),
  set({
    sky: [mix('sky-sun', 'paper', 0.55), mix('sky-first', 'sky-sun', 0.5), mix('sky-first', 'sky-sun', 0.2), 'sky-first', mix('sky-first', 'mist', 0.35), mix('sky-first', 'sky-hour', 0.08), mix('sky-first', 'sky-hour', 0.16)],
    sea: [mix('water', 'sky-first', 0.42), mix('water', 'sky-first', 0.14), 'water', mix('water', 'water-2', 0.65), mix('water-2', 'deep', 0.35), 'deep'],
    line: 'paper', sun: [-420, -30, 150, 0.6], ref: [0.7, 0.12, 330, 0.24], stars: 0, disc: [-420, -30, 0, 0], discC: 'paper',
  }),
  set({
    sky: [mix('paper', 'sky-sun', 0.35), mix('sky-sun', 'paper', 0.3), 'sky-sun', mix('sky-sun', 'agent', 0.16), mix('sky-sun', 'agent', 0.3), mix(mix('sky-sun', 'agent', 0.3), 'sky-first', 0.45), mix(mix('sky-sun', 'agent', 0.2), 'sky-first', 0.75)],
    sea: [mix('water', 'sky-sun', 0.38), mix('water', 'agent', 0.14), 'water', mix('water', 'water-2', 0.65), mix('water-2', 'deep', 0.35), 'deep'],
    line: 'paper', sun: [40, 96, 122, 0.8], ref: [0.82, 0.3, 480, 0.26], stars: 0, disc: [40, 96, 92, 1], discC: 'paper',
  }),
]

const each = (a: number[], b: number[], t: number) => a.map((v, i) => lerp(v, b[i], t))
/** The light between two times of day. */
export function lightAt(all: Light[], at: number): Light {
  const i = Math.min(all.length - 2, Math.floor(clamp(at, 0, all.length - 1))), t = clamp(at - i)
  const [a, b] = [all[i], all[i + 1]]
  const hues = (x: RGB[], y: RGB[]) => x.map((c, k) => blend(c, y[k], t))
  return { sky: hues(a.sky, b.sky), sea: hues(a.sea, b.sea), line: blend(a.line, b.line, t), sun: each(a.sun, b.sun, t), ref: each(a.ref, b.ref, t), stars: lerp(a.stars, b.stars, t), disc: each(a.disc, b.disc, t), discC: blend(a.discC, b.discC, t) }
}
