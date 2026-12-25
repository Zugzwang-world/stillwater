# Stillwater

Your AI shops for you. Each shop learns one fact, with proof that you allowed it. If something goes wrong, Kleros settles it without seeing your private life.

## Run it

You need [Foundry](https://getfoundry.sh) and Node 24.

```bash
npm install
npm run proof
npm run endings
```

Both start a practice copy of Arbitrum One on your computer. The Kleros and USDC contracts in it are the real ones, copied. The first run takes a minute or two, because it fetches them.

- `npm run proof` proves that a whole shirt fits without showing a measurement, then tries every way we know around the owner's rules.
- `npm run endings` plays ten orders to their end: delivered, never packed, wrong size packed, and disputes that Kleros rules on. The jurors are simulated, and [practice/jurors.ts](practice/jurors.ts) says exactly what is made up.

## What is where

| Folder | What it holds |
| --- | --- |
| `circuits/` | `answer.circom`, the one question a vault answers, and what has to be true for it |
| `contracts/` | `Deal.sol` holds the payment and takes a disagreement to Kleros. `SharedList.sol` holds the sealed vaults |
| `zk/` | The vault's arithmetic, the prover, and `setup.sh`, which makes the keys |
| `practice/` | The practice chain, the simulated jurors and the two runs above |

## What it does not do

- The keys of the proof system come from one computer, not from a public ceremony.
- Payments are visible on chain, like any payment.
- A shop learns that a buyer is inside its range for a size. That is the answer she allowed.
- Ana types her own measurements. If she seals a wrong one, she carries the result. For an age check, a shop can insist on facts an issuer has vouched for.
