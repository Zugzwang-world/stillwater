/// <reference types="vite/types/importMeta.d.ts" />
import type { FileId, Passage } from './map.ts'
const raw = import.meta.glob<string>(['../../../contracts/src/{Deal,SharedList,Verifier}.sol', '../../../contracts/interfaces/IKleros.sol', '../../../circuits/answer.circom', '../../../zk/{vault,prove}.ts', '../../server/{ana,shop,limit}.ts'], { query: '?raw', import: 'default', eager: true })
const paths: Record<FileId, string> = {
  'answer.circom': 'circuits/answer.circom', 'Deal.sol': 'contracts/src/Deal.sol', 'SharedList.sol': 'contracts/src/SharedList.sol', 'Verifier.sol': 'contracts/src/Verifier.sol',
  'IKleros.sol': 'contracts/interfaces/IKleros.sol', 'vault.ts': 'zk/vault.ts', 'prove.ts': 'zk/prove.ts', 'ana.ts': 'app/server/ana.ts', 'shop.ts': 'app/server/shop.ts', 'limit.ts': 'app/server/limit.ts',
}
const textOf = (file: FileId) => Object.entries(raw).find(([path]) => path.endsWith(`/${file}`))?.[1] ?? ''
export interface Found { path: string; first: number; lines: { text: string; hot: boolean; note: boolean }[] }
/** The passage as it stands in the repository now, with its line numbers. */
export function find({ file, from, lines, hot }: Passage): Found | null {
  const all = textOf(file).split('\n'), first = from ? all.findIndex((l) => l.trim().startsWith(from)) : 0
  if (first < 0) return null
  const cut = all.slice(first, first + lines), indent = Math.min(...cut.filter((l) => l.trim()).map((l) => l.length - l.trimStart().length))
  return { path: paths[file], first: first + 1, lines: cut.map((l) => ({ text: l.slice(indent), hot: hot.some((h) => l.includes(h)), note: /^\s*(\/\/|\/\*|\*)/.test(l) })) }
}
