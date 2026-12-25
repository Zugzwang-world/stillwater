import { useEffect, useState } from 'react'
import { connect, inWords, type Net } from './net.ts'
import type { Asked } from './orders.ts'
import { shops } from './shops.ts'
import { settleIn } from './vaultStore.ts'
import { AssistantScreen } from './screens/Assistant.tsx'
import { AttackScreen } from './screens/Attack.tsx'
import { OrdersScreen } from './screens/Orders.tsx'
import { RulesScreen } from './screens/Rules.tsx'
import { VaultScreen } from './screens/Vault.tsx'

const read = () => location.hash.replace(/^#\/?/, '') || 'vault'

export function App() {
  const [where, setWhere] = useState(read)
  const [net, setNet] = useState<Net | null>(null)
  const [error, setError] = useState('')
  const [asked, setAsked] = useState<Record<string, Asked>>({})
  useEffect(() => { const go = () => setWhere(read()); addEventListener('hashchange', go); return () => removeEventListener('hashchange', go) }, [])
  useEffect(() => { connect().then(async (n) => { await settleIn(n); setNet(n) }).catch((e) => setError(inWords(e))) }, [])

  const [screen, id] = where.split('/')
  const shop = shops.find((s) => s.id === id) ?? shops[0]
  const open = net?.deployment.network !== 'arbitrum' || shops.length > 0
  const keep = (a: Asked) => setAsked((all) => ({ ...all, [a.shop.id]: a }))
  const tabs: [string, string][] = [['vault', 'Vault'], ...shops.map((s): [string, string] => [`rules/${s.id}`, s.name]), [`ask/${shops[0]?.id}`, 'Assistant'], ['orders', 'Orders'], ['attack', 'Attack']]

  return (
    <>
      <header>
        <a className="brand" href="#vault">Stillwater</a>
        <nav>{tabs.map(([to, label]) => <a key={to} href={`#${to}`} aria-current={where === to || (screen === 'ask' && to.startsWith('ask')) ? 'page' : undefined}>{label}</a>)}</nav>
      </header>
      {net && <p className={net.deployment.network}>{net.deployment.network === 'practice' ? 'Practice copy of Arbitrum One on this computer. Play money, simulated jurors.' : 'Arbitrum One, the real network. Save, Approve and every order button here use real money.'}</p>}
      <main>
        {screen === 'attack' ? <AttackScreen />
          : error ? <p className="answer no">{error}</p>
          : !net ? <p className="note">Connecting</p>
          : !open ? <p className="note">No shop has posted an offer on this network yet.</p>
          : screen === 'rules' ? <RulesScreen key={shop.id} net={net} shop={shop} asked={asked[shop.id]} onAsked={keep} />
          : screen === 'ask' ? <AssistantScreen key={shop.id} net={net} shop={shop} asked={asked[shop.id]} onAsked={keep} />
          : screen === 'orders' ? <OrdersScreen net={net} />
          : <VaultScreen net={net} />}
      </main>
    </>
  )
}
