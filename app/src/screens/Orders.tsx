import { useCallback, useEffect, useState } from 'react'
import { inWords, practiceStep, usdc, type Net } from '../net.ts'
import { inbox, offerNumber } from '../orders.ts'
import type { Order, Terms } from '../stillwater.ts'

interface Seen { id: bigint; order: Order; terms: Terms; court?: { period: number; ruled: boolean; ruling?: bigint }; ending?: { toBuyer: bigint; toShop: bigint; reason: string }; caseText?: string }
const rulings = ['The jurors refused to rule', 'Yes, the shop kept its promise', 'No, the shop broke its promise']
const DAY = 86_400

export function OrdersScreen({ net }: { net: Net }) {
  const [orders, setOrders] = useState<Seen[] | null>(null)
  const { s, deployment } = net
  const load = useCallback(async () => {
    const [, count] = await s.deal.read('counts')
    const ids = Array.from({ length: Number(count) - 1 }, (_, i) => BigInt(Number(count) - 1 - i))
    setOrders(await Promise.all(ids.map(async (id): Promise<Seen> => {
      const order = await s.order(id)
      const [terms, court, ending, caseText] = await Promise.all([
        s.terms(order.termsId),
        order.disputeId && order.state === 3 ? s.courtCase(order.disputeId) : undefined,
        order.state === 4 ? s.ending(id, BigInt(deployment.block)) : undefined,
        order.disputeId ? s.deal.read('caseText', [id]) : undefined,
      ])
      return { id, order, terms, court, ending, caseText }
    })))
  }, [net])
  useEffect(() => { void load() }, [load])

  if (!orders) return <p className="note">Reading the contract</p>
  return (
    <section>
      <h1>Orders</h1>
      <p className="lead">The money waits in the contract until one of these endings.</p>
      {!orders.length && <p className="note">No orders yet. Ask your assistant to buy something.</p>}
      {orders.filter((o) => offerNumber(net, Number(o.order.termsId))).map((o) => <OrderCard key={`${o.id}`} net={net} seen={o} reload={load} />)}
    </section>
  )
}

function OrderCard({ net, seen, reload }: { net: Net; seen: Seen; reload: () => Promise<void> }) {
  const { id, order, terms, court, ending, caseText } = seen
  const { s, deployment } = net
  const { ana } = deployment.people
  const practice = deployment.network === 'practice'
  const place = offerNumber(net, Number(order.termsId))!
  const other = place.shop.choices.find((c) => c.key !== place.choice.key)
  const goods = Boolean(place.shop.delivers) // a parcel, and not a ticket
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [statement, setStatement] = useState('')
  const parcel = inbox().find((p) => p.orderId === String(id) && p.shop === place.shop.id)

  const act = (step: () => Promise<unknown>) => async () => {
    setBusy(true); setError('')
    try { await step() } catch (e) { setError(inWords(e)) }
    await reload(); setBusy(false)
  }
  const as = (who: typeof ana, fn: string, args: unknown[] = [id], value = 0n) => act(() => s.deal.send(who, fn, args, value))
  const complain = act(async () => {
    const fee: bigint = await s.deal.read('caseFee')
    await s.deal.send(ana, 'openCase', [id, statement.trim() || (goods ? 'The shirt I received does not match the chart.' : 'I was not let in as promised.')], fee)
  })
  const jurors = (answer: number) => act(() => practiceStep(net, 'jurors', { caseId: String(order.disputeId), answer }))
  const B = ({ go, children }: { go: () => void; children: React.ReactNode }) => <button disabled={busy} onClick={go}>{children}</button>

  const status = [
    '', goods ? 'Paid. The contract holds the money until the shop packs.' : 'Paid. The contract holds the money until the ticket is issued.', goods ? 'Packed and on its way.' : 'The ticket is issued.',
    court && court.period >= 3 ? `Kleros case ${order.disputeId}. ${practice ? 'Simulated ruling' : 'The ruling'}: ${rulings[Number(court.ruling)]}.` : `Kleros case ${order.disputeId}. Jurors are being heard.`,
    ending ? `Settled: ${ending.reason}. You got ${usdc(ending.toBuyer)}, the shop got ${usdc(ending.toShop)}.` : 'Settled.',
  ][order.state]
  const ruled = court && court.period >= 3

  return (
    <article className="card">
      <h2>Order {String(id)}: {terms.title}</h2>
      <p className="note">{place.shop.name}, {usdc(order.amount)}. Proven: {place.choice.learns}.</p>
      <p className="status">{status}</p>

      {order.state >= 1 && order.state < 4 && (
        <div className="sides">
          <div>
            <h3>You</h3>
            {(order.state === 1 || order.state === 2) && <B go={as(ana, 'confirmArrival')}>{goods ? 'It arrived, all good' : 'I got in, all good'}</B>}
            {order.state === 2 && (
              <>
                <label className="stack">What is wrong?<input value={statement} placeholder={goods ? 'The chest measures 101 cm, the chart says 106' : 'They did not let me in'} onChange={(e) => setStatement(e.target.value)} /></label>
                <B go={complain}>Open a case at Kleros</B>
              </>
            )}
            {ruled && court.ruling !== 2n && <B go={as(ana, 'acceptRuling')}>Accept the ruling</B>}
          </div>
          <div>
            <h3>{place.shop.name}<small>{practice ? 'practice: you play the shop too' : 'our team plays both sides'}</small></h3>
            {order.state === 1 && <B go={as(terms.shop, 'pack', [id, order.termsId])}>{goods ? `Pack ${place.choice.name}` : 'Issue the ticket'}</B>}
            {order.state === 1 && other && <B go={as(terms.shop, 'pack', [id, BigInt(deployment.offers[place.shop.id][other.key])])}>Pack {other.name} by mistake</B>}
            {order.state <= 2 && <B go={as(terms.shop, 'refund')}>Give the money back</B>}
            {ruled && court.ruling !== 1n && <B go={as(terms.shop, 'acceptRuling')}>Accept the ruling</B>}
          </div>
        </div>
      )}
      {order.state === 3 && !ruled && practice && (
        <div className="simulated">
          <h3>Simulated jurors</h3>
          <p className="note">This is a practice copy, so nobody is watching this case. The case runs in Kleros' real contracts, and you choose what the jurors answer to: “{terms.jurorQuestion}”</p>
          <div className="actions"><B go={jurors(1)}>Yes, it matches</B><B go={jurors(2)}>No, it does not</B><B go={jurors(0)}>Refuse to rule</B></div>
        </div>
      )}
      {ruled && (
        <div className="simulated">
          <p className="note">Nobody accepts? Then the ruling becomes final when the time to appeal is over.</p>
          {practice && <B go={act(async () => { await practiceStep(net, 'wait', { seconds: 37 * 3600 }); await s.deal.send(ana, 'settleByRuling', [id]) })}>Skip ahead 37 hours and settle</B>}
        </div>
      )}
      {(order.state === 1 || order.state === 2) && (
        <details><summary>What if somebody goes silent?</summary>
          <p className="note">{order.state === 1 ? `If the shop has not ${goods ? 'packed' : 'issued it'} in 3 days, you get the money back.` : 'If you say nothing for 3 days, the shop gets the money.'}</p>
          {practice && <B go={act(async () => { await practiceStep(net, 'wait', { seconds: 3 * DAY + 60 }); await s.deal.send(terms.shop, 'settleByTime', [id]) })}>Skip ahead 3 days</B>}
        </details>
      )}
      {!practice && order.disputeId > 0n && <p><a href={`https://v2.kleros.builders/#/cases/${order.disputeId}/overview`} target="_blank" rel="noreferrer">See case {String(order.disputeId)} at Kleros</a></p>}
      {parcel && parcel.lines.length > 0 && (
        <details><summary>What the vault sent to {place.shop.name}</summary>
          <dl>{parcel.lines.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </details>
      )}
      {caseText && <details><summary>What the jurors read</summary><CaseText text={caseText} /></details>}
      <p role="status" className={error ? 'note bad' : 'note'}>{busy ? 'Working on it' : error}</p>
    </article>
  )
}

function CaseText({ text }: { text: string }) {
  const c = JSON.parse(text)
  return (
    <div className="casetext">
      <p><b>{c.title}</b></p>
      {String(c.description).split('\n').map((line, i) => <p key={i}>{line}</p>)}
      <p><b>{c.question}</b></p>
      <ul>{c.answers?.map((a: any) => <li key={a.id}>{a.title}: {a.description}</li>)}</ul>
    </div>
  )
}
