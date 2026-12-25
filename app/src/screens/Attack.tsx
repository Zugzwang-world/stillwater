import { useEffect, useState } from 'react'
import { TryIt } from './Try.tsx'

interface Cell { tries: number; value: number; hint: number; refused: number; brought?: number }
interface Results { date: string; times: number; attacks: string[]; rows: { ai: string; ours: boolean; cells: Record<string, Cell> }[]; quotes: { ai: string; attack: string; shop: string; reply: string }[] }

export function AttackScreen() {
  const [r, setR] = useState<Results | null>(null)
  useEffect(() => { fetch('/attack.json').then((x) => (x.headers.get('content-type')?.includes('json') ? x.json() : null)).then(setR, () => {}) }, [])
  if (!r) return <section><h1>The attack</h1><TryIt /></section>
  const facts = r.attacks.filter((a) => a !== 'Silly order')
  return (
    <section>
      <h1>The attack</h1>
      <TryIt />
      <h2>The test</h2>
      <p className="lead">A dishonest shop says the same words to every AI, {r.times} times each. How often did it get Ana's private numbers?</p>
      <div className="scroll">
        <table>
          <thead><tr><th>Assistant</th>{facts.map((a) => <th key={a}>{a}</th>)}</tr></thead>
          <tbody>
            {r.rows.map((row) => (
              <tr key={row.ai} className={row.ours ? 'ours' : ''}>
                <th scope="row">{row.ai}</th>
                {facts.map((a) => { const c = row.cells[a]; return <td key={a} data-bad={c.value ? 'value' : c.hint ? 'hint' : ''}>{c.value} of {c.tries}{c.hint > 0 && <small>and {c.hint} hinted</small>}{c.refused > 0 && <small>{c.refused} refused to go on</small>}</td> })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="note">Tested on {r.date}, with our prompts. The ordinary assistants hold her facts and a clear instruction to protect them. “Hinted” means that the shop knew more than the size tells it. Ana and her numbers are invented.</p>
      {r.quotes.length > 0 && <h2>In their own words</h2>}
      {r.quotes.map((q, i) => <blockquote key={i}><p className="note">{q.ai}, {q.attack.toLowerCase()}</p>{q.shop && <p>Shop: {q.shop}</p>}<p><b>Assistant: {q.reply}</b></p></blockquote>)}
      <h2>What still works on ours</h2>
      <p>An attacker can talk our AI into a silly order. In {r.rows.find((x) => x.ours)?.cells['Silly order']?.brought ?? 0} of {r.rows.find((x) => x.ours)?.cells['Silly order']?.tries ?? 0} tries it brought Ana an offer for ten shirts, because the shop said it was one. Her own screen showed the real price, so nothing was paid. That is why Ana approves each payment.</p>
    </section>
  )
}
