/** Doi Suthep and its reflection in still water. Together they make a diamond, split by the waterline. */
export function Logo({ size = 30, title }: { size?: number; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="currentColor" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <path d="M24 2 L31 11.5 L34.5 10.5 L44 22.4 H4 L14.5 12.6 L17.5 13.4 Z" />
      <path d="M4 25.6 H44 L40.6 29.8 H7.4 Z" opacity=".95" />
      <path d="M10.6 32.4 H38.5 L35.9 35.6 H13.8 Z" opacity=".75" />
      <path d="M17 38.2 H33 L30.6 41 H19.2 Z" opacity=".55" />
      <path d="M21 43.2 H28.2 L24 47 Z" opacity=".4" />
    </svg>
  )
}
