// Every line on the shop's screens that depends on where the visitor is. Twelve words at most.
import { vendor } from '../vendor/vendor.ts'
import type { Guide } from './drive.ts'
import { givenIn, hitch, mustAccept, money, wrongFacts, type Flow } from './flow.ts'
import { list, outcome, tooNarrow } from '../orders.ts'
import { getChat } from '../chat.ts'
import { facts } from '../facts.ts'
import { getVault, rulesFor } from '../vaultStore.ts'

export const counted = (n: number) => ['No', 'One', 'Two', 'Three', 'Four', 'Five'][n] ?? String(n)
/** The rules are saved, and yet her own vault would refuse the offer. */
export const noWay = (f: Flow) => Boolean(hitch(f.shop, f.rules, f.shop.choices.find((c) => c.key === f.rules.choice)!)?.brief.endsWith('does not fit you'))
export const isShirt = (f: Flow) => f.shop.delivers
/** "shirt", or whatever the vendor sells. */
export const goods = () => vendor.item.split(' ').at(-1)!
/** The part of the shirt the tape measures in this story, and what the chart promises for it. */
export function measured(f: Flow) {
  const garment = vendor.sizes[f.order?.choice.key ?? f.rules.choice]?.garment ?? {}
  const [part, [low, high]] = Object.entries(garment)[0] ?? ['chest', [0, 0]]
  const short = low - 5, fine = Math.round((low + high) / 2)
  return { part, low, high, short, fine, tape: f.packed === 'mismatch' ? short : fine, chart: low === high ? `${low} cm` : `${low} to ${high} cm` }
}
export const complaint = (f: Flow) => {
  if (!isShirt(f)) return 'I was not let in as promised.'
  const m = measured(f)
  return f.packed === 'mismatch' ? `The ${goods()} measures ${m.tape} cm at the ${m.part}. A size ${f.order?.choice.key} ${goods()} should measure ${m.chart}.` : `The ${goods()} I received does not match the chart.`
}
export const rulingWords = (f: Flow) => {
  const r = f.order?.ruling
  if (r === undefined) return ''
  if (r === 0) return 'The jurors refused to rule.'
  return isShirt(f) ? (r === 1 ? `The ${goods()} matches the chart.` : `The ${goods()} does not match the chart.`) : r === 1 ? 'The club kept its promise.' : 'The club broke its promise.'
}

/** What this order really proved and shared: the numbers the shop got, and the ranges the contract saw. */
export function given(f: Flow) {
  const { switches, words } = givenIn(f), at = (s: string) => f.shop.asks.filter((n) => (switches[n] ?? 'never') === s)
  const shared = at('share'), asked = f.shop.asks.length - at('never').length // a shared fact is proven as well
  return { shared, asked, whole: asked === f.shop.asks.length, words: (['name', 'address'] as const).filter((w) => f.shop.delivers && words[w] === 'share') }
}
/** "size M fits", on the roof and at the end. Less than that when she let it ask less. */
export function fitWords(f: Flow) {
  const { whole, asked } = given(f), learns = f.order?.choice.learns ?? ''
  return whole ? learns : `${list(f.shop.asks.filter((n) => (givenIn(f).switches[n] ?? 'never') !== 'never').map((n) => facts[n].name.toLowerCase()))} ${asked === 1 ? 'fits' : 'fit'}`
}
function heldTitle(f: Flow) {
  const { shared, whole } = given(f), n = shared.length
  if (!isShirt(f)) return n ? 'Old enough. The club saw your birthday.' : 'Old enough. The club saw no birthday.'
  return `${whole ? 'It fits.' : 'What it asked fits.'} The shop saw ${counted(n).toLowerCase()} number${n > 1 ? 's' : ''}.`
}

export function title(f: Flow): string {
  const { shop, step } = f
  // Until the coin has landed and the votes have fallen, the headline waits.
  const order = f.order, state = f.paying ? (step === 'court' ? 3 : f.packed ? 2 : 1) : order?.order.state
  if (step === 'ask') return 'Just talk to your AI.'
  if (step === 'facts') return 'Your numbers stay in your vault.'
  if (step === 'rules') return `How much may ${shop.name} know?`
  if (step === 'buy') return f.order ? 'Your AI did the talking.' : 'Your AI does the talking.'
  if (step === 'proof') {
    if (f.phase !== 'held') return 'Your facts touch the surface from below.'
    return heldTitle(f)
  }
  if (step === 'parcel') {
    if (state === 4) return ending(f)
    if (state === 2 || state === 3) return isShirt(f) ? (f.packed === 'mismatch' ? 'It arrived. The tape disagrees.' : 'The parcel is here.') : f.packed === 'mismatch' ? 'You have a ticket. The door stays shut.' : 'You have your ticket.'
    return isShirt(f) ? 'Now you are the shop. What do you pack?' : 'Now you are the club. What do you do?'
  }
  if (step === 'court') {
    if (state === 4) return ending(f)
    if (order?.ruling !== undefined && f.busy !== 'voting') return rulingWords(f)
    return isShirt(f) ? `The ${goods()} gets measured, not the person.` : 'The promise gets weighed, not the person.'
  }
  return 'What each side knows now.'
}

/** "four ranges": what the shop asked, and what stands on the chain beside the payment. */
export const askedWords = (f: Flow) => {
  const n = given(f).asked
  return isShirt(f) ? `${['no', 'one', 'two', 'three', 'four'][n]} range${n === 1 ? '' : 's'}` : 'one question'
}
/** What the shop knows at the end of this order. */
export const shopKnows = (f: Flow) => {
  const { shared, words } = given(f)
  return [fitWords(f), ...words, ...(shared.length > 2 ? [`${counted(shared.length).toLowerCase()} exact numbers`] : shared.map((n) => `exact ${facts[n].name.toLowerCase()}`))].join(', ')
}
/** Who got the money. */
export function ending(f: Flow): string {
  const e = f.order?.ending
  if (!e) return 'Settled.'
  if (e.toBuyer && e.toShop) return `Half each: ${money(e.toBuyer)}.`
  return e.toBuyer ? `You got ${money(e.toBuyer)} back.` : `${f.shop.name} was paid ${money(e.toShop)}.`
}
export function why(f: Flow): string {
  const r = f.order?.ending?.reason ?? ''
  if (r.startsWith("the shop's own record")) return 'The contract saw another size in the packing record.'
  if (r === 'the shop refunded') return `${f.shop.name} gave it back.`
  if (r === 'the shop never packed') return 'Three days passed and nothing was sent.'
  if (r === 'no complaint in time') return 'Three days passed without a complaint.'
  if (r === 'the buyer confirmed') return 'You said that all is good.'
  if (r === 'ruling accepted') return f.order?.ruling === 0 ? 'The simulated jurors refused, and both sides accepted.' : `${f.practice ? 'A simulated ruling' : 'The ruling'}, and the losing side accepted.`
  if (r === 'final ruling' && f.order?.ruling === 0) return `The ${f.practice ? 'simulated ' : ''}jurors refused, final after 37 hours.`
  if (r === 'final ruling') return `${f.practice ? 'A simulated ruling' : 'The ruling'}, final after 37 hours.`
  return ''
}

export const anyRule = (f: Flow) => outcome(f.shop, f.rules).learns.length > 0
export const needsDelivery = (f: Flow) => f.shop.delivers && (f.rules.words.name !== 'share' || f.rules.words.address !== 'share')

/** The guide's one line, and what it points at. */
export function guide(f: Flow): [line: string, at?: Guide] {
  const { step, order } = f
  if (f.error) return ['That did not work. Here is a way on.']
  if (!f.net) return ['Getting the shop ready.']
  if (step === 'ask') return ['Press the button and talk, or hear Ana ask.', 'mic']
  if (step === 'facts') {
    if (f.busy === 'sealing') return ['Sealing them on this device.']
    if (wrongFacts().length) return ['One value looks wrong. Please check it.', 'fish']
    if (!Object.values(f.typed).some(Boolean)) return ['Ana is invented. Fill in her facts, or type yours.', 'use-ana']
    return f.sealed ? ['Saved and sealed on this device.', 'seal'] : ['Now seal them on this device.', 'seal']
  }
  if (step === 'rules') {
    if (f.busy === 'reading') return ['Claude turns your sentence into rules.']
    if (f.busy === 'saving') return ['Your rules are being sealed.']
    if (f.unheard) return ['Set the rows by hand, or use an example.', 'depths']
    if (!anyRule(f)) return ['A new shop knows nothing. Say what it may check.', 'say-rules']
    if (f.rulesSaved && noWay(f)) return [`Size ${f.rules.choice} does not fit. Choose another size.`, 'sizes']
    if (f.rulesSaved) return ['These rules are saved. Go shopping.', 'save-rules']
    return ['Change any row you like, then save.', 'save-rules']
  }
  if (step === 'buy') {
    if (order) return ['This order is placed. Look at the proof.', 'next']
    if (f.busy === 'talking') return ['Your AI and the shop agree on an offer.']
    const offer = f.net && getChat(f.net, f.shop).approval
    if (offer && hitch(f.shop, rulesFor(getVault(), f.shop), offer.choice)) return ['Only you see this. Go back, and nobody learns why.', 'decline']
    if (offer && tooNarrow(offer.choice)) return ['This question asks too much. Say no.', 'decline']
    if (offer) return ['The price comes from the contract. Do you approve?', 'approve']
    if (f.lines.length) return ['Tell your AI what you want instead.']
    return [isShirt(f) ? `Ask your AI to buy the ${goods()}.` : 'Ask your AI to get a ticket.', 'buy']
  }
  if (step === 'proof') {
    if (f.busy === 'testing') return ['The contract gets a proof that was misused.', 'contract']
    if (f.phase === 'rising') return ['Your device makes a proof.']
    if (f.phase === 'ring') return ['The contract checks the proof.', 'contract']
    if (f.phase === 'shut') return ['It did not go through.']
    if (f.cheats.length) return ['Refused by the contract. Try another, or go on.', 'next']
    if (given(f).shared.length) return [isShirt(f) ? 'It got only the numbers you chose to share. Look inside.' : 'It got the birthday because you shared it. Look inside.', 'next']
    return [order?.order.state === 4 ? 'This proof is on the contract. Look inside.' : 'The contract keeps the money for now. Look inside.', 'next']
  }
  if (f.paying) return ['The contract moves the money.']
  if (step === 'parcel') {
    if (f.busy === 'packing') return [isShirt(f) ? 'The parcel is on its way.' : 'The ticket is on its way.']
    if (f.busy === 'waiting') return ['Three days go by.']
    if (order?.order.state === 4) return ['The money has moved. See who knows what.', 'next']
    if (order?.order.state === 3) return ['This order is with the court.', 'next']
    if (order?.order.state === 2) return f.packed === 'mismatch' ? ['Something is wrong. Take it to the court.', 'to-court'] : ['You are Ana again. Is all good?', 'arrived']
    return [`Play the ${isShirt(f) ? 'shop' : 'club'}. Try the one that breaks the promise.`, 'pack-mismatch']
  }
  if (step === 'court') {
    if (f.busy === 'opening') return ['The case goes into the contracts of Kleros.']
    if (f.busy === 'voting') return [order?.jurors === 1 ? 'The simulated juror votes.' : `${counted(order?.jurors ?? 3)} simulated jurors vote.`, 'jurors']
    if (f.busy === 'waiting') return ['The time to appeal goes by.']
    if (order?.order.state === 4) return ['The ruling moved the money.', 'next']
    if (order?.ruling !== undefined) return order.ruling === 0 ? [mustAccept(f).length > 1 ? 'No ruling. If both accept, each gets half.' : 'One side has accepted. The other one is missing.', 'accept'] : ['The side that lost can accept now.', 'accept']
    if (order?.order.state === 3) return f.practice ? ['Play the simulated jurors. How do they vote?', 'jurors'] : ['The jurors have the case. This takes days.', 'case-text']
    return ['Say what is wrong, then open a case.', 'open-case']
  }
  return [!given(f).shared.length ? 'Your numbers never left. Try something else.' : 'Only what you shared has left. Try something else.']
}
