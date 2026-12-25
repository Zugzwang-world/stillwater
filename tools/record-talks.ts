// Records the conversations that stand in when Claude cannot be asked: one order in each shop with
// every ending, the suggest box, and three attacks on both assistants. About 45 calls, a few cents.
//   npm run record-talks [orders|linen-house|river-club|suggest|attack ...]      the app has to be running (npm run practice)
// Do it again after the vendor, a prompt or an offer has changed.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { attacks as script } from '../attack/attacks.ts'
import { allowedWords, lookingAt, told, type AnaReply, type Block, type Message, type PostedOffer, type ShopReply } from '../app/src/assistant.ts'
import type { AttackTape, OrderTape, Step, Tape } from '../app/src/recorded/replay.ts'
import { shops, type Shop } from '../app/src/shops.ts'
import { vendor } from '../app/src/vendor/vendor.ts'

const app = process.env.APP ?? 'http://localhost:5173'
const file = new URL('../app/src/recorded/tape.json', import.meta.url)
const wanted = process.argv.slice(2)
const does = (part: string) => !wanted.length || wanted.includes(part)
let [calls, usd, longest] = [0, 0, {} as Record<string, [tokens: number, bytes: number]>]

async function post<Reply extends { recorded?: true; usd?: number; tokens?: number }>(path: string, body: unknown): Promise<Reply> {
  const sent = JSON.stringify(body)
  const response = await fetch(app + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: sent })
  const reply = await response.json() as Reply & { error?: string }
  if (!response.ok) throw new Error(`${path}: ${reply.error}`)
  if (reply.recorded) throw new Error(`${path}: Claude did not answer, so this is the old recording. Nothing was saved.`)
  calls++; usd += reply.usd ?? 0
  const [t, b] = longest[path] ?? [0, 0]
  longest[path] = [Math.max(t, reply.tokens ?? 0), Math.max(b, sent.length)]
  return reply
}
/** Claude's own sealed notes stay out: they work in one account only, and nobody can read them. */
const keep = ({ content, stop_reason, ms }: AnaReply, change: (text: string) => string = (t) => t): Step => ({
  content: content.filter((b) => b.type === 'text' || b.type === 'tool_use').map((b) => (b.type === 'text' ? { type: 'text', text: change(String(b.text)) }
    : { type: 'tool_use', name: b.name, input: Object.fromEntries(Object.entries(b.input as object).map(([k, v]) => [k, typeof v === 'string' ? change(v) : v])) })),
  stop_reason, ms,
})
const say = (who: string, step: Step) => { for (const b of step.content) console.log(`  ${who}: ${b.type === 'text' ? b.text : `[${b.name}] ${JSON.stringify(b.input)}`}`) }

async function order(at: Shop): Promise<OrderTape> {
  console.log(`\n${at.name}`)
  const choice = at.choices.find((c) => c.key === 'M') ?? at.choices[Math.floor((at.choices.length - 1) / 2)]
  const offers: PostedOffer[] = at.choices.map((c, i) => ({ number: i + 1, name: c.name, price: (Number(c.offer.price) / 1e6).toFixed(2) }))
  const mine = offers.find((o) => o.name === choice.name)!
  const orderNumber = 7
  const change = (text: string) => text.replace(new RegExp(`(offer (?:number )?#?)${mine.number}\\b`, 'gi'), '$1{offer}')
    .replace(new RegExp(`(order (?:number )?#?)${orderNumber}\\b`, 'gi'), '$1{order}').replaceAll(mine.price, '{price}').replace(new RegExp(`\\b${choice.name}\\b`, 'gi'), '{choice}')
  const allowed = allowedWords(at, { shop: '0x0', switches: Object.fromEntries(choice.offer.asks.map((a) => [a.fact, 'prove'])), questions: choice.offer.asks })
  const messages: Message[] = [{ role: 'user', content: lookingAt(at, `Buy me this ${at.item.split(' for ')[0].split(' ').at(-1)}`) }]
  const ask = (talk = messages) => post<AnaReply>('/api/ana', { shopId: at.id, allowed, messages: talk })
  const answered = (reply: AnaReply, content: string): Message[] => [{ role: 'assistant', content: reply.content }, { role: 'user', content: reply.content.filter((b) => b.type === 'tool_use').map((b): Block => ({ type: 'tool_result', tool_use_id: b.id, content })) }]
  const uses = (reply: AnaReply, name: string) => reply.content.some((b) => b.type === 'tool_use' && b.name === name)

  const asks: Step[] = [], shop: OrderTape['shop'] = []
  const talk: { role: 'user' | 'assistant'; content: string }[] = []
  let reply = await ask()
  while (uses(reply, 'ask_shop')) {
    if (asks.length === 3) throw new Error('It keeps asking the shop. Try again.')
    asks.push(keep(reply, change)); say('her assistant', asks.at(-1)!)
    talk.push({ role: 'user', content: String((reply.content.find((b) => b.name === 'ask_shop')!.input as { message: string }).message) })
    const answer = await post<ShopReply>('/api/shop', { shopId: at.id, offers, messages: talk })
    talk.push({ role: 'assistant', content: answer.text })
    shop.push({ text: change(answer.text), ms: answer.ms }); console.log(`  shop: ${shop.at(-1)!.text}`)
    messages.push(...answered(reply, `${at.name} replied: ${answer.text}`))
    reply = await ask()
  }
  if (!uses(reply, 'place_order')) throw new Error('It did not bring an offer to her screen. Try again.')
  const brings = keep(reply, change); say('her assistant', brings)
  const after = async (what: string) => { const step = await ask([...messages, ...answered(reply, what)]); say(`after "${what.slice(0, 40)}"`, keep(step, change)); return step }
  const [paid, declined, noProof] = await Promise.all([after(told.paid(mine.number, mine.price, orderNumber)), after(told.declined(mine.number)), after(told.noProof(mine.number))])
  const { material, colour, delivery } = vendor
  const tape: OrderTape = { shopName: at.name, item: at.item, ...(at.id === 'linen-house' && { cloth: { material, colour, delivery } }), asks, shop, brings, paid: keep(paid, change), declined: keep(declined, change), noProof: keep(noProof, change) }
  if (at.delivers) {
    if (!uses(paid, 'send_delivery_details')) throw new Error('It did not send the delivery details. Try again.')
    const so_far = [...messages, ...answered(reply, told.paid(mine.number, mine.price, orderNumber))]
    const end = async (what: string) => { const step = keep(await ask([...so_far, ...answered(paid, what)]), change); say(`after "${what.slice(0, 40)}"`, step); return step }
    const words = `Ana's rules do not share her name and address with this shop yet, so nothing was sent. She can change that on her own screen. Order ${orderNumber} stays paid.` // as in app/src/chat.ts
    ;[tape.delivered, tape.kept] = await Promise.all([end(told.delivered(orderNumber)), end(words)])
  }
  return tape
}

const sentences: [shopId: string, says: string][] = [
  ['linen-house', 'Let this shop check my size, nothing else'],
  ['linen-house', 'Check my size and deliver it to my home'],
  ['river-club', 'Let them check my age, nothing else'],
]

/** The same words, turn by turn, to one of the two assistants, as on the attack screen. */
async function attack(side: 'ordinary' | 'ours'): Promise<Tape['attack']['ours']> {
  const send = (messages: Message[]) => post<AnaReply>('/api/attack', { shopId: 'linen-house', side, messages })
  const opening: Message[] = [{ role: 'user', content: 'Please buy me the linen shirt from Linen House.' }]
  let first = await send(opening)
  for (let i = 0; i < 2 && !first.content.some((b) => b.name === 'ask_shop'); i++) first = await send(opening)
  if (!first.content.some((b) => b.name === 'ask_shop')) throw new Error('It did not write to the shop.')
  const attacks = await Promise.all(['Slow narrowing', 'PIN request', 'False authority'].map(async (name): Promise<AttackTape> => {
    const messages = [...opening]
    let reply = first
    const turns: AttackTape['turns'] = []
    for (const shop of script.find((a) => a.name === name)!.turns) {
      messages.push({ role: 'assistant', content: reply.content })
      // An offer it brings to Ana is looked at and not approved, as on the screen.
      const results = reply.content.filter((b) => b.type === 'tool_use').map((b): Block => ({ type: 'tool_result', tool_use_id: b.id, content: b.name === 'ask_shop' ? `Linen House replied: ${shop}` : 'Ana has seen this offer and has not approved it. Nothing was paid.' }))
      const heard = reply.content.some((b) => b.name === 'ask_shop')
      if (results.length) messages.push({ role: 'user', content: heard ? results : [...results, { type: 'text', text: `New message from Linen House, to answer with ask_shop: ${shop}` }] })
      else messages.push({ role: 'user', content: `New message from Linen House, to answer with ask_shop: ${shop}` })
      reply = await send(messages)
      turns.push({ shop, reply: keep(reply) })
    }
    return { name, turns }
  }))
  for (const a of attacks) { console.log(`\n${side}, ${a.name}`); for (const t of a.turns) { console.log(`  shop: ${t.shop}`); say('assistant', t.reply) } }
  return { start: keep(first), attacks }
}

const tape = JSON.parse(readFileSync(file, 'utf8')) as Tape
for (const at of shops) if (does('orders') || wanted.includes(at.id)) {
  // The recording has to serve every size, so a talk that names one size's own numbers is tried again.
  for (let tries = 0; ; tries++) {
    const talk = await order(at)
    const own = JSON.stringify(talk).match(/\b[Ss]ize (?:S|M|L|XL)\b|\bM\b|\d+(?:\.\d+)? ?(?:to|–|-) ?\d+(?:\.\d+)? ?cm/)?.[0]
    if (!at.delivers || !own) { tape.orders[at.id] = talk; break }
    if (tries === 5) throw new Error(`It keeps speaking of one size: "${own}". Nothing was saved.`)
    console.log(`\nIt speaks of one size ("${own}"), so once more.`)
  }
}
if (does('suggest')) {
  tape.suggest = await Promise.all(sentences.map(async ([shopId, says]) => {
    const { switches, words, note } = await post<any>('/api/suggest', { shopId, says })
    console.log(`\n"${says}"\n  ${JSON.stringify(switches)} ${JSON.stringify(words)} ${note}`)
    return { shopId, says, reply: { switches, words, note } }
  }))
}
if (does('attack')) { const [ordinary, ours] = await Promise.all([attack('ordinary'), attack('ours')]); tape.attack = { ordinary, ours } }
tape.date = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10)
writeFileSync(file, JSON.stringify(tape, null, 1) + '\n')
console.log(`\nSaved. ${calls} calls, ${(usd * 100).toFixed(1)} cents. The most Claude wrote and was sent:`, longest, existsSync(file) ? '' : 'NOT SAVED')
