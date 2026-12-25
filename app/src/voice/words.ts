// The word lists the guard needs besides English numbers: numbers in other languages and in disguise,
// everyday words that are nobody's name, and how far two spellings are apart.

const list = (words: string) => new Set(words.split(/\s+/))

// Numbers in the languages people around Ana speak. Words that are also everyday English are left out ("due", "once", "six").
const FOREIGN = list(`null eins zwei drei vier fünf funf fuenf sechs sieben acht neun zehn zwölf zwolf zwoelf
  uno dos tres cuatro cinco seis siete ocho nueve diez doce trece catorce quince veinte treinta cuarenta cincuenta sesenta setenta ochenta noventa cien ciento
  deux trois quatre cinq sept huit neuf dix onze douze treize quatorze vingt vingts trente quarante cinquante soixante mille
  tre quattro cinque sei sette otto nove dieci undici dodici venti trenta quaranta cinquanta sessanta settanta ottanta novanta cento
  dois três quatro sete oito dez vinte trinta quarenta cinquenta sessenta oitenta
  twee drie vijf zes zeven negen tien twaalf twintig dertig veertig vijftig zestig zeventig tachtig negentig`)
const GERMAN = /^(?:ein|eins|zwei|drei|vier|f(?:ü|u|ue)nf|sech|sechs|sieb|sieben|acht|neun|zehn|elf|zw(?:ö|o|oe)lf|und|zwanzig|drei(?:ß|ss)ig|vierzig|f(?:ü|u|ue)nfzig|sechzig|siebzig|achtzig|neunzig|hundert|tausend)+(?:s?te[rnsm]?)?$/
const GERMAN_BIG = /(?:zehn|zig|(?:ß|ss)ig|hundert|tausend|zw(?:ö|o|oe)lf|acht|neun|sieben|sechs|vier|drei)/
const GLUED = /^(?:veinti\p{L}+|dieci(?:s|o|n)\p{L}+|(?:vent|trent|quarant|cinquant|sessant|settant|ottant|novant)[aei]?(?:un|uno|due|tre|quattro|cinque|sei|sette|otto|nove)|(?:een|twee|drie|vier|vijf|zes|zeven|acht|negen)[eë]n(?:twintig|dertig|veertig|vijftig|zestig|zeventig|tachtig|negentig))$/u
export const isForeignNumber = (word: string) => FOREIGN.has(word) || GLUED.test(word) || (GERMAN.test(word) && GERMAN_BIG.test(word) && word !== 'elf')

// Thai numbers in Latin letters. Alone, most of them are English words, so it takes a row of them.
const THAI = list('soon suun nueng neung song sam saam si sii see ha haa hok chet jet jed paet paed pad kao gao sip yi yisip roi et')
const THAI_SURE = list('nueng neung saam hok chet paet paed kao gao sip yisip')
export const isThaiRow = (row: string[]) => row.length > 1 && new Set(row).size > 1 && row.some((w) => THAI_SURE.has(w))
export const isThaiNumber = (word: string) => THAI.has(word)

const ROMAN = /^(?=.)M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})$/
const NOT_ROMAN = list('I V L M C D X XL XXL XXXL XXX MIX CD DM DI LI MD DC MC CV MI ML MM CC VI DIX')
/** "XCVIII", and "xcviii" when it is long enough to be no word. */
export const isRoman = (text: string) => (ROMAN.test(text) && !NOT_ROMAN.has(text)) || (text.length > 3 && ROMAN.test(text.toUpperCase()) && !NOT_ROMAN.has(text.toUpperCase()))

const squeezed = (word: string) => word.replace(/(.)\1+/g, '$1')
const sorted = (word: string) => [...word].sort().join('')
/** "nintey", "eigthy", "ninetyish": a number word with its letters mixed up, doubled, or with a tail. */
export function misspelled(word: string, numbers: string[]): boolean {
  const root = word.replace(/(?:-?ish|something|odd|plus)$/, '')
  if (root !== word && numbers.includes(root)) return true
  return word.length > 3 && word !== 'there' && numbers.some((n) => n.length > 3 && n[0] === word[0] && (sorted(n) === sorted(word) || squeezed(n) === squeezed(word)))
}
/** "nighty hate" is how a machine hears ninety eight. */
export const isMisheard = (word: string, next: string) => /^(nighty|mighty|naughty|knighty|nitty|haiti|weighty)$/.test(word) && /^(hate|ate|wait|weight|won|tree|sicks|sex|heaven|nein|fife)$/.test(next)

/** How many letters have to change, be added, go, or swap places. Stops counting above 2. */
export function apart(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)]
  for (let i = 1; i <= a.length; i++) {
    rows[i] = [i]
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1)
    }
  }
  return rows[a.length][b.length]
}

/** Words that may stand after "I'm" or "this is" with a capital letter and are nobody's name. */
export const EVERYDAY = list(`a about actually after afraid all allergic almost also always american an and any anything are around as asian at australian back big blue both british budget busy but buying by
  can canadian cardigan cheap cheaper cheapest chiang chinese christmas closer cold come cool cotton could curious curvy dear definitely do does done dress dutch else english european eve everything excited exactly fine flexible for free french
  friday from fun german getting give glad going good got great green happy has have haven't hello her here here's hey hi his hoping hot house how i i'd i'll i'm i've if in indigo interested into is it it's italian jacket january february march april may june july august
  september october november december japanese just keep kind knits lantern large late less let let's light like linen looking lost love lovely mai make maybe medium moat monday more moving my new nice no nobody none normal not nothing now of off ok okay on one only
  open or our out over perfect petite picky pick planning please pregnant pretty put quite ready really red remember right saturday save say scarf searching season send she shirt shop shopping short should show silk size skinny slim small so some someone something sorry spanish
  staying still sunday super sure take tall tell thai thailand thanks that that's the their them then there these they thinking this those thread thursday tired to today tomorrow tonight too tourist travelling traveling try trying tuesday two under unsure use usually vegan vegetarian very
  visiting want was we wearing wednesday well were what what's when where which while white who why with won't wondering worried would write wrong yes year year's years you your xs s m l xl xxl bangkok usd usdc usdt baht
  christian buddhist muslim jewish hindu catholic river club
  chest waist shoulders sleeve sleeves size birthday name address pin number vault christmas'`)
