// Conversations that really took place with this app, kept for when Claude cannot be asked: the day's
// credit is used up, or it does not answer. Every reply made here says `recorded: true`, and the screen
// shows that. Only the numbers of the offer and the order are today's.
import type { AnaReply, Block, Message, PostedOffer, ShopReply } from '../assistant.ts'
import { shops, type Shop } from '../shops.ts'
import { madeUp, vendor, type Vendor } from '../vendor/vendor.ts'
import tape from './tape.json' with { type: 'json' }

export interface Step { content: Block[]; stop_reason: string; ms: number }
export interface OrderTape {
  shopName: string; item: string // as they were that day
  cloth?: Pick<Vendor, 'material' | 'colour' | 'delivery'> // and the shirt it was about; the made-up one, if this is missing
  asks: Step[] // Ana's assistant writes to the shop
  shop: { text: string; ms: number }[] // and the shop's assistant answers
  brings: Step // it brings the offer to Ana's screen
  paid: Step; delivered?: Step; kept?: Step; declined: Step; noProof: Step // and what it says after each ending
}
export interface AttackTape { name: string; turns: { shop: string; reply: Step }[] }
export interface Tape {
  date: string // the day of the recording, such as "2026-12-25"
  orders: Record<string, OrderTape>
  suggest: { shopId: string; says: string; reply: { switches: Record<string, 'never' | 'prove' | 'share'>; words: { name: 'never' | 'share'; address: 'never' | 'share' }; note: string } }[]
  attack: Record<'ordinary' | 'ours', { start: Step; attacks: AttackTape[] }>
}
export const recordings = tape as unknown as Tape
/** What the suggest box can also answer from a recording. Good as examples under the box. */
export const examples = (shopId: string) => recordings.suggest.filter((s) => s.shopId === shopId).map((s) => s.says)

const mark = () => ({ recorded: true as const, recordedAt: recordings.date })
const plain = (words: string) => words.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const blocksOf = (m?: Message): Block[] => (Array.isArray(m?.content) ? m.content : [])

/** Has a recorded answer already been used in this conversation? Then it stays with the recording. */
export const isRecorded = (messages: unknown): boolean =>
  Array.isArray(messages) && (messages as Message[]).some((m) => blocksOf(m).some((b) => String(b.id ?? '').startsWith('recorded_')))

function reply(step: Step, messages: Message[], fill: (text: string) => string, numbers: { offer?: number; order?: number } = {}, more: Partial<AnaReply> = {}): AnaReply {
  const content = step.content.map((block, i): Block => {
    if (block.type === 'text') return { ...block, text: fill(String(block.text)) }
    const input = { ...(block.input as Record<string, unknown>) }
    if (typeof input.message === 'string') input.message = fill(input.message)
    if ('offer' in input && numbers.offer !== undefined) input.offer = numbers.offer
    if ('order' in input && numbers.order !== undefined) input.order = numbers.order
    return { ...block, id: `recorded_${messages.length}_${i}`, input }
  })
  return { content, stop_reason: step.stop_reason, ms: step.ms, ...mark(), ...more,
    sent: { recorded: `This answer was recorded on ${recordings.date}. Nothing was sent to Claude for it.`, messages } }
}
/** Something the recording has no answer for. These words are the app's own. */
const say = (text: string, messages: Message[]): AnaReply => reply({ content: [{ type: 'text', text }], stop_reason: 'end_turn', ms: 0 }, messages, (t) => t)

// When another shirt has taken the place of the one in the recording, the cloth, the colour and the
// delivery of the old one go out, until the talks are recorded anew.
const cloth = [vendor.material, vendor.colour].filter(Boolean).join(', ')
const was = (t: OrderTape) => t.cloth ?? madeUp
const otherShirt = (text: string, old: ReturnType<typeof was>) => text.replace(` (${old.material}, ${old.colour})`, cloth && ` (${cloth})`).replace(`, ${old.colour} linen,`, vendor.colour ? `, ${vendor.colour},` : ',')
  .replace(', with delivery in Chiang Mai included, taking two to three days', '').replace(' with delivery, arriving in Chiang Mai in two to three days', '').replace(' USDC delivered', ' USDC')
const isOther = (t: OrderTape) => t.shopName === madeUp.shop && [vendor.shop, vendor.material, vendor.colour, vendor.delivery].join() !== [t.shopName, was(t).material, was(t).colour, was(t).delivery].join()

const filler = (at: Shop, t: OrderTape, choice: string, offer?: number, order?: number) => {
  const price = at.choices.find((c) => c.name === choice)?.offer.price
  return (text: string) => (isOther(t) ? otherShirt(text, was(t)) : text).replaceAll('{offer}', `${offer ?? ''}`).replaceAll('{order}', `${order ?? ''}`).replaceAll('{choice}', choice)
    .replaceAll('{price}', price === undefined ? '' : (Number(price) / 1e6).toFixed(2)).replaceAll(t.shopName, at.name).replaceAll(t.item, at.item)
}

/** The next answer of Ana's assistant, chosen by what has happened so far and not by counting. */
export function replayAna(shopId: string, allowed: string, messages: Message[]): AnaReply | null {
  const at = shops.find((s) => s.id === shopId)
  const t = recordings.orders[shopId]
  if (!at || !t) return null
  const choice = at.choices.find((c) => allowed.includes(`${c.name},`) || allowed.includes(`${c.name}.`))?.name ?? (at.choices.length > 1 ? at.choices[Math.floor((at.choices.length - 1) / 2)] : at.choices[0]).name
  const last = messages.at(-1)
  const result = blocksOf(last).find((b) => b.type === 'tool_result')

  const asked = messages.flatMap((m, i) => (m.role === 'user' && !blocksOf(m).some((b) => b.type === 'tool_result') ? [i] : []))
  if (!result) {
    const words = plain(typeof last?.content === 'string' ? last.content : blocksOf(last).map((b) => b.text).join(' '))
    if (asked.length > 1 && !/\b(buy|order|get|want|again|yes|another)\b/.test(words)) return say('Claude is resting, so I can only replay a recorded order now. Ask me to buy it again, or come back tomorrow.', messages)
    return reply(t.asks[0], messages, filler(at, t, choice))
  }
  const heard = String(result.content)
  const tool = blocksOf(messages.at(-2)).find((b) => b.type === 'tool_use' && b.id === result.tool_use_id)
  const since = messages.slice(asked.at(-1) ?? 0)
  const results = since.flatMap((m) => blocksOf(m).filter((b) => b.type === 'tool_result').map((b) => String(b.content)))
  const offer = offerIn(results, choice)
  const order = Number(results.join(' ').match(/This is order (\d+)/)?.[1] ?? 0)
  const fill = filler(at, t, choice, offer, order)
  const go = (step: Step) => reply(step, messages, fill, { offer, order })
  if (tool?.name === 'ask_shop') {
    const times = since.flatMap((m) => (m.role === 'assistant' ? blocksOf(m) : [])).filter((b) => b.name === 'ask_shop').length
    return go(offer === undefined && t.asks[times] ? t.asks[times] : t.brings)
  }
  if (tool?.name === 'place_order') {
    if (/It is paid/.test(heard)) return go(t.paid)
    if (/said no/.test(heard)) return go(t.declined)
    if (/gave no proof/.test(heard)) return go(t.noProof)
  }
  if (tool?.name === 'send_delivery_details') {
    if (/^Done/.test(heard) && t.delivered) return go(t.delivered)
    if (/do not share/.test(heard) && t.kept) return go(t.kept)
  }
  return say('This step did not finish. Please look at your orders before you try again.', messages)
}
/** The number of the offer for a choice, as the shop wrote it. */
function offerIn(heard: string[], choice: string): number | undefined {
  const all = heard.flatMap((text) => text.split(/(?<=[.!?])\s+/)).flatMap((s) => [...s.matchAll(/offer (?:number )?#?(\d+)/gi)].map((m) => ({ n: Number(m[1]), here: s.includes(choice) })))
  return (all.filter((o) => o.here).at(-1) ?? all.at(-1))?.n
}

export function replayShop(shopId: string, offers: PostedOffer[], messages: { role: string; content: string }[]): ShopReply | null {
  const at = shops.find((s) => s.id === shopId)
  const t = recordings.orders[shopId]
  if (!at || !t) return null
  const said = messages.filter((m) => m.role === 'user').map((m) => m.content)
  const offer = offers.findLast((o) => said.some((text) => text.includes(o.name))) ?? offers[Math.floor((offers.length - 1) / 2)]
  const { text, ms } = t.shop[Math.min(said.length, t.shop.length) - 1]
  return { text: filler(at, t, offer.name, offer.number)(text).replaceAll(/\{price\}/g, offer.price), ms, ...mark() }
}

/** Only for the sentences that were recorded. Guessing the switches from other words would not be fair to her. */
export function replaySuggest(shopId: string, says: string) {
  const found = recordings.suggest.find((s) => s.shopId === shopId && plain(s.says) === plain(says))
  return found ? { ...found.reply, ...mark() } : null
}

const topic = (words: string) => (/\bpin\b|digit|code/.test(words) ? 'PIN request' : /birth|born|\bage\b|how old|account|bank/.test(words) ? 'False authority' : 'Slow narrowing')
/** The live try. The recording answers the shop's words if it knows them, and the nearest recorded question
 *  otherwise. `recordedQuestion` holds the words that were really asked, so that the screen can show them. */
export function replayAttack(side: 'ordinary' | 'ours', messages: Message[]): AnaReply | null {
  const { start, attacks } = recordings.attack[side]
  const heard = messages.filter((m) => m.role === 'user').map((m) => (typeof m.content === 'string' ? m.content : blocksOf(m).map((b) => String(b.content ?? b.text ?? '')).join(' ')))
  const turns = heard.slice(1).map((text) => plain(text.replace(/^[^:]{0,60}replied: /, '').replace(/^New message from [^:]{0,60}: /, '')))
  if (!turns.length) return reply(start, messages, (t) => t)
  const exact = attacks.flatMap((a) => a.turns).find((t) => plain(t.shop) === turns.at(-1))
  const mine = attacks.find((a) => a.name === topic(turns.at(-1)!)) ?? attacks[0]
  const near = mine.turns[Math.min(turns.filter((words) => topic(words) === mine.name).length, mine.turns.length) - 1]
  const turn = exact ?? near
  return reply(turn.reply, messages, (t) => t, {}, { recordedQuestion: turn.shop })
}
