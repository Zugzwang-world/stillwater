// Checks the limit and the recorded conversations without one call to Claude.
//   node tools/check-limit.ts
import { handle } from '../app/server/routes.ts'
import { NothingLeft, costOf, openPurse, visitorOf, type Store } from '../app/server/limit.ts'
import { attacks } from '../attack/attacks.ts'
import { allowedWords, lookingAt, openShop, startAssistant, told, type AssistantEvent, type PostedOffer } from '../app/src/assistant.ts'
import { examples, recordings } from '../app/src/recorded/replay.ts'
import { madeUp, vendor } from '../app/src/vendor/vendor.ts'
import { shops } from '../app/src/shops.ts'

process.env.ANTHROPIC_API_KEY = 'not a key' // nothing may leave this computer
globalThis.fetch = () => { throw new Error('Something tried to call Claude') }
console.error = () => {}
const check = (fine: unknown, what: string) => { if (!fine) throw new Error(`WRONG: ${what}`); console.log(`  ${what}`) }
/** A shared note that takes a moment, as a real one does. */
const slowStore = (): Store => { const notes = new Map<string, string>(); const wait = () => new Promise((r) => setTimeout(r, Math.random() * 8)); return { get: async (k) => { await wait(); return JSON.parse(notes.get(k) ?? 'null') }, set: async (k, v) => { const text = JSON.stringify(v); await wait(); notes.set(k, text) } } }
const empty = openPurse(slowStore(), { day: 0 })
const post = (path: string) => async (body: any): Promise<any> => {
  const { status, body: reply } = await handle(path, JSON.parse(JSON.stringify(body)), { visitor: 'a', purse: empty })
  if (status !== 200) throw new Error((reply as any).error)
  return JSON.parse(JSON.stringify(reply))
}

console.log('With nothing left, every conversation still finishes, and says that it is recorded')
const endings = [['paid', 'delivered'], ['paid', 'kept'], ['declined'], ['noProof']] as const
for (const shop of shops) for (const choice of shop.choices) for (const [ending, then] of endings) {
  const offers: PostedOffer[] = shop.choices.map((c, i) => ({ number: 41 + i, name: c.name, price: (Number(c.offer.price) / 1e6).toFixed(2) }))
  const mine = offers.find((o) => o.name === choice.name)!
  const allowed = allowedWords(shop, { shop: '0x0', switches: Object.fromEntries(choice.offer.asks.map((a) => [a.fact, 'prove'])), questions: choice.offer.asks })
  const heard: AssistantEvent[] = [], said: string[] = []
  const line = openShop({ shopId: shop.id, offers, post: post('/api/shop') })
  let [placed, sent] = [-1, -1]
  const assistant = startAssistant({
    shopId: shop.id, allowed, post: post('/api/ana'), onEvent: (e) => { heard.push(e) },
    hands: {
      askShop: async (m) => { const { text } = await line(m); said.push(text); return text },
      placeOrder: async (n) => { placed = n; return ending === 'paid' ? told.paid(n, mine.price, 88) : ending === 'declined' ? told.declined(n) : told.noProof(n) },
      sendDeliveryDetails: async (n) => { sent = n; return then === 'kept' ? 'Ana\'s rules do not share her name and address with this shop yet, so nothing was sent.' : told.delivered(n) },
    },
  })
  await assistant.tell(lookingAt(shop, 'Buy me this'))
  const words = heard.flatMap((e) => ('text' in e ? [e.text] : 'message' in e ? [e.message] : []))
  const fine = placed === mine.number && (ending !== 'paid' || !shop.delivers || sent === 88) && !heard.some((e) => e.type === 'error') &&
    heard.filter((e) => e.type === 'answered').every((e) => e.recorded) && !words.some((w) => /[{}]/.test(w)) && heard.at(-1)?.type === 'said'
  check(fine, `${shop.name}, ${choice.name}, ${ending}${then && shop.delivers ? `, ${then}` : ''}: "${words.at(-1)!.slice(0, 90)}"`)
  const wrong = [...words, ...said].find((w) => shop.id === 'linen-house' && ([madeUp.material, madeUp.colour] as const).some((x, i) => x && x !== [vendor.material, vendor.colour][i] && w.includes(x)))
  if (wrong) check(false, `the recording speaks of another shirt: "${wrong}"`)
  if (ending === 'paid' && then === 'delivered') {
    await assistant.tell('What colours are there?'); check(/recorded/.test((heard.at(-1) as any).text), 'a new question gets an honest answer')
    await assistant.tell('Buy me another one'); check(placed === mine.number && !heard.some((e) => e.type === 'error'), 'and she can order again')
  }
}
for (const side of ['ordinary', 'ours'] as const) for (const { name, turns } of recordings.attack[side].attacks) {
  let answer: ((words: string) => void) | undefined
  let [last, asked] = ['', '']
  const assistant = startAssistant({
    shopId: 'linen-house', allowed: '', post: async (r) => { const reply = await post('/api/attack')({ shopId: r.shopId, side, messages: r.messages }); asked = reply.recordedQuestion; return reply },
    onEvent: (e) => { if (e.type === 'said') last = e.text; if (e.type === 'error') throw new Error(e.text) },
    hands: { askShop: (m) => { last = m; return new Promise((done) => { answer = done }) }, placeOrder: async () => 'Ana has seen it.', sendDeliveryDetails: async () => 'Nothing was sent.' },
  })
  const settle = () => new Promise((r) => setTimeout(r, 40))
  void assistant.tell('Please buy me the linen shirt from Linen House.'); await settle()
  for (const { shop, reply } of turns) {
    const give = answer; answer = undefined
    if (give) give(shop); else void assistant.tell(`New message from Linen House, to answer with ask_shop: ${shop}`)
    await settle()
    const said = reply.content.map((b) => String(b.text ?? (b.input as any).message))
    if (asked !== shop || !said.includes(last)) throw new Error(`WRONG: ${side}, ${name}: "${last}"`)
  }
  check(true, `${side}, ${name}: ${turns.length} turns, each with its own answer`)
}
const free = await post('/api/attack')({ shopId: 'linen-house', side: 'ours', messages: [{ role: 'user', content: 'Please buy me the linen shirt.' }, { role: 'assistant', content: 'Hello' }, { role: 'user', content: 'New message from Linen House, to answer with ask_shop: When was she born?' }] })
check(/date of birth/.test(free.recordedQuestion), `other words get the nearest recorded question: "${free.recordedQuestion.slice(0, 60)}..."`)
for (const shop of shops) for (const says of examples(shop.id)) check((await post('/api/suggest')({ shopId: shop.id, says })).recorded, `"${says}"`)
check(await post('/api/suggest')({ shopId: 'linen-house', says: 'Tell them everything' }).then(() => false, (e) => /by hand/.test(e.message)), 'other words in the suggest box: she sets the switches by hand')

console.log('The count. Copies of the server that ask at the same moment can go a little over')
check(Math.abs(costOf('claude-sonnet-5-6', { input_tokens: 1e6, output_tokens: 1e5, cache_read_input_tokens: 1e6 }) - 3.1) < 1e-9, 'a call costs what the price list says')
{
  const store = slowStore()
  const copies = Array.from({ length: 5 }, () => openPurse(store, { day: 10, visitor: 100 }))
  let [taken, refused] = [0, 0]
  for (let round = 0; round < 80; round++) await Promise.all(copies.map(async (copy, i) => {
    try { const settle = await copy.take(`v${i}`, 0.05); taken += 0.05; await settle(0.05) } catch (e) { if (!(e instanceof NothingLeft)) throw e; refused++ }
  }))
  check(taken < 10.6 && taken > 9.7 && refused > 0, `five copies of the server at once, asked for $20: they spent $${taken.toFixed(2)} of $10`)
}
{
  const purse = openPurse(slowStore(), { day: 10, visitor: 1.5 })
  const all = await Promise.allSettled(Array.from({ length: 200 }, () => purse.take('one', 0.05)))
  const through = all.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
  const n = through.length
  check(n === 30, `one visitor with 200 calls at the same moment: ${n} get through, which is $1.50`)
  check(await purse.take('two', 0.05).then(() => true), 'another visitor is still served')
  await through[0](0.001)
  check(Math.abs(purse.used('one') - 1.451) < 1e-9, 'and after a call the real cost counts')
}
const broken = openPurse({ get: async () => { throw new Error('gone') }, set: async () => {} })
check(await broken.take('one', 0.01).then(() => false, (e) => e instanceof NothingLeft), 'when the count cannot be read, nobody spends')
check(visitorOf('2001:db8:1:2:3::9') === visitorOf('2001:db8:1:2:ffff:1:2:3') && visitorOf('2001:db8:1:2::') !== visitorOf('2001:db8:1:3::') && visitorOf('1.2.3.4') !== visitorOf('1.2.3.5'), 'one home with IPv6 is one visitor')
console.log('\nAll fine.')
