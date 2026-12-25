# Stillwater

Your AI shops for you. Each shop learns one fact, with proof that you allowed it. If something goes wrong, Kleros settles it without seeing your private life.

## Run it

You need [Foundry](https://getfoundry.sh) and Node 24.

```bash
npm install
npm run kleros
```

`npm run kleros` (about two minutes the first time, ten seconds after that) starts a practice copy of Arbitrum One on your computer, opens cases from our contract at Kleros, reads each ruling back and moves the USDC by it. The jurors in it are simulated ([practice/jurors.ts](practice/jurors.ts) says exactly what is made up). The Kleros and USDC contracts are the real ones, copied.

## What is where

| Folder | What it holds |
| --- | --- |
| `contracts/` | `Deal.sol`, which holds the payment and takes a disagreement to Kleros |
| `practice/` | The practice chain and the simulated jurors |
