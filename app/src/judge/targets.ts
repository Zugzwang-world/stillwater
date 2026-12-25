// Finds what the hand points at: the element that carries this data-guide and is on screen. 'say-rules .btn'
// is the button inside it, and a name that starts with a dot is a plain selector.
const seen = (e: Element) => {
  const box = e.getBoundingClientRect()
  if (!box.width || !box.height) return false
  const look = e.ownerDocument.defaultView!.getComputedStyle(e)
  return look.visibility !== 'hidden' && look.pointerEvents !== 'none' && !e.closest('[inert]')
}
export function find(name: string, ...pages: (Document | null | undefined)[]): HTMLElement | undefined {
  const [first, ...inside] = name.split(' ')
  const where = name.startsWith('.') ? name : [`[data-guide="${first}"]`, ...inside].join(' ')
  for (const page of pages) for (const e of page?.querySelectorAll<HTMLElement>(where) ?? []) if (seen(e)) return e
}
export const usable = (e: HTMLElement) => !(e as HTMLButtonElement).disabled && e.getAttribute('aria-disabled') !== 'true'
