// What happens in the shop, step by step, kept apart from how it looks. The screens read this and
// call it. A reload in the middle finds the order again, because its number is kept on the device.
import { useSyncExternalStore } from 'react'
import { getChat, isOld, startAgain, tell, watchChat, type Line } from '../chat.ts'
import { BIRTHDAY, CHEST, PIN, SHOULDERS, SLEEVE, WAIST, dateOf, facts } from '../facts.ts'
import { connect, errorName, inWords, post, practiceStep, usdc, type Net } from '../net.ts'
import { ask, handOver, type Asked } from '../orders.ts'
import { linenHouse, riverClub, shops, type Choice, type Shop } from '../shops.ts'
import type { Order, Terms } from '../stillwater.ts'
import { choiceOf, factOf, fits, forgetEverything, getVault, noRules, open, rulesFor, vaultFor, saveFacts, saveRules as sealRules, settleIn, type Rules, type Word } from '../vaultStore.ts'
import type { Switch } from '../../../zk/vault.ts'
import { reducedMotion } from '../look/motion.ts'
import { joined, risen } from './Sealing.tsx'

export type Place = 'shirt' | 'club'
export type StepId = 'ask' | 'facts' | 'rules' | 'buy' | 'proof' | 'parcel' | 'court' | 'end'
export const STEPS: StepId[] = ['ask', 'facts', 'rules', 'buy', 'proof', 'parcel', 'court', 'end']
/** The shirt begins with a talk. The judges' guide begins at her vault, and opens the talk when it wants to. */
export const guided = () => document.documentElement.classList.contains('in-guide')
export const stepsOf = (place: Place) => (place === 'club' ? STEPS.slice(1) : STEPS)
const opens = (place: Place): StepId => (place === 'club' || guided() ? 'facts' : 'ask')
/** never: nothing. check: the size (or the age), nothing else. check and deliver: also her name and address. */
export type Preset = 'never' | 'check' | 'check and deliver'
export type Packing = 'right' | 'wrong size' | 'mismatch'
export type JurorAnswer = 'yes' | 'no' | 'refuse'
export type Sheet = 'received' | 'told' | 'case' | 'talk' | 'sent'
/** The proof, moment by moment: the fish rise, a ring widens, the contract holds the money. */
export type Phase = '' | 'rising' | 'ring' | 'held' | 'shut'
export type Busy = '' | 'sealing' | 'reading' | 'saving' | 'talking' | 'proving' | 'testing' | 'packing' | 'opening' | 'voting' | 'settling' | 'waiting'

export interface OrderView {
  id: number; order: Order; terms: Terms; choice: Choice
  /** 0 the jurors refused, 1 the shop kept its promise, 2 it did not. Set once there is a ruling. */
  ruling?: number
  ending?: { toBuyer: bigint; toShop: bigint; reason: string }
  caseText?: string
  record: string // what the contract itself files with a case
  fee: bigint // what opening a case costs, in ETH
  jurors: number
}
/** Three ways to misuse a proof, each sent to the real contract. */
export type Cheat = 'old proof' | 'other shop' | 'other size'
/** One attempt: first a fresh proof counts, then the trick, then what the contract said to it. */
export interface Attempt { cheat: Cheat; stage: 'fresh' | 'trick' | 'refused'; answer?: string }

export interface Flow {
  place: Place
  shop: Shop
  net: Net | null
  practice: boolean // simulated jurors, an ID office and play money
  step: StepId
  done: StepId[] // finished steps. Any of them can be opened again
  busy: Busy
  error: string // one plain sentence, or empty
  way: string // the button under it
  typed: Record<number, string>
  words: Record<Word, string>
  sealed: boolean // what is typed is what is sealed
  rules: Rules
  rulesSaved: boolean
  heard: string // what Claude made of her sentence
  unheard: string // or why nobody could read it. Her fish stay where they are
  recorded: boolean // an answer on this screen was recorded earlier, because Claude could not be asked
  lines: Line[]
  sent: readonly unknown[]
  phase: Phase
  asked?: Asked
  given?: Rules // her rules at the moment she approved. What each side knows of this order follows from them
  old: '' | 'fresh' | 'changed' | 'refused' // the old proof after a new rule, moment by moment
  cheats: Attempt[] // what the visitor tried, the latest last
  order?: OrderView
  picked?: string // what she chose from the options her AI showed
  packed?: Packing
  statement: string
  paying: '' | 'ready' | 'flying' // the contract has decided, and the coin is on its way
  hurry: boolean // a tap during the proof: no more pauses
  accepted: ('buyer' | 'shop')[] // after a refusal both sides have to accept
  sheet?: Sheet
}

// ---------------------------------------------------------------- the store

const shopOf = (place: Place) => (place === 'club' ? riverClub : linenHouse)
export const factLines = [CHEST, WAIST, SHOULDERS, SLEEVE, BIRTHDAY, PIN]
const anaFacts: Record<number, string> = { [CHEST]: '98.3', [WAIST]: '81.2', [SHOULDERS]: '45.1', [SLEEVE]: '61.2', [BIRTHDAY]: '2003-04-17', [PIN]: '4827' }
const anaWords: Record<Word, string> = { name: 'Ana Velasco', address: '14 Ratchaphruek Lane 3, Chiang Mai 50200' }

const asTyped = (n: number, value?: number) => (value === undefined ? '' : n === BIRTHDAY ? dateOf(value) : n === PIN ? facts[n].show(value) : (value / 10).toFixed(1))
const typedNow = () => Object.fromEntries(factLines.map((n) => [n, asTyped(n, factOf(getVault(), n))]))
const hasFacts = () => factLines.some((n) => factOf(getVault(), n) !== undefined)

function start(place: Place): Flow {
  const shop = shopOf(place)
  const v = getVault()
  const best = shop.choices.find((c) => fits(v, shop, c)) ?? shop.choices.find((c) => c.key === 'M') ?? shop.choices[0]
  return {
    place, shop, net: null, practice: true, step: opens(place), done: [], busy: '', error: '', way: '',
    typed: typedNow(), words: { ...v.words }, sealed: hasFacts(),
    rules: v.rules[shop.id] ?? { ...noRules(shop), choice: best.key }, rulesSaved: Boolean(v.rules[shop.id]), heard: '', unheard: '', recorded: false,
    lines: [], sent: [], phase: '', old: '', cheats: [], statement: '', paying: '', hurry: false, accepted: [],
  }
}
let flow: Flow = start('shirt')
const listeners = new Set<() => void>()
const set = (change: Partial<Flow>) => {
  const moved = change.step && change.step !== flow.step
  flow = { ...flow, ...change }
  keep()
  if (moved) toAddress()
  listeners.forEach((l) => l())
}
/** `#/shop/rules`, `#/shop/club/buy`. The address follows the step, so the Back button works. */
export const addressOf = (place: Place, step: StepId) => `#/shop${place === 'club' ? '/club' : ''}/${step}`
function toAddress(how: 'push' | 'replace' = 'push') {
  const to = addressOf(flow.place, flow.step)
  if (!location.hash.startsWith('#/shop') || location.hash === to) return
  if (how === 'push') history.pushState(null, '', to); else history.replaceState(null, '', to)
}
export const drive = {
  get: (): Flow => flow,
  state: (): Flow => flow,
  /** Called after every change. Returns the function that stops it. */
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
  reset: () => startFresh(),
}
export const useFlow = () => useSyncExternalStore(drive.subscribe, drive.get)

/** What she let this order prove and share. She may change her rules later, and the order stays as it was. */
export const givenIn = (f: Flow): Rules => (f.order || f.phase ? f.given : undefined) ?? f.rules

/** Why the vault would refuse this choice, worked out on her device before she approves. Only she sees it. */
export interface Hitch { why: string; brief: string; way: string; to: StepId }
export function hitch(shop: Shop, rules: Rules, choice: Choice): Hitch | undefined {
  const v = getVault(), hers = vaultFor(v, shop).facts
  const { asks } = open(rules, choice)
  const cannot = 'so this order cannot go through.'
  if (!asks.length) return { why: `Your rules answer no question, ${cannot}`, brief: 'your rules answer no question', way: 'Change my rules', to: 'rules' }
  if (choice.key !== rules.choice) return { why: `Your rules are for ${choiceOf(shop, rules.choice).name}, ${cannot}`, brief: 'your rules are for another size', way: 'Change my rules', to: 'rules' }
  const gone = asks.filter((q) => hers[q.fact] === undefined).map((q) => facts[q.fact].name.toLowerCase())
  if (gone.length) return { why: `Your vault has no ${gone.join(', no ')}, ${cannot}`, brief: `your vault has no ${gone[0]}`, way: 'Open my facts', to: 'facts' }
  if (asks.some((q) => hers[q.fact]! < q.low || hers[q.fact]! > q.high)) return shop.choices.length > 1
    ? { why: `${choice.name[0].toUpperCase()}${choice.name.slice(1)} does not fit your numbers.`, brief: `${choice.name} does not fit you`, way: 'Choose another size', to: 'rules' }
    : { why: `By your birthday you are not ${choice.name}.`, brief: `you are not ${choice.name}`, way: 'Open my facts', to: 'facts' }
  if (shop.delivers && !(v.words.name.trim() && v.words.address.trim())) return { why: `Your vault has no name and address, ${cannot}`, brief: 'your vault has no name and address', way: 'Open my facts', to: 'facts' }
}

const beat = (ms: number) => new Promise<void>((r) => setTimeout(r, reducedMotion() ? Math.min(ms, 60) : ms))
/** A pause to look at something. It is as long for people who want less movement. */
const rest = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
/** The pauses of the proof, which a tap ends. */
let ends: (() => void)[] = []
const patient = (ms: number) => (flow.hurry ? Promise.resolve() : Promise.race([beat(ms), new Promise<void>((r) => { ends.push(r) })]))
export const skipProof = () => { if (flow.step === 'proof' && (flow.phase === 'rising' || flow.phase === 'ring') && !flow.hurry) { set({ hurry: true }); ends.forEach((end) => end()); ends = [] } }
/** Long enough for the scene to have moved to a new step. */
const settled = () => beat(950)

/** Waits until something is true of the conversation with her agent. */
const untilChat = (test: () => boolean) => new Promise<void>((resolve) => {
  if (test()) return resolve()
  const stop = watchChat(() => { if (test()) { stop(); resolve() } })
})

// ---------------------------------------------------------------- kept on the device, for a reload

const KEY = 'stillwater.shop'
const pack_ = (value: unknown) => JSON.stringify(value, (_, v) => (typeof v === 'bigint' ? { $n: String(v) } : v))
const unpack = (text: string) => JSON.parse(text, (_, v) => (v && typeof v === 'object' && typeof v.$n === 'string' ? BigInt(v.$n) : v))
const all = (): Record<string, any> => { try { return unpack(localStorage.getItem(KEY)!) ?? {} } catch { return {} } }
let paidBefore = 0
function keep() {
  if (!flow.net) return
  // The contract may have the money while the rings still travel. The order is noted at once, so a reload finds it.
  const paid = flow.busy === 'proving' ? getChat(flow.net, flow.shop).paid : []
  const justPaid = paid.length > paidBefore ? paid.at(-1) : undefined
  const { step, done, order, picked, packed, statement, accepted, asked, given, lines, sent, phase, recorded, rules, rulesSaved } = flow
  const mine = { ...(!rulesSaved && { rules }), step, done, orderId: order?.id ?? justPaid, given, picked, packed, statement, accepted, recorded, lines, sent, phase: phase === 'held' || justPaid !== undefined ? 'held' : '', asked: asked && { ...asked, shop: 0, choice: asked.choice.key, at: +asked.at } }
  const { run } = flow.net.deployment
  const others = Object.fromEntries(Object.entries(all()).filter(([k]) => k.startsWith(run))) // an older practice copy is gone
  try { localStorage.setItem(KEY, pack_({ ...others, [`${run}/${flow.place}`]: mine })) } catch { /* no room: only a reload would miss it */ }
}

async function restore(net: Net, place: Place) {
  const was = all()[`${net.deployment.run}/${place}`]
  const fresh = start(place)
  const next: Flow = { ...fresh, net, practice: net.deployment.network === 'practice' }
  if (hasFacts()) { next.done = ['facts']; next.step = 'rules' }
  if (hasFacts() && fresh.rulesSaved) { next.done = ['facts', 'rules']; next.step = 'buy' }
  if (opens(place) === 'ask') next.step = 'ask'
  if (was) {
    const { orderId, asked, step, ...rest } = was
    Object.assign(next, rest)
    if (asked) next.asked = { ...asked, shop: next.shop, choice: choiceOf(next.shop, asked.choice), at: new Date(asked.at) }
    if (orderId !== undefined) next.order = await readOrder(net, next.shop, orderId).catch(() => undefined)
    const lost = !next.order && ['proof', 'parcel', 'court', 'end'].includes(step)
    next.step = lost ? 'buy' : step
    if (lost) next.done = next.done.filter((s) => s === 'ask' || s === 'facts' || s === 'rules')
    if (rest.rules) next.rulesSaved = false // she was still moving the fish
    // A talk without an order ended with the page: her agent has forgotten it, so it begins again.
    if (!next.order) Object.assign(next, { lines: [], sent: [], recorded: false, asked: undefined, given: undefined, phase: '' })
  }
  flow = next
  set({})
}

// ---------------------------------------------------------------- moving around

let line: Promise<Net> | undefined
let asking = 0
/** Opens the shirt or the club, and goes on where this visitor was. With a step, that step if it is
 *  reached already. Returns when it is on screen. */
export async function enter(place: Place, step?: StepId) {
  if (flow.net && flow.place === place) {
    if (!location.hash.startsWith('#/shop')) location.hash = addressOf(place, step ?? flow.step)
    if (!step || !(await goTo(step))) toAddress('replace')
    return
  }
  if (!location.hash.startsWith('#/shop')) location.hash = addressOf(place, step ?? opens(place))
  const mine = ++asking
  if (flow.place !== place) { flow = start(place); set({}) }
  try {
    line ??= connect().then(async (net) => { await settleIn(net); return net })
    const net = await line
    if (mine !== asking) return
    await restore(net, place)
    if (step && canOpen(step)) set({ step })
    toAddress('replace')
  } catch (e) { line = undefined; if (mine === asking) fail(e, () => enter(place, step)) }
  await settled()
}

export const canOpen = (step: StepId) => step === flow.step || flow.done.includes(step) || (step === 'ask' && flow.place === 'shirt')
/** Opens the current step or any finished one. Gives false for a step that is not reached yet. */
export async function goTo(step: StepId): Promise<boolean> {
  if (!canOpen(step)) return false
  if (step !== flow.step) { finish(); set({ step, sheet: undefined, error: '' }); await settled() }
  return true
}
/** The furthest step stays open when she looks back at an earlier one. */
const finish = () => { if (!flow.done.includes(flow.step)) set({ done: [...flow.done, flow.step] }) }
async function next(step: StepId) { finish(); set({ step, error: '', sheet: undefined }); await settled() }

/** Forgets everything on this device: facts, rules and this order. */
export async function startFresh() {
  const { net, place, practice } = flow
  if (net) for (const shop of shops) startAgain(net, shop)
  forgetEverything()
  told = {}
  localStorage.removeItem(KEY)
  flow = { ...start(place), net, practice, sealed: false }
  set({})
  await settled()
}
/** The same facts and rules, and a new order. */
export async function again() {
  if (flow.net) startAgain(flow.net, flow.shop)
  set({ ...cleared, done: ['ask', 'facts', 'rules'], step: 'buy' })
  await settled()
}
const cleared = { recorded: false, lines: [], sent: [], phase: '' as Phase, asked: undefined, given: undefined, old: '' as Flow['old'], cheats: [] as Attempt[], order: undefined, packed: undefined, statement: '', paying: '' as Flow['paying'], accepted: [], error: '', sheet: undefined, busy: '' as Busy }

let again_: (() => unknown) | undefined
/** Does the step that failed once more. */
export async function retry() { const f = again_; set({ error: '' }); await f?.() }
function fail(e: unknown, once?: () => unknown, way = 'Try again') { again_ = once; set({ busy: '', error: sentence(e), way }) }
const LOST = 'That did not go through.'
const sentence = (e: unknown) => {
  if (errorName(e) === 'TooLate') return 'The three days for a complaint are over.'
  const said = typeof e === 'string' ? e : inWords(e)
  if (/\b(RPC|HTTP|JSON|fetch|gas|undefined|null|param\w*|revert\w*|0x\w+|\w*Error|function|properties)\b/i.test(said)) return LOST
  return /[.?]$/.test(said) ? said : `${said}.`
}
/** The practice chain can be busy with somebody else's jurors. Then it is asked again before anybody reads about it. */
async function practise<N extends Parameters<typeof practiceStep>[1]>(net: Net, name: N, input: Parameters<typeof practiceStep<N>>[2]) {
  for (let turn = 1; ; turn++) {
    try { return await practiceStep(net, name, input) } catch (e) {
      if (turn === 4) throw e
      await new Promise((go) => setTimeout(go, turn * 1500))
      await reread().catch(() => {})
      if (name === 'jurors' && flow.order?.ruling !== undefined) return
    }
  }
}
/** Runs one action: says that it is busy, and turns a failure into one sentence with a way on. */
async function run(busy: Busy, what: (net: Net) => Promise<void>, once: () => unknown) {
  if (!flow.net || flow.busy) return
  set({ busy, error: '' })
  try { await what(flow.net); set({ busy: '' }) } catch (e) { await reread().catch(() => {}); fail(e, once) }
}

// ---------------------------------------------------------------- 0 the talk

/** What she said about her body goes here, and nowhere else. */
let told: Record<number, string> = {}
export const toVault = (n: number, value: number) => { told[n] = asTyped(n, value); typeFact(n, told[n]) }
export const pick = (id: string) => set({ picked: id })
/** From the talk to her vault, with or without a choice. */
export async function skipTalk() { if (flow.step === 'ask') await next('facts') }

// ---------------------------------------------------------------- 1 facts

export const wrongFacts = () => factLines.filter((n) => flow.typed[n] && facts[n].read(flow.typed[n]) === null)
export const typeFact = (n: number, text: string) => set({ typed: { ...flow.typed, [n]: text }, sealed: false, error: '' })
export const typeWord = (w: Word, text: string) => set({ words: { ...flow.words, [w]: text }, sealed: false, error: '' })
/** Fills in the example. The fish appear one after the other. */
export async function fillAna() {
  // All at once, so that nobody can seal half of Ana. The screen lights the fish up one after the other.
  // A number she said in the talk stays as she said it.
  set({ typed: { ...flow.typed, ...anaFacts, ...told }, words: { ...anaWords }, sealed: false, error: '' })
  await beat(1200)
}
/** Saves the facts and seals them on this device. */
export const seal = () => run('sealing', async (net) => {
  const wrong = wrongFacts()
  if (wrong.length) throw new Error(`Please check: ${wrong.map((n) => facts[n].name.toLowerCase()).join(', ')}.`)
  if (!factLines.some((n) => flow.typed[n])) throw new Error('Type a fact first, or use Ana.')
  await Promise.all([beat(1200), saveFacts(net, Object.fromEntries(factLines.map((n) => [n, flow.typed[n] ? facts[n].read(flow.typed[n])! : undefined])), flow.words)])
  const best = flow.shop.choices.find((c) => fits(getVault(), flow.shop, c))
  set({ sealed: true, busy: '', rules: flow.rulesSaved || !best ? flow.rules : { ...flow.rules, choice: best.key } })
  await beat(1100)
  await next('rules')
}, seal)

// ---------------------------------------------------------------- 2 rules

export const setSwitch = (n: number, to: Switch) => set({ rules: { ...flow.rules, switches: { ...flow.rules.switches, [n]: to } }, rulesSaved: false, heard: '', unheard: '' })
export const setWord = (w: Word, to: 'never' | 'share') => set({ rules: { ...flow.rules, words: { ...flow.rules.words, [w]: to } }, rulesSaved: false, heard: '', unheard: '' })
export async function chooseSize(key: string) { set({ rules: { ...flow.rules, choice: key }, rulesSaved: false }); await beat(400) }
export async function setRules(preset: Preset) {
  const { shop } = flow
  const to = preset === 'never' ? 'never' as const : 'prove' as const
  const out = preset === 'check and deliver' && shop.delivers ? 'share' as const : 'never' as const
  set({ rules: { ...flow.rules, switches: Object.fromEntries(shop.asks.map((n) => [n, to])), words: { name: out, address: out } }, rulesSaved: false, heard: '', unheard: '' })
  await beat(900)
}
/** Her own sentence. Claude sets the depths, and she still has to save them. */
export const sayRules = (says: string) => run('reading', async () => {
  set({ unheard: '' })
  try {
    const s = await post('/api/suggest', { shopId: flow.shop.id, says })
    set({ rules: { ...flow.rules, switches: s.switches, words: s.words }, rulesSaved: false, heard: s.note, recorded: Boolean(s.recorded) })
  } catch (e) {
    const why = sentence(e)
    set({ recorded: false, unheard: why === LOST ? 'Claude did not answer. Set the rows by hand, or use an example.' : why })
  }
  await beat(900)
}, () => sayRules(says))
export const saveRules = () => run('saving', async (net) => {
  await Promise.all([beat(900), sealRules(net, flow.shop, flow.rules)])
  if (!flow.order) endTalk() // it was about the older rules
  set({ rulesSaved: true, busy: '' })
  await next('buy')
  if (flow.picked && !flow.order && !flow.lines.length && !guided()) void buy() // she has chosen already, so her AI goes and asks
}, saveRules)
/** "My size, nothing else", in one tap. */
export async function sizeOnly() { await setRules('check'); await saveRules() }
/** For the delivery: her name and address go to this shop, and nothing else changes. */
export async function shareForDelivery() {
  if (!flow.net) return
  if (!getVault().words.name || !getVault().words.address) throw new Error('Your vault has no name and address yet.')
  const rules: Rules = { ...rulesFor(getVault(), flow.shop), words: { name: 'share', address: 'share' } }
  await sealRules(flow.net, flow.shop, rules)
  set({ rules, rulesSaved: true })
}

// ---------------------------------------------------------------- 3 buy

export const starter = (shop: Shop) => (shop.item.startsWith('ticket') ? `Get me a ${shop.item}` : 'Buy me this shirt')
/** What was said, for the stage. While the two AIs talk one line comes at a time, and stays long enough to
 *  be read, also when the replies are quicker than that. */
const LINE_MS = 1500
let lineAt = 0, nextLine = 0
/** A talk that no longer counts. Her agent may still say its last words, and nobody sees them. */
let unseen: Shop | undefined
function endTalk() {
  const { net, shop } = flow
  if (!net || unseen === shop || !getChat(net, shop).lines.length) return
  unseen = shop
  window.clearTimeout(nextLine)
  const clean = { lines: [], sent: [], recorded: false, asked: undefined }
  set(clean)
  getChat(net, shop).approval?.decide(false)
  void untilChat(() => !getChat(net, shop).working).then(() => {
    unseen = undefined
    startAgain(net, shop)
    if (flow.shop === shop && !flow.order) set(clean)
  })
}
const mirror = () => {
  if (!flow.net || unseen === flow.shop) return
  const { lines, sent, recorded } = getChat(flow.net, flow.shop)
  if (!lines.length) return
  window.clearTimeout(nextLine)
  const said = flow.lines.length, now = Date.now()
  if (flow.busy !== 'talking' || lines.length <= said) { lineAt = now; return set({ lines, sent, recorded }) }
  const wait = said < 2 ? 0 : lineAt + (reducedMotion() ? 700 : LINE_MS) - now // her own line needs no reading
  if (wait > 0) { nextLine = window.setTimeout(mirror, wait); return }
  lineAt = now
  set({ lines: lines.slice(0, said + 1), sent, recorded })
  if (lines.length > said + 1) mirror()
}
watchChat(mirror)
/** Every line is on the stage, and the last one has stood there for a moment. */
const allSaid = async () => {
  while (flow.net && flow.step === 'buy' && flow.lines.length < getChat(flow.net, flow.shop).lines.length) await rest(60)
  await rest(Math.max(0, lineAt + (reducedMotion() ? 500 : 1100) - Date.now()))
}

/** Says "Buy me this shirt" and waits. 'approval': the offer is on her screen. 'stopped': her agent
 *  asks something back, or has ended. Read `lines`. */
export const buy = () => say(starter(flow.shop))
export async function say(text: string): Promise<'approval' | 'stopped'> {
  const { net, shop } = flow
  if (!net || !text.trim() || getChat(net, shop).working) return 'stopped'
  if (isOld(net, shop) || (!flow.lines.length && getChat(net, shop).lines.length)) startAgain(net, shop)
  set({ busy: 'talking', error: '' })
  const talk = tell(net, shop, text.trim(), (asked) => set({ asked }))
  void talk.then(async () => {
    if (flow.busy === 'talking') await allSaid()
    const last = getChat(net, shop).lines.at(-1)
    if (flow.busy === 'talking') set({ busy: '' })
    if (last?.who === 'app' && !unseen && flow.step === 'buy' && !getChat(net, shop).paid.length) fail(last.text, () => { startAgain(net, shop); set({ lines: [], sent: [], recorded: false }); return say(text) })
  })
  await untilChat(() => !getChat(net, shop).working || Boolean(getChat(net, shop).approval))
  const offered = Boolean(getChat(net, shop).approval)
  await allSaid()
  if (flow.busy === 'talking') set({ busy: '' })
  if (offered) await beat(600)
  return offered ? 'approval' : 'stopped'
}

/** Her own tap. The vault proves, the contract checks and holds the money. */
export async function approve({ share = false } = {}) {
  const { net, shop } = flow
  if (!net) return
  const chat = () => getChat(net, shop)
  const { approval } = chat()
  if (!approval || flow.busy) return
  const before = paidBefore = chat().paid.length
  const hers = rulesFor(getVault(), shop) // as they were before the delivery
  try { if (share) await shareForDelivery() } catch (e) { return getVault().words.address && getVault().words.name ? fail(e, () => approve({ share })) : fail(e, () => goTo('facts'), 'Open my facts') }
  finish()
  const given = rulesFor(getVault(), shop)
  set({ step: 'proof', phase: 'rising', given, busy: 'proving', error: '', asked: undefined, old: '', cheats: [], order: undefined, paying: '', hurry: false })
  // Her facts rise one by one while the device makes the proof.
  const up = patient(risen(open(given, approval.choice).asks.length))
  await patient(300)
  approval.decide(true)
  await untilChat(() => chat().step === 'pay' || chat().paid.length > before || (!chat().approval && !chat().step && chat().lines.at(-1)?.who === 'app'))
  const sent = chat().step === 'pay' || chat().paid.length > before
  if (flow.asked) { await up; set({ phase: 'ring' }); await patient(joined) }
  await untilChat(() => chat().paid.length > before || (!chat().step && !chat().approval))
  const id = chat().paid.at(-1)
  if (chat().paid.length === before || id === undefined) {
    const said = [...chat().lines].reverse().find((l) => l.who === 'app')?.text ?? 'Nothing was paid.', why = sent || said.includes('paid') ? said : `${sentence(said)} Nothing was paid.`
    set({ phase: 'shut' }); await beat(850)
    // Nothing was paid, so nothing is delivered: her name and address go back to where she had them.
    const back = !share || await sealRules(net, shop, hers).then(() => true, () => false)
    set({ step: 'rules', phase: '', given: undefined, rules: hers, rulesSaved: back, done: flow.done.filter((s) => s !== 'buy') })
    endTalk()
    return fail(why, () => (flow.rulesSaved ? next('buy') : saveRules()))
  }
  // What she shares goes out with the order, straight from the vault.
  if (Object.values({ ...given.switches, ...given.words }).includes('share')) handOver(shop, BigInt(id))
  try { set({ order: await readOrder(net, shop, id) }) } catch (e) { return fail(e, reread) }
  set({ phase: 'held', busy: '' })
  await beat(1400)
}
/** Away from an offer that her vault would refuse. Her agent hears a plain no, and never why. */
export async function turnBack(to: StepId) { endTalk(); await goTo(to) }
export async function decline() {
  if (!flow.net) return
  getChat(flow.net, flow.shop).approval?.decide(false)
  await beat(300)
}

// ---------------------------------------------------------------- 4 proof

export async function openSheet(sheet: Sheet) { set({ sheet }); await beat(500) }
export async function closeSheet() { set({ sheet: undefined }); await beat(250) }

/** What each trick runs into, in plain words. The contract's own answer stands beside it. */
/** The reason in words. It goes by what the contract answered, not by what we expected. */
export const refusedBecause = (a: Attempt, shop: Shop) =>
  a.answer === 'OldProof' ? (a.cheat === 'old proof' ? 'the rules have changed since' : 'somebody has just changed the list')
    : a.cheat === 'other shop' ? `it was made for ${shop.name}` : a.cheat === 'other size' ? 'it answers one question' : 'the proof does not hold'
/** Another shop, on the same list, that sells exactly the same thing for the same price. */
const copies = new Map<string, bigint>()
async function sameOfferElsewhere(net: Net, shop: Shop, choice: Choice, termsId: bigint) {
  const key = `${net.deployment.run}/${termsId}`
  if (!copies.has(key)) {
    const other = shops.find((s) => s.id !== shop.id)
    if (!other || !flow.practice) throw new Error('There is no other shop to try it on here.')
    const terms = await net.s.terms(termsId)
    copies.set(key, await net.s.postTerms(net.deployment.people.shops[other.id], { ...terms, asks: choice.offer.asks }))
    if ((await net.s.terms(copies.get(key)!)).asks !== terms.asks) throw new Error('The copy of the offer asks something else.')
  }
  return copies.get(key)!
}
/** Makes a fresh proof, checks that it counts, and then misuses it. Nothing is paid. */
export const cheat = (what: Cheat) => run('testing', async (net) => {
  const { shop } = flow
  const saved = rulesFor(getVault(), shop)
  const before = flow.cheats.filter((c) => c.cheat !== what)
  const show = (stage: Attempt['stage'], answer?: string) => set({ cheats: [...before, { cheat: what, stage, answer }], ...(what === 'old proof' && { old: stage === 'trick' ? 'changed' as const : stage }) })
  const a = await ask(net, shop, choiceOf(shop, saved.choice))
  const send = (termsId: bigint) => net.s.refusal(net.deployment.people.ana, termsId, a.answer, a.keep, a.number)
  const first = await send(a.termsId)
  if (first) throw new Error(`The contract refused the fresh proof (${first}).`)
  show('fresh'); await beat(1300)
  let answer: string | null
  if (what === 'old proof') {
    await sealRules(net, shop, { ...saved, switches: { ...saved.switches, [shop.asks.find((n) => (saved.switches[n] ?? 'never') !== 'never') ?? shop.asks[0]]: 'never' } })
    show('trick'); await beat(1300)
    try { answer = await send(a.termsId) } finally { await sealRules(net, shop, saved) } // her rule goes back
  } else {
    const size = shop.choices.find((c) => c.key !== saved.choice)
    if (what === 'other size' && !size) throw new Error('There is no other size to try it on here.')
    const elsewhere = what === 'other shop' ? await sameOfferElsewhere(net, shop, a.choice, a.termsId) : BigInt(net.deployment.offers[shop.id][size!.key])
    show('trick'); await beat(1100)
    answer = await send(elsewhere)
  }
  if (!answer) throw new Error('The contract took it. That should not happen.')
  show('refused', answer); await beat(1000)
}, () => cheat(what))
export const tryOldProof = () => cheat('old proof')

// ---------------------------------------------------------------- the order, read from the contract

async function readOrder(net: Net, shop: Shop, id: number): Promise<OrderView> {
  const { s, deployment } = net
  const order = await s.order(BigInt(id))
  const [terms, court, ending, caseText, record, fee, courtData] = await Promise.all([
    s.terms(order.termsId),
    order.disputeId ? s.courtCase(order.disputeId) : undefined,
    order.state === 4 ? s.ending(BigInt(id), BigInt(deployment.block)) : undefined,
    order.disputeId ? s.deal.read('caseText', [BigInt(id)]) : undefined,
    s.deal.read('contractRecord', [BigInt(id)]) as Promise<string>, s.deal.read('caseFee') as Promise<bigint>, s.deal.read('courtData') as Promise<string>,
  ])
  const choice = shop.choices.find((c) => deployment.offers[shop.id][c.key] === Number(order.termsId)) ?? shop.choices[0]
  return { id, order, terms, choice, ruling: court?.ruling === undefined ? undefined : Number(court.ruling), ending, caseText, record: String(JSON.parse(record).description), fee, jurors: Number(BigInt(`0x${courtData.slice(66, 130)}`)) }
}
async function reread() { if (flow.net && flow.order) set({ order: await readOrder(flow.net, flow.shop, flow.order.id) }) }
export const money = (amount?: bigint) => (amount === undefined ? '' : usdc(amount))

const orderId = () => BigInt(flow.order!.id)
/** Goes to the end picture once the money has moved, after a moment to see it move. */
async function maybeEnd() {
  const order = await readOrder(flow.net!, flow.shop, flow.order!.id)
  if (order.order.state !== 4) return set({ order })
  set({ order, paying: 'ready' })
  await beat(innerWidth < 900 ? 900 : 350)
  set({ paying: 'flying' })
  await beat(1150)
  set({ paying: '', busy: '' }) // it has landed
  await rest(2300)
  if (flow.order?.id === order.id && (flow.step === 'parcel' || flow.step === 'court')) await next('end')
}

// ---------------------------------------------------------------- 5 parcel

/** The size next to hers, for a parcel that holds the wrong one. */
export const otherSize = (f: Flow): Choice | undefined => {
  const i = f.shop.choices.findIndex((c) => c.key === f.order?.choice.key)
  return f.shop.choices[i + 1] ?? f.shop.choices[i - 1]
}
/** The visitor plays the shop. A wrong size is refunded by the contract at once. */
export const pack = (what: Packing) => run('packing', async (net) => {
  const { shop, order } = flow
  if (flow.step !== 'parcel') { set({ busy: '' }); await next('parcel'); set({ busy: 'packing' }) }
  const other = otherSize(flow)
  if (what === 'wrong size' && !other) throw new Error('This shop has only one thing to give.')
  const packed = what === 'wrong size' ? BigInt(net.deployment.offers[shop.id][other!.key]) : order!.order.termsId
  set({ packed: what })
  await Promise.all([beat(1600), net.s.deal.send(order!.terms.shop, 'pack', [orderId(), packed])])
  await maybeEnd()
}, () => pack(what))
/** "It arrived, all good." The shop is paid. */
export const arrived = () => run('settling', async (net) => { await net.s.deal.send(net.deployment.people.ana, 'confirmArrival', [orderId()]); await maybeEnd() }, arrived)
/** The shop gives the money back by itself. */
export const refund = () => run('settling', async (net) => { await net.s.deal.send(flow.order!.terms.shop, 'refund', [orderId()]); await maybeEnd() }, refund)
/** Nobody says anything. Before packing the buyer gets the money back, after it the shop is paid. */
export const waitThreeDays = () => run('waiting', async (net) => {
  await Promise.all([beat(1800), practise(net, 'wait', { seconds: 3 * 86_400 + 60 })])
  await net.s.deal.send(flow.order!.terms.shop, 'settleByTime', [orderId()])
  await maybeEnd()
}, waitThreeDays)

// ---------------------------------------------------------------- 6 court

export const usualStatement = (shop: Shop) => (shop.delivers ? 'The shirt I received does not match the chart.' : 'I was not let in as promised.')
export const typeStatement = (statement: string) => set({ statement })
export const openCase = (text = flow.statement) => run('opening', async (net) => {
  if (flow.step !== 'court') { set({ busy: '' }); await next('court'); set({ busy: 'opening' }) }
  const fee: bigint = await net.s.deal.read('caseFee')
  await Promise.all([beat(1400), net.s.deal.send(net.deployment.people.ana, 'openCase', [orderId(), text.trim() || usualStatement(flow.shop)], fee)])
  set({ statement: text })
  await reread(); await beat(500)
}, () => openCase(text))
/** The simulated jurors, answered by the visitor. The case itself runs in Kleros' own contracts. */
export const juror = (answer: JurorAnswer) => run('voting', async (net) => {
  await Promise.all([beat(2200), practise(net, 'jurors', { caseId: String(flow.order!.order.disputeId), answer: { yes: 1, no: 2, refuse: 0 }[answer] })])
  await reread(); await beat(flow.order!.jurors * 450 + 500)
}, () => juror(answer))

/** Who still has to accept the ruling before the money moves. */
export const mustAccept = (f: Flow): ('buyer' | 'shop')[] => {
  const r = f.order?.ruling
  if (r === undefined || f.order!.order.state !== 3) return []
  return (r === 1 ? ['buyer' as const] : r === 2 ? ['shop' as const] : ['buyer' as const, 'shop' as const]).filter((w) => !f.accepted.includes(w))
}
/** The side that lost accepts. After a refusal both sides do. Without `who`, everybody who has to. */
export const accept = (who?: 'buyer' | 'shop') => run('settling', async (net) => {
  for (const side of who ? [who] : mustAccept(flow)) {
    await net.s.deal.send(side === 'buyer' ? net.deployment.people.ana : flow.order!.terms.shop, 'acceptRuling', [orderId()])
    set({ accepted: [...flow.accepted, side] })
    await beat(500)
  }
  await maybeEnd()
}, () => accept(who))
/** Nobody accepts. After 37 hours the time to appeal is over and the ruling is final. */
export const waitForFinalRuling = () => run('waiting', async (net) => {
  await Promise.all([beat(1800), practise(net, 'wait', { seconds: 37 * 3600 })])
  await net.s.deal.send(net.deployment.people.ana, 'settleByRuling', [orderId()])
  await maybeEnd()
}, waitForFinalRuling)

/** On to the next step from a button: the parcel after the proof, the court when something is wrong. */
export const toParcel = () => next('parcel')
export const toCourt = () => next('court')
