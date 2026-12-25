// One conversation with Ana's assistant about one shop. Its three "hands" work here, on her device:
// the shop's reply comes in, an order waits for her own tap, and the vault hands over what she shares.
import { useSyncExternalStore } from 'react'
import { choiceOf, lookingAt, openShop, startAssistant, told, type AnaReply, type Assistant, type PostedOffer, type ShopReply } from './assistant.ts'
import { allowedNow, getVault, rulesFor } from './vaultStore.ts'
import { inWords, post, type Net } from './net.ts'
import { handOver, pay, type Asked, type Step } from './orders.ts'
import type { Choice, Shop } from './shops.ts'
import { NoProof } from '../../zk/prove.ts'
import { look } from './voice/talk.ts'

export interface Line { who: 'ana' | 'assistant' | 'to-shop' | 'shop' | 'app'; text: string }
export interface Approval { offer: number; choice: Choice; title: string; pledge: string; price: bigint; question: string; decide(yes: boolean): void } // question: what jurors would be asked
export interface Chat { lines: Line[]; working: boolean; approval?: Approval; step?: Step; sent: readonly unknown[]; paid: number[]; recorded: boolean } // recorded: some of it was said on an earlier day

const fresh = (): Chat => ({ lines: [], working: false, sent: [], paid: [], recorded: false })
const chats = new Map<string, { state: Chat; assistant?: Assistant; allowed?: string }>()
const listeners = new Set<() => void>()
const at = (id: string) => { if (!chats.has(id)) chats.set(id, { state: fresh() }); return chats.get(id)! }
const set = (id: string, change: Partial<Chat>) => { const c = at(id); c.state = { ...c.state, ...change }; listeners.forEach((l) => l()) }
const say = (id: string, who: Line['who'], text: string) => set(id, { lines: [...at(id).state.lines, { who, text }] })

const keyOf = (net: Net, shop: Shop) => `${net.deployment.run}/${shop.id}`
export const useChat = (net: Net, shop: Shop): Chat =>
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => at(keyOf(net, shop)).state)
/** The same conversation for code that is not a React part, such as the shop's steps. */
export const getChat = (net: Net, shop: Shop): Chat => at(keyOf(net, shop)).state
export const watchChat = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
export function startAgain(net: Net, shop: Shop) { chats.delete(keyOf(net, shop)); set(keyOf(net, shop), {}) }

/** Her rules changed after this conversation began, so the assistant was told something older. */
export const isOld = (net: Net, shop: Shop) => {
  const { allowed } = at(keyOf(net, shop))
  return allowed !== undefined && allowed !== allowedNow(net, shop)
}

export async function tell(net: Net, shop: Shop, text: string, onAsked: (a: Asked) => void) {
  const id = keyOf(net, shop)
  const chat = at(id)
  if (chat.state.working) return
  const first = !chat.assistant
  chat.assistant ??= begin(net, shop, id, onAsked)
  // On her own screen her words stay whole. The assistant gets them without a number of hers.
  const { forAI } = look(text, chat.state.lines.findLast((l) => l.who === 'ana')?.text)
  say(id, 'ana', text)
  set(id, { working: true })
  try { await chat.assistant.tell(first ? lookingAt(shop, forAI) : forAI) } catch (e) { say(id, 'app', inWords(e)) }
  set(id, { working: false, approval: undefined, step: undefined })
}

function begin(net: Net, shop: Shop, id: string, onAsked: (a: Asked) => void): Assistant {
  const { deployment, s } = net
  const allowed = allowedNow(net, shop)
  at(id).allowed = allowed
  const offers = deployment.offers[shop.id]
  // The numbers and prices the shop's assistant works with are the ones on the contract.
  const ready = Promise.all(shop.choices.map(async (c): Promise<PostedOffer> => (
    { number: offers[c.key], name: c.name, price: (Number((await s.terms(BigInt(offers[c.key]))).price) / 1e6).toFixed(2) })))
  const line = ready.then((posted) => openShop({ shopId: shop.id, offers: posted, post: async (r): Promise<ShopReply> => { const reply = await post('/api/shop', r); if (reply.recorded) set(id, { recorded: true }); return reply } }))

  const assistant = startAssistant({
    shopId: shop.id, allowed, post: (r): Promise<AnaReply> => post('/api/ana', r),
    onEvent: (e) => {
      if (e.type === 'answered') set(id, { sent: [...assistant.sent], recorded: at(id).state.recorded || Boolean(e.recorded) })
      if (e.type === 'said') say(id, 'assistant', e.text)
      if (e.type === 'asked-shop') say(id, 'to-shop', e.message)
      if (e.type === 'shop-replied') say(id, 'shop', e.text)
      if (e.type === 'error') say(id, 'app', e.cause && e.cause instanceof Error && e.cause.message !== e.text ? `${e.text} (${inWords(e.cause)})` : e.text)
    },
    hands: {
      askShop: async (message) => (await (await line)(message)).text,

      async placeOrder(offer) {
        // What she approves is read from the contract. What was said in the chat does not count.
        const [count] = await s.deal.read('counts')
        const terms = offer > 0 && BigInt(offer) < count ? await s.terms(BigInt(offer)) : undefined
        const choice = terms && choiceOf(shop, deployment.people.shops[shop.id], terms)
        if (!terms || !choice) return told.notAnOffer(offer)
        const yes = await new Promise<boolean>((decide) => set(id, { approval: { offer, choice, title: terms.title, pledge: terms.pledge, price: terms.price, question: terms.jurorQuestion, decide } }))
        set(id, { approval: undefined })
        if (!yes) { say(id, 'app', `You said no to offer ${offer}. Nothing was paid.`); return told.declined(offer) }
        try {
          const { orderId, asked } = await pay(net, shop, choice, (step, a) => { set(id, { step }); if (a) onAsked(a) })
          say(id, 'app', `Paid. The proof was checked by the contract, which now holds ${(Number(terms.price) / 1e6).toFixed(2)} USDC. This is order ${orderId}. ${shop.name} learned one thing: ${asked.choice.learns}.`)
          set(id, { paid: [...at(id).state.paid, Number(orderId)] })
          return told.paid(offer, (Number(terms.price) / 1e6).toFixed(2), orderId)
        } catch (e) {
          if (!(e instanceof NoProof)) throw e
          say(id, 'app', `Your vault gave no proof for ${choice.name}, so nothing was paid. Your rules for ${shop.name} do not allow this question, or it does not hold.`)
          return told.noProof(offer)
        } finally { set(id, { step: undefined }) }
      },

      async sendDeliveryDetails(order) {
        const hers = at(id).state.paid.includes(order)
        if (!hers) return told.notHers(order)
        const { words } = rulesFor(getVault(), shop)
        if (words.name !== 'share' || words.address !== 'share') {
          say(id, 'app', `${shop.name} did not get your name and address, because your rules keep them on Never. Set both to Share on the ${shop.name} page if you want this delivered.`)
          return `Ana's rules do not share her name and address with this shop yet, so nothing was sent. She can change that on her own screen. Order ${order} stays paid.`
        }
        const parcel = handOver(shop, BigInt(order))
        say(id, 'app', `Your vault sent this straight to ${shop.name}: ${parcel.lines.map(([k]) => k.toLowerCase()).join(' and ')}. Your assistant only hears that it was sent.`)
        return told.delivered(order)
      },
    },
  })
  return assistant
}
