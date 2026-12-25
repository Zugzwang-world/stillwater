// The guard on Ana's phone. Every word she says or types comes here first, and only `forAI` ever leaves
// the phone. It works the other way round from a filter: a number is held back unless it is clearly
// money ("under 20 dollars") or a few pieces of clothing ("two shirts"). What follows "my chest is" or
// "my address is" is held back too, whatever it is. No network, no Claude, nothing written down.
import { BIRTHDAY, CHEST, PIN, SHOULDERS, SLEEVE, WAIST, dateOf, facts } from '../facts.ts'
import { EVERYDAY, apart, isForeignNumber, isMisheard, isRoman, isThaiNumber, isThaiRow, misspelled } from './words.ts'

export interface Caught {
  fact: number | null // its number in facts.ts, or null for something the vault has no line for, such as a phone number
  name: string // "Chest", "Full name", "Number"
  said: string // her own words, for her own screen only
  value?: number // as the vault stores it (98.3 cm is 983), when it could be read
  word?: 'name' | 'address' // one of the two facts that are words; `said` is its value
  from: number; to: number // where it stands in her sentence
}
export type Piece = { kind: 'text'; text: string } | ({ kind: 'fact' } & Caught)
export interface Guarded {
  forAI: string // all that goes on to her AI
  caught: Caught[]
  pieces: Piece[] // her sentence in order: join `text` and `said` and it is what she said
}
/** What the guard looks for besides numbers. It is read on the phone and not passed on. */
export interface Hers { facts: Record<number, number | undefined>; words: { name: string; address: string } }

export const NUMBER_KEPT = '[number kept back]'
export const WORDS_KEPT = '[kept back]'

// ---------------------------------------------------------------- numbers, as people say them

const list = (words: string) => new Set(words.split(' '))
const ONES: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, nought: 0, naught: 0, nil: 0 }
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, eigthy: 80, ninety: 90, ninty: 90 }
const BIG: Record<string, number> = { hundred: 100, thousand: 1000, million: 1_000_000 }
const ORDINALS = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth thirtieth'.split(' ')
const VAGUE = list('dozen dozens teens twenties thirties forties fifties sixties seventies eighties nineties hundreds thousands half quarter double triple')
const MONTHS = list('january february march april may june july august september october november december')
const plainWord = (word: string) => word.normalize('NFKC').replace(/[\p{M}\p{Cf}]/gu, '').toLowerCase().replace(/’/g, "'")
const single = (word: string): number | undefined => ONES[word] ?? TENS[word] ?? BIG[word]
const GLUED = new RegExp(`^(?:${[...Object.keys(ONES), ...Object.keys(TENS), ...Object.keys(BIG), 'point', 'and'].sort((a, b) => b.length - a.length).join('|')}){2,}$`)
const NUMBERS = [...Object.keys(ONES), ...Object.keys(TENS), ...Object.keys(BIG)]
const isNumberWord = (word: string) => single(word) !== undefined || VAGUE.has(word) || ORDINALS.indexOf(word) > 4 || GLUED.test(word) || isForeignNumber(word) || misspelled(word, NUMBERS) // "ninetyeight" and "nintey" too
const hasDigit = (word: string) => /\p{N}/u.test(word)

/** Reads a run of number words: "ninety eight point three" is 98.3, "four eight two one" is 4821. */
function valueOf(words: string[]): number | undefined {
  if (words.some(hasDigit)) {
    if (words.length > 1 && !words.includes('point')) return words.every((d) => /^\d$/.test(d)) ? Number(words.join('')) : undefined
    const n = Number(words.map((w) => (w === 'point' ? '.' : w)).join('').replace(/,(?=\d{3}\b)/g, '').replace(',', '.').replace(/[^\d.]+$/, ''))
    return Number.isFinite(n) ? n : undefined
  }
  const at = words.indexOf('point')
  const whole = (at < 0 ? words : words.slice(0, at)).filter((w) => w !== 'and')
  const after = at < 0 ? [] : words.slice(at + 1)
  if (whole.some((w) => single(w) === undefined && w !== 'half') || after.some((w) => single(w) === undefined)) return undefined
  let n = 0
  if (whole.length > 1 && whole.every((w) => ONES[w] < 10)) n = Number(whole.map((w) => ONES[w]).join(''))
  else for (const w of whole) {
    if (w === 'half') n += 0.5
    else if (BIG[w]) n = (n || 1) * BIG[w]
    else if (n && n < 10 && single(w)! >= 10) n = n * 100 + single(w)! // "one sixty"
    else n += single(w)!
  }
  return after.length ? Number(`${n}.${after.map((w) => single(w)).join('')}`) : n
}
/** "ninety eight eighty one" is two numbers, and "four eight two one" is one. */
function split(run: string[]): string[][] {
  if (run.some(hasDigit)) return run.every((w) => hasDigit(w) && w.length > 1) ? run.map((w) => [w]) : [run]
  const parts: string[][] = []
  for (const w of run) {
    const last = parts.at(-1), end = last?.at(-1) ?? ''
    const point = last ? last.indexOf('point') : -1
    const goesOn = w === 'point' || end === 'point' || w === 'and' || end === 'and' || BIG[w] || BIG[end] || (point < 0 ? (TENS[end] || ONES[end] < 10) && ONES[w] < 10 : false)
    if (last && goesOn) last.push(w); else parts.push([w])
  }
  return parts
}

// ---------------------------------------------------------------- what a number is about

type About = { fact: number | null; name: string; word?: 'name' | 'address' }
const ABOUT: [words: string, about: About][] = [
  ['chest bust breast chess', { fact: CHEST, name: 'Chest' }], ['waist waste waistline', { fact: WAIST, name: 'Waist' }],
  ['shoulder shoulders', { fact: SHOULDERS, name: 'Shoulders' }], ['sleeve sleeves arm arms', { fact: SLEEVE, name: 'Sleeve' }],
  ['birthday birthdate birth born dob', { fact: BIRTHDAY, name: 'Birthday' }], ['age aged', { fact: null, name: 'Age' }],
  ['pin passcode', { fact: PIN, name: 'Order PIN' }], ['password code otp cvv', { fact: null, name: 'Code' }],
  ['phone mobile telephone whatsapp', { fact: null, name: 'Phone number' }], ['passport id account iban card', { fact: null, name: 'Document number' }],
  ['email', { fact: null, name: 'Email' }], ['height weight hip hips inseam neck collar thigh foot shoe shoes measurements', { fact: null, name: 'Measurement' }],
  ['name surname', { fact: null, name: 'Full name', word: 'name' }], ['address postcode zip', { fact: null, name: 'Delivery address', word: 'address' }],
]
const known = new Map(ABOUT.flatMap(([words, a]) => words.split(' ').map((w) => [w, a] as const)))
const base = (word: string) => word.replace(/'s$/, '') // "my name's" is "my name is"
const about = { get: (word: string) => known.get(word) ?? known.get(base(word)), has: (word: string) => known.has(base(word)) }
const BODY = new Set<number | null>([CHEST, WAIST, SHOULDERS, SLEEVE])

const LINKS = list("is are was were it's its measures measure measured equals around about of at roughly exactly nearly almost just only number length width size on : = , -")
const VERBS = list("is are was were it's measures measure equals : =")
const UNITS = list('cm cms centimeter centimeters centimetre centimetres mm millimeters millimetres meter meters metre metres inch inches foot feet ft kg kgs kilo kilos kilograms pounds lbs years year yrs degrees percent %')
const MONEY = list('dollar dollars buck bucks usd usdc usdt baht thb euro euros eur')
const SIGNS = list('$ € £ ฿ ₹')
const GARMENTS = list('shirt shirts dress dresses skirt skirts scarf scarves top tops blouse blouses jacket jackets cardigan cardigans sweater sweaters hat hats piece pieces item items option options outfit outfits thing things')
const JOINERS = list('point and oh o then y und et e en')
const HOMOPHONES = list('to too for fore ate won tree sex oh o nein tan fort')
const PHRASE_ENDS = list("and but so because please can could would show find i i'm i'd i'll my which what who do does maybe or")
const HARMLESS = list("big bigger small smaller large larger long longer short shorter wide wider narrow broad slim normal average too very quite a an the bit little rather pretty really usually always often sometimes never not hard difficult easy to fit problem cold bare covered fine ok okay good in on with free private secret mine for medium s m l xl xs xxl your vault there already same loose tight comfortable cotton linen important needed none safe")
const CITY = list('chiang mai thailand bangkok thai')
const PLACES = list("my home me the here there an a place new now house near by old city town center centre area , hotel hostel condo apartment friend friends friend's in on your vault already private secret not needed safe phone monday tuesday wednesday thursday friday saturday sunday tomorrow today time christmas eve them you it with this week everyone us")
const SHORT_FORMS = list('st dr mr mrs ms mt rd ave blvd apt bldg prof jr sr ln')
const SUMS = list('plus minus twice times double thrice half halves halved add added subtract multiplied divided squared reversed backwards')
const CUES = list('budget under below max maximum than spend pay cost costs price cheap cheaper cheapest up')
const LOOKS = list('long short no without puff puffy rolled wide loose big open high round off bare cap lace with') // "long sleeves" is a look and no measurement
const CLOTH = list('linen cotton silk wool cashmere')
const PARTICLES = list("de da del la van von der bin al -")
/** Whether a fact with a number is named there. "Long sleeves" is how a shirt looks and does not count. */
const namesAFact = (words: string[]) => words.some((w, j) => { const a = about.get(w); return a && !a.word && a.name !== 'Email' && !(/^(sleeves?|arms|shoulders?|neck|collar)$/.test(w) && LOOKS.has(words[j - 1])) })

interface Token { text: string; word: string; from: number; to: number }
const SHAPE = /[\p{L}\p{M}\p{Cf}]*\p{N}(?:[\p{L}\p{N}\p{M}\p{Cf}]|[.,:\/'’-](?=\p{N}))*|[\p{L}\p{M}\p{Cf}]+(?:['’][\p{L}\p{M}]+)*|\S/gu
const tokensOf = (text: string): Token[] => [...text.matchAll(SHAPE)].map((m) => ({ text: m[0], word: plainWord(m[0]), from: m.index, to: m.index + m[0].length }))

/** For what her AI said: only a sentence about one of her facts goes through the guard, so its prices stay. */
export const guardAnswer = (text: string) => text.replace(/[^.!?]+(?:[.!?](?!\s|$)[^.!?]*)*[.!?]*\s*/g, (line) => (tokensOf(line).some((t) => about.has(t.word)) ? guard(line).forAI : line))
/** `before` is what she said just before. After "I'll tell you my chest", even "98 dollars" is no price. */
export function guard(text: string, hers?: Hers, before = ''): Guarded {
  const tokens = tokensOf(text)
  type Held = About & { value?: number; words?: true }
  const cut: (Held | undefined)[] = tokens.map(() => undefined)
  const ours = tokens.map(() => false) // what the guard itself wrote earlier is left as it is
  for (const m of text.matchAll(/\[(?:number )?kept back\]/g)) tokens.forEach((t, i) => { if (t.from >= m.index && t.to <= m.index + m[0].length) ours[i] = true })
  const word = (i: number) => (ours[i] ? '[kept]' : tokens[i]?.word ?? '')
  /** Written with a capital letter, and no everyday word: it may be a name. */
  const isName = (i: number) => i >= 0 && i < tokens.length && !cut[i] && !ours[i] && /^\p{Lu}/u.test(tokens[i].text) && tokens[i].text.length > 1 && !EVERYDAY.has(word(i)) && !EVERYDAY.has(base(word(i)))
  const isShort = (i: number) => word(i) === '.' && i + 1 < tokens.length && (SHORT_FORMS.has(word(i - 1)) || /^[a-hj-km-rt-z]$/.test(word(i - 1))) // "St. Mary"
  const isEnd = (i: number) => /^[.!?;]$/.test(word(i)) && !isShort(i)
  const sentence = (i: number) => { let from = i, to = i; while (from > 0 && !isEnd(from - 1)) from--; while (to < tokens.length && !isEnd(to)) to++; return [from, to] as const }
  const odd = tokens.map(() => false) // numbers in disguise
  const hold = (from: number, to: number, a: Held) => { for (let i = from; i < to; i++) if (!ours[i]) cut[i] = a }
  const numberAt = (i: number) => i < tokens.length && !cut[i] && !ours[i] && (hasDigit(word(i)) || hasDigit(tokens[i].text) || isNumberWord(word(i)) || isRoman(tokens[i].text) || odd[i])
  const every = (from: number, to: number, fine: (i: number) => boolean) => { for (let i = from; i < to; i++) if (!fine(i)) return false; return true }

  // A row of Thai numbers in Latin letters, "nighty hate", and a word spelled letter by letter.
  for (let i = 0; i < tokens.length; i++) {
    let end = i
    while (isThaiNumber(word(end)) || (word(end) === '-' && end > i)) end++
    if (isThaiRow(tokens.slice(i, end).map((t) => t.word).filter((w) => w !== '-'))) odd.fill(true, i, end)
    if (isMisheard(word(i), word(i + 1))) odd.fill(true, i, i + 2)
    const letter = (k: number) => /^\p{L}$/u.test(word(k))
    if (!letter(i) || letter(i - 1) || (letter(i - 2) && /^[-.,]$/.test(word(i - 1)))) continue
    let letters = 1, last = i
    for (;;) { if (letter(last + 1)) last++; else if (/^[-.,]$/.test(word(last + 1)) && letter(last + 2)) last += 2; else break; letters++ }
    if (letters > 3) hold(i, last + 1, { fact: null, name: 'Words I cannot check', words: true })
  }

  // 1. An email address or a link is never needed.
  for (const m of text.matchAll(/\S*(?:@|:\/\/|www\.)\S*/g)) tokens.forEach((t, i) => { if (t.from < m.index + m[0].length && t.to > m.index) cut[i] = { fact: null, name: 'Email', words: true } })

  // 2. Every number, unless it is money or a few clothes. One amount and one count may pass in a message.
  // With more of them, with a sum, or beside a fact, she could be spelling something out, so none passes.
  const runFrom = (i: number) => {
    let end = i + 1
    for (;;) { // a run goes on over "point", "and" or a hyphen when another number follows
      if (numberAt(end)) end++
      else if (word(end) === 'and' && word(i - 1) === 'between') break
      else if ((JOINERS.has(word(end)) || word(end) === '-') && numberAt(end + 1)) end += 2
      else break
    }
    return { end, run: tokens.slice(i, end).map((t) => t.word).filter((w) => w !== '-' && w !== 'then') }
  }
  const beside = namesAFact(tokens.map((t, i) => (ours[i] ? '' : t.word))), after = namesAFact(tokensOf(before).map((t) => t.word))
  const amounts = new Set<number>(), counts: number[] = []
  let lower: { n: number; end: number } | undefined // the amount before, for "15 to 20 dollars"
  for (let i = 0; i < tokens.length; i++) {
    if (!numberAt(i)) continue
    const { end, run } = runFrom(i), n = valueOf(run) ?? NaN
    if (isMoney(i, end)) {
      const between = lower ? tokens.slice(lower.end, i).map((t) => t.word).filter((w) => !SIGNS.has(w)) : []
      const range = lower && n > lower.n && (/^(to|or|and|-|–)$/.test(between.join(' ')) || (between.length === 2 && MONEY.has(between[0]) && between[1] === 'to'))
      if (!range) amounts.add(n)
      lower = { n, end }
    } else if (isCount(i, end, run)) counts.push(n)
    i = end - 1
  }
  for (let i = 0; i < tokens.length; i++) {
    if (!numberAt(i)) continue
    const { end, run } = runFrom(i)
    const near = nameBefore(i)
    const direct = near && every(near.at + 1, i, (j) => LINKS.has(word(j))) ? near.a : undefined
    if (allowed(i, end, run, direct)) { i = end - 1; continue }
    let to = end
    while (UNITS.has(word(to)) || (word(to) === 'in' && !/^\p{L}/u.test(word(to + 1))) || /^["”]$/.test(word(to))) to++
    if (word(to) === 'and' && word(to + 1) === 'a' && word(to + 2) === 'half') to += 3
    // "March 12 1998", "the twelfth of March"
    let from = i
    if (MONTHS.has(word(from - 1)) && word(from - 1) !== 'may' || MONTHS.has(word(to)) || (word(to) === 'of' && MONTHS.has(word(to + 1)))) {
      if (MONTHS.has(word(from - 1))) from--
      while (MONTHS.has(word(to)) || numberAt(to) || (/^(of|,|in)$/.test(word(to)) && (MONTHS.has(word(to + 1)) || numberAt(to + 1)))) to++
      hold(from, to, { fact: BIRTHDAY, name: 'Birthday' }); i = to - 1; continue
    }
    const parts = split(run), names = namesBefore(i)
    if (parts.length > 1 && parts.length === names.length && parts.flat().length === end - i) { // "chest, waist: 98 81"
      parts.forEach((part, p) => { const next = p === parts.length - 1 ? to : from + part.length; hold(from, next, { ...names[p], value: stored(names[p], part, false) }); from = next })
      i = to - 1; continue
    }
    const age = /^(year|years|yrs)$/.test(word(end)) || (/^(i'm|am)$/.test(word(i - 1)) && to === end)
    const found = direct ?? nameAfter(to) ?? near?.a
    const a: About = age ? { fact: null, name: 'Age' } : !found || found.word || found.name === 'Email' ? { fact: null, name: 'Number' } : found
    hold(i, to, { ...a, value: stored(a, run, /^(inch|inches|in|"|”)$/.test(word(end)) || /in$/.test(run.at(-1)!)) })
    i = to - 1
  }

  // "the first of April", "April first": elsewhere the small ordinals are no numbers ("the first one").
  for (let i = 0; i < tokens.length; i++) {
    if (cut[i] || ORDINALS.indexOf(word(i)) < 0) continue
    const to = word(i + 1) === 'of' && MONTHS.has(word(i + 2)) ? i + 3 : MONTHS.has(word(i + 1)) && word(i + 1) !== 'may' ? i + 2 : i + 1
    const from = MONTHS.has(word(i - 1)) && word(i - 1) !== 'may' ? i - 1 : i
    if (to > i + 1 || from < i) hold(from, to, { fact: BIRTHDAY, name: 'Birthday' })
  }

  // 3. What follows "my chest is", "my address is" or "I live at", even without a number.
  const NAME: About = { fact: null, name: 'Full name', word: 'name' }, ADDRESS: About = { fact: null, name: 'Delivery address', word: 'address' }
  const IS = /^(is|are|was|were|be|it's|=|:)$/
  const stops = (k: number) => /^(and|but|so|or|what|who|do|can|could|how|where|when|does|did|please|because)$/.test(word(k))
  const isPlain = (k: number, a: About) => !cut[k] && (a.word === 'address' ? CITY.has(word(k)) || PLACES.has(word(k)) : HARMLESS.has(word(k)) || (a.word === 'name' && !isName(k) && EVERYDAY.has(word(k))))
  for (let i = 0; i < tokens.length; i++) {
    if (cut[i] || ours[i]) continue
    let a: About | undefined = about.get(word(i)), start = i + 1
    const parcel = [1, 2, 3, 4].some((k) => /^(parcel|package|delivery)$/.test(word(i - k)))
    if (/^(live|living|lives|stay|staying|based|deliver|delivered|delivering|send|sent|ship|shipped|bring|brought|drop|dropped)$/.test(word(i)) || (/^(goes|go|going|comes)$/.test(word(i)) && parcel)) {
      while (/^(it|this|them|off|over|to|at|on|in|near)$/.test(word(start)) || (/^(the|my)$/.test(word(start)) && /^(parcel|package|shirt|dress|order)$/.test(word(start + 1))) || (/^(parcel|package|shirt|dress|order)$/.test(word(start)) && /^(the|my)$/.test(word(start - 1)))) start++
      if (!tokens.slice(i, start).some((t) => /^(to|at|on|in|near)$/.test(t.word))) continue
      a = ADDRESS
    } else if ((/^(called|named)$/.test(word(i)) && /^(i'm|am|is)$/.test(word(i - 1))) || (word(i) === 'me' && /^calls?$/.test(word(i - 1)) && !/^(on|at|when|if|later|back|tomorrow|soon|by)$/.test(word(start)))) a = NAME
    else if (!a || (word(i) === 'born' && word(start) === 'to')) continue
    else if (word(i) !== base(word(i))) { /* "my name's": what follows is it */ }
    else if (a.word) {
      let verb = start // "my address, if you need it, is ..."
      while (verb < Math.min(i + 10, tokens.length) && !isEnd(verb) && !stops(verb) && !IS.test(word(verb))) verb++
      if (IS.test(word(verb))) start = verb + 1
      else {
        if (word(start) === ',' && isName(start + 1)) start++
        const mine = /^(my|full|first|last|family|delivery|home)$/.test(word(i - 1)) || i === sentence(i)[0]
        if (!isName(start) && !(mine && /^\p{L}/u.test(word(start)) && !LINKS.has(word(start)) && !stops(start) && !PHRASE_ENDS.has(word(start)) && !isPlain(start, a) && !EVERYDAY.has(word(start)))) continue
      }
    } else if (!(VERBS.has(word(start)) || word(i) === 'born' || (a.fact === PIN && HOMOPHONES.has(word(start))))) continue
    while (start < tokens.length && LINKS.has(word(start))) start++
    const loose = !a.word && a.fact !== PIN && a.fact !== BIRTHDAY && a.fact !== null // a measurement: everyday words after it may pass
    let end = start
    while (end < tokens.length && !ours[end] && (!isEnd(end) || (a.word === 'address' && word(end) === ';')) && !(a.word === 'address' ? /^(and|but|so|please)$/.test(word(end))
      : (word(end) === ',' && a.fact !== BIRTHDAY) || (PHRASE_ENDS.has(word(end)) && !(a.fact === PIN && HOMOPHONES.has(word(end)))))) end++
    while (end > start && /^[,'"]$/.test(word(end - 1))) end--
    if (end === start) continue
    if (loose && !every(start, end, (k) => !cut[k])) continue // the number in it is out already
    if (every(start, end, (k) => isPlain(k, a!))) continue
    let value: number | undefined
    for (let k = start; k < end; k++) value ??= cut[k]?.fact === a.fact ? cut[k]?.value : undefined
    hold(start, end, { ...a, value, ...((a.word || a.name === 'Email') && { words: true as const }) })
  }
  // The other way round: "Maria Lopez is my name", "Hillside condo is where I live".
  for (let i = 1; i < tokens.length; i++) {
    if (!/^(is|was)$/.test(word(i))) continue
    let j = i + 1
    while (/^(my|full|home|delivery)$/.test(word(j))) j++
    const a = word(i + 1) === 'where' && /^(i|i'm|we)$/.test(word(i + 2)) ? ADDRESS : j > i + 1 ? about.get(word(j)) : undefined
    if (!a || !(a.word || a.fact === BIRTHDAY)) continue
    let from = i
    while (from > 0 && !isEnd(from - 1) && !cut[from - 1] && !ours[from - 1] && !(word(from - 1) === ',' && a.word !== 'address') && !PHRASE_ENDS.has(word(from - 1)) && !/^(hi|hello|hey|where|this|that|it)$/.test(word(from - 1))) from--
    while (from < i && word(from) === ',') from++
    if (from < i && !every(from, i, (k) => isPlain(k, a))) hold(from, i, { ...a, ...(a.word && { words: true as const }) })
  }
  // "I'm Maria Lopez", "this is Maria", "I go by Maria", "Maria here": only words with a capital letter.
  const nameRun = (from: number) => { let to = from; while (isName(to) || (to > from && (PARTICLES.has(word(to)) || isShort(to)) && isName(to + 1)) || (SHORT_FORMS.has(word(to)) && isShort(to + 1)) || (to > from && isShort(to))) to++; return to }
  for (let i = 0; i < tokens.length; i++) {
    const opens = /^(i'm|im|it's)$/.test(word(i)) || (/^(am|is)$/.test(word(i)) && /^(i|this|it)$/.test(word(i - 1))) || (word(i) === 'by' && /^(go|goes|going)$/.test(word(i - 1))) || (word(i) === 'as' && word(i - 1) === 'known') || /^(heiße|heisse|llamo|m'appelle|appelle|chiamo|chamo)$/.test(word(i))
    const from = opens ? i + 1 : i, to = nameRun(from)
    const two = tokens.slice(from, to).filter((_, k) => isName(from + k)).length > 1 // "for Maria Lopez please", "Name? Maria Lopez."
    if (to > from && (opens || (two && (/^(for|to)$/.test(word(from - 1)) || (from === sentence(i)[0] && to === sentence(i)[1]))) || (word(to) === 'here' && (from === sentence(i)[0] || /^(,|hi|hello|hey)$/.test(word(from - 1)))))) hold(from, to, { ...NAME, words: true })
  }

  // 4. Her own name and address, wherever they stand.
  if (hers) for (const [value, a] of [[hers.words.name, { fact: null, name: 'Full name', word: 'name' }], [hers.words.address, { fact: null, name: 'Delivery address', word: 'address' }]] as [string, About][]) {
    for (const own of value.split(/[^\p{L}\p{N}\p{M}]+/u).map(plainWord)) {
      if (own.length < 3 || CITY.has(own) || /^(road|street|soi|lane|house|floor|the|and|near)$/.test(own)) continue
      const near = own.length > 6 ? 2 : own.length > 4 ? 1 : 0 // "Velasko" and "Ratchapruk" are hers as well
      const isOwn = (w: string) => w === own || (own.length > 4 && w.includes(own)) || (near > 0 && w.length > 3 && !EVERYDAY.has(w) && !HARMLESS.has(w) && !GARMENTS.has(w) && !about.has(w) && apart(w, own) <= near)
      tokens.forEach((t, i) => { if (!cut[i] && !ours[i] && isOwn(base(t.word))) cut[i] = { ...a, words: true } })
    }
    // "Anna" beside "Velasco" is she too.
    const close = (j: number) => isName(j) && (j !== sentence(j)[0] || value.split(' ').some((own) => apart(word(j), plainWord(own)) < 2))
    if (a.word === 'name') for (let i = 0; i < tokens.length; i++) if (cut[i]?.word === 'name') for (const step of [1, -1]) for (let j = i + step; close(j); j += step) cut[j] = { ...a, words: true }
  }
  // 5. Letters the guard cannot read, such as Thai, could hold a number, so they stay here.
  tokens.forEach((t, i) => { if (!cut[i] && /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(t.text)) cut[i] = { fact: null, name: 'Words I cannot check', words: true } })

  /** The last thing named before a place in the same sentence. */
  function nameBefore(i: number) { for (let j = i - 1; j >= 0 && !isEnd(j); j--) { const a = about.get(word(j)); if (a) return { a, at: j } } }
  function nameAfter(i: number) { for (let j = i; j < i + 5 && !isEnd(j) && !/^(,|and|but)$/.test(word(j)); j++) { const a = about.get(word(j)); if (a) return a } }
  /** All the measurements named since the last number. */
  function namesBefore(i: number) { const names: About[] = []; for (let j = i - 1; j >= 0 && !isEnd(j) && !cut[j]; j--) { const a = about.get(word(j)); if (a && BODY.has(a.fact)) names.unshift(a) } return names }

  function allowed(i: number, end: number, run: string[], direct?: About): boolean {
    const [from, to] = sentence(i), words = tokens.slice(from, to).map((t) => t.word), cloth = run.join() === '100' && word(end) === '%' && CLOTH.has(word(end + 1))
    if (direct || (UNITS.has(word(end)) && !cloth) || MONTHS.has(word(end)) || /^(size|number|no|code|digit|pin|am|i'm)$/.test(word(i - 1)) || words.some((w) => SUMS.has(w))) return false
    if (run.length === 1 && run[0] === 'one' && !isMoney(i, end)) return !(from === i && to === end) && !(/^[,-]$/.test(word(end)) && numberAt(end + 1)) && !(/^[,-]$/.test(word(i - 1)) && cut[i - 2]) // "the red one"
    const n = valueOf(run)
    if (beside || n === undefined || isHers(n) || n > 99_999 || /^0\d/.test(run[0]) || run.some((w) => /[:\/]/.test(w))) return false
    if (cloth) return true // "100% linen"
    if (after && !words.some((w) => CUES.has(w))) return false
    return isMoney(i, end) ? amounts.size === 1 && isPrice(n) : counts.length === 1 && isCount(i, end, run)
  }
  function isMoney(i: number, end: number) { return SIGNS.has(word(i - 1)) || MONEY.has(word(end)) || (/^(to|or|and|-|–)$/.test(word(end)) && moneyAt(end + 1)) }
  /** Amounts as people say them: 20, 12.50, 499, 1500. Not 98.3, 983 or 4827. */
  function isPrice(n: number) { return Number.isInteger(n) ? n < 100 || (n < 1000 ? n % 5 === 0 || n % 10 === 9 : n % 50 === 0) : n < 25 }
  /** "two red shirts", "in two days" */
  function isCount(i: number, end: number, run: string[]) {
    const n = valueOf(run)
    if (n === undefined || !Number.isInteger(n) || n < 1 || n > 10) return false
    if (/^(day|days|week|weeks)$/.test(word(end))) return /^(in|for|within)$/.test(word(i - 1))
    for (let j = end; j < end + 4; j++) { if (GARMENTS.has(word(j))) return true; if (/^\P{L}/u.test(word(j)) || about.has(word(j)) || numberAt(j)) return false }
    return false
  }
  function moneyAt(at: number) { let j = at; while (numberAt(j)) j++; return SIGNS.has(word(at)) || (j > at && MONEY.has(word(j))) }
  /** An amount that is also one of her own values stays here, even with a currency after it. */
  function isHers(n: number) {
    return Object.entries(hers?.facts ?? {}).some(([k, v]) => v !== undefined && (BODY.has(Number(k)) ? v === n || Math.abs(v / 10 - n) < 1 : Number(k) === PIN ? v - 10_000 === n : Number(k) === BIRTHDAY && isInDate(n, dateOf(v))))
  }

  /** The year of a birthday, or its day and month in one number. */
  function isInDate(n: number, date: string) { const [y, m, d] = date.split('-').map(Number); return [y, d * 100 + m, m * 100 + d].includes(n) }

  // ---------------------------------------------------------------- the sentence, put together again
  const pieces: Piece[] = [], caught: Caught[] = []
  let at = 0, forAI = ''
  const plain = (to: number) => { if (to > at) { const t = text.slice(at, to); pieces.push({ kind: 'text', text: t }); forAI += t } at = to }
  for (let i = 0; i < tokens.length; i++) {
    const a = cut[i]
    if (!a) continue
    let last = i
    while (cut[last + 1] && (cut[last + 1] === a || (a.words && cut[last + 1]!.name === a.name))) last++
    plain(tokens[i].from)
    const said = text.slice(tokens[i].from, tokens[last].to)
    const value = a.fact === BIRTHDAY ? birthday(said) : a.value
    const one: Caught = { fact: a.fact, name: a.name, said, ...(value !== undefined && { value }), ...(a.word && { word: a.word }), from: tokens[i].from, to: tokens[last].to }
    caught.push(one); pieces.push({ kind: 'fact', ...one })
    forAI += a.words ? WORDS_KEPT : NUMBER_KEPT
    at = one.to; i = last
  }
  plain(text.length)
  return { forAI: forAI.replace(/\p{Cf}/gu, ''), caught, pieces }
}

/** The value as the vault keeps it, or nothing when it does not look like one. */
function stored(a: About, run: string[], inches: boolean): number | undefined {
  if (a.fact === PIN) return facts[PIN].read(run.map((w) => (hasDigit(w) ? w : String(single(w) ?? 'x'))).join('')) ?? undefined
  const n = valueOf(run)
  return n === undefined || !BODY.has(a.fact) ? undefined : facts[a.fact!].read(String(inches ? Math.round(n * 25.4) / 10 : n)) ?? undefined
}
/** "12 March 1998", "March 12th, 1998" or "1998-03-12". Other orders are not clear, so she types them. */
function birthday(said: string): number | undefined {
  const iso = said.match(/\d{4}-\d{2}-\d{2}/)?.[0]
  if (iso) return facts[BIRTHDAY].read(iso) ?? undefined
  const words: string[] = said.toLowerCase().match(/[a-z]+|\d+/g) ?? []
  const month = [...MONTHS].findIndex((m) => words.includes(m)) + 1
  const year = words.find((w) => /^(19|20)\d\d$/.test(w)), day = words.find((w) => /^\d{1,2}$/.test(w))
  return month && year && day ? facts[BIRTHDAY].read(`${year}-${String(month).padStart(2, '0')}-${day.padStart(2, '0')}`) ?? undefined : undefined
}
