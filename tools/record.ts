// Films the real site: clips for a video, in out/recordings/.
//   npx vite build app && node tools/built.ts 5400                     in one window
//   PLAYWRIGHT=<folder> node tools/record.ts [clip ...]                 in another, all clips without a name
// The page's clock runs at half speed while it is filmed and the film runs at double speed, so that
// every movement is smooth. While a proof is computed both run at normal speed: the seconds on the
// screen are the real ones. Every click is a click on the real page. The pointer is not in the picture.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chiangMaiTime, complaints, openChrome } from './chrome.ts'
import { clips, type Clip } from './clips.ts'

const base = process.env.APP ?? 'http://localhost:5400'
const out = fileURLToPath(new URL('../out/recordings/', import.meta.url))
const SLOW = Number(process.env.SPEED ?? 0.5)

/** Runs in every frame before the page's own code: one clock that can be slowed down. */
function clock() {
  const w = window as any
  if (w.__speed) return
  const realNow = performance.now.bind(performance), realDate = Date.now.bind(Date), RealDate = Date
  const later = window.setTimeout.bind(window), every = window.setInterval.bind(window), frame = window.requestAnimationFrame.bind(window)
  let speed = parent === window ? 1 : (parent as any).__rate ?? 1, from = realNow(), at = from // a page inside the page keeps the pace of the one around it
  w.__rate = speed
  if (parent === window) w.__said = [] // what the voice says, and when (app/src/listen/voice.ts)
  const dates = realDate() - from
  const now = () => at + (realNow() - from) * speed
  w.__speed = (to: number) => { at = now(); from = realNow(); speed = w.__rate = to }
  performance.now = now
  w.Date = class extends RealDate { constructor(...a: any[]) { if (a.length) super(...(a as [any])); else super(dates + now()) } static now() { return dates + now() } }
  w.setTimeout = (f: any, ms = 0, ...a: any[]) => later(f, ms / speed, ...a)
  w.setInterval = (f: any, ms = 0, ...a: any[]) => every(f, ms / speed, ...a)
  w.requestAnimationFrame = (f: FrameRequestCallback) => frame(() => f(now()))
}

export interface Stage {
  page: any
  /** Presses what carries this data-guide name, or a CSS selector. */
  tap(name: string, most?: number): Promise<void>
  shows(name: string, most?: number): Promise<void>
  /** Waits until these words stand on the page, however the scene gets there. */
  says(words: string, most?: number): Promise<void>
  /** Lets the film run on, in the film's own seconds. */
  hold(seconds: number): Promise<void>
  /** Scrolls the way a calm hand does. */
  glide(to: number | string, seconds: number): Promise<void>
  /** Normal speed, for what is measured on the screen, or slow again. */
  real(on: boolean): Promise<void>
  /** Everything up to here was only the way to the scene. */
  action(): Promise<void>
}

async function film(chrome: any, name: string, clip: Clip) {
  const [w, h] = clip.tall ? [1080, 1920] : [1920, 1080]
  const scale = clip.scale ?? (clip.tall ? 2.5 : 1.25)
  const context = await chrome.newContext({ viewport: { width: Math.round(w / scale), height: Math.round(h / scale) }, deviceScaleFactor: scale, ...(clip.tall && { hasTouch: true, isMobile: true }) })
  await context.addInitScript(clock)
  const page = await context.newPage()
  let speed = 1
  // One line of the talk after the other, so that a viewer can follow it.
  await page.route('**/api/*', async (route: any) => { await new Promise((r) => setTimeout(r, 700 / speed)); await route.continue().catch(() => {}) })
  const wrong = complaints(page)
  const line = await context.newCDPSession(page)
  await line.send('Animation.enable')
  const speeds: { at: number; speed: number }[] = []
  const setSpeed = async (to: number) => {
    speed = to
    await line.send('Animation.setPlaybackRate', { playbackRate: to })
    for (const f of page.frames()) await f.evaluate((s: number) => (window as any).__speed?.(s), to).catch(() => {})
    speeds.push({ at: Date.now() / 1000, speed: to })
  }
  const folder = mkdtempSync(join(tmpdir(), 'film-'))
  const frames: { at: number; file: string }[] = []
  let rolling = false, began = 0
  line.on('Page.screencastFrame', (e: any) => {
    void line.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {})
    if (!rolling) return
    const file = join(folder, `${String(frames.length).padStart(5, '0')}.jpg`)
    writeFileSync(file, Buffer.from(e.data, 'base64'))
    frames.push({ at: e.metadata.timestamp, file })
  })
  const find = (to: string) => page.locator(/^[\w-]+$/.test(to) ? `[data-guide="${to}"]` : to).first()
  const stage: Stage = {
    page,
    shows: (to, most = 60_000) => find(to).waitFor({ timeout: most }),
    says: (words, most = 90_000) => page.waitForFunction((words: string) => document.body.innerText.replace(/\s+/g, ' ').includes(words), words, { timeout: most }),
    tap: async (to, most = 60_000) => {
      await find(to).waitFor({ timeout: most })
      await page.waitForFunction((e: any) => !e.disabled, await find(to).elementHandle(), { timeout: most })
      await find(to).evaluate((e: HTMLElement) => e.click())
    },
    hold: (seconds) => page.waitForTimeout((seconds * 1000) / speed),
    glide: async (to, seconds) => {
      await page.evaluate(([to, ms]: [number | string, number]) => new Promise<void>((done) => {
        const a = scrollY, b = typeof to === 'number' ? to : document.querySelector(to)!.getBoundingClientRect().top + a, start = performance.now()
        const step = () => { const t = Math.min(1, (performance.now() - start) / ms); scrollTo({ top: a + (b - a) * (t * t * (3 - 2 * t)), behavior: 'instant' }); if (t < 1) requestAnimationFrame(step); else done() }
        step()
      }), [to, seconds * 1000])
    },
    real: (on) => setSpeed(on ? 1 : SLOW),
    action: async () => {
      if (rolling) return
      await setSpeed(SLOW)
      await line.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: w, maxHeight: h, everyNthFrame: 1 })
      rolling = true
      began = await page.evaluate(() => performance.now())
    },
  }
  try {
    await clip.play(stage, base)
    const end = Date.now() / 1000
    rolling = false
    await line.send('Page.stopScreencast')
    if (frames.length < 2) throw new Error('nothing moved, so nothing was filmed')
    // From the computer's seconds to the page's seconds, over every change of speed.
    const inPage = (at: number) => speeds.reduce((sum, s, i) => sum + Math.max(0, Math.min(at, speeds[i + 1]?.at ?? Infinity) - s.at) * s.speed, 0)
    const list = frames.flatMap((f, i) => [`file '${f.file}'`, `duration ${Math.max(0.0005, inPage(frames[i + 1]?.at ?? end) - inPage(f.at)).toFixed(5)}`])
    writeFileSync(join(folder, 'list.txt'), [...list, `file '${frames.at(-1)!.file}'`].join('\n'))
    const file = join(out, `${name}.mp4`), half = join(out, `.${name}.mp4`)
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(folder, 'list.txt'),
      '-vf', `fps=60,scale=${w}:${h}:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p`,
      '-c:v', 'libx264', '-crf', '15', '-preset', 'medium', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', half])
    const said = (await page.evaluate(() => (window as any).__said ?? []) as [string, number][]).filter(([, at]) => at >= began)
    if (said.length) { // the voice, each line at the moment the page began to say it
      const voiced = join(out, `.${name}-voice.mp4`), voice = fileURLToPath(new URL('../app/public/voice/', import.meta.url))
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', half, ...said.flatMap(([f]) => ['-i', join(voice, f)]), '-filter_complex',
        `${said.map(([, at], i) => `[${i + 1}:a]aresample=48000,adelay=${Math.round(at - began)}:all=1[v${i}]`).join(';')};${said.map((_, i) => `[v${i}]`).join('')}amix=inputs=${said.length}:normalize=0:dropout_transition=0,apad[a]`,
        '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', voiced])
      renameSync(voiced, half)
    }
    renameSync(half, file) // a clip is there whole or not at all
    const long = inPage(end) - inPage(frames[0].at)
    const gaps = frames.slice(1).map((f, i) => inPage(f.at) - inPage(frames[i].at)).sort((a, b) => a - b)
    console.log(`${name}: ${long.toFixed(1)} s, ${Math.round(frames.length / long)} pictures a second filmed, 95 of 100 gaps under ${(gaps[Math.floor(gaps.length * 0.95)] * 1000).toFixed(0)} ms, ${(statSync(file).size / 1e6).toFixed(1)} MB${wrong.length ? `. THE PAGE COMPLAINED: ${[...new Set(wrong)].join('; ')}` : ''}`)
    return { name, long }
  } catch (error) {
    rolling = false
    await page.screenshot({ path: join(out, `${name}-stopped.png`) }).catch(() => {})
    throw error
  } finally {
    rmSync(folder, { recursive: true, force: true })
    await context.close()
  }
}

mkdirSync(out, { recursive: true })
const wanted = process.argv.slice(2)
const done = new Map<string, string>() // each clip and when it was filmed
const chrome = await openChrome()
for (const name of wanted.length ? wanted : Object.keys(clips)) { // in the order they are asked for
  const clip = clips[name]
  if (!clip) { console.log(`${name}: there is no such clip`); process.exitCode = 1; continue }
  try { await film(chrome, name, clip); done.set(name, chiangMaiTime()); rmSync(join(out, `${name}-stopped.png`), { force: true }) } catch (error) { console.log(`${name}: STOPPED, ${String(error).split('\n')[0]}`); process.exitCode = 1 }
}
await chrome.close()

// The list of clips, for whoever cuts the film.
const notes = join(out, 'notes.json')
const kept: Record<string, { answers: string; filmed: string }> = existsSync(notes) ? JSON.parse(readFileSync(notes, 'utf8')) : {}
for (const [name, filmed] of done) kept[name] = { answers: process.env.ANSWERS ?? 'recorded answers, and the page says so', filmed }
writeFileSync(notes, JSON.stringify(kept, null, 2))
const seconds = (file: string) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' })).toFixed(1)
const rows = Object.entries(clips).filter(([name]) => existsSync(join(out, `${name}.mp4`))).map(([name, clip]) =>
  `## ${name}.mp4\n${clip.tall ? '1080 x 1920' : '1920 x 1080'}, 60 pictures a second, ${seconds(join(out, `${name}.mp4`))} seconds, ${name.startsWith('voice-') ? 'with the voice' : 'no sound'}, filmed ${kept[name]?.filmed ?? 'earlier'}${clip.talks ? `, ${kept[name]?.answers ?? 'recorded answers, and the page says so'}` : ''}\n\n${clip.shows}\n`)
writeFileSync(join(out, 'README.md'), `# Clips of the real site

Made by \`node tools/record.ts\`. Every click is a click on the real page, on the practice chain inside the page. The money, the jurors and Ana are made up, and the page says so. While a proof is computed the clip runs at normal speed, so the seconds on the screen are real. The rest is filmed slowly and played at the page's own speed. The dragonfly is the page's own guide.

${rows.join('\n')}`)
