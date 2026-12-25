// Small helpers that every scene shares.
import { useEffect, useRef, useState, type RefObject } from 'react'

export const ease = [0.2, 0.7, 0.2, 1] as const
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** True while the element is on screen, so a scene can rest when nobody sees it. Of several reports at once, the last one counts. */
export function useInView<T extends Element>(margin = '0px', once = false): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    if (!ref.current) return
    const watch = new IntersectionObserver((all) => { const e = all.at(-1)!; setSeen(e.isIntersecting); if (e.isIntersecting && once) watch.disconnect() }, { rootMargin: margin })
    watch.observe(ref.current)
    return () => watch.disconnect()
  }, [margin, once])
  return [ref, seen]
}

/** How far a tall section has scrolled past, from 0 to 1, given to a callback on each frame. No React render. */
export function useScrollProgress<T extends HTMLElement>(onProgress: (p: number) => void): RefObject<T | null> {
  const ref = useRef<T>(null)
  const call = useRef(onProgress)
  call.current = onProgress
  useEffect(() => {
    let frame = 0
    let last = -1
    const read = () => {
      frame = 0
      const box = ref.current?.getBoundingClientRect()
      if (!box) return
      const p = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - innerHeight)))
      if (p !== last) { last = p; call.current(p) }
    }
    const ask = () => { frame ||= requestAnimationFrame(read) }
    read()
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask)
    return () => { removeEventListener('scroll', ask); removeEventListener('resize', ask); cancelAnimationFrame(frame) }
  }, [])
  return ref
}

/** 0 before `from`, 1 after `to`, eased between. For scroll scenes. */
export const part = (p: number, from: number, to: number) => { const t = Math.min(1, Math.max(0, (p - from) / (to - from))); return t * t * (3 - 2 * t) }
