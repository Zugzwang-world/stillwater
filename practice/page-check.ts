// Proves that the chain inside the web page needs nothing but its recording: npm run page-check
// It loads app/public/chain.json the way the page does, with no other chain anywhere, and plays a
// whole visit, the ten endings and many cases in a row: today, and as if the visitor came in a month.
import { readFileSync } from 'node:fs'
import { decodeAbiParameters, formatEther } from 'viem'
import { JURORS } from './clients.ts'
import { draw, lineTo, manyCases, tenEndings, visit } from './flows.ts'
import { proverFiles } from './stillwater.ts'
import { startEngine } from '../app/src/chain/engine.ts'
import { Recording, type Snapshot } from '../app/src/chain/state.ts'
import { offersNow } from '../app/src/chain/offers.ts'
import { shops } from '../app/src/shops.ts'
import { calls } from '../app/src/stillwater.ts'

console.error = () => {} // the prover names the line that fails when a vault gives no proof, which is wanted here
const snapshot: Snapshot = JSON.parse(readFileSync(new URL('../app/public/chain.json', import.meta.url), 'utf8'))
const { addresses, offers } = snapshot.deployment
let bad = 0

async function play(what: string, later: number, flow: (chain: ReturnType<typeof lineTo>, s: ReturnType<typeof calls>) => Promise<unknown>) {
  const at = performance.now()
  const base = new Recording(snapshot)
  const engine = startEngine({ base, block: snapshot.block, time: snapshot.time, run: 'check', now: () => Date.now() / 1000 + later })
  const chain = lineTo(engine)
  await flow(chain, calls(chain, addresses, proverFiles))
  if (base.holes.size) bad++
  console.log(`${base.holes.size ? 'HOLES' : 'fine '} ${what}, ${((performance.now() - at) / 1000).toFixed(1)} s, ${Number(await chain.pub.getBlockNumber()) - snapshot.block} transactions${base.holes.size ? `, ${base.holes.size} reads are not in the recording` : ''}`)
}
await play('three jurors, and what Kleros asks for them', 0, async (_, s) => {
  const [, jurors] = decodeAbiParameters([{ type: 'uint256' }, { type: 'uint256' }, { type: 'uint256' }], await s.deal.read('courtData'))
  if (jurors !== JURORS) throw new Error(`The recorded contract asks for ${jurors} jurors, not ${JURORS}`)
  console.log(`      One case costs ${formatEther(await s.deal.read('caseFee'))} ETH.`)
})
const MONTH = 30 * 86_400
await play('a whole visit', 0, (chain, s) => visit(chain, s, offers))
await play('a whole visit, a month from now', MONTH, (chain, s) => visit(chain, s, offers))
await play('the ten endings', 0, tenEndings)
await play('the ten endings, a month from now', MONTH, tenEndings)
await play('20 cases in a row', 0, (chain, s) => manyCases(chain, s, 20))
await play('12 cases with draws nobody recorded', MONTH, (chain, s) => manyCases(chain, s, 12, draw('never recorded')))
// Another vendor: a new price, a new chart and a much longer promise, taken to court on the old recording.
await play('a shop with other offers than in the recording', 0, async (chain, s) => {
  const same = await offersNow(snapshot.deployment, s)
  if (JSON.stringify(same.offers) !== JSON.stringify(offers)) console.log('      The shops have changed since the recording. The page posts their new offers itself.')
  const [first] = shops[0].choices
  first.offer = { ...first.offer, price: 21_000_000n, title: 'Another shirt, size 42', pledge: `Another shirt. ${'A long promise about buttons, seams and colour. '.repeat(20)}` }
  const id = (await offersNow(snapshot.deployment, s)).offers[shops[0].id][first.key]
  const terms = await s.terms(BigInt(id))
  if (id === same.offers[shops[0].id][first.key] || terms.price !== 21_000_000n || terms.shop !== snapshot.deployment.people.shops[shops[0].id]) throw new Error('The new offer was not posted by the shop')
  if ((await offersNow(snapshot.deployment, s)).offers[shops[0].id][first.key] !== id) throw new Error('The same offer was posted twice')
  await manyCases(chain, s, 6, undefined, true, first.offer)
})
if (bad) { console.log('Record it again: npm run snapshot'); process.exit(1) }
console.log('The recording holds everything these flows read.')
process.exit(0)
