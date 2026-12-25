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
// One voice at a time: while the guide speaks, the app's bar, titles and own hints are silent. They are
// back as soon as the judge drives.
quiet.textContent = `.in-guide .top { display: none !important } .in-guide { scrollbar-width: none } .in-guide::-webkit-scrollbar { display: none }
.in-guide :is(.s-title, .s-rail, .s-guide, .s-say .s-quiet, .s-level[data-level=share], .s-dock [data-guide=received], .s-dock [data-guide=told]) { transition: opacity .35s, visibility .35s }
.in-guide:not(.driving) :is(.s-title, .s-rail, .s-guide, .s-say .s-quiet, .s-level[data-level=share], .s-dock [data-guide=received], .s-dock [data-guide=told]) { opacity: 0; visibility: hidden }
.in-guide.close-up:not(.driving) .shop[data-step=buy] .s-wait { visibility: hidden }
.in-guide:not(.driving) .shop[data-step=end] .s-actions, .in-guide.close-up:not(.driving) .shop:is([data-step=proof], [data-step=court]) .s-actions { opacity: 0; visibility: hidden }
/* the card comes when the camera is ready for it; it then stands in front of both, and their names and words would float beside it */
.in-guide:not(.driving, .card) .s-approve { visibility: hidden; animation-name: none }
.in-guide :is(.s-actor .s-name, .s-bubble) { transition: opacity .35s } .in-guide.card:not(.driving) .shop:has(.s-approve) :is(.s-actor .s-name, .s-bubble) { opacity: 0 }
@media (max-width: 759px) { .in-guide:not(.driving) .s-approve { bottom: 12px } .in-guide:not(.driving) .s-wait { margin-bottom: 18px } .in-guide:not(.driving) .try textarea:placeholder-shown { max-height: none; min-height: 0; font-size: 14px; padding-bottom: 8px } .in-guide .counts td[data-ai=Ours]::before { content: 'Sonnet 5.6 and our vault' } .in-guide:not(.driving) .s-guide { display: none } .in-guide .s-say .s-mark { width: max-content }
.in-guide .s-cheats { top: calc(var(--waterline, 55vh) + 24px) !important; bottom: auto !important } .in-guide .s-cheats code, .in-guide .shop:has(.s-cheats) .s-actor .s-name { display: none } }`
quiet.textContent += `\n.in-guide .tally p[data-hint]::after { content: ', 1 hint'; color: var(--leak-2); font-weight: 700 }
/* the count, without its small print: that is one press away, in the evidence */
.in-guide:not(.driving) .counts :is(caption, tbody th span, .unasked) { display: none }
.in-guide:not(.driving) .try textarea::placeholder { color: var(--ink) }`
quiet.textContent += `\n/* the guide has its own keys */\n.in-guide:not(.driving) .walk-keys { display: none }
/* a walkthrough that is shown to a room */
.shown .walk-say { font-size: clamp(30px, 3.6vw, 62px) } .shown .walk-real { font-size: clamp(19px, 1.7vw, 30px) }
/* no menu stands above the phones here, so they take its room */
.in-guide .p-main { top: 24px !important } .in-guide .shop:has(.p-main) .s-rail { display: none } @media (max-width: 899px) { .in-guide .p-main { top: 8px !important } }`
document.head.append(quiet)
