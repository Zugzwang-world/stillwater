// Opens the Chrome of this computer without a window, for the measurements and the recordings.
// It needs playwright-core, which is not part of the project: install it in any folder outside and
// name that folder, PLAYWRIGHT=<folder>. Or `npm install --no-save playwright-core` here.
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

export async function openChrome(): Promise<any> {
  let chromium: any
  try { ({ chromium } = createRequire(join(resolve(process.env.PLAYWRIGHT ?? '.'), 'x.js'))('playwright-core')) } catch {
    throw new Error('playwright-core is missing. Name the folder it is installed in: PLAYWRIGHT=<folder>')
  }
  return chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--hide-scrollbars', '--mute-audio'] })
}

/** Watches a page for errors, so that nothing broken is measured or filmed. */
export function complaints(page: any): string[] {
  const found: string[] = []
  page.on('pageerror', (e: Error) => found.push(String(e)))
  page.on('response', (r: any) => { if (r.status() >= 400) found.push(`${r.status()} ${r.url()}`) })
  return found
}

export const chiangMaiTime = (at = Date.now()) => `${new Date(at + 7 * 3_600_000).toISOString().slice(0, 16).replace('T', ' ')} Chiang Mai time`
