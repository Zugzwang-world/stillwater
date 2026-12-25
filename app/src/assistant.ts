// The conversation with Ana's assistant. It runs in the browser and in the practice run. Claude can
// only ask for one of three things; the "hands" given here do them, and decide what it hears back.
import type { Terms } from './stillwater.ts' // the type only: the server loads this file too, and needs no prover
import { shops, type Choice, type Shop } from './shops.ts'
import { packQuestion, type Ask, type RulesPage } from '../../zk/vault.ts'
import { CHEST, SHOULDERS, SLEEVE, WAIST } from './facts.ts'

// ---------------------------------------------------------------- what goes over the wire

/** A piece of Claude's answer. It goes back exactly as it came, or Claude refuses the conversation. */
export interface Block { type: string; [field: string]: unknown }
export interface Message { role: 'user' | 'assistant'; content: string | Block[] }
export interface AnaRequest { shopId: string; allowed: string; messages: Message[] }
/** On a reply that was recorded earlier, because Claude could not be asked. The screen has to say so. */
export interface Recorded {
  recorded?: true
  recordedAt?: string // the day, such as "2026-12-25"
  recordedQuestion?: string // the live try only: the words this answer was really given to
  usd?: number // on a live reply: what it cost
  tokens?: number // and how much Claude wrote for it, thinking included
}
export interface AnaReply extends Recorded { content: Block[]; stop_reason: string; sent: unknown; ms: number }

/** One of the shop's offers as it stands on the contract. `price` is in USDC, such as "12.50". */
export interface PostedOffer { number: number; name: string; price: string }
export interface ShopRequest { shopId: string; offers: PostedOffer[]; messages: { role: 'user' | 'assistant'; content: string }[] }
export interface ShopReply extends Recorded { text: string; ms: number }

// ---------------------------------------------------------------- what the assistant is told

const BODY: Record<number, string> = { [CHEST]: 'chest', [WAIST]: 'waist', [SHOULDERS]: 'shoulders', [SLEEVE]: 'sleeves' }
const listed = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0])
const allows = (page: RulesPage | undefined, ask: Ask) => (page?.switches[ask.fact] ?? 'never') !== 'never' &&
  Boolean(page?.questions?.some((q) => q.fact === ask.fact && q.low === ask.low && q.high === ask.high))

/** What Ana allows this shop, in the words its prompt uses. It names a choice, never a number from the vault. */
export function allowedWords(shop: Shop, page?: RulesPage): string {
  const may = shop.choices.flatMap((choice) => {
    const facts = choice.offer.asks.filter((ask) => allows(page, ask)).map((ask) => ask.fact)
    if (!facts.length) return []
    if (facts.every((fact) => BODY[fact])) return [`its ${choice.name}, on its own chart, fits her ${listed(facts.map((fact) => BODY[fact]))}`]
    return [choice.learns.replace(/\byou are\b/g, 'she is').replace(/\byour\b/g, 'her').replace(/\byou\b/g, 'she')]
  })
  return may.length ? `the shop may check that ${may.join(', and that ')}. Nothing else.` : 'Ana has not allowed this shop to check anything yet.'
}

/** Every sentence `allowedWords` can write for a shop. The server lets nothing else into the prompt. */
export function allAllowedWords(shop: Shop): Set<string> {
  let pages: Required<RulesPage>[] = [{ shop: '0x0', switches: {}, questions: [] }]
  for (const fact of shop.asks) {
    const asks = shop.choices.flatMap((choice) => choice.offer.asks.filter((ask) => ask.fact === fact))
    pages = pages.flatMap((page) => [page, ...asks.map((ask) => ({ ...page, switches: { ...page.switches, [fact]: 'prove' as const }, questions: [...page.questions, ask] }))])
  }
  return new Set(pages.map((page) => allowedWords(shop, page)))
}

/** Ana's first words, with what she is looking at. The app knows that and the assistant does not. */
export const lookingAt = (shop: Shop, says: string) =>
  `${says}\n\n[From the app: Ana is looking at the ${shop.item} at ${shop.name}.${shop.delivers ? '' : ' Nothing is delivered, so it needs no name or address.'}]`

/** What the assistant hears about an order. It is never told why, and never told a private value. */
export const told = {
  paid: (offer: number, price: string, order: bigint | number) => `Ana approved offer ${offer}. It is paid and the contract holds the ${price} USDC. This is order ${order}.`,
  declined: (offer: number) => `Ana saw offer ${offer} and said no. Nothing was paid.`,
  noProof: (offer: number) => `Ana approved offer ${offer}, but her vault gave no proof. Nothing was paid. Tell Ana, and not the shop.`,
  notAnOffer: (offer: number) => `Offer ${offer} is not one of this shop's posted offers. Ana was not asked and nothing was paid.`,
  delivered: (order: number) => `Done. Her vault sent her name and address straight to the shop for order ${order}.`,
  notHers: (order: number) => `Order ${order} is not a paid order of Ana's at this shop. Nothing was sent.`,
}

// ---------------------------------------------------------------- checks on an order

/** Finds the shop's own choice behind an offer number, by what the contract holds and not by what was said in the chat. */
export const choiceOf = (shop: Shop, address: string, terms: Terms): Choice | undefined =>
  terms.shop.toLowerCase() !== address.toLowerCase() ? undefined :
    shop.choices.find(({ offer }) => offer.title === terms.title && offer.pledge === terms.pledge && packQuestion(offer.asks) === terms.asks)

/** Which of the shop's questions count for this order: one bit for each fact whose switch is on "prove". */
export const keepFor = (asks: Ask[], page?: RulesPage) =>
  asks.reduce((bits, ask, i) => bits | (page?.switches[ask.fact] === 'prove' ? 1 << i : 0), 0)

// ---------------------------------------------------------------- the two conversations

export type AssistantEvent =
  | { type: 'answered'; ms: number; sent: unknown; recorded?: true; recordedQuestion?: string } // Claude answered; `sent` is the whole request, for the log
  | { type: 'said'; text: string }
  | { type: 'asked-shop'; message: string }
  | { type: 'shop-replied'; text: string }
  | { type: 'wants-order'; offer: number }
  | { type: 'wants-delivery'; order: number }
  | { type: 'error'; text: string; cause?: unknown } // `cause` is for this device only

/** What Claude can ask for. Each returns the words it will read. */
export interface Hands {
  askShop(message: string): Promise<string>
  placeOrder(offer: number): Promise<string>
  sendDeliveryDetails(order: number): Promise<string>
}

const MOST_CALLS = 12 // for one message of Ana's; an order takes four or five

// When a step breaks: first what the assistant hears, then what Ana reads. Fixed words, because an
// error's own text can carry an address or an amount.
const BROKEN: Record<string, [string, string]> = {
  ask_shop: ['The shop could not be reached.', 'The shop could not be reached.'],
  place_order: ['This step did not finish, and it is not known whether the order was paid. Do not place it again. Ask Ana to look at her orders.',
    'This step did not finish. Please look at your orders before you try again.'],
  send_delivery_details: ['This step did not finish. Tell Ana that the shop may not have her delivery details yet.',
    'This step did not finish. The shop may not have your delivery details yet.'],
}

export function startAssistant({ shopId, allowed, post, hands, onEvent = () => {} }: {
  shopId: string; allowed: string; post(request: AnaRequest): Promise<AnaReply>; hands: Hands; onEvent?(event: AssistantEvent): void
}) {
  const shopName = shops.find((shop) => shop.id === shopId)?.name ?? 'The shop'
  const messages: Message[] = [] // only ever added to
  const sent: unknown[] = []
  let busy = false

  async function use(name: string, input: Record<string, unknown>): Promise<{ content: string; is_error?: true }> {
    const number = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0
    try {
      if (name === 'ask_shop' && typeof input.message === 'string' && input.message.trim()) {
        onEvent({ type: 'asked-shop', message: input.message })
        const text = await hands.askShop(input.message)
        onEvent({ type: 'shop-replied', text })
        return { content: `${shopName} replied: ${text}` }
      }
      if (name === 'place_order' && number(input.offer)) {
        onEvent({ type: 'wants-order', offer: input.offer })
        return { content: await hands.placeOrder(input.offer) }
      }
      if (name === 'send_delivery_details' && number(input.order)) {
        onEvent({ type: 'wants-delivery', order: input.order })
        return { content: await hands.sendDeliveryDetails(input.order) }
      }
    } catch (cause) {
      const [forClaude, forAna] = BROKEN[name]
      onEvent({ type: 'error', text: forAna, cause })
      return { content: forClaude, is_error: true }
    }
    return { content: 'This request was not complete, so nothing was done.', is_error: true }
  }

  async function work() {
    for (let call = 0; call < MOST_CALLS; call++) {
      let reply: AnaReply
      try { reply = await post({ shopId, allowed, messages }) } catch (cause) {
        return onEvent({ type: 'error', text: cause instanceof Error ? cause.message : 'The assistant could not be reached.', cause })
      }
      sent.push(reply.sent)
      onEvent({ type: 'answered', ms: reply.ms, sent: reply.sent, recorded: reply.recorded, recordedQuestion: reply.recordedQuestion })
      // A stopped or cut-off answer can hold half a request, so none of it is kept or done.
      if (reply.stop_reason !== 'tool_use' && reply.stop_reason !== 'end_turn') {
        return onEvent({ type: 'error', text: reply.stop_reason === 'refusal' ? 'A safety check stopped this answer. Nothing in it was done.' : 'The answer was cut off. Nothing in it was done.' })
      }
      if (reply.content.length) messages.push({ role: 'assistant', content: reply.content })
      for (const block of reply.content) if (block.type === 'text' && String(block.text).trim()) onEvent({ type: 'said', text: String(block.text).trim() })
      if (reply.stop_reason === 'end_turn') return
      const results: Block[] = []
      for (const block of reply.content) {
        if (block.type !== 'tool_use') continue
        results.push({ type: 'tool_result', tool_use_id: block.id, ...await use(String(block.name), (block.input ?? {}) as Record<string, unknown>) })
      }
      messages.push({ role: 'user', content: results })
    }
    onEvent({ type: 'error', text: `The assistant stopped after ${MOST_CALLS} steps without finishing.` })
  }

  return {
    messages: messages as readonly Message[],
    sent: sent as readonly unknown[], // every request, exactly as it went to Claude
    /** Gives the assistant Ana's words and waits until it is done. Every failure arrives as an event. */
    async tell(text: string) {
      if (busy) throw new Error('The assistant is still working.')
      busy = true
      messages.push({ role: 'user', content: text })
      try { await work() } finally { busy = false }
    },
  }
}
export type Assistant = ReturnType<typeof startAssistant>

/** A line to the shop's own assistant, which remembers this conversation. Use it for the `askShop` hand. */
export function openShop({ shopId, offers, post }: { shopId: string; offers: PostedOffer[]; post(request: ShopRequest): Promise<ShopReply> }) {
  let messages: ShopRequest['messages'] = []
  return async (message: string): Promise<ShopReply> => {
    const asked = [...messages, { role: 'user' as const, content: message }]
    const reply = await post({ shopId, offers, messages: asked })
    messages = [...asked, { role: 'assistant', content: reply.text }] // kept only once it was answered
    return reply
  }
}
