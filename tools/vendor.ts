// Puts the real shop into the site: its shirt, its size chart and its photos.
//   npm run vendor -- <folder>          a folder with photos named shirt, label and tape, and chart.txt
//   npm run vendor -- --made-up         back to the invented shop
// Without a chart in the folder it writes a form to fill in. Nothing changes until every number is
// fine. Photos are made anew first, without the place and the phone's data. Nothing is sent anywhere.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { basename, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ana } from '../attack/ana.ts'
import { bodyParts, garmentWords, madeUp, vendor as current, type BodyPart, type PhotoKind, type Range, type SizeRow, type Vendor } from '../app/src/vendor/vendor.ts'
import { readOffer } from '../real/offer.ts'
import { Refused } from '../real/shared.ts'
import { cleanPhoto } from '../real/upload.ts'

const at = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url))
const vendorFile = at('app/src/vendor/vendor.json'), photoFolder = at('app/public/vendor/'), offerFile = at('real/offer.json')
const kinds: Record<PhotoKind, string> = { shirt: 'the whole shirt, laid flat', label: 'the size label', tape: 'a tape measure across the chest' }
const MOST_REAL = 5 // USDC in the real order, as in real/offer.ts
const parts = Object.keys(bodyParts) as BodyPart[]

// ---------------------------------------------------------------- the chart, as a person writes it

const rangeWords = (row: Record<string, Range>) => Object.entries(row).map(([part, [low, high]]) => `${part} ${low} to ${high}`).join(', ')
const form = (v: Vendor) => `# Fill this in with the shop's own words and numbers, then run the same command again.
# Numbers are in cm. If the shop's chart is in inches, write "units: inches".
shop: ${v.shop}
what: ${v.what}
item: ${v.item}
colour: ${v.colour ?? ''}
# The same colour as a number for the drawings, for example #9b1b3c for a deep red.
tint: ${v.tint ?? ''}
material: ${v.material ?? ''}
origin: ${v.origin ?? ''}
delivery: ${v.delivery ?? ''}
# The price on the site, in USDC. The real order may cost ${MOST_REAL} at most, so it can have its own price.
price: ${v.price}
real price: ${Math.min(v.price, 3)}
units: cm
# The size on the label of the shirt in the photos.
this shirt: ${v.thisShirt}

# For each size: the body it is made for, and the shirt itself, measured all the way around.
${Object.entries(v.sizes).map(([size, row]) => `size ${size}\nbody: ${rangeWords(row.body as Record<string, Range>)}\nshirt: ${rangeWords(row.garment)}\n`).join('\n')}`

const bodyNames: Record<string, string> = { bust: 'chest', shoulder: 'shoulders', sleeves: 'sleeve' }
const garmentNames: Record<string, string> = { bust: 'chest', shoulder: 'shoulders', sleeve: 'sleeves' }
const topLines = ['shop', 'what', 'item', 'colour', 'tint', 'material', 'origin', 'delivery', 'price', 'real price', 'units', 'this shirt']

/** Reads the form. Every mistake is collected, so that one look is enough. */
export function readChart(text: string): { given: Vendor; realPrice?: number; wrong: string[] } {
  const wrong: string[] = []
  const top: Record<string, string> = {}
  const sizes: Record<string, SizeRow> = {}
  let name = ''
  const inches = /^\s*units?\s*:\s*inch/im.test(text)
  const cm = (words: string) => { const n = Number(words.replace(',', '.')); return Math.round((inches ? n * 2.54 : n) * 10) / 10 }
  const ranges = (words: string, where: string, names: Record<string, string>) => {
    const found: Record<string, Range> = {}
    for (const piece of words.split(/[;,](?!\d)/).map((s) => s.trim()).filter(Boolean)) {
      const m = piece.match(/^([a-z ]+?)\s*:?\s*(\d+(?:[.,]\d+)?)\s*(?:cm)?\s*(?:(?:to|-|–|—)\s*(\d+(?:[.,]\d+)?)\s*(?:cm)?)?$/i)
      if (!m) { wrong.push(`${where}: "${piece}" is not readable. Write it like this: chest 94 to 102.`); continue }
      const part = m[1].trim().toLowerCase()
      found[names[part] ?? part] = [cm(m[2]), cm(m[3] ?? m[2])]
    }
    return found
  }
  for (const line of text.split(/\r?\n/).map((l) => l.trim())) {
    if (!line || line.startsWith('#')) continue
    const size = line.match(/^size\s*:?\s+(\S.*?):?$/i)
    if (size) { name = size[1]; if (sizes[name]) wrong.push(`Size ${name} is there twice.`); sizes[name] = { body: {}, garment: {} }; continue }
    const m = line.match(/^([a-z ]+?)\s*:\s*(.*)$/i)
    if (!m) { wrong.push(`This line is not readable: ${line}`); continue }
    const key = m[1].toLowerCase(), value = m[2].trim()
    if (name && key === 'body') sizes[name].body = ranges(value, `Size ${name}, body`, bodyNames)
    else if (name && (key === 'shirt' || key === 'garment')) sizes[name].garment = ranges(value, `Size ${name}, shirt`, garmentNames)
    else top[key === 'color' ? 'colour' : key] = value
  }
  for (const key of Object.keys(top)) if (!topLines.includes(key)) wrong.push(`"${key}" is not known here. Is it a typing mistake?`)
  const number = (key: string) => (top[key] ? Number(top[key].replace(',', '.').replace(/\s*usdc?$/i, '')) : NaN)
  const words = (key: string) => (top[key] ? { [key]: top[key] } : {})
  const given: Vendor = {
    placeholder: false, shop: top.shop ?? '', what: top.what || 'A shop in Chiang Mai', item: (top.item ?? '').toLowerCase(),
    ...words('colour'), ...words('tint'), ...words('material'), ...words('origin'), price: number('price'), ...words('delivery'),
    thisShirt: top['this shirt'] ?? '', sizes, photos: {},
  }
  return { given, realPrice: top['real price'] ? number('real price') : undefined, wrong }
}

// ---------------------------------------------------------------- the same rules as the real offer

const realOffer = (v: Vendor, size: string, price: number) => ({ shop: v.shop, item: v.item, size, price, body: v.sizes[size].body, garment: garmentWords(v.sizes[size]) })

export function mistakes(v: Vendor, realPrice?: number): string[] {
  const wrong = new Set<string>()
  if (!Object.keys(v.sizes).length) wrong.add('There is no size yet. Write "size M", then a line "body:" and a line "shirt:".')
  if (!(v.price >= 0.01 && v.price < 1000)) wrong.add('"price" has to be a number in USDC, for example 12.50.')
  if (v.tint ? !/^#[0-9a-f]{6}$/i.test(v.tint) : v.colour) wrong.add('"tint" has to be the colour as a number, for example #9b1b3c. The drawings of the shirt use it.')
  if (!v.thisShirt) wrong.add('"this shirt" is missing: the size on the label of the shirt in the photos.')
  else if (!v.sizes[v.thisShirt]) wrong.add(`"this shirt" is ${v.thisShirt}, but the chart has ${Object.keys(v.sizes).join(', ') || 'no size'}.`)
  if (realPrice === undefined && v.price > MOST_REAL) wrong.add(`The real order may cost ${MOST_REAL} USDC at most, and the price is ${v.price}. Add a line "real price: 3".`)
  for (const [size, row] of Object.entries(v.sizes)) {
    if (!Object.keys(row.body).length) { wrong.add(`Size ${size}: "body" is missing. Ask the shop which bodies this size is made for, in cm.`); continue }
    if (!Object.keys(row.garment).length) { wrong.add(`Size ${size}: "shirt" is missing. Measure the shirt itself, or take the shop's own numbers.`); continue }
    try { readOffer(JSON.stringify(realOffer(v, size, realPrice ?? Math.min(v.price || 1, MOST_REAL)))) } catch (error) {
      if (!(error instanceof Refused)) throw error
      for (const line of error.message.split('\n').slice(1).map((l) => l.replace(/^\s*- /, ''))) wrong.add(/^"(shop|item|price)"/.test(line) ? line.replace('"price"', '"real price"') : `Size ${size}: ${line}`)
    }
    for (const [part, [low, high]] of Object.entries(row.garment)) if (!(low >= 5 && high <= 250 && high >= low)) wrong.add(`Size ${size}, shirt: "${part} ${low} to ${high}" cannot be right in cm.`)
    const body = row.body.chest, shirt = row.garment.chest
    if (body && shirt && shirt[1] < body[1]) wrong.add(`Size ${size}: the shirt's chest (${shirt.join(' to ')} cm) is smaller than the body it is for (${body.join(' to ')} cm). Was it measured flat, from side to side? Then write twice that number.`)
  }
  return [...wrong]
}

// ---------------------------------------------------------------- the photos

const photoTypes = ['.jpg', '.jpeg', '.png', '.heic', '.heif']
function findPhotos(folder: string) {
  const all = readdirSync(folder).filter((f) => photoTypes.includes(extname(f).toLowerCase()) && !f.startsWith('.'))
  const named = (Object.keys(kinds) as PhotoKind[]).flatMap((kind): [PhotoKind, string][] => { const found = all.find((f) => f.toLowerCase().includes(kind)); return found ? [[kind, found]] : [] })
  return { named, unused: all.filter((f) => !named.some(([, file]) => file === f)) }
}
/** Clean as for the jurors, then a smaller one for the site. */
function forTheSite(path: string, kind: PhotoKind) {
  const clean = cleanPhoto(path)
  const out = join(photoFolder, `${kind}.jpg`)
  execFileSync('magick', [clean, '-resize', '1600x1600>', '-strip', '-interlace', 'Plane', '-quality', '82', out], { timeout: 30_000 })
  return { clean, name: basename(out), kb: Math.round(statSync(out).size / 1000) }
}

const list = (lines: string[]) => lines.map((line) => `  - ${line}`).join('\n')

function main(arg?: string) {
  if (arg === '--made-up') {
    copyFileSync(at('app/src/vendor/made-up.json'), vendorFile)
    for (const kind of Object.keys(kinds)) rmSync(join(photoFolder, `${kind}.jpg`), { force: true })
    return console.log('The site shows the invented shop again. Next: npm run snapshot, and npm run record-talks if the talks were recorded with another shop.')
  }
  if (!arg) throw new Refused('Say which folder: npm run vendor -- <folder with the photos and chart.txt>')
  const folder = resolve(arg)
  if (!existsSync(folder) || !statSync(folder).isDirectory()) throw new Refused(`There is no folder at ${arg}.`)

  const chartFile = readdirSync(folder).find((f) => extname(f).toLowerCase() === '.txt' && !f.startsWith('.'))
  let next: Vendor = current
  let real: { json: string; price: number } | undefined
  if (chartFile) {
    const { given, realPrice, wrong } = readChart(readFileSync(join(folder, chartFile), 'utf8'))
    if (given.shop === madeUp.shop && JSON.stringify(given.sizes) === JSON.stringify(madeUp.sizes)) throw new Refused(`${chartFile} still holds the made-up shop. Put the real name and numbers in. Nothing was changed.`)
    const all = [...wrong, ...mistakes(given, realPrice)]
    if (all.length) throw new Refused(`${chartFile} needs a correction. Nothing was changed.\n${list(all)}`)
    next = { ...given, photos: current.photos }
    const price = realPrice ?? given.price
    real = { price, json: JSON.stringify(realOffer(given, given.thisShirt, price), null, 2) + '\n' }
    readOffer(real.json) // once more, exactly as the real run will read it
  }

  const { named, unused } = findPhotos(folder)
  const photos = { ...next.photos }
  const done: string[] = [], missing: string[] = []
  for (const [kind, file] of named) {
    const { clean, name, kb } = forTheSite(join(folder, file), kind)
    photos[kind] = name
    done.push(`${file} is now the ${kind} photo on the site (${kb} KB), without the place and the phone's data. The larger one for the jurors: ${clean}`)
  }
  if (real || named.length) writeFileSync(vendorFile, JSON.stringify({ ...next, photos }, null, 2).replace(/\[\s+([\d.]+),\s+([\d.]+)\s+\]/g, '[$1, $2]') + '\n')
  if (real) {
    writeFileSync(offerFile, real.json)
    done.push(`The site sells the ${next.item} from ${next.shop}: sizes ${Object.keys(next.sizes).join(', ')}, ${next.price.toFixed(2)} USDC.`)
    done.push(`real/offer.json holds the real offer: size ${next.thisShirt}, ${real.price.toFixed(2)} USDC.`)
  } else if (current.placeholder) {
    writeFileSync(join(folder, 'chart.txt'), form(madeUp))
    missing.push(`The size chart. The shop and its numbers on the site are still made up. A form is now in ${join(folder, 'chart.txt')}. Fill it in and run this again.`)
  }
  for (const [kind, what] of Object.entries(kinds) as [PhotoKind, string][]) if (!photos[kind]) missing.push(`A photo of ${what}. Put the word "${kind}" in its name. Until then the site shows a drawing that says it is a placeholder.`)
  if (done.length) console.log(`Done:\n${list(done)}`)
  if (missing.length) console.log(`\nStill missing:\n${list(missing)}`)
  if (unused.length) console.log(`\nNot used, because the name says neither shirt nor label nor tape: ${unused.join(', ')}`)

  if (real) {
    const facts = ana.mm as Record<BodyPart, number>
    const fits = Object.entries(next.sizes).filter(([, { body }]) => parts.every((p) => !body[p] || (facts[p] >= body[p][0] * 10 && facts[p] <= body[p][1] * 10))).map(([size]) => size)
    if (!fits.length) console.log(`\nCAREFUL: Ana, the invented customer, fits no size of this chart, so her order on the site would end without a proof. She has ${parts.map((p) => `${p} ${facts[p] / 10}`).join(', ')} cm.`)
    else console.log(`\nAna, the invented customer, fits size ${fits.join(' and ')}.${fits.includes(next.thisShirt) ? '' : ` CAREFUL: the shirt in the photos is size ${next.thisShirt}, so the site and the real order show different sizes.`}`)
  }
  if (done.length) console.log(`\nLook at each photo now: no faces, no street address, no parcel label. The site shows them to everyone.\n\nThe site shows the new shirt from now on. Next:
  1. npm run practice        start the app here anew, and leave it running
  2. npm run record-talks    so that the recorded conversations are about the new shirt, about 40 small calls to Claude
  3. npm run snapshot        a new start for the practice chain in the page. It takes several minutes, and the site works without it
  4. node real/offer.ts      shows the real offer. It sends nothing without the word go`)
}

if (import.meta.main) {
  try { main(process.argv[2]) } catch (error) {
    if (!(error instanceof Refused)) throw error
    console.error(error.message); process.exit(1)
  }
}
