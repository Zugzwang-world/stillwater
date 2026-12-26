// Puts a file where the jurors can open it: on IPFS, through Kleros' own free upload. Public for good.
// The same bytes always have the same address there, so nothing is uploaded twice.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { no, sleep, type Net } from './net.ts'

const UPLOAD = 'https://kleros-api.netlify.app/.netlify/functions/upload-to-ipfs?operation=evidence&pinToGraph=false'
export const GATEWAY = 'https://cdn.kleros.link'
const types: Record<string, string> = { json: 'application/json', md: 'text/markdown', jpg: 'image/jpeg' }
export const nameOf = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex')
export const jsonBytes = (value: unknown) => Buffer.from(JSON.stringify(value, null, 2) + '\n')

/** Where these bytes are, if they are up already. */
export const isUp = (net: Net, bytes: Buffer): string | undefined => net.state().uploads[nameOf(bytes)]

export async function put(net: Net, name: string, bytes: Buffer): Promise<string> {
  const there = isUp(net, bytes)
  if (there) return there
  if (bytes.length > 4_000_000) no(`${name} is too large for the upload.`)
  let path: string
  if (net.practice) {
    // A rehearsal uploads nothing. The files stay here, under a name that looks like the real ones.
    path = `/ipfs/practice-${nameOf(bytes).slice(0, 16)}`
    mkdirSync(new URL('files/', net.here), { recursive: true })
    writeFileSync(new URL(`files/${path.slice(6)}-${name}`, net.here), bytes)
  } else {
    const form = new FormData()
    form.append('file', new Blob([new Uint8Array(bytes)], { type: types[name.split('.').pop()!] ?? 'application/octet-stream' }), name)
    const reply = await fetch(UPLOAD, { method: 'POST', body: form, signal: AbortSignal.timeout(60_000) }).catch(() => no(`The upload of ${name} got no answer. Try again.`))
    const { cids } = await reply.json().catch(() => ({})) as { cids?: string[] }
    if (!reply.ok || !cids?.[0]) no(`Kleros' upload did not take ${name} (answer ${reply.status}). Try again.`)
    path = `/ipfs/${cids![0].replace(/^\/?(ipfs\/)?/, '')}`
    if (!/^\/ipfs\/(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{58,})(\/[\w.-]+)*$/.test(path)) no(`Kleros' upload answered with something that is not an address: ${path}`)
    // It has to come back the same from the address the jurors use.
    let back: Buffer | null = null
    for (let i = 0; i < 8 && !back; i++) {
      back = await fetch(GATEWAY + path, { signal: AbortSignal.timeout(15_000) }).then(async (r) => (r.ok ? Buffer.from(await r.arrayBuffer()) : null), () => null)
      if (!back) await sleep(3000)
    }
    if (!back?.equals(bytes)) no(`${name} is up at ${path}, but it did not come back the same yet. Wait a minute and try again.`)
    console.log(`${new Date().toTimeString().slice(0, 8)}  ${name} is public at ${GATEWAY}${path}`)
  }
  net.change((s) => { s.uploads[nameOf(bytes)] = path })
  return path
}

/** A copy of a photo with nothing in it but the picture: no place, no phone, the right way up. */
const cleaned = new Map<string, Buffer>()
export function cleanPhoto(file: URL): Buffer {
  const seen = cleaned.get(file.href)
  if (seen) return seen
  const magick = (args: string[]) => execFileSync('magick', args, { encoding: 'utf8', timeout: 30_000 })
  const folder = new URL('clean/', file), out = fileURLToPath(new URL(`${file.pathname.split('/').pop()!.replace(/\.\w+$/, '')}.jpg`, folder))
  if (!existsSync(out)) {
    mkdirSync(folder, { recursive: true })
    magick([`${fileURLToPath(file)}[0]`, '-auto-orient', '-resize', '2000x2000>', '-strip', '-quality', '86', out])
  }
  if (magick(['identify', '-format', '%[EXIF:*]%[IPTC:*]%[XMP:*]', out]).trim()) no('This photo still carries data about the phone or the place.')
  cleaned.set(file.href, readFileSync(out))
  return cleaned.get(file.href)!
}
