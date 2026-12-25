# One real order and one real Kleros case

These commands use real money on Arbitrum One. Put the keys in the environment, as `ZK_STILLWATER_ARB1_<ROLE>_PRIVATE_KEY` for main, customer, cafe, garment, club and deployer.

Each command first says what it will do, from which wallet and what it can cost. It sends something only when the line ends with the word `go`. A step that is already done is not done again. Nothing is sent before 26 December 2026, 9:00 in Chiang Mai, and all Kleros fees together stay under 0.008 ETH.

| Command | What it does |
| --- | --- |
| `node real/rehearsal.ts` | Plays everything below on a practice copy, with made-up keys |
| `node real/check.ts` | Reads only: what each wallet holds, needs and misses |
| `node real/upload.ts <file> ...` | Puts the rules for the jurors (`real/policy/`) or photos on IPFS, with the place and phone data taken out of photos |
| `node real/deploy.ts /ipfs/... [hours to pack] [hours to complain]` | Puts our contracts up, with the address of the rules for the jurors |
| `node real/offer.ts` | Posts the shirt offer from `real/offer.json`. Copy `offer.example.json` to start |
| `node real/pay.ts` | The customer proves that the size fits, and pays |
| `node real/pack.ts` | The shop says the parcel is packed |
| `node real/case.ts "what is wrong"` | Opens the case at Kleros |
| `node real/evidence.ts customer "what the photo shows" /ipfs/...` | Adds one or more photos. `garment` instead of `customer` for the shop's side |
| `node real/watch.ts` | Reads only: where the case stands, and every transaction so far |
| `node real/nudge.ts` | Does the next step at Kleros when its own bot is late |
| `node real/accept.ts` | The losing side accepts the ruling, and the money moves |
| `node real/home.ts <main address>` | Sends everything that is left to the main wallet |

For a second order, put `2` after the command: `node real/pay.ts 2`.

`node real/app.ts` opens the app on the real network, on this computer only, at http://localhost:5174. `signer.ts` lets it use the same wallets without seeing a key. The jurors in the rehearsal are simulated.
