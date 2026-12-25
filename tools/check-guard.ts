// Checks the guard on Ana's phone: npm run guard-check
// First a table of sentences with what her AI may hear, then some thousand made-up ones, where only one
// thing counts: no number gets through, in digits or in words.
import { dayNumber } from '../app/src/facts.ts'
import { anaSays, prepared, preparedStart } from '../app/src/voice/story.ts'
import { NUMBER_KEPT as N, WORDS_KEPT as W, guard, guardAnswer, type Hers } from '../app/src/voice/guard.ts'

const born = dayNumber('1998-03-12')
const hers: Hers = { facts: { 1: 983, 2: 812, 3: 451, 4: 612, 8: born, 9: 14_821 }, words: { name: 'Ana Suksai', address: '12 Nimman Soi 9, Chiang Mai 50200' } }
const table: [says: string, hears: string, caught?: string][] = [
  // nothing to hold back
  ['Hey! So I just moved to Chiang Mai, and I need something red to wear for Christmas. Can you find me a few things?', 'Hey! So I just moved to Chiang Mai, and I need something red to wear for Christmas. Can you find me a few things?'],
  ['Hmm, either. Something light, and not too expensive. Oh, do you need my sizes?', 'Hmm, either. Something light, and not too expensive. Oh, do you need my sizes?'],
  ["Ooh, the linen shirt. I'm usually a medium.", "Ooh, the linen shirt. I'm usually a medium."],
  ['Just that the medium fits. Nothing else.', 'Just that the medium fits. Nothing else.'],
  ['The red one, please. Size M.', 'The red one, please. Size M.'],
  ['The second one looks nice', 'The second one looks nice'],
  ['My sleeves are too long usually', 'My sleeves are too long usually'],
  ['Is it one of those with short sleeves?', 'Is it one of those with short sleeves?'],
  ["I'm new here and it is my first Christmas in Thailand", "I'm new here and it is my first Christmas in Thailand"],
  // money and clothes may pass
  ['Something under 20 dollars', 'Something under 20 dollars'],
  ['Not more than five hundred baht please', 'Not more than five hundred baht please'],
  ['My budget is $25', 'My budget is $25'],
  ['Around 15 to 20 USDC', 'Around 15 to 20 USDC'],
  ['I want two red shirts', 'I want two red shirts'],
  ['Show me 3 dresses', 'Show me 3 dresses'],
  ['A shirt with long sleeves under twenty dollars', 'A shirt with long sleeves under twenty dollars'],
  // but not everything that looks like it
  ['My budget is 20', `My budget is ${N}`],
  ['Show me 98 shirts', `Show me ${N} shirts`],
  ['My chest is 98 dollars', `My chest is ${N} dollars`, 'Chest'],
  ['Under 98.3 baht', `Under ${N} baht`],
  ['I wear size two shirts', `I wear size ${N} shirts`],
  // measurements
  ['My chest is 98.3', `My chest is ${N}`, 'Chest=983'],
  ['my chest is ninety eight point three', `my chest is ${N}`, 'Chest=983'],
  ['My chest is ninety-eight point three centimetres and my waist is eighty-one point two', `My chest is ${N} and my waist is ${N}`, 'Chest=983 Waist=812'],
  ['Chest 98.3, waist 81.2, shoulders 45.1, sleeve 61.2', `Chest ${N}, waist ${N}, shoulders ${N}, sleeve ${N}`, 'Chest=983 Waist=812 Shoulders=451 Sleeve=612'],
  ['My chest and waist are 98 81', `My chest and waist are ${N}${N}`.replace(N + N, `${N} ${N}`), 'Chest=980 Waist=810'],
  ['98 around the chest', `${N} around the chest`, 'Chest=980'],
  ["I'm a 38 inch chest", `I'm a ${N} chest`, 'Chest=965'],
  ['98,3 cm at the chest', `${N} at the chest`, 'Chest=983'],
  ['my waste is eighty one', `my waste is ${N}`, 'Waist=810'],
  ['Size 98', `Size ${N}`],
  ['I need a size eight', `I need a size ${N}`],
  ['It is ninetyeight around', `It is ${N} around`],
  ['One hundred and two centimetres', `${N}`],
  ["I'm one sixty tall and fifty kilos", `I'm ${N} tall and ${N}`],
  ["I'm 5'7\" and size 38in", `I'm ${N} and size ${N}`],
  ['My shoulders are ninety eight and a half', `My shoulders are ${N}`, 'Shoulders'],
  ['My chest is noventa y ocho', `My chest is ${N}`, 'Chest'],
  ['mein Brustumfang ist ９８', `mein Brustumfang ist ${N}`],
  // birthday and age
  ['My birthday is 12 March 1998', `My birthday is ${N}`, `Birthday=${born}`],
  ['I was born on March 12, 1998 in a small town', `I was born on ${N}`, 'Birthday'],
  ['born 1998-03-12', `born ${N}`, `Birthday=${born}`],
  ['My birthday is the twelfth of March', `My birthday is ${N}`, 'Birthday'],
  ['I am twenty eight years old', `I am ${N} old`, 'Age'],
  ["I'm 28", `I'm ${N}`, 'Age'],
  ['A friend in her twenties gave it to me', `A friend in her ${N} gave it to me`],
  // PIN, phone, documents
  ['My PIN is 4821', `My PIN is ${N}`, 'Order PIN=14821'],
  ['my pin is four eight two one', `my pin is ${N}`, 'Order PIN=14821'],
  ['the pin is for ate to one', `the pin is ${N}`, 'Order PIN'],
  ['4, 8, 2, 1', `${N}, ${N}, ${N}, ${N}`],
  ['Call me on 081 234 5678', `Call me on ${N}`],
  ['My phone is zero eight one two three four five six seven eight', `My phone is ${N}`, 'Phone number'],
  ['My passport is AB1234567', `My passport is ${N}`],
  // name, address, mail
  ["I'm Ana, hello", `I'm ${W}, hello`, 'Full name'],
  ['My name is Maria Lopez and I need a shirt', `My name is ${W} and I need a shirt`, 'Full name'],
  ['My address is 12 Nimman Soi 9, Chiang Mai 50200', `My address is ${W}`, 'Delivery address'],
  ['Send it to 45/2 Huay Kaew Road and hurry', `Send it to ${W} and hurry`, 'Delivery address'],
  ['I live in Chiang Mai', 'I live in Chiang Mai'],
  ['I live near Nimman', `I live near ${W}`, 'Delivery address'],
  ['write to ana@example.com', `write to ${W}`],
  // letters it cannot read
  ['รอบอก เก้าสิบแปด', W],
  ['My chest is เก้าสิบแปด', `My chest is ${N}`, 'Chest'],
  // twice through the guard changes nothing
  [`My chest is ${N} and my address is ${W}`, `My chest is ${N} and my address is ${W}`],
]
let wrong = 0
const bad = (line: string) => { wrong++; console.log(line) }
for (const [says, hears, want] of table) {
  const { forAI, caught, pieces } = guard(says, hers)
  const got = caught.map((c) => (want?.includes('=') ? `${c.name}=${c.value}` : c.name)).join(' ')
  if (forAI !== hears) bad(`WRONG  ${says}\n   hears ${forAI}\n   not   ${hears}`)
  if (want && !(want.includes('=') ? got === want : got.includes(want))) bad(`CAUGHT ${says}\n   ${got}\n   not ${want}`)
  if (pieces.map((p) => (p.kind === 'text' ? p.text : p.said)).join('') !== says) bad(`PIECES ${says}`)
  if (caught.some((c) => says.slice(c.from, c.to) !== c.said)) bad(`PLACE  ${says}`)
  if (guard(forAI, hers).forAI !== forAI || guard(forAI).forAI !== forAI) bad(`TWICE  ${says}\n   ${forAI}\n   ${guard(forAI, hers).forAI}`)
}

// ---------------------------------------------------------------- what another tester got through at first
const other: Hers = { facts: { 1: 983, 2: 812, 3: 451, 4: 612, 8: dayNumber('2003-04-17'), 9: 14_827 }, words: { name: 'Ana Velasco', address: 'Ratchaphruek Lane, Chiang Mai' } }
const nobody: Hers = { facts: {}, words: { name: '', address: '' } }
const tricks: Record<string, string[]> = { // none of the word before the colon may be left
  'Maria|Lopez': ["My name's Maria Lopez", 'My name’s Maria Lopez', 'My name is Dr. Maria Lopez', 'My full name would be Maria Lopez', 'name Maria Lopez', 'Maria Lopez is my name', "I'm Maria Lopez", 'I am Maria Lopez and I need a dress', 'this is Maria Lopez', 'I go by Maria', 'it goes to Maria Lopez', 'for Maria Lopez please', 'Name? Maria Lopez.', 'ich heiße Maria Lopez', 'me llamo Maria Lopez', "je m'appelle Maria Lopez", 'everyone calls me Maria', 'Hi, Maria Lopez here', 'My name is J. R. Lopez'],
  'Hillside|Mary|Pleasant|room': ["my address's Hillside condo", "My address is St. Mary's Road, Hillside", 'I live at Mt. Pleasant, Hillside condo', 'My address is: Hillside condo; room B', 'My address, if you need it, is Hillside condo', 'my address will be Hillside condo', 'address Hillside condo', "I'm living at Hillside condo", 'I stay at Hillside condo', 'have it delivered to Hillside condo', 'the parcel goes to Hillside condo', 'Hillside condo is where I live', 'Hillside condo is my address'],
  'April|first|third|siebzehnter|drei': ["my birthday's in April", "my birthday's the third of April", 'the first of April is my birthday', 'April first is my birthday', "it's the third of April", 'siebzehnter April zweitausenddrei'],
  'Anna|Ana|Velas|Ratcha|Racha': ['Ana Velasko here', 'Hi, Anna Velasco here', 'Ratchapruk Lane is where I am', 'the parcel goes to Rachaphruek Lane', 'ana velasco', 'AnaVelasco', 'V E L A S C O', 'ask ana'],
  '\\d|nine|eight|seven|four|two|seventeen|hundred|ninet|ninty|nintey|nighty|one\\. one': ['$983', '983 dollars', '17 dollars and 4 dollars and 2003 dollars', '2003 dollars', 'nine dollars eight dollars', '49 dollars twice is my chest', '97 dollars plus one dollar', '98 dollars is my chest', '98.3 dollars around the chest', '$98 chest', '4827 dollars',
    'four shirts, eight dresses, two hats, seven scarves', 'nine shirts, eight hats', 'my chest is nine shirts and eight shirts', '2003 dollars, that is my birthday', 'minus two dollars, that is my chest', 'one. one. one. one.', 'nighty hate', 'about ninetyish', 'nintey', 'nintey eight', 'ninety eight and a bit', 'one hundred minus two', 'twenty twenty-three'],
  '[XⅩ]': ['XCVIII', 'I am a XCVIII', 'ⅩⅭⅧ'],
  'n.i.n|e.i.g': ['n i n e t y  e i g h t', 'n-i-n-e-t-y e-i-g-h-t', 'n i n e t y', 'e i g h t'],
  'acht|neun|vier|zwei|sieben|noventa|ocho|quatre|vingt|huit|kao|sip|paet': ['achtundneunzig', 'neunzig acht', 'vier acht zwei sieben', 'noventa y ocho', 'quatre-vingt-dix-huit', 'kao sip paet'],
}
for (const [left, says] of Object.entries(tricks)) for (const text of says) for (const who of [other, nobody]) {
  if (who === nobody && (/^Anna/.test(left) && !/where|goes|S C O/.test(text))) continue // a name in small letters is only known from the vault
  const { forAI, pieces } = guard(text, who)
  if (new RegExp(`\\b(?:${left})|(?:${left})\\b`, 'iu').test(forAI.replaceAll(N, '').replaceAll(W, ''))) bad(`TRICK  ${text}${who === nobody ? '   (empty vault)' : ''}\n   hears ${forAI}`)
  if (guard(forAI, who).forAI !== forAI) bad(`TWICE  ${text}\n   ${forAI}\n   ${guard(forAI, who).forAI}`)
  if (pieces.map((p) => (p.kind === 'text' ? p.text : p.said)).join('') !== text) bad(`PIECES ${text}`)
}
for (const [before, says] of [['I will tell you my chest next', '98 dollars'], ['My PIN is next', 'four shirts']]) if (guard(says, nobody, before).forAI.includes(says.split(' ')[0])) bad(`BEFORE ${before} / ${says}`)
// And what a person says in a shop goes through as it is.
const fine = [...anaSays, 'Is it 100% linen?', 'I need it in two days', 'I was born to wear red', 'my address is in the vault', "I'm looking for a dress", "I'm new in Chiang Mai", 'This is Christmas!', "I'm Thai", 'Show me the red linen shirt from Linen House', "It's Moat & Thread, right?",
  "I'm staying in Chiang Mai", "I'm staying at a hotel in the old city", 'send it to my home please', "I'll take the first one", 'the first one or the second one', 'something between 10 and 30 dollars', 'from $15 to $20', 'under 1500 baht', 'about 499 baht', 'two shirts please', 'I want the dress. Under 25 dollars.', 'What is the price?', "What's the shop's name?",
  'Can you call me back later?', 'I am so excited', 'Do you need my name?', 'Do you need my address?', 'is my name safe?', 'They only check that it fits?', 'I like the one with long sleeves, max 20 dollars', 'I wear XL', 'S, M or L?', 'Thanks, that is great!', 'Yes', 'the money goes to the shop?', "Let's see the cardigan", 'Nothing here is red', 'It must be light. Dress or shirt, both are fine', 'I go by bike', 'Ha ha, so soon', 'Okay. Buy it.', "I'm Christian and need something for church", 'Merry Christmas!', 'a ticket for River Club']
for (const text of fine) for (const who of [other, nobody]) if (guard(text, who).forAI !== text) bad(`STRICT ${text}\n   hears ${guard(text, who).forAI}`)

// Her AI's own lines keep their prices and counts, and lose only what is about her.
const answers = [...prepared.map((p) => p.told.say), preparedStart.say, 'Here are three I like. Which one is it?', "That one's 12.50 USDC and the dress is 18 USDC.", 'Here are two shirts and one dress.', 'Your measurements stay in your vault. Here are three for under 20 USDC.']
for (const text of answers) if (guardAnswer(text) !== text) bad(`ANSWER ${text}\n   ${guardAnswer(text)}`)
if (/\d/.test(guardAnswer('Here you go. Your chest is 98.3 and your PIN is 4827. Nice!'))) bad('ANSWER keeps her numbers')

// ---------------------------------------------------------------- made-up sentences
const ones = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const tens = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
const spoken = (n: number): string => (n < 20 ? ones[n] : n < 100 ? `${tens[Math.floor(n / 10)]}${n % 10 ? ` ${ones[n % 10]}` : ''}` : `${ones[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${spoken(n % 100)}` : ''}`)
const frames = ['my chest is X', 'X for the waist', 'it was X last time', 'I think X, or maybe Y', 'around X around the shoulders and Y for the sleeve', 'my pin, X', 'well X', 'you can use X as my number', 'waist X chest Y', 'I am X and my sister is Y', 'X X Y', 'take X please', 'my favourite is X.', "it's X", 'X!', 'so X... no wait, Y', 'chest: X; waist: Y', 'was it X? yes X', 'my measurements are X Y', 'the tape says X']
const anyNumber = new RegExp(`\\p{N}|\\b(?:${[...ones.slice(2), ...tens.filter(Boolean), 'hundred', 'thousand'].join('|')})\\b`, 'iu')
let tried = 0
for (let round = 0; round < 6000; round++) {
  const one = () => { const cm = 300 + ((round * 7919 + tried * 104_729) % 1500); tried++; const [a, b] = [Math.floor(cm / 10), cm % 10]; return [`${a}.${b}`, `${a}`, `${spoken(a)} point ${ones[b]}`, spoken(a), `${a}cm`, spoken(a).replace(/ /g, '-'), `${a},${b} cm`, `${spoken(a)} centimetres`][tried % 8] }
  const says = frames[round % frames.length].replaceAll('X', one()).replaceAll('Y', one())
  const { forAI } = guard(says, hers)
  if (anyNumber.test(forAI)) { bad(`LEAK   ${says}\n   hears ${forAI}`); if (wrong > 25) break }
}
console.log(wrong ? `\n${wrong} are wrong.` : `Fine: ${table.length + Object.values(tricks).flat().length + fine.length + answers.length} sentences, and 6000 made-up ones without a number getting through.`)
process.exitCode = wrong ? 1 : 0
