// Puts the rules for the jurors, or photos of the shirt, on IPFS through Kleros' own free upload, so
// that jurors can open them. Whatever goes up is public for good.
//   node real/upload.ts <file> [<file> ...] [go]      a .pdf, or photos (.jpg, .png, .heic)
// A photo is made anew first: turned the right way up, at most 2400 pixels, with the place and the
// phone's data left out. The new photos are in real/.state/photos. Needs ImageMagick for photos.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ARBITRUM, Refused, ipfs, sleep, tooEarly } from './shared.ts'

const UPLOAD = 'https://kleros-api.netlify.app/.netlify/functions/upload-to-ipfs?operation=evidence&pinToGraph=false'
const MOST = 4_000_000 // bytes. The upload takes a little more than this
const folder = new URL('.state/photos/', import.meta.url)
const magick = (args: string[]) => execFileSync('magick', args, { encoding: 'utf8', timeout: 30_000 })

/** A copy with nothing in it but the picture. */
export function cleanPhoto(path: string): string {
  mkdirSync(folder, { recursive: true })
  const out = fileURLToPath(new URL(`${basename(path, extname(path)).replace(/[^\w-]/g, '-')}.jpg`, folder))
  magick([`${path}[0]`, '-auto-orient', '-resize', '2400x2400>', '-strip', '-quality', '86', out])
  const left = magick(['identify', '-format', '%[EXIF:*]%[IPTC:*]%[XMP:*]', out]).trim()
  if (left) throw new Refused(`This photo still carries data about the phone or the place: ${out}`)
  return out
}

export function prepare(path: string): { file: string; type: string; bytes: Buffer } {
  const full = resolve(path)
  if (!existsSync(full)) throw new Refused(`There is no file at ${path}.`)
  const kind = extname(full).toLowerCase()
  const photo = ['.jpg', '.jpeg', '.png', '.heic', '.heif'].includes(kind)
  if (!photo && kind !== '.pdf') throw new Refused(`${basename(path)} is not a photo or a PDF.`)
  const file = photo ? cleanPhoto(full) : full
  const bytes = readFileSync(file)
  if (bytes.length > MOST) throw new Refused(`${basename(file)} is ${(bytes.length / 1e6).toFixed(1)} MB. ${MOST / 1e6} MB is the most.`)
  return { file, type: photo ? 'image/jpeg' : 'application/pdf', bytes }
}

async function upload({ file, type, bytes }: ReturnType<typeof prepare>): Promise<string> {
  const form = new FormData()
  form.append('file', new Blob([new Uint8Array(bytes)], { type }), basename(file))
  const reply = await fetch(UPLOAD, { method: 'POST', body: form, signal: AbortSignal.timeout(60_000) })
  const { cids } = await reply.json().catch(() => ({})) as { cids?: string[] }
  if (!reply.ok || !cids?.[0]) throw new Refused(`Kleros' upload did not take ${basename(file)} (answer ${reply.status}). Nothing else was done. Try once more, or use another way to put it on IPFS.`)
  return ipfs(cids[0])
}

/** The file has to come back the same from the address the jurors use. */
async function comesBack(path: string, bytes: Buffer): Promise<boolean> {
  for (let i = 0; i < 6; i++) {
    const back = await fetch(`https://cdn.kleros.link${path}`, { signal: AbortSignal.timeout(10_000) }).then(async (r) => (r.ok ? Buffer.from(await r.arrayBuffer()) : null), () => null)
    if (back) return back.equals(bytes)
    await sleep(3000)
  }
  return false
}

if (import.meta.main) {
  try {
    const paths = process.argv.slice(2).filter((a) => a !== 'go')
    if (!paths.length) throw new Refused('Say which file: node real/upload.ts <file> [<file> ...] [go]')
    const files = paths.map(prepare)
    const go = process.argv.includes('go')
    if (go && tooEarly(ARBITRUM, Date.now() / 1000)) throw new Refused('Too early. Nothing goes up before the event opens, at 9:00 in Chiang Mai on 26 December.')
    console.log(`${go ? 'Uploading now' : 'This will put on IPFS, public for good'}:`)
    for (const { file, bytes } of files) console.log(`  - ${file}, ${(bytes.length / 1e6).toFixed(2)} MB`)
    if (!go) console.log('\nLook at each file first. No faces, no street address, no parcel label. To do it, add the word go at the end.')
    else {
      const done = await Promise.all(files.map(async (f) => ({ name: basename(f.file), path: await upload(f), bytes: f.bytes })))
      const fine = await Promise.all(done.map((d) => comesBack(d.path, d.bytes)))
      mkdirSync(folder, { recursive: true })
      const list = new URL('uploaded.json', folder)
      const before = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : {}
      writeFileSync(list, JSON.stringify({ ...before, ...Object.fromEntries(done.map((d) => [d.name, d.path])) }, null, 1) + '\n')
      console.log('')
      done.forEach((d, i) => console.log(`${d.name}\n  ${d.path}\n  ${fine[i] ? 'opens fine at' : 'CAREFUL: did not come back yet from'} https://cdn.kleros.link${d.path}`))
    }
  } catch (error) {
    console.error(error instanceof Refused ? error.message : `That did not work: ${String((error as Error).message ?? error).slice(0, 300)}`)
    process.exit(1)
  }
}
