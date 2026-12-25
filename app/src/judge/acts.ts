// The choreography. Each step presses the real buttons of the real app and waits for what they do.
import type { Flow } from '../shop/drive.ts'
import type { Needs } from './prepare.ts'
import type { Tour } from './tour.ts'
import * as show from './evidence.ts'

export interface Act {
  needs: Needs
  place?: 'shirt' | 'club'
  /** True when the frame already stands where this step begins, so nothing has to be prepared. */
  ready(flow: Flow, quick: boolean): boolean
  play(t: Tour, quick: boolean): Promise<void>
  rest?: number // how long the finished picture stays
}
const shirt = (f: Flow) => Boolean(f.net) && f.place === 'shirt'

async function buyAndApprove(t: Tour) {
  t.source('claude')
  await t.press('buy', { or: () => t.stage.shop.buy() })
  await t.beat(500)
  t.hands(false)
  // Every answer is live. The recording takes over only when Claude is too slow or away.
  await t.until(() => { if (t.stage.line.recorded || t.flow().recorded) t.source('recorded'); return t.offered() || t.flow().error }, 60_000)
  if (!t.offered()) throw new Error(t.flow().error || 'No offer came')
  t.evidence(show.search(t.stage, t.stage.line.recorded))
  await t.look('approval', 1.25, 2000).catch(() => {})
  await t.beat(1500)
  // The price, and beside it the question jurors would be asked: she knows both before she pays.
  await t.look('question', 1.25, 1200).catch(() => {})
  await t.beat(1500)
  await t.press('approve', { zoom: 1.25, or: () => t.stage.shop.approve() })
  t.hands(false)
}
async function held(t: Tour) {
  t.source('device')
  await t.until(() => t.flow().phase === 'ring' || t.flow().phase === 'held', 30_000)
  t.source('contract')
  await t.until(() => t.flow().phase === 'held' && !t.flow().busy, 30_000)
  if (t.flow().phase !== 'held') throw new Error('Not paid')
  t.evidence(show.proof(t.stage))
}

export const acts: Record<string, Act> = {
  facts: {
    needs: 'nothing', rest: 900,
    ready: (f) => shirt(f) && f.step === 'facts' && !f.sealed && !f.busy,
    async play(t) {
      t.source('device')
      await t.beat(700)
      await t.press('use-ana', { or: () => t.stage.shop.fillAna() })
      await t.until(() => Object.values(t.flow().typed).filter(Boolean).length >= 6)
      await t.beat(1700)
      await t.press('seal', { or: () => t.stage.shop.seal() })
      await t.until(() => t.flow().sealed, 20_000)
      t.evidence(show.sealed(t.stage))
      await t.until(() => t.flow().step === 'rules', 20_000)
    },
  },
  rule: {
    needs: 'facts', rest: 700,
    ready: (f) => shirt(f) && f.step === 'rules' && !f.rulesSaved && !f.busy,
    async play(t) {
      t.source('device')
      await t.beat(1500)
      await t.allow()
      await t.look('learns', 1.2, 1500).catch(() => {})
      await t.beat(1700)
      await t.press('save-rules', { or: () => t.stage.shop.saveRules() })
      await t.until(() => t.flow().rulesSaved && !t.flow().busy, 20_000)
      t.evidence(show.rule(t.stage))
      await t.until(() => t.flow().step === 'buy', 20_000)
    },
  },
  deal: {
    needs: 'rules', rest: 0,
    ready: (f) => shirt(f) && f.step === 'buy' && !f.lines.length && !f.busy,
    async play(t) { await t.beat(400); await buyAndApprove(t) },
  },
  proof: {
    needs: 'paid', rest: 3600,
    ready: (f, quick) => shirt(f) && (f.step === 'proof' || (quick && f.step === 'buy' && !f.busy)),
    async play(t, quick) {
      if (quick && t.flow().step === 'buy') await buyAndApprove(t)
      await held(t)
      await t.look('contract', 1.15, 1500).catch(() => {})
    },
  },
  cheat: {
    needs: 'paid', rest: 1500,
    ready: (f) => shirt(f) && f.step === 'proof' && f.phase === 'held' && !f.busy && !f.cheats.length,
    async play(t) {
      t.source('contract')
      await t.look('cheats', 1.1, 2500).catch(() => {})
      for (const [name, what] of [['cheat-shop', 'other shop'], ['cheat-size', 'other size'], ['cheat-old', 'old proof']] as const) {
        const answered = () => t.flow().cheats.some((c) => c.cheat === what && c.stage === 'refused')
        await t.press(name, { zoom: 1.1, or: () => t.stage.shop.cheat(what) })
        await t.until(() => (answered() && !t.flow().busy) || t.flow().error, 40_000)
        if (answered()) t.evidence(show.cheats(t.stage))
        await t.beat(700)
      }
    },
  },
  court: {
    needs: 'paid', rest: 2200,
    ready: (f) => shirt(f) && (f.step === 'proof' || f.step === 'parcel') && f.order?.order.state === 1 && !f.busy,
    async play(t) {
      t.source('contract')
      if (t.flow().step === 'proof') { await t.press('next', { or: () => t.stage.shop.pack('mismatch') }); await t.until(() => t.flow().step === 'parcel') }
      await t.beat(600)
      if (!t.flow().busy) await t.press('pack-mismatch', { or: () => t.stage.shop.pack('mismatch') })
      await t.until(() => t.flow().order?.order.state === 2 && !t.flow().busy, 30_000)
      await t.beat(1300)
      await t.press('open-case', { or: () => t.stage.shop.openCase() })
      await t.until(() => t.flow().order?.order.state === 3 && !t.flow().busy, 30_000)
      t.evidence(show.jurors(t.stage))
      t.source('jurors')
      await t.beat(1500)
      await t.press('juror-no', { or: () => t.stage.shop.juror('no') })
      await t.until(() => t.flow().order?.ruling !== undefined && !t.flow().busy, 40_000)
      await t.beat(1200)
      t.source('contract')
      await t.press('accept', { or: () => t.stage.shop.accept() })
      await t.until(() => t.flow().order?.order.state === 4, 30_000)
      await t.until(() => t.flow().step === 'end', 10_000)
      t.hands(false)
    },
  },
  club: {
    needs: 'facts', place: 'club', rest: 2600,
    ready: (f) => Boolean(f.net) && !f.busy && (f.place === 'shirt' ? f.sealed : f.step === 'rules' && !f.rulesSaved),
    async play(t) {
      t.source('office')
      await t.go('#/shop/club')
      await t.until(() => t.flow().place === 'club' && t.flow().net && t.flow().step === 'rules', 15_000)
      await t.beat(900)
      await t.allow()
      await t.beat(700)
      await t.press('save-rules', { or: () => t.stage.shop.saveRules() })
      await t.until(() => t.flow().step === 'buy', 20_000)
      await buyAndApprove(t)
      await held(t)
      t.evidence(show.club(t.stage))
    },
  },
  attack: {
    needs: 'nothing', rest: 3200,
    ready: () => true,
    async play(t) {
      t.source('claude')
      void show.counts().then((e) => t.evidence(e)).catch(() => {})
      await t.go('#/attack')
      await t.beat(4000)
    },
  },
}
