// The choreography. Each step presses the real buttons of the real app and waits for what they do.
import type { Flow } from '../shop/drive.ts'
import type { Needs, Place } from './prepare.ts'
import type { Tour } from './tour.ts'
import * as show from './evidence.ts'

export interface Act {
  needs: Needs
  place?: Place
  /** True when the frame already stands where this step begins, so nothing has to be prepared. */
  ready(flow: Flow, quick: boolean): boolean
  play(t: Tour, quick: boolean): Promise<void>
  rest?: number // how long the finished picture stays
  short?: number // the same in the short version
  tall?: number // the height this screen is drawn for, when it needs more than the others
}
const shirt = (f: Flow) => Boolean(f.net) && f.place === 'shirt'

async function says(t: Tour) {
  t.source(t.stage.line.always ? 'recorded' : 'asking')
  await t.allow()
}
/** The shop is two phones with the chain between them. */
const phones = (t: Tour) => t.seen('phone-ana') || t.seen('phone-shop')
const both = ['phone-ana', 'phone-shop']

/** Up to the card with the real price, which waits for her. */
async function offer(t: Tour) {
  const club = t.flow().place === 'club' // the voice has told this once, at the shop
  await t.tell(club ? 'judge.club1' : 'judge.deal')
  const { classList } = t.stage.window.document.documentElement
  classList.remove('card')
  await t.press('buy', { or: () => t.stage.shop.buy() })
  t.source(t.stage.line.always ? 'recorded' : 'asking')
  t.hands(false)
  // The two who talk fill the picture, with room for what the shop says above it, and her AI below the water.
  if (phones(t)) { if (!t.narrow) await t.look(both, 1.3, 1500).catch(() => {}) }
  else if (!t.narrow) await t.look(['.s-actor[data-who=agent]', '.s-actor[data-who=shop]'], 1.35, 1500, { above: 100, below: 230, beside: 70 }).catch(() => {})
  await t.until(() => t.offered(), 60_000)
  if (!t.offered()) throw new Error('No offer came')
  t.evidence(show.search(t.stage, t.stage.line.recorded))
  await t.beat(200)
  await t.told()
  classList.add('card')
  if (!club) await t.tell('judge.price')
  if (!phones(t)) await t.look('approval', 1.5, 2000).catch(() => {})
  await t.beat(1300)
  // The price, and beside it the question jurors would be asked: she knows both before she pays.
  await t.need('question', 1200).then((e) => t.point(e, true)).catch(() => {})
  await t.beat(1200)
}
async function approves(t: Tour) {
  await t.told()
  await t.press('approve', { still: true, or: () => t.stage.shop.approve() })
  t.hands(false)
}
async function buyAndApprove(t: Tour) { await offer(t); await approves(t) }
async function held(t: Tour) {
  t.source('device')
  await t.wide()
  await t.tell(t.flow().place === 'club' ? 'judge.club2' : 'judge.proof')
  await t.must(() => t.flow().phase === 'ring' || t.flow().phase === 'held', 15_000)
  t.source('contract')
  await t.must(() => t.flow().phase === 'held' && !t.flow().busy, 15_000)
  if (t.flow().phase !== 'held') throw new Error('Not paid')
  if (t.flow().place !== 'club') await t.tell('judge.held')
  t.evidence(show.proof(t.stage))
}

/** The answer on the roof, close. On a phone the whole picture is already as wide as the words under it. */
async function roof(t: Tour) { if (phones(t)) await (t.narrow ? t.wide() : t.look(both, 1.3, 1500).catch(() => {})); else if (t.narrow) await t.wide(); else await t.look('contract', 1.4, 1500, { below: 170 }).catch(() => {}) }

export const acts: Record<string, Act> = {
  ask: {
    needs: 'nothing', rest: 0,
    ready: (f) => shirt(f) && ['ask', 'facts'].includes(f.step) && !f.sealed && !f.busy,
    async play(t) {
      await t.stage.shop.enter('shirt', 'ask')
      // Only her phone matters now, so it is large enough to read along.
      const near = async () => { if (!t.narrow) await t.look('phone-ana', 1.5, 1500).catch(() => {}) }
      if (t.present) {
        // The presenter may talk to her AI themselves. Next plays the example.
        t.stage.window.document.documentElement.classList.add('aloud')
        await near()
        await t.cued(() => t.flow().step !== 'ask' || t.seen('option-linen-shirt'))
        if (t.flow().step !== 'ask') return
      }
      await t.tell('judge.ask')
      if (!t.seen('option-linen-shirt')) { t.source('example'); await t.press('hear-ana', { still: true, or: () => {} }) }
      await near()
      await t.need('option-linen-shirt', t.present ? 60_000 : 25_000)
      await t.beat(t.present ? 2500 : 900)
      await t.tell('judge.pick')
      if (t.hears) await t.beat(1500)
      await t.press('option-linen-shirt', { still: true, or: () => t.stage.shop.skipTalk() })
      t.hands(false)
      if (t.present) { await t.until(() => t.flow().step === 'facts', 60_000); t.set({ say: 'Her facts stay on her phone.' }) }
      else await t.beat(2600)
      await t.stage.shop.skipTalk() // the tour goes on before the last lines, a presenter hears them all
      await t.must(() => t.flow().step === 'facts', 20_000)
      if (!t.present) await t.wide()
    },
  },
  facts: {
    needs: 'nothing', rest: 900,
    ready: (f) => shirt(f) && f.step === 'facts' && !f.sealed && !f.busy,
    async play(t) {
      t.source('device')
      await t.tell('judge.facts')
      const filled = () => Object.values(t.flow().typed).filter(Boolean).length >= 6
      await t.beat(700)
      if (!filled()) await t.press('use-ana', { or: () => t.stage.shop.fillAna() })
      await t.must(filled)
      await t.beat(1500)
      await t.tell('judge.seal')
      await t.press('seal', { or: () => t.stage.shop.seal() })
      await t.must(() => t.flow().sealed, 15_000)
      t.evidence(show.sealed(t.stage))
      await t.must(() => t.flow().step === 'rules', 15_000)
    },
  },
  rule: {
    needs: 'facts', rest: 700,
    ready: (f) => shirt(f) && f.step === 'rules' && !f.rulesSaved && !f.busy,
    async play(t) {
      t.source('device')
      await t.tell('judge.rule')
      await t.beat(t.hears ? 6200 : 1800)
      // One press allows the one question, and saves it.
      await t.press('size-only', { or: () => t.stage.shop.sizeOnly() })
      await t.must(() => t.flow().rulesSaved && !t.flow().busy, 15_000)
      t.evidence(show.rule(t.stage))
      await t.must(() => t.flow().step === 'buy', 15_000)
    },
  },
  deal: {
    needs: 'rules', rest: 0,
    ready: (f) => shirt(f) && f.step === 'buy' && !f.lines.length && !f.busy,
    async play(t) {
      await t.beat(400)
      if (t.present) return offer(t) // her approval and the proof belong together: the next step begins with them
      await buyAndApprove(t)
      await t.must(() => t.flow().step === 'proof', 15_000) // on a slow machine this takes a moment
    },
  },
  proof: {
    needs: 'paid', rest: 3800, short: 2600,
    ready: (f, quick) => shirt(f) && (f.step === 'proof' || (quick && f.step === 'buy' && !f.busy)),
    async play(t, quick) {
      if (t.present && t.offered()) await approves(t)
      else if ((quick || t.present) && t.flow().step === 'buy') await buyAndApprove(t)
      await held(t)
      await roof(t)
    },
  },
  hood: {
    needs: 'nothing', place: 'hood', rest: 600, tall: 780,
    ready: () => false,
    async play(t) {
      t.source('code')
      t.evidence(show.code())
      // The walkthrough at the top of the page: all of it for a presenter, its best beats in the tour.
      if (t.present) { if (await t.walk(0)) return void t.walk() }
      else if (await t.walk(0)) {
        for (const [at, ms, line] of [[0, 3200, 'vault'], [3, 4000, 'prover'], [5, 3600, 'contract'], [7, 4400, 'court']] as const) { await t.told(); await t.walk(at); await t.tell(`judge.${line}`); await t.beat(t.hears ? 600 : ms) }
        return
      }
      await t.beat(500)
      const { document } = t.stage.window
      const play = document.querySelector<HTMLElement>('[data-guide=hood-play]') ?? [...document.querySelectorAll<HTMLElement>('main button')].find((b) => /^(play|run)\b/i.test(b.textContent?.trim() || b.ariaLabel || ''))
      if (play) { play.dataset.guide = 'hood-play'; await t.press('hood-play', { still: true, or: () => play.click() }) }
      t.hands(false)
      if (t.narrow) await t.look('hood', 1, 400).catch(() => {})
      await t.until(() => document.querySelector('main [data-done], main[data-done]'), 9500)
    },
  },
  cheat: {
    needs: 'paid', rest: 1800,
    ready: (f) => shirt(f) && f.step === 'proof' && f.phase === 'held' && !f.busy && !f.cheats.length,
    async play(t) {
      t.source('contract')
      await t.tell('judge.cheat')
      // On a phone the three tricks stand in the water, below the contract.
      const { document } = t.stage.window
      const contract = document.querySelector('.s-actor[data-who=contract]')
      if (contract) document.documentElement.style.setProperty('--waterline', `${Math.round(contract.getBoundingClientRect().bottom)}px`)
      await t.press('cheats', { or: () => {} })
      if (!phones(t)) await t.look(['contract', '.s-cheats'], 1.4, 2500, { below: 26 }).catch(() => {})
      else if (!t.narrow) await t.look(both, 1.3, 1500).catch(() => {})
      for (const [name, what] of [['cheat-shop', 'other shop'], ['old-proof', 'old proof']] as const) {
        const answered = () => t.flow().cheats.some((c) => c.cheat === what && c.stage === 'refused')
        await t.press(name, { still: true, or: () => t.stage.shop.cheat(what) })
        await t.must(() => answered() && !t.flow().busy, 15_000)
        if (answered()) t.evidence(show.cheats(t.stage))
        await t.tell(name === 'cheat-shop' ? 'judge.cheat2' : 'judge.cheat3')
        if (t.hears) await t.beat(name === 'cheat-shop' ? 3600 : 0) // its last words name the next try
        await t.beat(700)
      }
    },
  },
  court: {
    needs: 'paid', rest: 4800, short: 3600,
    ready: (f) => shirt(f) && (f.step === 'proof' || f.step === 'parcel') && f.order?.order.state === 1 && !f.busy,
    async play(t, quick) {
      const beat = (ms: number) => t.beat(ms * (quick ? .6 : t.present ? 1 : .7))
      t.source('contract')
      await t.wide()
      if (t.flow().step === 'proof') { await t.press('next', { or: () => t.stage.shop.pack('mismatch') }); await t.must(() => t.flow().step === 'parcel') }
      await beat(600)
      if (!t.flow().busy) await t.press('pack-mismatch', { or: () => t.stage.shop.pack('mismatch') })
      await t.must(() => t.flow().order?.order.state === 2 && !t.flow().busy, 15_000)
      t.set({ say: 'The label says M. The tape disagrees.' })
      await t.tell('judge.parcel')
      await beat(1500)
      await t.tell('judge.case')
      if (t.hears) await beat(3000)
      await t.press('to-court', { or: () => t.stage.shop.enter('shirt', 'court') })
      await t.must(() => t.flow().step === 'court')
      await beat(1500)
      await t.press('open-case', { or: () => t.stage.shop.openCase() })
      await t.must(() => t.flow().order?.order.state === 3 && !t.flow().busy, 15_000)
      t.evidence(show.jurors(t.stage))
      t.source('jurors')
      await t.told()
      t.set({ say: 'Simulated jurors compare the shirt and the chart.' })
      await t.tell('judge.jurors')
      await beat(700)
      // The scales are the picture here, so they stay whole above the question.
      if (phones(t)) { if (!t.narrow) await t.look(both, 1.3, 1500).catch(() => {}) }
      else if (!t.narrow) await t.look(['.s-weigh', '.s-weigh.right', '.s-actor[data-who=court]', 'jurors'], 1.5, 2500).catch(() => {})
      await beat(2000)
      await t.told()
      await t.press('juror-no', { still: true, or: () => t.stage.shop.juror('no') })
      await t.must(() => t.flow().order?.ruling !== undefined && !t.flow().busy, 15_000)
      await t.wide()
      await beat(1800)
      await t.tell('judge.refund')
      t.source('contract')
      await t.press('accept', { or: () => t.stage.shop.accept() })
      t.hands(false)
      await t.must(() => t.flow().order?.order.state === 4, 15_000)
      await t.must(() => t.flow().step === 'end', 10_000)
      await beat(900)
      t.set({ say: show.refundLine(t.stage) })
    },
  },
  // One order that really ran, read from the chain. The page plays the way of its money by itself.
  ran: {
    needs: 'nothing', place: 'ran', rest: 9000, tall: 860,
    ready: () => false,
    async play(t) {
      const page = await t.need('.real', 15_000)
      if (page.dataset.phase === 'none') return t.set({ say: 'The real run on Gnosis has not started yet.' })
      t.source('gnosis')
      // A finished run says more than one that is still open.
      const runs = [...page.querySelectorAll<HTMLElement>('.rl-runs button')], done = runs.find((b) => !/open/.test(b.textContent ?? ''))
      if (done?.getAttribute('aria-pressed') === 'false') done.click()
      await t.tell('ran.real')
      if (t.hears) {
        await t.beat(1200)
        await t.tell(page.dataset.paid ? `ran.r${page.dataset.paid}` : 'ran.open')
      }
    },
  },
  club: {
    needs: 'facts', place: 'club', rest: 3800,
    ready: (f) => Boolean(f.net) && !f.busy && (f.place === 'shirt' ? f.sealed : f.step === 'rules' && !f.rulesSaved),
    async play(t) {
      t.source('office')
      await t.tell('judge.club')
      await t.go('#/shop/club')
      await t.must(() => t.flow().place === 'club' && t.flow().net && t.flow().step === 'rules', 15_000)
      await t.beat(900)
      await says(t)
      await t.beat(1500)
      await t.press('save-rules', { or: () => t.stage.shop.saveRules() })
      await t.must(() => t.flow().step === 'buy', 15_000)
      await buyAndApprove(t)
      await held(t)
      t.evidence(show.club(t.stage))
      await roof(t)
    },
  },
  attack: {
    needs: 'nothing', place: 'attack', rest: 6000, tall: 780,
    ready: () => false, // the page loads in the frame behind, so nobody sees it empty
    async play(t) {
      void show.counts().then((e) => t.evidence(e)).catch(() => {})
      await t.go('#/attack')
      await t.need('.try .chips button', 15_000)
      if (await t.walk(0)) {
        t.source('recorded')
        if (t.present) return void t.walk()
        for (const [at, line] of [[2, 'attack'], [3, 'leak'], [4, 'wall']] as const) { await t.told(); await t.walk(at); await t.tell(`judge.${line}`); await t.beat(t.hears ? 600 : 4200) }
        await t.told()
        const line = await show.countLine(t.narrow)
        await (t.narrow ? t.look('.counts tr.sum', 1, 2500, { below: 420 }) : t.look(['.counts h2', '.counts tr.sum'], 1.4)).catch(() => {})
        t.set({ say: line })
        await t.tell('judge.count')
        return
      }
      const [slow, ask, sides] = ['.try .chips button', '.try .say .btn', () => [...t.stage.window.document.querySelectorAll('.try .side')]]
      const quiet = () => sides().length > 1 && !sides().some((s) => s.hasAttribute('data-busy'))
      await t.need(slow, 15_000)
      await t.beat(900)
      await t.press(slow)
      // Slow questions, each harmless by itself. Both agents answer the same words.
      const box = () => t.stage.window.document.querySelector<HTMLTextAreaElement>('.try textarea')?.value.trim() ?? ''
      let words = box()
      for (let n = 0; n < 2 && words; n++) {
        if (n) { await t.type('.try textarea', words); await t.beat(900) }
        await t.press(ask, { most: 20_000 })
        if (!n) t.source('recorded') // the five tricks always play the counted test
        t.hands(false)
        // Two debuggers side by side: the picture is their log, while it runs. A phone shows one of them, and the hand changes over.
        const logs = Boolean(t.stage.window.document.querySelector('.try .dbg-head'))
        const turnTo = (side: string) => t.press(`.try .side[data-side=${side}] .dbg-head`, { still: true, most: 1200, or: () => {} })
        if (logs) { if (t.narrow && n) await turnTo('ordinary'); t.hands(false); await t.look('.try .pond', t.narrow ? 1 : 1.2).catch(() => {}) }
        await t.must(quiet, 30_000)
        // A hint counts too: the page says it in words, and here it stands beside the score.
        for (const p of t.stage.window.document.querySelectorAll('.try .tally p')) p.toggleAttribute('data-hint', /got a hint/.test(p.textContent ?? ''))
        // The page puts the next question in the box at once. While its answers are read, the box says what was asked.
        words = box()
        await t.type('.try textarea', '').catch(() => {})
        // The question and both answers in one picture. A phone scrolls down to them.
        if (logs) { await t.beat(t.narrow ? 2200 : 3600); if (t.narrow) { await turnTo('ours'); t.hands(false); await t.beat(2200) } }
        else { if (t.narrow) await t.look(['.try .say', '.try .pond'], 1).catch(() => {}); await t.beat(4000) }
        if (t.narrow) await t.wide()
      }
      // Two talks prove nothing. The count does.
      const line = await show.countLine(t.narrow)
      // A phone shows the totals first, at the top of the picture.
      await (t.narrow ? t.look('.counts tr.sum', 1, 2500, { below: 420 }) : t.look(['.counts h2', '.counts tr.sum'], 1.4)).catch(() => {})
      t.set({ say: line })
    },
  },
}
