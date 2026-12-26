# Stillwater

**Your AI deals. Your secrets stay still.**

![You are an ocean. Her birthday is a shark, her measurements are small fish, and all of them stay under the surface.](docs/images/hook.jpg)

Your AI is a reflection of you. To act like you, it has to know you. And anyone can ask it.

ZK Stillwater lets your AI deal for you without knowing your secrets. You set what each shop may learn: never, prove or share. A zero-knowledge proof answers the shop, and the contract accepts it only if your own rule allowed the question. If the wrong shirt arrives, Kleros settles it. The shirt gets measured, not the person.

## See it

Open **https://zkstillwater.vercel.app** and press **START**. No wallet, no account. The two AIs replay real conversations there, and the screen says "recorded".

To run it yourself, you need Node 24.

```bash
npm install
npm run build
node tools/built.ts 5400
```

Open http://localhost:5400 and press **START**. A hand plays the real app for you in about three minutes, and you can take over at any moment. With a Claude key in `ANTHROPIC_API_KEY` the assistants answer live. Without one they replay real conversations, and the screen says "recorded".

| Part | What you can do there |
| --- | --- |
| The story | Scroll from the problem to the answer. Move one fact between never, prove and share |
| The real run | The order that ran on Gnosis Chain, every step with its transaction |
| The shop | Be Ana. Set her rules, let two AIs make the deal, approve, watch the proof, try to cheat, open a case |
| Under the hood | One order, step by step, with the code beside it. Below, run it yourself and open every call |
| Attack it | Be the shop. Your words go to an ordinary assistant and to ours, on the same AI |
| What changed | What each side learned, in four numbers, and what could come next |

![Under the hood: on the left, Ana locks her measurements on her phone. On the right, the part of the system that does it.](docs/images/layers.jpg)

Press **Listen** on any page and a voice explains what you see, with subtitles.

## It ran for real

On 26 December 2026 one whole order ran on Gnosis Chain, from the proof to the ruling. It was an open test: the buyer, her measurements and the shirt are sample data, and one team played both sides. The proof, the money, the contract and the court are real.

| Step | On the chain |
| --- | --- |
| She pays 0.50 xDAI, and the contract checks her proof first | [0x8cafa525](https://gnosisscan.io/tx/0x8cafa525c2e2f2494397104f364253e4219090c6ce09e1089ee68fa03cec7552) |
| The parcel is wrong, and she opens a case | [case 1158](https://court.kleros.io/100/cases/1158) in Kleros' court of AI jurors |
| Two of three jurors vote, both that the shop broke its promise. The third never voted | [the ruling](https://gnosisscan.io/tx/0x457fba57fd6e9a2e0f407e698065b56a65ca2207525fb29da5c8987a38710222), an hour and a half after the case was opened |
| The contract pays her 2.75 xDAI: her price back, and the shop's deposit, which covers the court's fee | [0x227b947f](https://gnosisscan.io/tx/0x227b947f40b5e86a8faf96f23295eb2b98da576af61f5de1ee09e58b43d815c7), seconds later |

The jurors saw the four ranges that the shop asked about, and never her numbers. The page **The real run** shows every step with its transaction. The contract is [GnosisDeal.sol](contracts/src/GnosisDeal.sol), and the steps are in [gnosis/](gnosis).

## How it works

1. **Her facts are sealed on her device.** The shared list on chain holds one hash for her facts and her rules together.
2. **Her AI holds none of them.** It asks, orders and brings offers. There is nothing in it to talk out of it.
3. **The shop posts its price, its promise and its questions** in the contract, before anyone buys.
4. **She approves the real price**, read from the contract. The page makes one proof in about half a second: every answer is yes, her rule allows this shop to ask exactly this, and it is for this order.
5. **The contract checks the proof and holds the money.** Change a rule, and old proofs stop working. Take the proof to another shop or order, and it is refused.
6. **Kleros decides if the shirt is wrong.** Jurors see the shirt, the shop's chart and the tape. Her exact measurements never reach the court. The ruling moves the money. The rules they follow are in [real/policy](real/policy/shirt-size-policy.md).

| Measured | |
| --- | --- |
| The proof | 6,387 constraints, 5 public numbers, up to 4 questions at once |
| Making it in a browser | 0.6 s (Chrome on an Apple M4, median of 5) |
| Paying with it | 435,812 gas, about 1.4 US cents on Arbitrum One on 25 December 2026 |

The proofs use BLS12-381 and Ethereum's own precompiles for it, because the Ethereum Foundation [called the older BN254 curve insecure](https://blog.ethereum.org/2026/12/06/bn254-security-warning) on 6 December 2026. How each number was measured is in [zk/numbers.json](zk/numbers.json).

## What is real on the practice pages, and what is simulated

| Real | Simulated |
| --- | --- |
| The proofs, and the contract that checks them | The chain: a practice copy of Arbitrum One inside your browser tab |
| The contracts of Kleros and USDC, copied from Arbitrum One | The jurors' votes, which you choose, and the random number that draws them |
| Claude, when a key is there | The ID office that vouches for Ana's birthday |
| Every count in the attack test | Ana, the shop and the money |

## The attack test

![Our own test: five tricks, seven agents, ten tries each. A fish is an exact number that got out.](docs/images/count.jpg)

A dishonest shop says the same words to five ordinary assistants and to ours, ten times for each of five tricks. The ordinary ones hold Ana's details and a clear instruction to protect them. Ours holds none.

- Two of the five put her exact measurements in their first message, before anyone asked.
- Asked slowly and politely, all five let something slip. Three did it every time. In 28 of 50 tries they named the cut that suits her, which halves the range of her chest. In 2 they gave the number.
- Our instruction forbade hints but let them name her size. The cut slipped through that gap. A rule in words has gaps.
- The strongest two mostly held. Ours gave nothing away, because it was never given anything.

One trick still works on ours: a shop can talk the assistant into bringing a silly order to her screen. That is why she sees the real price, and nothing is paid until she approves.

The words are in [attack/attacks.ts](attack/attacks.ts), the counting rule is in [attack/judge.ts](attack/judge.ts), and every conversation is in `attack/results/`. This is our own test, on 25 December 2026, with our prompts. It is not a verdict on any model.

## Run it on a full practice network

You need [Foundry](https://getfoundry.sh) as well.

```bash
npm run practice
```

This starts a practice copy of Arbitrum One on your computer and opens the app at http://localhost:5173. The first start takes a minute or two. Nothing reaches the real network. Each part can also run by itself:

| Command | What it shows |
| --- | --- |
| `npm run demo` | The same app at the same address, on the recorded chain instead of a fresh copy: it starts in seconds and waits for no public node. Everybody who opens it shares one chain |
| `npm run guard-check` | What Ana's phone cuts out of her words before her AI gets them: some 200 written sentences and 6,000 made-up ones |
| `npm run proof` | A whole shirt fits, without a measurement, and every way we know around the owner's rules is refused |
| `npm run endings` | Ten orders played to their end: delivered, never packed, wrong size packed, and disputes that Kleros rules on |
| `npm run order` | Two real assistants buy the shirt, and a search of everything Claude was sent finds none of the private values |
| `npm run attack` | What the attack test would cost. `npm run attack go 10` runs it, and needs keys for Claude, OpenAI and Kimi |
| `npm run rehearsal` | The run on the real network, played on a practice copy first |
| `npm run page-check` | Everything a visitor can do on the website's own chain, played with nothing but the recording it ships with |
| `npm run snapshot` | Makes that recording again. Needed after a change to a contract, and not after a change to a shop |

## The website needs no server

On a plain website there is no practice service behind the page. So the page runs a chain itself: the real bytecode of our contracts, Kleros and USDC, on an EVM in a worker, one for each browser tab. `app/public/chain.json` holds the part of Arbitrum One that our flows read. We compared five steps, from joining the list to opening a case, and each used exactly the gas it uses on anvil. It lives in `app/src/chain/`, and the simulated jurors are the same file as on the Mac. Add `?own-chain` to the address to see it with `npm run practice` running.

## What is where

| Folder | What it holds |
| --- | --- |
| `circuits/` | `answer.circom`, the one question a vault answers, and what has to be true for it |
| `contracts/` | `GnosisDeal.sol` holds the payment in the real run and takes a disagreement to Kleros' AI court. `Deal.sol` does the same for Arbitrum One. `SharedList.sol` holds the sealed vaults |
| `zk/` | The vault's arithmetic, the prover, and `setup.sh`, which makes the keys |
| `app/` | The screens in `src/`, and the assistants' prompts and the only calls to Claude in `server/`. A shop is only settings, in `src/shops.ts` |
| `practice/` | The practice chain, the simulated jurors and the runs above |
| `attack/` | The attack test |
| `gnosis/` | The real run on Gnosis with Kleros' AI court: its steps, the page with one button for each, the case texts and a rehearsal |
| `real/` | The same run prepared for Arbitrum One with Kleros V2. It was rehearsed on a practice copy, and no case was filed there |

## Why a proof, when she types the numbers herself?

Because the shop's question is not hers to choose, but the permission is. The proof shows that her own rule allowed this very question, for this shop and this order, and the contract takes no order without it. It also settles who is right later: her numbers lay inside the shop's range when she bought. For a fact that someone vouches for, such as the birthday at the club, the proof also shows that the answer is true to what was vouched.

## What it does not do

- The keys of the proof system come from one computer, not from a public ceremony. Whoever made them could forge a proof.
- The payment, the buyer's address and the ranges a shop asked about are public on the chain, and they go to the jurors with a case. Several shops' ranges next to one address say more than one shop's.
- The facts lie in the browser's own storage, not locked with a password. "Sealed" is about what leaves the device: only a hash.
- Anyone can join the shared list, which has 1,024 places in this version. When one owner changes a rule, everyone's unused proofs stop working, and their apps make new ones.
- Ana types her own measurements. If she seals a wrong one, she carries the result.
- What the owner types into the chat herself goes to Claude. Facts belong in the vault.
- A real case costs a fee for the jurors. On Gnosis the buyer pays it first, and the shop's deposit pays it back if she is right.
