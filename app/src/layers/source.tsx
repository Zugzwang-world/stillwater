/// <reference types="vite/types/importMeta.d.ts" />
// The lines of source that make a layer true, read from the repository itself, so that neither the
// words nor the line numbers can drift from the code.
import { useEffect, useState } from 'react'
import { REPO, type LayerId } from './data.ts'

const files = import.meta.glob<string>(['../../../contracts/src/Deal.sol', '../../../circuits/answer.circom', '../../../zk/vault.ts', '../../server/ana.ts'], { query: '?raw', import: 'default' })
/** The file, the start of the first line, and how many lines. */
const passages: Record<LayerId, [string, string, number]> = {
  shop: ['contracts/src/Deal.sol', '// A range one value wide', 2],
  agent: ['app/server/ana.ts', 'Her private details are in her vault', 1],
  rules: ['circuits/answer.circom', '// 3. On "prove"', 3],
  vault: ['zk/vault.ts', '/** The two seals', 3],
  proof: ['circuits/answer.circom', '// 4. low <= value', 5],
  contract: ['contracts/src/Deal.sol', 'if (tagUsed[tag]) revert', 6],
  kleros: ['contracts/src/Deal.sol', 'if (ruling == SHOP_KEPT_PROMISE)', 3],
}

export function Source({ id }: { id: LayerId }) {
  const [found, setFound] = useState<{ id: LayerId; first: number; lines: string[] } | null>(null)
  const [file, start, count] = passages[id]
  useEffect(() => {
    let live = true
    const load = files[file.startsWith('app/') ? `../../${file.slice(4)}` : `../../../${file}`]
    load?.().then((text) => {
      const all = text.split('\n'), first = all.findIndex((l) => l.trim().startsWith(start))
      if (!live || first < 0) return
      const lines = all.slice(first, first + count), indent = Math.min(...lines.map((l) => l.length - l.trimStart().length))
      setFound({ id, first: first + 1, lines: lines.map((l) => l.slice(indent)) })
    })
    return () => { live = false }
  }, [id, file, start, count])
  if (found?.id !== id) return <figure className="l-source" />
  const last = found.first + count - 1
  return (
    <figure className="l-source">
      <pre tabIndex={0} aria-label={`Source of ${file}`}><code>{found.lines.map((l, i) => <span key={i} data-note={/^\s*(\/\/|\/\*)/.test(l) || undefined}>{l}{'\n'}</span>)}</code></pre>
      <figcaption><a href={`${REPO}${file}#L${found.first}${count > 1 ? `-L${last}` : ''}`} target="_blank" rel="noreferrer">{file}, {count > 1 ? `lines ${found.first} to ${last}` : `line ${found.first}`}</a></figcaption>
    </figure>
  )
}
