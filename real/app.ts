// The app on the real network, on this computer only. The wallets sign here through signer.ts, so the
// page never sees a key, and nothing is sent without a press of a button on it.
//   node real/app.ts
import { serveApp } from '../app/serve.ts'
import { postedOffers } from '../app/src/net.ts'
import { command } from './shared.ts'
import { signer } from './signer.ts'

await command(async (net) => {
  const deployment = net.deployed()
  await serveApp({
    port: Number(process.env.PORT ?? 5174), everywhere: false, network: () => net.deployed(), rpc: signer(),
    // The shop's assistant sells what stands on the contract, like the page does.
    ready: async (app) => { (await app.ssrLoadModule('/src/shops.ts')).takeFromChain(await postedOffers(deployment, net.stillwater())) },
  })
  await new Promise(() => {}) // until the window is closed
}, { sends: false })
