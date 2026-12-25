// Finds what the hand points at: the element that carries this data-guide and is on screen.
const seen = (e: Element) => {
  const box = e.getBoundingClientRect()
  if (!box.width || !box.height) return false
  const look = e.ownerDocument.defaultView!.getComputedStyle(e)
  return look.visibility !== 'hidden' && look.pointerEvents !== 'none' && !e.closest('[inert]')
}
export function find(name: string, ...pages: (Document | null | undefined)[]): HTMLElement | undefined {
  for (const page of pages) for (const e of page?.querySelectorAll<HTMLElement>(`[data-guide="${name}"]`) ?? []) if (seen(e)) return e
}
export const usable = (e: HTMLElement) => !(e as HTMLButtonElement).disabled && e.getAttribute('aria-disabled') !== 'true'
