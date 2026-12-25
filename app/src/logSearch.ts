// Looks for Ana's own facts in everything that was sent to Claude. It runs on her device.
import { BIRTHDAY, PIN, dateOf, facts } from './facts.ts'
import { words, type Saved, type Word } from './vaultStore.ts'

const months = 'January February March April May June July August September October November December'.split(' ')

/** The ways a fact could be written. */
function forms(n: number, value: number): string[] {
  if (n === PIN) { const pin = facts[n].show(value).replace(/\s/g, ''); return [pin, pin.split('').join(' '), pin.split('').join('-')] }
  if (n === BIRTHDAY) {
    const [y, m, d] = dateOf(value).split('-')
    const month = months[+m - 1]
    return [`${y}-${m}-${d}`, `${d}/${m}/${y}`, `${m}/${d}/${y}`, `${+d} ${month} ${y}`, `${month} ${+d}, ${y}`, `${+d} ${month}`, `${month} ${+d}`]
  }
  const cm = (value / 10).toFixed(1)
  return [cm, cm.replace('.', ','), String(value)]
}
const inside = (text: string, form: string) =>
  new RegExp(`(?<![\\w.,])${form.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&')}(?!\\w|[.,]\\d)`, 'i').test(text)

/** Everything readable in the requests. Claude's signatures are its own sealed notes, so they are left out. */
export const readable = (requests: readonly unknown[]) =>
  JSON.stringify(requests, (key, value) => (key === 'signature' || (key === 'data' && typeof value === 'string') ? undefined : value))

export function searchLog(v: Saved, requests: readonly unknown[]): { looked: number; found: string[] } {
  const text = readable(requests)
  const facts_ = Object.entries({ ...v.own.facts, ...v.card.facts }).map(([n, value]) => ({ name: facts[+n].name, forms: forms(+n, value) }))
  const said = (Object.keys(words) as Word[]).filter((w) => v.words[w].trim()).map((w) => ({ name: words[w], forms: [v.words[w].trim(), ...(w === 'name' ? v.words[w].trim().split(/\s+/).slice(1) : [v.words[w].split(',')[0].trim()])] }))
  const all = [...facts_, ...said]
  return { looked: all.length, found: all.filter((f) => f.forms.some((form) => form.length > 1 && inside(text, form))).map((f) => f.name) }
}
