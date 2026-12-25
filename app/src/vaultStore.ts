// What stays on Ana's device: her facts, her rules and the secret that seals them. Nothing in this
// file goes to a server. What leaves the vault is a proof, or a value she has set to Share.
import { useSyncExternalStore } from 'react'
import { allowedWords } from './assistant.ts'
import { facts as kinds } from './facts.ts'
import { shops, type Choice, type Shop } from './shops.ts'
import type { Net } from './net.ts'
import { practiceStep } from './net.ts'
import { factsSeal, newSecret, type Ask, type RulesPage, type Switch, type Vault } from '../../zk/vault.ts'

/** The two facts that are words. They cannot be proven, only shared, and they never go on a chain. */
export type Word = 'name' | 'address'
export const words: Record<Word, string> = { name: 'Full name', address: 'Delivery address' }

/** What Ana sets for one counterparty. */
export interface Rules {
  choice: string // the one thing it may check, such as size M
  switches: Record<number, Switch>
  words: Record<Word, 'never' | 'share'>
}
export interface Saved {
  own: Vault // facts she sealed herself
  card: Vault // facts an ID office has checked, sealed apart so that changing a waist does not undo the check
  words: Record<Word, string>
  rules: Record<string, Rules> // by shop; a shop that is not here is on Never
  places: Record<string, number> // her line on each shared list, by run and list
}

const KEY = 'stillwater.vault'
const empty = (): Saved => ({
  own: { secret: newSecret(), facts: {}, pages: [] }, card: { secret: newSecret(), facts: {}, pages: [] },
  words: { name: '', address: '' }, rules: {}, places: {},
})
let saved: Saved = (() => {
  try { return JSON.parse(localStorage.getItem(KEY)!) ?? empty() } catch { return empty() }
})()
const listeners = new Set<() => void>()
function set(next: Saved) {
  saved = next
  localStorage.setItem(KEY, JSON.stringify(next))
  listeners.forEach((l) => l())
}
export const getVault = () => saved
export const useVault = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, getVault)
export const forgetEverything = () => set(empty())

export const vaultFor = (v: Saved, shop: Shop): Vault => (shop.list === 'checkedList' ? v.card : v.own)
export const factOf = (v: Saved, n: number): number | undefined => (shops.some((s) => s.list === 'checkedList' && s.asks.includes(n)) ? v.card : v.own).facts[n]

export const noRules = (shop: Shop): Rules => ({ choice: shop.choices[0].key, switches: {}, words: { name: 'never', address: 'never' } })
export const rulesFor = (v: Saved, shop: Shop): Rules => v.rules[shop.id] ?? noRules(shop)

/** Which of the shop's sizes fit. Worked out here, on her device, and shown only to her. */
export const fits = (v: Saved, shop: Shop, choice: Choice) =>
  choice.offer.asks.every((q) => { const x = vaultFor(v, shop).facts[q.fact]; return x !== undefined && x >= q.low && x <= q.high })

export const choiceOf = (shop: Shop, key: string) => shop.choices.find((c) => c.key === key) ?? shop.choices[0]
/** The questions her rules let through for a choice, and the contract's way of writing which ones count. */
export const open = (rules: Rules, choice: Choice): { asks: Ask[]; keep: number } => {
  const on = (q: Ask) => (rules.switches[q.fact] === 'prove' || rules.switches[q.fact] === 'share')
  return { asks: choice.offer.asks.filter(on), keep: choice.offer.asks.reduce((bits, q, i) => (on(q) ? bits | (1 << i) : bits), 0) }
}

const page = (net: Net, shop: Shop, rules: Rules): RulesPage => ({
  shop: net.deployment.people.shops[shop.id],
  switches: Object.fromEntries(shop.asks.map((n) => [n, rules.switches[n] ?? 'never'])),
  // "Prove" allows this one exact question and no other, so a shop cannot close in on her number.
  questions: choiceOf(shop, rules.choice).offer.asks.filter((q) => (rules.switches[q.fact] ?? 'never') !== 'never'),
})
/** Her rules for a shop as the assistant hears them: a size at most, and never a number. */
export const allowedNow = (net: Net, shop: Shop) => allowedWords(shop, page(net, shop, rulesFor(saved, shop)))

const withPages = (net: Net, v: Saved): Saved => {
  const pages = (list: Shop['list']) => shops.filter((s) => s.list === list && v.rules[s.id]).map((s) => page(net, s, v.rules[s.id]))
  return { ...v, own: { ...v.own, pages: pages('list') }, card: { ...v.card, pages: pages('checkedList') } }
}
const placeKey = (net: Net, list: Shop['list']) => `${net.deployment.run}/${list}`
export const placeOn = (net: Net, v: Saved, list: Shop['list']): number | undefined => v.places[placeKey(net, list)]

/** Seals the vault as it now is on the shared list. From that moment older answers are refused. */
async function seal(net: Net, next: Saved, list: Shop['list']) {
  const vault = list === 'list' ? next.own : next.card
  const { relayer } = net.deployment.people
  const at = placeOn(net, next, list)
  if (at !== undefined) { await net.s.reseal(relayer, at, vault, net.s[list]); return set(next) }
  if (list === 'checkedList') {
    // Simulated ID office. On the real network our own relayer plays it, and the screen says so.
    if (net.deployment.network === 'practice') await practiceStep(net, 'vouch', { seal: String(factsSeal(vault)) })
    else await net.s.checkedList.send(relayer, 'vouch', [factsSeal(vault)])
  }
  const { entry } = await net.s.join(relayer, vault, net.s[list])
  set({ ...next, places: { ...next.places, [placeKey(net, list)]: entry } })
}

export async function saveRules(net: Net, shop: Shop, rules: Rules) {
  await seal(net, withPages(net, { ...saved, rules: { ...saved.rules, [shop.id]: rules } }), shop.list)
}

export async function saveFacts(net: Net, changed: Record<number, number | undefined>, newWords: Record<Word, string>) {
  const checked = new Set(shops.filter((s) => s.list === 'checkedList').flatMap((s) => s.asks))
  const next = structuredClone(saved)
  next.words = newWords
  const touched = { own: false, card: false }
  for (const [key, value] of Object.entries(changed)) {
    const n = Number(key)
    const side = checked.has(n) ? 'card' : 'own'
    if (next[side].facts[n] === value) continue
    if (value === undefined) delete next[side].facts[n]; else next[side].facts[n] = value
    touched[side] = true
  }
  // A checked fact cannot be swapped later. A new one means a new card and a new line on the list.
  if (touched.card) { next.card.secret = newSecret(); delete next.places[placeKey(net, 'checkedList')] }
  const ready = withPages(net, next)
  if (touched.own && Object.keys(next.own.facts).length) await seal(net, ready, 'list'); else set(ready)
  if (touched.card && Object.keys(next.card.facts).length) await seal(net, { ...ready, places: saved.places }, 'checkedList')
}

/** An older vault can meet a new practice copy, which has never seen it. */
export async function settleIn(net: Net) {
  if (net.deployment.network !== 'practice') return // on the real network nothing is sent without a press of a button
  const v = withPages(net, saved)
  if (Object.keys(v.own.facts).length && placeOn(net, v, 'list') === undefined) await seal(net, v, 'list')
  if (Object.keys(v.card.facts).length && placeOn(net, getVault(), 'checkedList') === undefined) await seal(net, withPages(net, getVault()), 'checkedList')
}

export const showFact = (n: number, value: number | undefined) => (value === undefined ? 'empty' : kinds[n].show(value))
