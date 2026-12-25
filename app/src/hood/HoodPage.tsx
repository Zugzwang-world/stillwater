import { useEffect, useState } from 'react'
import { Hood } from './Hood.tsx'
import type { BoxId } from './map.ts'
import { useOrder } from './order.ts'
import { Tour } from './Tour.tsx'
/** Links from the story name a layer: #/layers/proof opens its box, below the walkthrough. */
const from: Record<string, BoxId> = { shop: 'shop', agent: 'agent', rules: 'rules', vault: 'vault', proof: 'prover', contract: 'deal', kleros: 'core' }
const read = () => from[location.hash.split('/')[2]]
export default function Page() {
  const [first, setFirst] = useState(read), order = useOrder(), { start } = order
  useEffect(() => { const on = () => setFirst(read()); addEventListener('hashchange', on); return () => removeEventListener('hashchange', on) }, [])
  useEffect(() => { const t = setTimeout(() => void start(), 600); return () => clearTimeout(t) }, [start]) // the walkthrough shows the values of a real run
  return <main className="hood-page"><h1 className="h-sr">Under the hood of Stillwater</h1><Tour runs={order.runs} /><Hood first={first} order={order} /></main>
}
