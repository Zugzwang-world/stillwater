import { useEffect, useState } from 'react'
import { Hood } from './Hood.tsx'
import type { BoxId } from './map.ts'
/** Links from the story name a layer: #/layers/proof opens its box. */
const from: Record<string, BoxId> = { shop: 'shop', agent: 'agent', rules: 'rules', vault: 'vault', proof: 'prover', contract: 'deal', kleros: 'core' }
const read = () => from[location.hash.split('/')[2]]
export default function Page() {
  const [first, setFirst] = useState(read)
  useEffect(() => { const on = () => setFirst(read()); addEventListener('hashchange', on); return () => removeEventListener('hashchange', on) }, [])
  return <main className="hood-page"><Hood key={first} first={first} /></main>
}
