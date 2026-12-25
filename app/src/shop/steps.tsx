// Small parts that every step uses: a button, the title and the word "Recorded". The screens are in phones/.
import { useEffect, useRef, type ReactNode } from 'react'
import type { Guide } from './drive.ts'
import type { Flow } from './flow.ts'
import { isPhone, type Size } from './layout.ts'
import { title } from './words.ts'

export function B({ go, at, kind = '', off, children }: { go: () => unknown; at?: Guide; kind?: string; off?: boolean; children: ReactNode }) {
  return <button type="button" className={kind === 'quiet' ? 's-quiet' : `btn ${kind}`} data-guide={at} disabled={off} onClick={() => void go()}>{children}</button>
}

export function Title({ f, z }: { f: Flow; z: Size }) {
  const text = f.step === 'rules' && isPhone(z) ? `Rules for ${f.shop.name}.` : title(f)
  // A button that was pressed is gone with its step. The title takes the focus then, so that a keyboard goes on from here.
  const ref = useRef<HTMLHeadingElement>(null), was = useRef(f.step)
  useEffect(() => {
    if (was.current === f.step) return
    was.current = f.step
    if (document.hasFocus() && document.activeElement === document.body) ref.current?.focus({ preventScroll: true })
  }, [f.step])
  return <h1 key={text} ref={ref} tabIndex={-1} className="d2 s-title">{text}</h1>
}
export const Recorded = ({ f }: { f: Flow }) => (f.recorded ? <span className="s-mark">Recorded</span> : null)
