// How long the proof takes in a normal browser, written into zk/numbers.json.
//   npx vite build app && node tools/built.ts 5400        in one window
//   PLAYWRIGHT=<folder> node tools/prove-time.ts          in another
// It goes through the whole purchase in the built site five times and reads the time the page shows.
// The talk with the assistants comes from the recordings, so no Claude call is made.
import { readFileSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { chiangMaiTime, complaints, openChrome } from './chrome.ts'

const base = process.env.APP ?? 'http://localhost:5400'
const file = new URL('../zk/numbers.json', import.meta.url)
const chrome = await openChrome()
const page = await (await chrome.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
const wrong = complaints(page)
const at = (name: string) => page.locator(`[data-guide="${name}"]`).first()

await page.goto(`${base}/#/shop`)
await at('use-ana').click({ timeout: 60_000 }); await page.waitForTimeout(2000)
await at('seal').click(); await page.waitForTimeout(3500)
for (const fact of ['chest', 'waist', 'shoulders', 'sleeve']) await at(`rule-${fact}-prove`).click()
await at('save-rules').click({ timeout: 30_000 })
const runs: number[] = []
for (let i = 0; i < 5; i++) {
  await at('buy').click({ timeout: 30_000 })
  await at('approve').click({ timeout: 90_000 })
  await at('proof-time').waitFor({ timeout: 90_000 }); await page.waitForTimeout(3000)
  runs.push(Math.round(await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('stillwater.shop')!) as Record<string, any>).find((o) => o.asked)!.asked.ms)))
  await page.goto(`${base}/#/shop/buy`)
  await page.evaluate(() => localStorage.removeItem('stillwater.shop')) // the same facts and rules, and a new order
  await page.reload(); await page.waitForTimeout(3000)
}
if (wrong.length) throw new Error(`The page complained: ${wrong.join('; ')}`)
const proofInTheBrowser = {
  medianMs: runs.toSorted((a, b) => a - b)[2], runsMs: runs, computer: cpus()[0].model, browser: `Chrome ${chrome.version()}`, measured: chiangMaiTime(),
  how: 'Five purchases in the built site, each after a reload. The time runs from the shop\'s question to the finished proof, reading the question from the practice chain included. Other programs were running on the computer.',
}
await chrome.close()
writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), proofInTheBrowser }, null, 2) + '\n')
console.log(proofInTheBrowser)
