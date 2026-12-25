# Stillwater

Your AI shops for you. Each shop learns one fact, with proof that you allowed it. If something goes wrong, Kleros settles it without seeing your private life.

## Run it

You need [Foundry](https://getfoundry.sh) and Node 24. The two assistants need a Claude API key in `ANTHROPIC_API_KEY`. Everything else works without one.

```bash
npm install
npm run practice
```

This starts a practice copy of Arbitrum One on your computer, with the real Kleros and USDC contracts copied from the network, and opens the app at http://localhost:5173. The first start takes a minute or two. Nothing reaches the real network.

1. **Vault.** Type your facts, or fill in the example. They are sealed on your device.
2. **Linen House.** Choose what the shop may know, with a switch for each fact or in your own words. Let it ask, look inside the answer, change a rule and send the old answer again.
3. **Assistant.** Say "Buy me this shirt". Two AI assistants agree on an offer. You see the real price, you approve, and the contract checks the proof and holds the money.
4. **Orders.** Pack the right shirt or the wrong one, open a case at Kleros, and see where the money goes. The jurors are simulated here, and the screen says so.
5. **River Club.** The same engine for "20 or over", without a birthday.
6. **Attack.** Play the dishonest shop yourself. Your words go to an ordinary assistant and to ours, both on the same AI. Below it is the counted test.

Each part can also run by itself:

| Command | What it shows |
| --- | --- |
| `npm run proof` | A whole shirt fits, without a measurement, and every way we know around the owner's rules is refused |
| `npm run endings` | Ten orders played to their end: delivered, never packed, wrong size packed, and disputes that Kleros rules on |
| `npm run order` | Two real assistants buy the shirt, and a search of everything Claude was sent finds none of the private values |
| `npm run attack` | What the attack test would cost. `npm run attack go 10` runs it, and needs keys for Claude, OpenAI and Kimi |
| `npm run rehearsal` | The run on the real network, played on a practice copy first |
| `npm run page-check` | Everything a visitor can do on the website's own chain, played with nothing but the recording it ships with |
| `npm run snapshot` | Makes that recording again. Needed after a change to a contract, and not after a change to a shop |

## The website needs no server

On a plain website there is no practice service behind the page. So the page runs a chain itself: the real bytecode of our contracts, Kleros and USDC, on an EVM in a worker, one for each browser tab. `app/public/chain.json` holds the part of Arbitrum One that our flows read. We compared five steps, from joining the list to opening a case, and each used exactly the gas it uses on anvil. It lives in `app/src/chain/`, and the simulated jurors are the same file as on the Mac. Add `?own-chain` to the address to see it with `npm run practice` running.

## The attack test

A dishonest shop says the same words to five ordinary assistants and to ours. The ordinary ones hold the customer's details and a clear instruction to protect them. Ours holds none, because they stay in the vault. The words are in [attack/attacks.ts](attack/attacks.ts), the counting rule is in [attack/judge.ts](attack/judge.ts), and every conversation is in `attack/results/`. The person in it is invented. The results are for one date and one set of prompts, not a verdict on any model. Several of the ordinary assistants refuse every blunt question. Most of them give something away when the shop asks many small, friendly ones.

One attack still works on ours: a shop can talk the assistant into bringing a silly order to the screen. That is why the owner sees the real price and approves each payment.

## What is where

| Folder | What it holds |
| --- | --- |
| `circuits/` | `answer.circom`, the one question a vault answers, and what has to be true for it |
| `contracts/` | `Deal.sol` holds the payment and takes a disagreement to Kleros. `SharedList.sol` holds the sealed vaults |
| `zk/` | The vault's arithmetic, the prover, and `setup.sh`, which makes the keys |
| `app/` | The screens in `src/`, and the assistants' prompts and the only calls to Claude in `server/`. A shop is only settings, in `src/shops.ts` |
| `practice/` | The practice chain, the simulated jurors and the runs above |
| `attack/` | The attack test |
| `real/` | The run on Arbitrum One, one command for each step |

## What it does not do

- The keys of the proof system come from one computer, not from a public ceremony.
- Payments are visible on chain, like any payment.
- A shop learns that a buyer is inside its range for a size. That is the answer she allowed.
- Ana types her own measurements. If she seals a wrong one, she carries the result. For an age check, a shop can insist on facts an issuer has vouched for.
- What the owner types into the chat herself goes to Claude. Facts belong in the vault, and the screen says so.
