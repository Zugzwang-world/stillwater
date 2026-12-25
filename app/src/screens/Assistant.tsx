import { useEffect, useRef, useState } from 'react'
import { isOld, startAgain, tell, useChat, type Approval } from '../chat.ts'
import { readable, searchLog } from '../logSearch.ts'
import { usdc, type Net } from '../net.ts'
import { outcome, type Asked } from '../orders.ts'
import { shops, type Shop } from '../shops.ts'
import { rulesFor, useVault } from '../vaultStore.ts'
import { LookInside } from './LookInside.tsx'

const steps = { proof: 'Your vault is making the proof', approve: 'Setting this exact amount aside', pay: 'The contract is checking the proof and taking the payment' }
const names = { ana: 'You', assistant: 'Your assistant', 'to-shop': 'Your assistant to the shop', shop: "The shop's assistant", app: 'Stillwater' }

export function AssistantScreen({ net, shop, asked, onAsked }: { net: Net; shop: Shop; asked?: Asked; onAsked: (a: Asked) => void }) {
  const chat = useChat(net, shop)
  const vault = useVault()
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { if (chat.lines.length) end.current?.scrollIntoView({ block: 'nearest' }) }, [chat.lines.length, chat.approval, chat.step])
  const learns = outcome(shop, rulesFor(vault, shop)).learns
  const send = (words: string) => { if (words.trim() && !chat.working) { setText(''); void tell(net, shop, words.trim(), onAsked) } }
  const starter = shop.item.startsWith('ticket') ? `Get me a ${shop.item}` : 'Buy me this shirt'

  return (
    <section>
      <h1>My assistant</h1>
      <div className="toggle wide top" role="radiogroup" aria-label="Shop">
        {shops.map((s) => <button key={s.id} role="radio" aria-checked={s.id === shop.id} onClick={() => { location.hash = `ask/${s.id}` }}>{s.name}<small>{s.item}</small></button>)}
      </div>
      <p className="lead">It can talk to the shop and bring you an offer. It cannot open your vault, change a rule or pay.</p>
      {!learns.length && <p className="answer no">You have not allowed {shop.name} to check anything yet. <a href={`#rules/${shop.id}`}>Set your rules for {shop.name}</a> first.</p>}
      {isOld(net, shop) && <p className="note">Your rules have changed since this chat began. <button onClick={() => startAgain(net, shop)}>Start a new chat</button></p>}

      <div className="chat" aria-live="polite">
        {chat.lines.map((l, i) => <p key={i} className={l.who}><b>{names[l.who]}</b>{l.text}</p>)}
        {chat.step && <p className="app"><b>Stillwater</b>{steps[chat.step]}</p>}
        {chat.working && !chat.approval && !chat.step && <p className="note">Thinking</p>}
        {chat.approval && <Approve shop={shop} approval={chat.approval} learns={learns} />}
        <div ref={end} />
      </div>

      <form className="say" onSubmit={(e) => { e.preventDefault(); send(text) }}>
        <input value={text} aria-label="Message to your assistant" placeholder={chat.lines.length ? 'Write to your assistant' : starter} onChange={(e) => setText(e.target.value)} />
        <button className="main" disabled={chat.working}>Send</button>
      </form>
      <div className="actions">
        {!chat.lines.length && <button disabled={chat.working} onClick={() => send(starter)}>{starter}</button>}
        {chat.lines.length > 0 && !chat.working && <button className="quiet" onClick={() => startAgain(net, shop)}>Start a new chat</button>}
        {chat.paid.length > 0 && <a href="#orders">See your orders</a>}
      </div>

      {chat.sent.length > 0 && <Log sent={chat.sent} />}
      {asked && chat.paid.length > 0 && <LookInside asked={asked} />}
    </section>
  )
}

function Approve({ shop, approval, learns }: { shop: Shop; approval: Approval; learns: string[] }) {
  const ready = learns.includes('your name') && learns.includes('your address')
  return (
    <div className="card approve">
      <h2>{approval.title}</h2>
      <p className="status">{usdc(approval.price)}</p>
      <p>{approval.pledge}</p>
      <p><b>{shop.name} will learn:</b> {approval.choice.learns}{shop.delivers && ready ? ', and your name and address for the delivery' : ''}.</p>
      {shop.delivers && !ready && <p className="note bad">Your name and address are on Never for this shop, so it cannot deliver yet. <a href={`#rules/${shop.id}`}>Change that</a></p>}
      <p className="note">Offer {approval.offer}, read from the contract. The money waits there until you have your {shop.delivers ? 'order' : 'entry'}.</p>
      <div className="actions"><button className="main" onClick={() => approval.decide(true)}>Approve and pay</button><button onClick={() => approval.decide(false)}>No</button></div>
    </div>
  )
}

/** Everything that went to Claude, and a search for her facts in it. */
function Log({ sent }: { sent: readonly unknown[] }) {
  const { looked, found } = searchLog(useVault(), sent)
  return (
    <>
      <h2>What the AI was told</h2>
      <p className={found.length ? 'answer no' : 'answer good'}>
        {found.length ? `Found in what was sent: ${found.join(', ')}. Facts belong in the vault and not in the chat.`
          : `${sent.length} messages went to Claude. We searched them for all ${looked} facts in your vault and found none.`}
      </p>
      <details><summary>Read every word that was sent</summary><pre>{JSON.stringify(JSON.parse(readable([sent.at(-1)]))[0], null, 1)}</pre></details>
    </>
  )
}
