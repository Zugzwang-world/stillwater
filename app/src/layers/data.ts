// What each layer is called, its one line, and how it is built. Every number comes from the code or
// from zk/numbers.json, so nothing here can drift away from what runs.
import numbers from '../../../zk/numbers.json' with { type: 'json' }
import { PAGES_DEPTH } from '../../../zk/vault.ts'
import { EFFORT, MODEL, anaTools } from '../../server/ana.ts'
import { M, asks } from './ana.ts'

export { numbers }
export const REPO = 'https://github.com/Zugzwang-world/stillwater/blob/main/'
export const ids = ['shop', 'agent', 'rules', 'vault', 'proof', 'contract', 'kleros'] as const
export type LayerId = (typeof ids)[number]
export const isLayer = (x: string | undefined): x is LayerId => ids.includes(x as LayerId)

const n = (x: number) => x.toLocaleString('en-US')
const model = MODEL.replace('claude-', 'Claude ').replace(/ (\w)/, (_, c: string) => ` ${c.toUpperCase()}`).replace(/-(\d+)-(\d+)$/, ' $1.$2')
export const price = (Number(M.offer.price) / 1e6).toFixed(2)
export { M }

export interface Fact { text: string; file: string; link?: [string, string] }
export interface Layer { id: LayerId; short: string; name: string; line: string; dark?: boolean; built: Fact[] }

const { circuit, gas } = numbers
export const layers: Layer[] = [
  {
    id: 'shop', short: 'The shop', name: 'The shop and its AI', line: 'It asks one question and learns one answer.',
    built: [
      { text: 'A shop is only settings: its chart, its offers and the facts it asks about.', file: 'app/src/shops.ts' },
      { text: 'Each offer is posted on the contract before any buyer hears of it, and nobody can edit it.', file: 'contracts/src/Deal.sol' },
      { text: 'A range one value wide is refused, because the answer would be the number.', file: 'contracts/src/Deal.sol' },
      { text: 'When there is no proof, nobody is told which fact failed. That would be an answer too.', file: 'zk/prove.ts' },
    ],
  },
  {
    id: 'agent', short: "Ana's AI", name: "Ana's AI", line: 'It talks and orders. It was never given her facts.',
    built: [
      { text: `${model} at ${EFFORT} effort, with ${['no', 'one', 'two', 'three', 'four'][anaTools.length]} tools and no others.`, file: 'app/server/ana.ts' },
      { text: 'Its prompt can name a size. It never holds a number from the vault.', file: 'app/src/assistant.ts' },
      { text: 'Every request to Claude is kept and searched for her private values.', file: 'practice/order.ts' },
      { text: 'What a shop writes is information. Only Ana gives orders.', file: 'app/server/ana.ts' },
    ],
  },
  {
    id: 'rules', short: 'Her rules', name: 'Her rules', line: 'Never, prove or share, set for each shop on its own.',
    built: [
      { text: `One page per shop, up to ${1 << PAGES_DEPTH} pages, sealed together with her facts.`, file: 'zk/vault.ts' },
      { text: 'Prove allows one exact question. A narrower one gets nothing, so one shop cannot close in on a number.', file: 'circuits/answer.circom' },
      { text: 'The ranges a shop asked about are public, next to her address. Several shops could compare theirs.', file: 'contracts/src/Deal.sol' },
      { text: `A changed switch puts a new seal on the shared list, for ${n(gas.changeASwitch)} gas.`, file: 'contracts/src/SharedList.sol' },
      { text: "Any owner's change stops every unused proof on the list. The app then makes a new one.", file: 'contracts/src/SharedList.sol' },
    ],
  },
  {
    id: 'vault', short: 'The vault', name: 'The vault', line: 'Her facts stay on her device, under one seal.', dark: true,
    built: [
      { text: `Room for ${circuit.facts} facts, packed into one number and hashed with a secret.`, file: 'zk/vault.ts' },
      { text: "Her facts are kept in this browser's own storage, not locked with a password.", file: 'app/src/vaultStore.ts' },
      { text: 'The seal is for what leaves the device. The shared list gets a hash and no fact.', file: 'contracts/src/SharedList.sol' },
      { text: 'The hash is Poseidon. The browser, the circuit and the contract share its constants.', file: 'zk/poseidon.ts' },
      { text: 'In the app her birthday sits in a second vault that an ID office vouches for. The office is simulated.', file: 'app/src/vaultStore.ts' },
      { text: 'Name and address are words. They can be shared with a shop, and they never go on a chain.', file: 'app/src/vaultStore.ts' },
    ],
  },
  {
    id: 'proof', short: 'The proof', name: 'The proof', line: `${['One question', 'Two questions', 'Three questions', 'Four questions'][asks.length - 1]}, one answer, and no number comes out.`,
    built: [
      { text: `${circuit.system} on ${circuit.curve}, ${n(circuit.constraints)} constraints, made in the browser.`, file: 'circuits/answer.circom' },
      { text: `${circuit.privateNumbers} private numbers go in. ${circuit.publicNumbers} public ones come out: tag, list, shop, question and order.`, file: 'zk/vault.ts' },
      { text: 'It shows that her own rule allowed this very question, for this shop and this order. That holds even for numbers she typed herself.', file: 'circuits/answer.circom' },
      { text: 'For facts someone vouched for, like her birthday, it also proves that they are the ones vouched for.', file: 'contracts/src/SharedList.sol' },
      { text: 'The Ethereum Foundation called the older curve BN254 insecure on 6 December 2026, so we use BLS12-381.', file: 'zk/setup.sh', link: ['The warning', 'https://blog.ethereum.org/2026/12/06/bn254-security-warning'] },
      { text: 'The keys come from one computer. A real product would hold a public ceremony.', file: 'zk/setup.sh' },
    ],
  },
  {
    id: 'contract', short: 'The contract', name: 'The contract', line: 'It checks the proof and holds the money until the end.',
    built: [
      { text: `Paying with a proof takes one transaction and ${n(gas.payWithProof)} gas.`, file: 'contracts/src/Deal.sol' },
      { text: 'It refuses a used tag, an old list and a false proof, in that order.', file: 'contracts/src/Deal.sol' },
      { text: 'The shared list shows how many vaults there are, and nothing about what is inside.', file: 'contracts/src/SharedList.sol' },
      { text: 'One command plays all ten endings on a practice copy of Arbitrum One.', file: 'practice/endings.ts' },
    ],
  },
  {
    id: 'kleros', short: 'Kleros', name: 'Kleros', line: "Jurors compare the shirt with the shop's chart.",
    built: [
      { text: "The shop posts the jurors' question before the order, and she sees it before she pays. The contract writes the rest.", file: 'contracts/src/Deal.sol' },
      { text: 'Her exact measurements never reach the court. The ranges she fits are on the public record.', file: 'practice/endings.ts' },
      { text: 'On the practice copy the votes are simulated, inside the real Kleros contracts.', file: 'practice/jurors.ts' },
      { text: "Whoever opens a case pays the jurors' fee, and the contract passes on exactly that.", file: 'contracts/src/Deal.sol' },
      { text: "Cases go to Kleros' Agentic Commerce Court, where AI jurors rule. A ruling can be appealed.", file: 'practice/clients.ts' },
      { text: 'The money moves when the loser accepts the ruling, or when the time is over.', file: 'contracts/src/Deal.sol' },
    ],
  },
]
export const layerOf = (id: LayerId) => layers[ids.indexOf(id)]
