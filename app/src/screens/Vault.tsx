import { useState } from 'react'
import { BIRTHDAY, CHEST, PIN, SHOULDERS, SLEEVE, WAIST, dateOf, facts } from '../facts.ts'
import { inWords, type Net } from '../net.ts'
import { factOf, forgetEverything, saveFacts, useVault, words, type Word } from '../vaultStore.ts'

const groups: { title: string; note?: string; facts: number[] }[] = [
  { title: 'Measurements', note: 'In centimetres, on your body', facts: [CHEST, WAIST, SHOULDERS, SLEEVE] },
  { title: 'Birthday', note: 'Checked against your ID card (simulated here)', facts: [BIRTHDAY] },
  { title: 'Order PIN', facts: [PIN] },
]
const example: Record<number, string> = { [CHEST]: '98.3', [WAIST]: '81.2', [SHOULDERS]: '45.1', [SLEEVE]: '61.2', [BIRTHDAY]: '2003-04-17', [PIN]: '4827' }
const exampleWords: Record<Word, string> = { name: 'Ana Velasco', address: '14 Ratchaphruek Lane 3, Chiang Mai 50200' }

const asTyped = (n: number, value?: number) =>
  value === undefined ? '' : n === BIRTHDAY ? dateOf(value) : n === PIN ? facts[n].show(value) : (value / 10).toFixed(1)

export function VaultScreen({ net }: { net: Net }) {
  const vault = useVault()
  const all = groups.flatMap((g) => g.facts)
  const [text, setText] = useState<Record<number, string>>(() => Object.fromEntries(all.map((n) => [n, asTyped(n, factOf(vault, n))])))
  const [said, setSaid] = useState(vault.words)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const wrong = all.filter((n) => text[n] && facts[n].read(text[n]) === null)

  async function save() {
    setBusy(true); setNote('')
    try {
      await saveFacts(net, Object.fromEntries(all.map((n) => [n, text[n] ? facts[n].read(text[n])! : undefined])), said)
      setNote('Saved and sealed. The numbers stay on this device.')
    } catch (error) { setNote(inWords(error)) }
    setBusy(false)
  }

  return (
    <section>
      <h1>My vault</h1>
      <p className="lead">Type your facts here and never in the chat. Your AI cannot open this page.</p>
      {groups.map((g) => (
        <fieldset key={g.title}>
          <legend>{g.title}</legend>
          {g.note && <p className="note">{g.note}</p>}
          {g.facts.map((n) => (
            <label key={n} className="line">
              <span>{facts[n].name}<small>{facts[n].hint}</small></span>
              <input value={text[n]} type={n === BIRTHDAY ? 'date' : 'text'} inputMode={n === BIRTHDAY ? undefined : 'decimal'} autoComplete="off"
                aria-invalid={wrong.includes(n)} onChange={(e) => setText({ ...text, [n]: e.target.value })} />
            </label>
          ))}
        </fieldset>
      ))}
      <fieldset>
        <legend>For deliveries</legend>
        {(Object.keys(words) as Word[]).map((w) => (
          <label key={w} className="line tall">
            <span>{words[w]}</span>
            <input value={said[w]} autoComplete="off" onChange={(e) => setSaid({ ...said, [w]: e.target.value })} />
          </label>
        ))}
      </fieldset>
      <div className="actions">
        <button className="main" disabled={busy || wrong.length > 0} onClick={save}>{busy ? 'Sealing' : 'Save'}</button>
        <button disabled={busy} onClick={() => { setText(example); setSaid(exampleWords) }}>Fill in Ana, the example</button>
        <button disabled={busy} className="quiet" onClick={() => { forgetEverything(); setText({}); setSaid({ name: '', address: '' }); setNote('This device has forgotten everything.') }}>Erase</button>
      </div>
      {wrong.length > 0 && <p className="note bad">Please check: {wrong.map((n) => facts[n].name.toLowerCase()).join(', ')}.</p>}
      <p role="status" className="note">{note}</p>
    </section>
  )
}
