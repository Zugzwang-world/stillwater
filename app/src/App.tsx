// The shell: one page, a few doors. Each door is a folder of its own, loaded when it is opened.
import { Component, lazy, Suspense, useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Listen, ListenButton } from './listen/Listen.tsx'
import { Logo } from './look/Logo.tsx'
import { BuiltWith, Mark } from './look/marks.tsx'
import { tide } from './look/tide.ts'
import './real/door.css'

const load = {
  story: () => import('./story/Story.tsx'),
  shop: () => import('./shop/ShopPage.tsx'),
  judge: () => import('./judge/JudgePage.tsx'),
  layers: () => import('./layers/LayersPage.tsx'),
  attack: () => import('./compare/AttackPage.tsx'),
  impact: () => import('./impact/Impact.tsx'),
  real: () => import('./real/Real.tsx'),
  film: () => import('./film/FilmPage.tsx'),
}
/** The pages that have arrived. They stand at once, with no placeholder before them. */
const here: Partial<Record<Door, ComponentType>> = {}
const fetchPage = (door: Door) => load[door]().then((page) => { here[door] = page.default }, () => { gone.add(door) })
const gone = new Set<Door>()
const doors = { story: lazy(load.story), shop: lazy(load.shop), judge: lazy(load.judge), layers: lazy(load.layers), attack: lazy(load.attack), impact: lazy(load.impact), real: lazy(load.real), film: lazy(load.film) }
type Door = keyof typeof doors
const links: [Door, string, boolean][] = [['shop', 'The shop', false], ['layers', 'Under the hood', false], ['attack', 'Attack it', true], ['impact', 'What changed', true], ['real', 'The real run', true], ...(__FILM__.there ? [['film', 'Film', true] as [Door, string, boolean]] : []), ['judge', 'Judges', false]]
const titles: Record<Door, string> = {
  story: 'Stillwater: your AI deals, your secrets stay still', shop: 'The shop, Stillwater', judge: 'For judges, Stillwater',
  layers: 'Under the hood, Stillwater', attack: 'Attack it, Stillwater', impact: 'What changed, Stillwater', real: 'The real run, Stillwater', film: 'The film, Stillwater',
}

/** `#/shop/club` gives ['shop', 'club']. */
const read = (hash = location.hash) => hash.replace(/^#\/?/, '').split('/').filter(Boolean)
const doorOf = ([first = 'story']: string[]): Door => (first in doors ? (first as Door) : 'story')
/** For the pages. While the water rises over a page that is being left, the new address is not for that page. */
export const useRoute = () => {
  const [parts, setParts] = useState(() => read())
  useEffect(() => {
    const mine = doorOf(parts)
    const on = () => { const next = read(); if (doorOf(next) === mine) { setParts(next); scrollTo(0, 0) } }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return parts
}

const place = (parts: string[]) => `${doorOf(parts)}${parts[1] === 'compare' ? '/compare' : ''}`
const inGuide = new URLSearchParams(location.search).has('stage') // the judges' guide has its own water, around this page
const water = tide(() => document.body, true)
/** What is on screen. Between two pages the water rises, the page changes under it, and the water falls. */
const useShown = () => {
  const [parts, setParts] = useState(() => read())
  useEffect(() => {
    let shown = read()
    const keep = (how: ScrollRestoration) => () => { if (!inGuide) history.scrollRestoration = how }
    const [byUs, byBrowser] = [keep('manual'), keep('auto')] // Back begins at the top, and not while the old page can be seen. A reload stays where it was.
    setTimeout(byUs, 600)
    const show = () => { shown = read(); scrollTo(0, 0); flushSync(() => setParts(shown)); scrollTo(0, 0) }
    const on = () => {
      if (inGuide) { setParts(read()); scrollTo(0, 0) }
      else if (place(read()) === place(shown) && !water.busy()) show()
      else {
        const next = doorOf(read())
        if (!here[next]) { gone.delete(next); void fetchPage(next) }
        void water.cross(show, () => !document.querySelector('main.wait, .story:not([data-flat]) .w-world:not([data-ready])'), () => Boolean(here[doorOf(read())]) || gone.has(doorOf(read())))
      }
    }
    // The next page is on its way as soon as a finger or a pointer comes near its link.
    const near = (e: Event) => { const a = (e.target as Element | null)?.closest?.('a[href^="#/"]'); if (a) void fetchPage(doorOf(read(a.getAttribute('href')!))) }
    addEventListener('hashchange', on); addEventListener('pointerover', near, { passive: true }); addEventListener('focusin', near); addEventListener('pagehide', byBrowser); addEventListener('pageshow', byUs)
    return () => { removeEventListener('hashchange', on); removeEventListener('pointerover', near); removeEventListener('focusin', near); removeEventListener('pagehide', byBrowser); removeEventListener('pageshow', byUs); water.calm() }
  }, [])
  return parts
}

class Catch extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  /** A lost line, or a newer version of the site: the browser keeps the failed part, so only a fresh page helps. Once in ten seconds. */
  componentDidCatch(error: Error) {
    const last = Number(sessionStorage.getItem('stillwater.again') ?? 0)
    if (!/import|module|preload/i.test(error.message) || Date.now() - last < 10_000) return
    sessionStorage.setItem('stillwater.again', String(Date.now())); location.reload()
  }
  render() { return this.state.broken ? <main style={{ padding: '140px var(--side)' }}><p className="d3">This part did not load. <a href="" onClick={(e) => { e.preventDefault(); location.reload() }}>Try again</a></p></main> : this.props.children }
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
  const parts = useShown()
  const door = doorOf(parts), second = parts[1]
  const Page = useMemo(() => here[door] ?? doors[door], [door])
  useEffect(() => { document.title = titles[door] }, [door])
  useEffect(() => { const dry = setTimeout(() => { delete document.documentElement.dataset.first }, 2500); return () => clearTimeout(dry) }, []) // see index.html
  return (
    <>
      <header className={`top ${door === 'story' || door === 'layers' || door === 'impact' || second === 'compare' ? '' : 'on-mist'}`} data-door={door} data-bar={bar}>
        <a className="home" href="#/"><Logo size={28} />Stillwater</a>
        <span className="made" title="Built with Claude, Gnosis, Arbitrum and Kleros">{(['claude', 'gnosis', 'arbitrum', 'kleros'] as const).map((of) => <Mark key={of} of={of} size={19} />)}</span>
        <nav aria-label="Main">{links.map(([d, name, wide]) => <a key={d} href={`#/${d}`} className={wide ? 'wide' : ''} aria-current={door === d ? 'page' : undefined}>{d === 'layers' ? <><span className="long">{name}</span><span className="brief">Inside</span></> : name}</a>)}<ListenButton door={door} /></nav>
      </header>
      <Catch key={door}><Suspense fallback={<main className="wait" data-door={door} aria-busy="true" aria-label="Loading" />}><Page />{(door === 'layers' || door === 'attack') && !inGuide && <footer className="built-foot"><BuiltWith /></footer>}</Suspense></Catch>
      {!inGuide && <Listen door={door} />}
    </>
  )
}
