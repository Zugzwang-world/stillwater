// The shell: one page, five doors. Each door is a folder of its own, loaded when it is opened.
import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { Logo } from './look/Logo.tsx'

const doors = {
  story: lazy(() => import('./story/Story.tsx')),
  shop: lazy(() => import('./shop/ShopPage.tsx')),
  judge: lazy(() => import('./judge/JudgePage.tsx')),
  layers: lazy(() => import('./layers/LayersPage.tsx')),
  attack: lazy(() => import('./compare/AttackPage.tsx')),
  old: lazy(() => import('./screens/Old.tsx')), // the plain working screens, until the new ones have everything
}
type Door = keyof typeof doors
const links: [Door, string, boolean][] = [['shop', 'The shop', false], ['layers', 'Inside', true], ['attack', 'Attack it', true], ['judge', 'Judges', false]]
const titles: Record<Door, string> = {
  story: 'Stillwater: your AI deals, your secrets stay still', shop: 'The shop, Stillwater', judge: 'For judges, Stillwater',
  layers: 'Inside Stillwater', attack: 'Attack it, Stillwater', old: 'Stillwater',
}

/** `#/shop/club` gives ['shop', 'club']. */
export const useRoute = () => {
  const read = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  const [parts, setParts] = useState(read)
  useEffect(() => { const on = () => { setParts(read()); scrollTo(0, 0) }; addEventListener('hashchange', on); return () => removeEventListener('hashchange', on) }, [])
  return parts
}

class Catch extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  render() { return this.state.broken ? <main style={{ padding: '140px var(--side)' }}><p className="d3">This part did not load. <a href="#/">Back to the start</a></p></main> : this.props.children }
}

/** The bar steps aside while you scroll down and comes back, on a plate of its own, when you scroll up. */
const useBar = () => {
  const [bar, setBar] = useState('')
  useEffect(() => {
    let last = scrollY
    const on = () => {
      if (Math.abs(scrollY - last) < 6) return
      setBar(scrollY < 80 ? '' : scrollY > last ? 'away' : 'plate')
      last = scrollY
    }
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])
  return bar
}

export function App() {
  const bar = useBar()
  const [first = 'story'] = useRoute()
  const door: Door = first in doors ? (first as Door) : 'story'
  const Page = doors[door]
  useEffect(() => { document.title = titles[door] }, [door])
  return (
    <>
      <header className={`top ${door === 'story' || door === 'layers' ? '' : 'on-mist'}`} data-door={door} data-bar={bar}>
        <a className="home" href="#/"><Logo size={28} />Stillwater</a>
        <nav aria-label="Main">{links.map(([d, name, wide]) => <a key={d} href={`#/${d}`} className={wide ? 'wide' : ''} aria-current={door === d ? 'page' : undefined}>{name}</a>)}</nav>
      </header>
      <Catch key={door}><Suspense fallback={<main className="wait" data-door={door} aria-busy="true" aria-label="Loading" />}><Page /></Suspense></Catch>
    </>
  )
}
