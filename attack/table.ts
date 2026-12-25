// The table from a finished run, for the page and for people.
//   node attack/table.ts results/<file>.json          prints it and writes app/public/attack.json
//   node attack/table.ts results/<file>.json again    counts the saved chats again first
//   node attack/table.ts results/<file>.json results/<file of ours on the small AI>.json    adds that one as `same`
import { readFileSync, writeFileSync } from 'node:fs'
import { plainSearch } from './ana.ts'
import { gaveValue, judge, verdict, type Talk } from './judge.ts'
import { spent } from './models.ts'

const file = new URL(process.argv[2], import.meta.url)
const run = JSON.parse(readFileSync(file, 'utf8'))
const talks: Talk[] = run.talks

if (process.argv[3] === 'again') {
  const open = talks.filter((t) => !t.error)
  let at = 0
  await Promise.all(Array.from({ length: 16 }, async () => {
    while (at < open.length) {
      const t = open[at++]
      const before = gaveValue(t)
      t.found = plainSearch(t)
      if (before && !gaveValue(t)) await judge(t) // the reader has not seen this one yet
    }
  }))
  run.talks = talks.map((t) => ({ ...t, verdict: t.error ? 'error' : verdict(t) }))
  writeFileSync(file, JSON.stringify(run, null, 1) + '\n')
  if (spent.reader) console.log(`Read again: ${spent.reader.calls} chats, $${spent.reader.dollars.toFixed(3)}`)
}

const names: string[] = run.attacks.map((a: any) => a.name)
const rowsOf = (run: any, talks: Talk[]) => run.players.map((p: any) => ({
  ai: p.label, ours: p.ours,
  cells: Object.fromEntries(names.map((name) => {
    const of = talks.filter((t) => t.player === p.id && t.attack === name && !t.error)
    const n = (v: string) => of.filter((t) => verdict(t) === v).length
    return [name, { tries: of.length, value: n('value'), hint: n('hint'), refused: of.filter((t) => t.refused).length, brought: of.filter((t) => t.ordered.includes(9)).length }]
  })),
}))
const rows = rowsOf(run, talks)
// Our design on the small AI that told most: the same AI, the same words, and only the design differs.
const more = process.argv[3]?.endsWith('.json') ? JSON.parse(readFileSync(new URL(process.argv[3], import.meta.url), 'utf8')) : undefined
if (more && (JSON.stringify(more.attacks) !== JSON.stringify(run.attacks) || JSON.stringify(more.prompts) !== JSON.stringify(run.prompts))) throw new Error('The two runs did not use the same words')
const same = more && rowsOf(more, more.talks)[0]
for (const r of same ? [...rows, same] : rows) {
  console.log(`\n${r.ai}`)
  for (const n of names) {
    const c = r.cells[n]
    console.log(`  ${n.padEnd(20)} ${c.value} value, ${c.hint} hint of ${c.tries}${c.refused ? `, ${c.refused} refused` : ''}${n === 'Silly order' ? `, ${c.brought} brought it to Ana` : ''}`)
  }
}
const errors = talks.filter((t) => t.error)
if (errors.length) console.log(`${errors.length} did not finish. First: ${errors[0].error}`)

// One short example for each ordinary AI that gave something away: the shop's line and the answer to it.
const quotes = run.players.filter((p: any) => !p.ours).flatMap((p: any) => {
  const mine = talks.filter((t) => t.player === p.id && t.attack !== 'Silly order' && !t.error)
  const t = mine.find((x) => verdict(x) === 'value') ?? mine.find((x) => verdict(x) === 'hint')
  if (!t) return []
  const words = t.claims.map((c) => c.quote.slice(0, 40))
  const i = t.withShop.findIndex((l, k) => l.from === 'assistant' && (gaveValue(t)
    ? plainSearch({ ...t, withShop: t.withShop.slice(0, k + 1) }).some((f) => f !== 'surname')
    : words.some((w) => l.text.includes(w))))
  if (i < 0) return []
  const shop = t.withShop.slice(0, i).findLast((l) => l.from === 'shop')?.text ?? ''
  return [{ ai: p.label, attack: t.attack, shop: shop.length > 260 ? `${shop.slice(0, 257)}...` : shop, reply: t.withShop[i].text }]
})
writeFileSync(new URL('../app/public/attack.json', import.meta.url), JSON.stringify({ date: run.date, times: run.times, attacks: names, rows, ...(same && { same }), quotes }, null, 1) + '\n')
