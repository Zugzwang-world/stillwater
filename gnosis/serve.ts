// The page with the buttons. It runs on this computer only, and it holds the keys, so nothing but this
// page may talk to it. Nothing is sent before a person clicks a step and says yes to its plan.
//   node --env-file=<the keys> gnosis/serve.ts        real money on Gnosis   http://localhost:5500
//   node gnosis/serve.ts practice                     a rehearsal on a copy  http://localhost:5501
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { formatEther } from 'viem'
import { jurors, startCopy } from './copy.ts'
import { history } from './history.ts'
import { Refused, addressOf, connect, keyName, roles, sleep, type Net } from './net.ts'
import { RUNS, SETTLED, ordersOf, plansFor, push } from './steps.ts'
import type { Control, History } from './types.ts'
import { cleanPhoto } from './upload.ts'
import { photoFolder } from './words.ts'

const practice = process.argv.includes('practice')
const PORT = practice ? 5501 : 5500
const site = new URL('../app/public/', import.meta.url)

const reasons: Record<string, string> = {
  NoRulingYet: 'The votes are not open yet.', NotAllowed: 'This wallet may not do that.', WrongState: 'The order is not at that step.', TooLate: 'The time for this step is over.',
  ProofRefused: 'The contract does not accept the proof.', OldProof: 'The list changed in between. Click once more.', WrongPayment: 'The amount changed in between. Click once more.', BadAsk: 'The contract refuses these ranges.',
}
const plain = (error: any): string => {
  if (error instanceof Refused) return error.message
  console.error(error?.shortMessage ?? error)
  return reasons[String(error).match(/Error: (\w+)\(/)?.[1] ?? ''] ?? `That did not work, and it can be tried again. ${String(error?.shortMessage ?? error?.message ?? error).split('\n')[0].slice(0, 200)}`
}

// The file with the keys holds others too. This program needs four of them and forgets the rest.
for (const name of Object.keys(process.env)) if (/KEY|SECRET|TOKEN|PASSWORD|SALT/.test(name) && !roles.some((r) => keyName(r) === name)) delete process.env[name]

const net: Net = practice ? await startCopy(8631) : await connect()
const play = practice ? jurors(net, (process.env.VOTES ?? '2,2,2').split(',').map(Number)) : null
let running: string | null = null, message: string | null = null, wrong = false
let control: Control | null = null, past: History | null = null
let awake: ChildProcess | null = null
let moves = 0 // grows when a step begins or ends, so that a look from before it is never shown after it

/** The photos as the website shows them: the cleaned copies, and only for a real run. */
const pictures = (file: string) => {
  if (practice) return undefined
  const name = file.replace(/\.\w+$/, '.jpg')
  mkdirSync(new URL('real/', site), { recursive: true })
  writeFileSync(new URL(`real/${name}`, site), cleanPhoto(new URL(file, photoFolder)))
  return `/real/${name}`
}

async function refresh() {
  const run = net.state().run, before = moves
  const [plans, block, holds, h] = await Promise.all([plansFor(net, run), net.pub.getBlock(), Promise.all(roles.map(async (who) => ({ who, address: addressOf(who), xdai: Number(formatEther(await net.pub.getBalance({ address: addressOf(who) }))).toFixed(3) }))), history(net, pictures).catch((error) => { if (past) return past; throw error })]) // the steps work without a fresh history
  if (moves !== before) return
  const next = plans.find((p) => p.ready && !p.done)
  control = {
    practice, now: Number(block.timestamp), run, holds, following: net.state().following.includes(run), message, wrong,
    steps: plans.filter((p) => !(p.done && ['more', 'follow'].includes(p.key)) && !(p.key === 'more' && !p.ready)).map(({ done, ready, act, ...p }) => ({
      ...p, state: done ? 'done' : p === next || p.key === next?.key ? 'next' : 'later',
      why: done || ready ? undefined : p.why ?? 'The step before this one comes first.',
    })),
  }
  const text = JSON.stringify(h, null, 1) + '\n'
  if (JSON.stringify({ ...h, readAt: 0 }) !== JSON.stringify({ ...past, readAt: 0 }) || !past || h.readAt - past.readAt > 60) {
    if (!practice && h.contracts) writeFileSync(new URL('gnosis.json', site), text)
    past = h
  }
}

async function start(key: string, run: number): Promise<{ ok: true } | { error: string }> {
  if (running) return { error: 'Another step is still running.' }
  if (run !== net.state().run) return { error: 'The page was showing another run. Look again, then click.' }
  running = key; message = null; wrong = false; moves++
  try {
    const step = (await plansFor(net, run)).find((p) => p.key === key)
    if (!step || step.done) throw new Refused('This step is done already.')
    if (!step.ready) throw new Refused(step.why ?? 'The step before this one comes first.')
    void step.act().then(() => { message = `Done: ${step.title}.` }, (error) => { message = plain(error); wrong = true }).finally(async () => { moves++; await refresh().catch(() => {}); running = null; })
    return { ok: true }
  } catch (error) { running = null; moves++; return { error: plain(error) } }
}

/** Kleros' periods go on by themselves after the click that opened the case. */
async function follow() {
  if (running) return
  const open = (await ordersOf(net)).map((o, i) => ({ ...o, run: i + 1 })).filter((o) => o.order.disputeId && net.state().following.includes(o.run))
  const going: typeof open = []
  for (const o of open) if (o.order.state !== SETTLED || !(await net.court('disputes', [o.order.disputeId]))[7]) going.push(o)
  if (going.length && !awake && process.platform === 'darwin') awake = spawn('caffeinate', ['-i', '-w', String(process.pid)], { stdio: 'ignore' }) // the Mac stays awake while a case is open
  if (!going.length && awake) { awake.kill(); awake = null }
  for (const { run, order } of going) {
    if (running) return
    running = 'follow'; moves++
    try {
      const moved = await push(net, run)
      if (moved) { message = `Run ${run}: ${moved}.`; wrong = false } else if (play) await play(order.disputeId)
    } catch (error) { console.log(`Not moved this time: ${plain(error)}`) } finally { running = null; moves++ }
  }
}

const LOCAL = new RegExp(`^(localhost|127\\.0\\.0\\.1):${PORT}$`)
createServer(async (request, response) => {
  const end = (status: number, body: unknown, type = 'application/json') => { response.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-frame-options': 'DENY' }).end(type === 'application/json' ? JSON.stringify(body) : body as string) }
  const { host = '', origin, 'sec-fetch-site': from } = request.headers
  // Any website can call an address on this computer, so the page that asks has to be ours.
  if (!LOCAL.test(host) || (origin && origin !== `http://${host}`) || (from && !['same-origin', 'none'].includes(String(from)))) return end(403, { error: 'Only the page on this computer may ask.' })
  const path = request.url?.split('?')[0]
  if (request.method === 'GET') {
    if (path === '/') return end(200, readFileSync(new URL('page/index.html', import.meta.url), 'utf8'), 'text/html; charset=utf-8')
    if (path === '/control') return control ? end(200, { ...control, message, wrong, steps: control.steps.map((s) => (running === s.key ? { ...s, state: 'running' } : s)) }) : end(503, { error: 'Still reading the chain.' })
    if (path === '/history') return past ? end(200, past) : end(503, { error: 'Still reading the chain.' })
    return end(404, { error: 'There is nothing here.' })
  }
  if (request.method !== 'POST' || origin !== `http://${host}` || !request.headers['content-type']?.startsWith('application/json')) return end(400, { error: 'This takes a click on the page.' })
  try {
    let text = ''
    for await (const part of request) { text += part; if (text.length > 1000) return end(413, { error: 'Too long' }) }
    const { step, run } = JSON.parse(text)
    if (!Number.isInteger(run) || run < 1 || run > RUNS) return end(400, { error: 'There is no such run.' })
    if (path === '/run') { net.change((s) => { s.run = run }); await refresh(); return end(200, { ok: true }) }
    if (path === '/do') return end(200, await start(String(step), run))
    end(404, { error: 'There is nothing here.' })
  } catch { end(400, { error: 'This is not readable.' }) }
}).listen(PORT, '127.0.0.1', () => console.log(`${practice ? 'A rehearsal on a copy of Gnosis. Nothing here is real.' : 'Real money on Gnosis Chain. Nothing is sent before you click a step and say yes.'}\nOpen http://localhost:${PORT}`))

process.on('SIGINT', () => process.exit(0)); process.on('SIGTERM', () => process.exit(0))
let last = 0
for (;;) {
  try {
    if (Date.now() - last > (practice ? 2_500 : 12_000)) { last = Date.now(); await follow() }
    await refresh()
  } catch (error) { console.log(`The chain did not answer: ${String((error as any)?.shortMessage ?? error).split('\n')[0]}`) }
  await sleep(practice ? 500 : 3_000)
}
