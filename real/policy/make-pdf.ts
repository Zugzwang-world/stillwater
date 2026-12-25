// Makes the PDF that the jurors open, with real text in it, from the .md file beside it.
//   node real/policy/make-pdf.ts        needs Google Chrome (or its path in CHROME)
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const at = (name: string) => fileURLToPath(new URL(name, import.meta.url))
const inline = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>')
const body = readFileSync(at('shirt-size-policy.md'), 'utf8').trim().split(/\n\n+/)
  .map((p) => (p.startsWith('# ') ? `<h1>${inline(p.slice(2))}</h1>` : `<p>${inline(p)}</p>`)).join('\n')
const page = join(mkdtempSync(join(tmpdir(), 'policy-')), 'policy.html')
writeFileSync(page, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Clothing size disputes: policy for jurors</title>
<style>@page { size: A4; margin: 22mm } body { font: 11.5pt/1.5 Georgia, serif; color: #111 } h1 { font-size: 19pt } p { margin: 0 0 9pt }</style>${body}</html>`)
execFileSync(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless', '--no-pdf-header-footer', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'chrome-'))}`, `--print-to-pdf=${at('shirt-size-policy.pdf')}`, `file://${page}`], { stdio: 'ignore', timeout: 40_000 })
console.log('Made real/policy/shirt-size-policy.pdf')
