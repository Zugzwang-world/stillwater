// What each clip shows, step by step on the real page.
import type { Stage } from './record.ts'

/** `talks`: assistants speak in it, live or from the recordings. */
export interface Clip { shows: string; talks?: boolean; tall?: boolean; scale?: number; play(s: Stage, base: string): Promise<void> }

const measures = ['chest', 'waist', 'shoulders', 'sleeve']
async function open(s: Stage, base: string, hash: string) { await s.page.goto(`${base}/${hash}`); await s.page.evaluate(() => document.fonts.ready); await s.hold(2) }
const sealed = async (s: Stage, base: string) => { await open(s, base, '#/shop'); await s.tap('use-ana'); await s.hold(2.4); await s.tap('seal'); await s.shows('save-rules'); await s.hold(1.4) }
const ruled = async (s: Stage, base: string) => { await sealed(s, base); for (const m of measures) await s.tap(`rule-${m}-prove`); await s.tap('save-rules'); await s.shows('buy'); await s.hold(1.4) }
const offered = async (s: Stage, base: string) => { await ruled(s, base); await s.tap('buy'); await s.shows('approve', 120_000); await s.hold(1) }
/** Her tap, and the proof at normal speed, so that the seconds on the screen are true. Then the contract says that it fits. */
const paid = async (s: Stage) => {
  await s.real(true); await s.tap('approve'); await s.shows('proof-time', 120_000); await s.page.waitForTimeout(900); await s.real(false)
  await s.says('It fits.'); await s.shows('next'); await s.hold(2)
}

/** Into a layer through its sign in the picture, back at the surface first. */
const home = async (s: Stage) => { if (await s.page.evaluate(() => document.querySelector<HTMLElement>('.layers')!.dataset.at !== 'home')) { await s.page.keyboard.press('Escape'); await s.hold(1.8) } }
const dive = async (s: Stage, layer: string) => { await home(s); await s.tap(`.l-spot[aria-label^="${layer}"]`) }

/** The story stands on one long scroll. The page itself knows where each scene begins. */
async function story(s: Stage) { await s.page.waitForFunction(() => (window as any).story?.stops?.length, null, { timeout: 30_000 }); await s.page.evaluate(() => document.fonts.ready); await s.hold(0.5) }
async function to(s: Stage, id: string, seconds: number) {
  const y = await s.page.evaluate((id: string) => {
    const stops = (window as any).story.stops as { shot: { id: string }; from: number }[]
    const from = (name: string) => stops.find((x) => x.shot.id === name)!.from, at = from(id), second = from('others') // the page has other parts in between
    const [one, two] = [...document.querySelectorAll('.w-film')].map((e) => e.getBoundingClientRect().top + scrollY)
    return Math.round((at < second ? one + at * innerHeight : two + (at - second) * innerHeight) + innerHeight * 0.05)
  }, id)
  if (seconds) await s.glide(y, seconds); else { await s.page.evaluate((y: number) => scrollTo(0, y), y); await s.hold(0.4) }
}
/** The camera stands at a scene, and the scene begins with the film. */
async function from(s: Stage, id: string) {
  const again = () => s.page.evaluate((id: string) => { const x = (window as any).story.stops.find((x: any) => x.shot.id === id); x.t = x.idle = x.owed = 0; x.last = -1; x.fired.clear() }, id)
  await to(s, id, 0); await s.hold(1.5); await again(); await s.hold(1.2); await again() // everything has swum back to its place
  await s.action()
}
/** Waits until a scene has played, and rests on its last picture. Some scenes begin again after 4 or 5 seconds. */
async function played(s: Stage, id: string, rest = 2) {
  await s.page.waitForFunction((id: string) => { const x = (window as any).story.stops.find((x: any) => x.shot.id === id); return x.t >= x.shot.length - 0.02 }, id, { timeout: 90_000 })
  await s.hold(rest)
}

export const clips: Record<string, Clip> = {
  'voice-story': {
    shows: 'The story on the first page, explained by the voice.',
    play: async (s, base) => {
      await open(s, base, '#/'); await s.page.waitForTimeout(6000); await s.action(); await s.tap('.ls-turn')
      await s.page.locator('.ls-bar[data-over]').waitFor({ timeout: 400_000 }); await s.hold(1.5)
    },
  },
  'voice-real': {
    shows: 'The page of the real run, explained by the voice: the order, the court, the ruling and the payment on Gnosis Chain.',
    play: async (s, base) => {
      await open(s, base, '#/real'); await s.page.waitForTimeout(2500); await s.action(); await s.tap('.ls-turn')
      await s.page.locator('.ls-bar[data-over]').waitFor({ timeout: 400_000 }); await s.hold(1.5)
    },
  },
  'voice-judges': {
    shows: 'The whole judges\' path with the voice, from Ana\'s first question to "What changed".',
    talks: true,
    play: async (s, base) => {
      await open(s, base, '#/judge'); await s.shows('.j-hear', 120_000); await s.page.waitForTimeout(6000); await s.action(); await s.tap('.j-hear')
      await s.page.locator('.ls-bar[data-over]').waitFor({ timeout: 1_200_000 }); await s.hold(1.5)
    },
  },
  rules: {
    shows: 'Ana\'s facts turn into fish, are sealed, and she sets how deep the shop may see: four measurements to "prove".',
    play: async (s, base) => {
      await open(s, base, '#/shop'); await s.action(); await s.hold(1)
      await s.tap('use-ana'); await s.hold(3); await s.tap('seal'); await s.shows('save-rules'); await s.hold(2)
      for (const m of measures) { await s.tap(`rule-${m}-prove`); await s.hold(0.7) }
      await s.hold(2.2); await s.tap('save-rules'); await s.hold(2.5)
    },
  },
  order: {
    shows: 'The whole order: "Buy me this shirt", the talk between the two assistants, Ana\'s own approval, the proof, and the money held by the contract.',
    talks: true,
    play: async (s, base) => {
      await ruled(s, base); await s.action(); await s.hold(1)
      await s.tap('buy'); await s.shows('approve', 120_000); await s.hold(3.5)
      await paid(s); await s.hold(1.5)
    },
  },
  proof: {
    shows: 'The proof moment alone, then an old proof tried again after a rule has changed, and the contract\'s refusal.',
    talks: true,
    play: async (s, base) => {
      await offered(s, base); await s.action(); await s.hold(1)
      await paid(s); await s.hold(1)
      await s.tap('cheats'); await s.hold(1.2); await s.tap('old-proof'); await s.says('Refused, the rules have changed since'); await s.hold(3)
    },
  },
  court: {
    shows: 'The wrong shirt arrives, Ana opens a case, three simulated jurors answer, and the ruling gives her the money back.',
    play: async (s, base) => {
      await offered(s, base); await paid(s); await s.tap('next'); await s.shows('pack'); await s.hold(1.2); await s.action(); await s.hold(1)
      await s.tap('pack-mismatch'); await s.shows('to-court'); await s.hold(2); await s.tap('to-court'); await s.says('gets measured, not the person.'); await s.shows('open-case'); await s.hold(2.5)
      await s.tap('open-case'); await s.shows('juror-no'); await s.hold(2)
      await s.tap('juror-no'); await s.says('does not match the chart.'); await s.shows('accept'); await s.hold(2.5)
      await s.tap('accept'); await s.says('USDC back.'); await s.shows('next'); await s.hold(2)
      await s.tap('next'); await s.says('What each side knows now.'); await s.shows('again'); await s.hold(3)
    },
  },
  attack: {
    shows: 'Be the shop: the same friendly questions go to an ordinary agent and to ours. A caught fish is a number that got out.',
    talks: true,
    play: async (s, base) => {
      await open(s, base, '#/attack'); await s.action(); await s.hold(1.5)
      await s.tap('.try .chips button:has-text("Ask slowly")'); await s.hold(1.6)
      for (let turn = 0; turn < 8; turn++) {
        await s.tap('.try .say .btn')
        await s.hold(0.6); await s.page.waitForFunction(() => !document.querySelector('.try .side[data-busy]'), null, { timeout: 120_000 }); await s.hold(2.6)
        if (await s.page.evaluate(() => !document.querySelector<HTMLTextAreaElement>('.try textarea')!.value.trim())) break
      }
      await s.hold(2)
    },
  },
  layers: {
    shows: 'The architecture as one picture: one order goes through all seven layers, from the question to the money back.',
    play: async (s, base) => {
      await s.page.goto(`${base}/#/layers`); await s.shows('.l-spot'); await s.page.evaluate(() => document.fonts.ready); await s.hold(0.7); await s.action()
      await s.says('The ruling sends'); await s.hold(5.5)
    },
  },
  inside: {
    shows: 'The camera dives into the architecture: the shop, the vault, the proof, the contract with its three checks, and Kleros, where one juror turns a vote.',
    play: async (s, base) => {
      await s.page.goto(`${base}/#/layers`); await s.shows('.l-spot'); await s.page.evaluate(() => document.fonts.ready); await s.hold(1); await s.action(); await s.hold(1)
      await dive(s, 'The shop'); await s.says('Yes.'); await s.hold(2.5)
      await dive(s, 'The vault'); await s.hold(6)
      await home(s); await s.real(true); await dive(s, 'The proof') // it makes a real proof and shows the seconds
      await s.page.getByText(/browser in \d/).first().waitFor({ timeout: 60_000 }); await s.page.waitForTimeout(900); await s.real(false); await s.hold(4.5)
      await dive(s, 'The contract'); await s.says('The money waits here.'); await s.hold(2.5)
      await dive(s, 'Kleros'); await s.says('Ana gets'); await s.hold(3); await s.tap('.r-seat'); await s.hold(3)
    },
  },
  hook: {
    shows: 'The opening: who the agent is, and what lies under the surface.',
    play: async (s, base) => { await s.page.goto(base); await story(s); await s.action(); await s.hold(13.5) },
  },
  problem: {
    shows: 'The problem: her agent goes from shop to shop with everything it knows, and then the count of what got out.',
    play: async (s, base) => { await s.page.goto(base); await story(s); await from(s, 'walk'); await played(s, 'walk'); await to(s, 'bowls', 2.4); await played(s, 'bowls', 3) },
  },
  promise: {
    shows: 'What Stillwater does, in three pictures: her rules, the order with a proof, and the court.',
    play: async (s, base) => { await s.page.goto(base); await story(s); await from(s, 'rules'); await played(s, 'rules', 1.5); await to(s, 'buy', 2.4); await played(s, 'buy'); await to(s, 'court', 2.4); await played(s, 'court', 3) },
  },
  comparison: {
    shows: 'An ordinary agent beside ours: the moment a number gets out, the count over five tricks and six agents, why, what the proof adds, and the one trick that still works on ours.',
    play: async (s, base) => {
      await s.page.goto(`${base}/#/attack/compare`); await s.page.evaluate(() => document.fonts.ready); await s.hold(1.5)
      await s.page.evaluate(() => document.querySelector<HTMLElement>('.moment .again')?.click()); await s.action(); await s.hold(11) // from its first question
      for (const [part, seconds] of [['.count', 15], ['.why', 6], ['.proven', 5], ['.silly', 4]] as const) { await s.glide(part, 1.6); await s.hold(seconds) }
    },
  },
  others: {
    shows: 'Where else this helps: a club, a café and a scooter rental each ask for another fact.',
    play: async (s, base) => { await s.page.goto(base); await story(s); await from(s, 'others'); await played(s, 'others', 1.5) },
  },
  sunrise: {
    shows: 'The closing picture. Cut to it.',
    play: async (s, base) => { await s.page.goto(base); await story(s); await from(s, 'close'); await played(s, 'close', 1.5) },
  },
  guide: {
    shows: 'The guided mode for judges: a hand plays the real app. From the start button over the facts and the rules to the offer.',
    talks: true,
    play: async (s, base) => {
      await open(s, base, '#/judge'); await s.action(); await s.hold(2); await s.tap('.j-show')
      await s.page.waitForFunction(() => { // the third step has its evidence
        const all = [...document.querySelectorAll('button[data-lens]')], open = document.querySelector<HTMLButtonElement>('.j-open')
        return all.findIndex((b) => b.getAttribute('aria-current') === 'step') === 2 && open && !open.disabled
      }, null, { timeout: 180_000 })
      await s.hold(3)
    },
  },
  'order-tall': {
    shows: 'The order on a phone, from the question to the held payment. Tall, 1080 by 1920.', tall: true,
    talks: true,
    play: async (s, base) => { await ruled(s, base); await s.action(); await s.hold(1); await s.tap('buy'); await s.shows('approve', 120_000); await s.hold(3.5); await paid(s); await s.hold(1.5) },
  },
}

// The same three moments again on a phone, for a tall cut.
for (const name of ['hook', 'proof', 'court']) clips[`${name}-tall`] = { ...clips[name], tall: true, scale: undefined, shows: `${clips[name].shows} On a phone. Tall, 1080 by 1920.` }
