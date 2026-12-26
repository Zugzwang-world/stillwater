// Which page has which lines, and where the voice leads next.
import { attack, hood, impact, judge, ran, real, shop, story, type Line } from './script.ts'
import { spoken } from './voice.ts'

export interface Page {
  goals: string; ids(): string[]; next?: [href: string, name: string]
  /** The visitor does the steps here, and the voice only says what has begun. */
  follows?(): string | undefined
}
const those = (lines: Line[]) => lines.map((l) => l.id).filter((id) => spoken[id])
/** What the chain says decides which of these lines are true today. */
const paid = () => document.querySelector<HTMLElement>('main.real')?.dataset.paid
const pages: Record<string, Page> = {
  judge: { goals: 'judge', ids: () => those([...judge, ...ran]) },
  story: { goals: 'story', ids: () => those(story), next: ['#/judge', 'See it work'] },
  layers: { goals: 'hood', ids: () => those(hood), next: ['#/attack', 'Now attack it'] },
  attack: { goals: 'attack', ids: () => those(attack), next: ['#/impact', 'What it changes'] },
  shop: { goals: 'shop', ids: () => those(shop), follows: () => { const m = document.querySelector<HTMLElement>('main[data-step]'); return m?.dataset.place === 'shirt' ? `shop.${m.dataset.step}` : undefined } },
  impact: { goals: 'impact', ids: () => those(impact), next: ['#/real', 'See the real run'] },
  real: { goals: 'real', ids: () => those(real).filter((id) => id !== 'real.sample' || document.querySelector('.rl-made')).filter((id) => { const [, , when] = id.split('.'), ruling = paid(); return !when || when === (ruling === undefined ? 'open' : `r${ruling}`) }), next: ['#/shop', 'Try the practice copy'] },
}
export const script = (door: string): Page | undefined => pages[door]
