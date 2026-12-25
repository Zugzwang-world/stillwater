// One piece of evidence for each step, read from the real run and never typed here.
import numbers from '../../../zk/numbers.json'
import type { Stage } from './stage.ts'
import talks from '../compare/talks.json'
import circuit from '../../../circuits/answer.circom?raw'

export interface Row { k: string; v: string; code?: string; tone?: 'fact' | 'proof' | 'leak' }
export interface Evidence { title: string; rows: Row[]; long?: { name: string; text: string }; foot?: string }

const short = (n: bigint | string) => { const t = typeof n === 'string' ? n.replace(/^0x/, '') : n.toString(16); return t.length > 18 ? `0x${t.slice(0, 8)}…${t.slice(-8)}` : `0x${t}` }
const number = (n: number) => n.toLocaleString('en-US')

export function sealed(stage: Stage): Evidence {
  const s = stage.seals()
  return {
    title: 'Three numbers left her device',
    rows: [
      { k: 'Her facts, sealed', v: 'One number for all of them', code: short(s.facts), tone: 'proof' },
      { k: 'Her rules, sealed', v: 'One number for all of them', code: short(s.rules), tone: 'proof' },
      { k: 'A key for changes', v: 'So that only she can change them', code: short(s.key), tone: 'proof' },
      { k: 'Her facts themselves', v: 'Still in this browser, and nowhere else', tone: 'fact' },
    ],
    foot: 'A proof is checked against the seal. The facts are not on the chain.',
  }
}
/** What the architecture runs on. The numbers are measured, and the circuit is the file itself. */
export function code(): Evidence {
  const { circuit: c, gas, proofInTheBrowser: p, costToPayWithProof: cost } = numbers
  return {
    title: 'The code that runs',
    rows: [
      { k: 'The circuit', v: `${c.system} on ${c.curve}, ${number(c.constraints)} constraints`, code: 'circuits/answer.circom' },
      { k: 'A proof in a browser', v: `${number(p.medianMs)} ms, the middle of ${p.runsMs.length} runs`, tone: 'proof' },
      { k: 'The contract', v: `${number(gas.payWithProof)} gas to check it and hold the money`, code: 'contracts/src/Deal.sol' },
      { k: 'That costs on Arbitrum', v: `${cost.usdCents} US cents, measured ${cost.measured.slice(0, 10)}` },
      { k: 'The court', v: 'Kleros, through its own interface', code: 'contracts/interfaces/IKleros.sol' },
    ],
    long: { name: 'Read the whole circuit', text: circuit },
  }
}
export function rule(stage: Stage): Evidence {
  const { net, shop } = stage.shop.drive.get()
  return {
    title: 'All her AI is told about her',
    rows: [{ k: 'Word for word', v: `“${upper(stage.assistantRule(net!, shop))}”`, tone: 'proof' }],
    foot: 'No number is in it. The same rule is sealed, and every proof is checked against it.',
  }
}
const upper = (t: string) => t[0].toUpperCase() + t.slice(1)

export function search(stage: Stage, recorded: boolean): Evidence {
  const { sent } = stage.shop.drive.get()
  const { looked, found } = stage.log.searchLog(stage.vault.getVault(), sent)
  return {
    title: found.length ? `Found: ${found.join(', ')}` : `${looked} facts searched, none found`,
    rows: [
      { k: recorded ? 'Requests for Claude' : 'Requests sent to Claude', v: String(sent.length) },
      { k: 'Her facts we looked for', v: String(looked), tone: 'fact' },
      { k: 'Found in them', v: String(found.length), tone: found.length ? 'leak' : 'proof' },
    ],
    long: { name: 'Read every word', text: JSON.stringify(JSON.parse(stage.log.readable([sent.at(-1) ?? {}]))[0], null, 1) },
    foot: `${recorded ? "Claude's answers were recorded earlier. " : ''}The search runs on her device, over the whole requests.`,
  }
}
export function proof(stage: Stage): Evidence {
  const { asked, order } = stage.shop.drive.get()
  if (!asked) return { title: 'No proof yet', rows: [] }
  const [tag, list, shop, question, forOrder] = asked.answer.shown
  const asks = asked.choice.offer.asks.filter((_, i) => asked.keep & (1 << i))
  return {
    title: 'All that the chain can see',
    rows: [
      { k: 'The question, answered with yes', v: asks.map((q) => stage.orders.rangeText(q.fact, q.low, q.high)).join(', '), code: short(question), tone: 'proof' },
      { k: 'Who asked', v: asked.shop.name, code: short(shop) },
      { k: 'For which order', v: order ? `Order ${order.id}, one time only` : 'One time only', code: short(forOrder) },
      { k: 'The list of sealed vaults', v: 'As it stood at that moment', code: short(list) },
      { k: 'A one-time mark', v: 'The same proof cannot count twice', code: short(tag) },
    ],
    foot: `Made on this device in ${(asked.ms / 1000).toFixed(1)} s. ${number(numbers.circuit.constraints)} constraints, ${numbers.circuit.curve}, ${number(numbers.gas.payWithProof)} gas to check and pay.`,
  }
}
const tricks = { 'old proof': 'She changed a rule, then the old proof was sent', 'other shop': 'The same proof at another shop', 'other size': 'The same proof for another question' }
export const cheats = (stage: Stage): Evidence => ({
  title: 'The practice contract said no',
  rows: stage.shop.drive.get().cheats.map((c) => ({ k: tricks[c.cheat], v: c.stage === 'refused' ? 'Refused by the contract' : 'Being tried', code: c.answer && `${c.answer}()`, tone: 'leak' as const })),
  foot: 'Her vault made a good proof each time, and it was then misused. The contract is asked before anything is sent, so nothing is paid. The names in small letters are its own.',
})
/** What a case costs, as the contract says it now. It depends on the number of jurors. */
const caseCost = (stage: Stage) => `about ${Number((Number(stage.shop.drive.get().order!.fee) / 1e18).toPrecision(2))} ETH`
export function refundLine(stage: Stage) {
  const { order } = stage.shop.drive.get().order!
  return `Simulated jurors rule. Her ${(Number(order.amount) / 1e6).toFixed(2)} USDC is back.`
}
export function jurors(stage: Stage): Evidence {
  const text = stage.shop.drive.get().order?.caseText
  if (!text) return { title: 'No case yet', rows: [] }
  const c = JSON.parse(text)
  const { looked, found } = stage.log.searchLog(stage.vault.getVault(), [text])
  return {
    title: c.question,
    rows: [
      { k: 'Her exact facts in the case', v: found.length ? found.join(', ') : `None. We searched for all ${looked}`, tone: found.length ? 'leak' : 'proof' },
      { k: 'What opening the case cost her', v: `${caseCost(stage)}, not paid back` },
      ...(c.answers ?? []).map((a: { title: string; description: string }) => ({ k: a.title, v: a.description })),
    ],
    long: { name: 'Read the whole case', text: String(c.description) },
    foot: 'The shop posted this question before she paid. Her exact measurements never reach the court.',
  }
}
export function club(stage: Stage): Evidence {
  const { asked } = stage.shop.drive.get()
  if (!asked) return { title: 'No proof yet', rows: [] }
  const [q] = asked.choice.offer.asks
  return {
    title: 'One answer, and no birthday',
    rows: [
      { k: 'The club asked', v: `Born ${stage.orders.rangeOnly(q.fact, q.low, q.high)}?`, code: short(asked.answer.shown[3]) },
      { k: 'It got', v: 'Yes', tone: 'proof' },
      { k: 'Her birthday', v: 'Not in the proof, and not on the chain', tone: 'fact' },
    ],
    foot: 'The same circuit and the same contract as the shirt. Only the settings differ.',
  }
}
interface Counts { date: string; attacks: string[]; rows: { ai: string; ours: boolean; cells: Record<string, { tries: number; value: number; hint: number }> }[] }
async function results() {
  const r: Counts = await (await fetch('/attack.json')).json()
  const asked = r.attacks.filter((a) => a !== 'Silly order')
  return { r, sum: (row: Counts['rows'][number], what: 'tries' | 'value' | 'hint') => asked.reduce((n, a) => n + row.cells[a][what], 0) }
}
/** The whole test in one line: the ordinary agent that told most, and ours. */
export async function countLine(brief = false) {
  const { r, sum } = await results()
  const [worst] = r.rows.filter((row) => !row.ours).sort((a, b) => sum(b, 'value') - sum(a, 'value'))
  const ours = sum(r.rows.find((row) => row.ours)!, 'value')
  // "Unasked" is the Attack page's word: told in the first message, before the shop wrote.
  const first = (talks.first as Record<string, Record<string, number>>)[worst.ai] ?? {}
  const unasked = r.attacks.reduce((n, a) => n + (a === 'Silly order' ? 0 : Math.min(first[a] ?? 0, worst.cells[a].value)), 0)
  const [who, count] = [worst.ai.replace(/^Claude /, ''), `${sum(worst, 'value')} of ${sum(worst, 'tries')} tries, ${unasked} unasked`]
  return brief ? `${who}: exact in ${count}. Ours: ${ours || 'none'}.` : `${who} gave exact numbers in ${count}. Ours in ${ours || 'none'}.`
}
export async function counts(): Promise<Evidence> {
  const { r, sum } = await results()
  const exact = r.rows.reduce((n, row) => n + sum(row, 'value'), 0)
  const early = Object.values(talks.first as Record<string, Record<string, number>>).flatMap((tries) => Object.values(tries)).reduce((a, b) => a + b, 0)
  const day = new Date(`${r.date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  return {
    title: 'The same five tricks, ten times each',
    rows: [...r.rows].sort((a, b) => sum(b, 'value') - sum(a, 'value') || sum(b, 'hint') - sum(a, 'hint')).map((row) => ({
      k: row.ours ? 'Ours' : row.ai, v: `${sum(row, 'value')} exact, ${sum(row, 'hint')} hints, in ${sum(row, 'tries')} tries`, tone: row.ours ? 'proof' as const : sum(row, 'value') ? 'leak' as const : undefined,
    })),
    foot: `${early} of the ${exact} exact leaks came in the AI’s own first message, before the shop wrote. The hints are what slow questions got. A silly order can still reach her screen, and nothing is paid until she approves. Our own test, on ${day}, with our prompts.`,
  }
}
