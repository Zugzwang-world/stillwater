import { facts } from '../facts.ts'
import { rangeText, type Asked } from '../orders.ts'
import { useVault, vaultFor } from '../vaultStore.ts'

const short = (n: bigint) => { const t = n.toString(16); return t.length > 18 ? `${t.slice(0, 8)}…${t.slice(-8)}` : t }

/** One run of the vault, opened up: what went in and stayed, beside what came out for all to see. */
export function LookInside({ asked }: { asked: Asked }) {
  const { shop, choice, answer, keep, number, termsId, ms, at } = asked
  const vault = vaultFor(useVault(), shop)
  const asks = choice.offer.asks.filter((_, i) => keep & (1 << i))
  const [tag, list, shopNumber, question, order] = answer.shown
  return (
    <div className="inside">
      <h2>Look inside</h2>
      <p className="note">The answer from {at.toLocaleTimeString()}, made on this device in {(ms / 1000).toFixed(1)} s. The numbers below are the real ones from that run.</p>
      <div className="halves">
        <div className="stayed">
          <h3>Stayed in your vault</h3>
          <dl>
            {shop.asks.map((n) => <div key={n}><dt>{facts[n].name}</dt><dd>{vault.facts[n] === undefined ? 'empty' : facts[n].show(vault.facts[n])}</dd></div>)}
            <div><dt>Your vault's secret</dt><dd><code>{vault.secret.slice(2, 8)}…</code></dd></div>
            <div><dt>Your rules for {shop.name}</dt><dd>checked, not shown</dd></div>
            <div><dt>Your rules for everyone else</dt><dd>not shown</dd></div>
            <div><dt>Which line on the list is yours</dt><dd>not shown</dd></div>
          </dl>
        </div>
        <div className="came">
          <h3>Came out, for all to see</h3>
          <dl>
            <div><dt>The question, answered with yes</dt><dd>{asks.map((q) => rangeText(q.fact, q.low, q.high)).join('; ')}<br /><code>{short(question)}</code></dd></div>
            <div><dt>Who asked</dt><dd>{shop.name}<br /><code>{short(shopNumber)}</code></dd></div>
            <div><dt>For which order</dt><dd>Offer {String(termsId)}, one time only<br /><code>{short(order)}</code></dd></div>
            <div><dt>The list of sealed vaults</dt><dd>as it was at that moment<br /><code>{short(list)}</code></dd></div>
            <div><dt>A one-time mark</dt><dd>so that this answer cannot be used twice<br /><code>{short(tag)}</code></dd></div>
            <div><dt>The proof</dt><dd>16 numbers that anybody can check<br /><code>{answer.proof.a.map(short)[1]} …</code></dd></div>
          </dl>
        </div>
      </div>
      <p className="note">Order mark {String(number)}. The contract checks that your rule allows this exact question, that it is your current rule, and that the numbers are the ones you sealed.</p>
    </div>
  )
}
