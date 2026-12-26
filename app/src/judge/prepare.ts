// Brings a fresh frame to the point where a step begins, with real actions on the same contracts:
// her facts are sealed, her rule is saved, a shirt is paid. The shop then opens where it left off.
import type { Stage } from './stage.ts'
import { find } from './targets.ts'

export type Needs = 'nothing' | 'facts' | 'rules' | 'paid'
export type Place = 'shirt' | 'club' | 'attack' | 'hood' | 'ran'
const ana = { 1: 983, 2: 812, 3: 451, 4: 612 }

export async function prepare(stage: Stage, needs: Needs, place: Place = 'shirt', alive: () => void = () => {}) {
  if (place === 'attack') {
    stage.open('#/attack')
    while (!find('.try .chips button', stage.window.document)) { await new Promise((done) => setTimeout(done, 60)); alive() }
    return
  }
  if (place === 'hood') {
    stage.open('#/layers')
    while (!stage.window.document.querySelector('main:not(.wait) :is(button, svg)')) { await new Promise((done) => setTimeout(done, 60)); alive() }
    return
  }
  if (place === 'ran') {
    stage.open('#/real')
    while (!stage.window.document.querySelector('main.real')) { await new Promise((done) => setTimeout(done, 60)); alive() }
    return
  }
  const { vault, facts, orders, shops, shop } = stage
  if (needs !== 'nothing') {
    const net = await stage.net.connect()
    alive()
    await vault.saveFacts(net, { ...ana, [facts.BIRTHDAY]: facts.dayNumber('2003-04-17'), [facts.PIN]: 14_827 }, { name: 'Ana Velasco', address: '14 Ratchaphruek Lane 3, Chiang Mai 50200' })
    const linen = shops.linenHouse
    const choice = linen.choices.find((c) => vault.fits(vault.getVault(), linen, c)) ?? linen.choices[0]
    alive()
    if (needs !== 'facts') await vault.saveRules(net, linen, { choice: choice.key, switches: Object.fromEntries(linen.asks.map((n) => [n, 'prove' as const])), words: { name: 'share', address: 'share' } })
    alive()
    if (needs === 'paid') {
      const { orderId, asked } = await orders.pay(net, linen, choice, () => {})
      alive()
      const was = { step: 'proof', done: ['facts', 'rules', 'buy'], orderId: Number(orderId), statement: '', accepted: [], lines: [], sent: [], phase: 'held', asked: { ...asked, shop: 0, choice: choice.key, at: +asked.at } }
      localStorage.setItem('stillwater.shop', JSON.stringify({ [`${net.deployment.run}/shirt`]: was }, (_, v) => (typeof v === 'bigint' ? { $n: String(v) } : v)))
    }
  }
  stage.open(place === 'club' ? '#/shop/club' : '#/shop')
  await shop.enter(place)
}
