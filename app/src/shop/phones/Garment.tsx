// The things her AI finds, each in its own cut. Flat shapes, like the shirt of Linen House.
import { Shirt } from '../art.tsx'
import type { Shape } from './talk.ts'

const line = { stroke: 'var(--ink)', strokeWidth: 3, strokeLinejoin: 'round' as const }
export function Garment({ shape, tint, size = 84 }: { shape: Shape; tint: string; size?: number }) {
  if (shape === 'shirt') return <Shirt size={size} tint={tint} />
  const dark = `color-mix(in oklab, ${tint} 78%, var(--ink))`
  return (
    <svg width={size} height={size * .96} viewBox="0 0 150 144" aria-hidden="true">
      {shape === 'dress' && <><path d="M54 8 L50 34 Q60 46 56 62 L26 134 Q75 146 124 134 L94 62 Q90 46 100 34 L96 8 L88 8 Q84 28 75 30 Q66 28 62 8 Z" fill={tint} {...line} /><path d="M56 62 H94 L97 70 H53 Z" fill={dark} /><path d="M62 78 L46 134 M88 78 L104 134" stroke={dark} strokeWidth="3" /></>}
      {shape === 'knit' && <><path d="M54 12 L32 22 L10 96 L33 102 L43 72 V134 H107 V72 L117 102 L140 96 L118 22 L96 12 L75 62 Z" fill={tint} {...line} /><path d="M54 12 L75 62 L96 12 M75 62 V134" fill="none" stroke={dark} strokeWidth="7" />{[78, 98, 118].map((y) => <circle key={y} cx="83" cy={y} r="4" fill="var(--sky-sun)" stroke="var(--ink)" strokeWidth="1.500" />)}<path d="M43 126 H107 M12 90 L35 96 M138 90 L115 96" stroke={dark} strokeWidth="4" /></>}
      {shape === 'scarf' && <><path d="M44 20 Q75 4 106 20 L110 44 Q75 60 40 44 Z" fill={tint} {...line} /><path d="M58 46 L50 130 H78 L82 50 Z" fill={dark} {...line} /><path d="M54 134 V140 M62 134 V140 M70 134 V140" stroke="var(--ink)" strokeWidth="3" /></>}
      {shape === 'jacket' && <><path d="M52 12 L30 22 L12 100 L36 106 L42 74 V126 H108 V74 L114 106 L138 100 L120 22 L98 12 Q75 24 52 12 Z" fill={tint} {...line} /><path d="M75 20 V126" stroke="var(--ink)" strokeWidth="3" strokeDasharray="4 3" /><path d="M42 114 H108 V126 H42 Z" fill={dark} /></>}
    </svg>
  )
}
