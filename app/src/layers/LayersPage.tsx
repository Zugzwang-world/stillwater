// The layers on a page of their own. The open layer is in the address: #/layers/proof
import { useEffect, useState } from 'react'
import { isLayer, type LayerId } from './data.ts'
import { Layers } from './Layers.tsx'

const read = (): LayerId | null => { const id = location.hash.split('/')[2]; return isLayer(id) ? id : null }
const goTo = (id: LayerId | null) => { location.hash = id ? `/layers/${id}` : '/layers' }

export default function Page() {
  const [open, setOpen] = useState(read)
  useEffect(() => { const on = () => setOpen(read()); addEventListener('hashchange', on); return () => removeEventListener('hashchange', on) }, [])
  return <main><h1 className="l-sr">Inside Stillwater</h1><Layers full open={open} onOpen={goTo} /></main>
}
