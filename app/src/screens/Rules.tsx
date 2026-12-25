import { useState } from 'react'
import { facts, PIN } from '../facts.ts'
import { inWords, post, type Net } from '../net.ts'
import { ask, list, outcome, rangeOnly, type Asked } from '../orders.ts'
import type { Shop } from '../shops.ts'
import { choiceOf, factOf, fits, rulesFor, saveRules, useVault, words, type Rules, type Word } from '../vaultStore.ts'
import { NoProof } from '../../../zk/prove.ts'
import type { Switch } from '../../../zk/vault.ts'
import { LookInside } from './LookInside.tsx'

function Toggle<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: T[]; onChange: (v: T) => void }) {
  return (
    <div className="toggle" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o} role="radio" aria-checked={value === o} data-kind={o} onClick={() => onChange(o)}>{o[0].toUpperCase() + o.slice(1)}</button>
      ))}
    </div>
  )
}

export function RulesScreen({ net, shop, asked, onAsked }: { net: Net; shop: Shop; asked?: Asked; onAsked: (a: Asked) => void }) {
  const vault = useVault()
  const saved = rulesFor(vault, shop)
  const [rules, setRules] = useState<Rules>(() => {
    const fit = shop.choices.find((c) => fits(vault, shop, c))
    return vault.rules[shop.id] ? saved : { ...saved, choice: (fit ?? shop.choices[0]).key }
  })
  const [busy, setBusy] = useState<'' | 'save' | 'ask' | 'old'>('')
  const [note, setNote] = useState('')
  const [says, setSays] = useState('')
  const [heard, setHeard] = useState('')
  const [answer, setAnswer] = useState<{ good: boolean; text: string } | null>(null)
  const choice = choiceOf(shop, rules.choice)
  const changed = JSON.stringify(rules) !== JSON.stringify(saved) || !vault.rules[shop.id]
  const { learns, not, detail } = outcome(shop, rules)
  const missing = shop.asks.filter((n) => factOf(vault, n) === undefined)
  const flip = (n: number, to: Switch) => setRules((r) => ({ ...r, switches: { ...r.switches, [n]: to } }))

  async function suggest() {
    setBusy('ask'); setNote('')
    try {
      const s = await post('/api/suggest', { shopId: shop.id, says })
      setRules((r) => ({ ...r, switches: s.switches, words: s.words }))
      setHeard(s.note)
    } catch (e) { setHeard(inWords(e)) }
    setBusy('')
  }
  async function save() {
    setBusy('save'); setNote(''); setAnswer(null)
    try { await saveRules(net, shop, rules); setNote('Saved. It counts from now on, and older answers have stopped working.') } catch (e) { setNote(inWords(e)) }
    setBusy('')
  }
  async function letThemAsk() {
    setBusy('ask'); setAnswer(null)
    try {
      const a = await ask(net, shop, choiceOf(shop, saved.choice))
      const no = await net.s.refusal(net.deployment.people.ana, a.termsId, a.answer, a.keep, a.number)
      setAnswer(no ? { good: false, text: `The contract refused the answer (${no}).` } : { good: true, text: `${shop.name} got its answer: ${outcome(shop, saved).learns[0]}. Made on this device in ${(a.ms / 1000).toFixed(1)} s, and the contract accepts it.` })
      onAsked(a)
    } catch (e) { setAnswer({ good: false, text: e instanceof NoProof ? 'No proof is available. The shop is not told why.' : inWords(e) }) }
    setBusy('')
  }
  async function tryOld() {
    setBusy('old')
    const no = await net.s.refusal(net.deployment.people.ana, asked!.termsId, asked!.answer, asked!.keep, asked!.number)
    setAnswer(no === 'OldProof' ? { good: false, text: `The answer from ${asked!.at.toLocaleTimeString()} was refused by the contract: the rules have changed since.` }
      : no ? { good: false, text: `The contract refused the earlier answer (${no}).` } : { good: true, text: 'The earlier answer still counts, because no rule has changed since.' })
    setBusy('')
  }

  return (
    <section>
      <h1>{shop.name}</h1>
      <p className="lead">{shop.what}. Choose what it may know. Only you can change this, and only here.</p>
      {missing.length > 0 && <p className="note bad">Your vault has no {missing.map((n) => facts[n].name.toLowerCase()).join(', ')} yet, so nothing can be proven.</p>}

      <form className="say" onSubmit={(e) => { e.preventDefault(); if (says.trim()) void suggest() }}>
        <input value={says} aria-label="Your rules in your own words" placeholder={shop.delivers ? 'Let this shop check my size, nothing else' : 'Let them check my age, nothing else'} onChange={(e) => setSays(e.target.value)} />
        <button disabled={busy !== '' || !says.trim()}>Fill in</button>
      </form>
      <p className="note" role="status">{heard ? `${heard} Check the switches below, then save.` : 'Or set the switches yourself. What you type here goes to the AI, so leave out your numbers.'}</p>

      {shop.choices.length > 1 && (
        <fieldset>
          <legend>It may check one size</legend>
          <div className="toggle wide" role="radiogroup" aria-label="Size">
            {shop.choices.map((c) => (
              <button key={c.key} role="radio" aria-checked={rules.choice === c.key} onClick={() => setRules((r) => ({ ...r, choice: c.key }))}>
                {c.key}<small>{missing.length ? ' ' : fits(vault, shop, c) ? 'fits you' : 'does not fit'}</small>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend>What it asks about</legend>
        {shop.asks.map((n) => {
          const q = choice.offer.asks.find((a) => a.fact === n)
          const now = rules.switches[n] ?? 'never'
          return (
            <div key={n} className="line">
              <span>{facts[n].name}<small>{now === 'prove' && q ? `Proves only: ${rangeOnly(n, q.low, q.high)}` : now === 'share' ? 'The shop gets the exact value' : 'Stays in your vault'}</small></span>
              <Toggle label={facts[n].name} value={now} options={['never', 'prove', 'share']} onChange={(v) => flip(n, v)} />
            </div>
          )
        })}
        {shop.delivers && (Object.keys(words) as Word[]).map((w) => (
          <div key={w} className="line">
            <span>{words[w]}<small>{rules.words[w] === 'share' ? 'Sent to this shop when you order' : 'Stays in your vault'}</small></span>
            <Toggle label={words[w]} value={rules.words[w]} options={['never', 'share']} onChange={(v) => setRules((r) => ({ ...r, words: { ...r.words, [w]: v } }))} />
          </div>
        ))}
        <div className="line">
          <span>{facts[PIN].name}<small>Four digits are too easy to guess, so it never leaves</small></span>
          <Toggle label={facts[PIN].name} value="never" options={['never']} onChange={() => {}} />
        </div>
      </fieldset>

      <div className="result" aria-live="polite">
        <p><b>{shop.name} will learn:</b> {learns.length ? list(learns) : 'nothing about you'}.</p>
        <p><b>It will not learn:</b> {not}.</p>
        {detail && <p className="note">{shop.choices.length > 1 ? 'From its own chart it then also knows' : 'Exactly'}: {detail}.</p>}
      </div>
      <div className="actions">
        <button className="main" disabled={!changed || busy !== ''} onClick={save}>{busy === 'save' ? 'Saving' : changed ? 'Save these rules' : 'Saved'}</button>
      </div>
      <p role="status" className="note">{note}</p>

      <h2>Try it</h2>
      <p className="note">See what happens when the shop asks. Nothing is bought.</p>
      <div className="actions">
        <button disabled={busy !== ''} onClick={letThemAsk}>{busy === 'ask' ? 'The vault is working' : `Let ${shop.name} ask now`}</button>
        {asked && <button disabled={busy !== ''} onClick={tryOld}>Send the earlier answer again</button>}
      </div>
      {answer && <p className={answer.good ? 'answer good' : 'answer no'} role="status">{answer.text}</p>}
      {asked && <LookInside asked={asked} />}
    </section>
  )
}
