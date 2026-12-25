// Runs inside the frame, beside the real app and on the same modules, so that the guide can read
// what the app knows and start a step from nothing. It draws nothing.
import * as facts from '../facts.ts'
import * as log from '../logSearch.ts'
import * as net from '../net.ts'
import * as orders from '../orders.ts'
import * as shop from '../shop/drive.ts'
import * as shops from '../shops.ts'
import * as vault from '../vaultStore.ts'
import { assistantRule, seals, waiting } from './look-inside.ts'
import { listen } from './recorded.ts'

/** Another screen of the app. The whole address, because the caller lives on the page around the frame. */
const open = (hash: string) => { if (location.hash !== hash) location.replace(location.href.split('#')[0] + hash) }

export const stage = { window, line: listen(window), facts, log, net, orders, shop, shops, vault, seals, assistantRule, waiting, open }
export type Stage = typeof stage
;(window as any).__stage = stage

document.documentElement.classList.add('in-guide')
const quiet = document.createElement('style')
// The guide has its own bar, so the app's bar is hidden here.
quiet.textContent = '.in-guide .top { display: none !important } .in-guide { scrollbar-width: none } .in-guide::-webkit-scrollbar { display: none }'
document.head.append(quiet)
