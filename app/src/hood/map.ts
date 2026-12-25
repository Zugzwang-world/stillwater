// The system as an engineer would draw it: four lanes, the boxes in them, and what goes over each line.
export const W = 1410, H = 408
export type BoxId = 'shop' | 'agent' | 'claude' | 'vault' | 'rules' | 'prover' | 'wallet' | 'list' | 'verifier' | 'deal' | 'usdc' | 'court' | 'core' | 'resolver' | 'evidence'
export type EdgeId = 'talk' | 'claude' | 'ask' | 'join' | 'facts' | 'limits' | 'place' | 'question' | 'give' | 'pay' | 'approve' | 'verify' | 'accepts' | 'hold' | 'case' | 'say' | 'open' | 'draw' | 'ruling'
export type FileId = 'answer.circom' | 'Deal.sol' | 'SharedList.sol' | 'Verifier.sol' | 'vault.ts' | 'prove.ts' | 'ana.ts' | 'shop.ts' | 'limit.ts' | 'IKleros.sol'
/** A passage of the repository: found by its own words, so the numbers beside it cannot be wrong. */
export interface Passage { file: FileId; from: string; lines: number; hot: string[] }

export const lanes = [
  { x: 10, name: 'AI' }, { x: 400, name: "Ana's browser" }, { x: 790, name: 'Arbitrum One' }, { x: 1180, name: 'Kleros V2' },
]
export const BOX = { w: 220, h: 62 }
const rows = [36, 136, 236, 336]
const box = (lane: number, row: number, name: string, sub: string, what: string, code: Passage[]) => ({ x: lanes[lane].x, y: rows[row], name, sub, what, code })

const C = {
  climb: { file: 'answer.circom', from: "// 1. From this shop's", lines: 28, hot: ['members.root === list', 'factsSeal.in', 'rulesSeal.in', 'entryHash.in'] },
  range: { file: 'answer.circom', from: '// 2. Exactly one of', lines: 21, hot: ['=== 0;'] },
  tag: { file: 'answer.circom', from: '// 5. The tag.', lines: 7, hot: ['tagHash.in', 'tag <=='] },
  signals: { file: 'answer.circom', from: 'template Answer(', lines: 18, hot: ['signal input secret', 'signal input facts', 'signal input switches', 'signal input lows', 'signal input highs'] },
  pay: { file: 'Deal.sol', from: '/// Pays for an order and answers', lines: 17, hot: ['revert AnswerAlreadyUsed', 'revert OldProof', 'verifier.verifyProof'] },
  hold: { file: 'Deal.sol', from: 'function _pay(uint256 termsId', lines: 13, hot: ['safeTransferFrom', 'emit OrderPaid'] },
  question: { file: 'Deal.sol', from: "/// The shop's posted questions", lines: 12, hot: ['question |=', 'keccak256'] },
  post: { file: 'Deal.sol', from: '/// The shop fixes its promise', lines: 17, hot: ['revert BadAsk', 'packed |='] },
  pack: { file: 'Deal.sol', from: "/// The shop's own packing record", lines: 11, hot: ['State.Packed', 'emit ItemPacked'] },
  open: { file: 'Deal.sol', from: '/// Either side can take a packed', lines: 24, hot: ['createDisputeForTemplate', 'evidence.submitEvidence', 'emit CaseOpened'] },
  accept: { file: 'Deal.sol', from: 'function acceptRuling(', lines: 27, hot: ['core.currentRuling', 'emit RulingAccepted', '_payByRuling'] },
  ruled: { file: 'Deal.sol', from: 'function _payByRuling(', lines: 14, hot: ['SHOP_BROKE_PROMISE', 'usdc.safeTransfer(o.buyer', 'emit Settled'] },
  accepts: { file: 'SharedList.sol', from: '/// Whether a proof against', lines: 4, hot: ['eraOf[root_] == era'] },
  join: { file: 'SharedList.sol', from: '/// Adds a vault.', lines: 8, hot: ['keyOf[entry] = key', '_write('] },
  write: { file: 'SharedList.sol', from: 'function _write(', lines: 15, hot: ['Poseidon.hash', 'root = h', 'eraOf[h] = era'] },
  siblings: { file: 'SharedList.sol', from: '/// The neighbours a vault', lines: 7, hot: ['path[level]'] },
  change: { file: 'SharedList.sol', from: '/// Replaces an entry', lines: 10, hot: ['era++', 'ECDSA.recover'] },
  msm: { file: 'Verifier.sol', from: 'callPrecompile(BLS12_G1MSM', lines: 19, hot: ['callPrecompile'] },
  pairing: { file: 'Verifier.sol', from: '// -delta2', lines: 14, hot: ['callPrecompile', 'isOk'] },
  addresses: { file: 'Verifier.sol', from: 'uint256 constant BLS12_G1ADD', lines: 3, hot: ['0x0b', '0x0c', '0x0f'] },
  seals: { file: 'vault.ts', from: '/** The two seals', lines: 6, hot: ['poseidon('] },
  input: { file: 'vault.ts', from: '/** Everything the prover needs', lines: 13, hot: ['secret:', 'list:'] },
  page: { file: 'vault.ts', from: '/** One page per counterparty', lines: 6, hot: ['switches', 'questions'] },
  prove: { file: 'prove.ts', from: 'export async function prove(', lines: 12, hot: ['groth16.fullProve', 'exportSolidityCallData'] },
  kleros: { file: 'IKleros.sol', from: 'function createDisputeForTemplate(', lines: 6, hot: ['createDisputeForTemplate'] },
  core: { file: 'IKleros.sol', from: 'interface IKlerosCore', lines: 15, hot: ['currentRuling', 'executeRuling'] },
  evidence: { file: 'IKleros.sol', from: 'interface IEvidenceModule', lines: 4, hot: ['submitEvidence'] },
  court: { file: 'Deal.sol', from: 'courtData = abi.encode', lines: 2, hot: ['courtId'] },
  ana: { file: 'ana.ts', from: '', lines: 26, hot: ['vault'] },
  shop: { file: 'shop.ts', from: '', lines: 26, hot: [] },
  limit: { file: 'limit.ts', from: '', lines: 30, hot: ['limit'] },
} satisfies Record<string, Passage>

export const boxes: Record<BoxId, ReturnType<typeof box>> = {
  shop: box(0, 0, "Shop's agent", 'Claude, sells', 'Sells the shirt and posts its questions. It never sees a measurement.', [C.shop, C.post]),
  agent: box(0, 1, "Ana's agent", 'Claude, buys', 'Deals for Ana. It holds no reference to her vault.', [C.ana]),
  claude: box(0, 2, 'Claude API', 'one function, spending limit', 'Both agents call Claude through one server function with a spending limit.', [C.limit]),
  vault: box(1, 0, 'Vault', 'Poseidon commitments', 'Her facts, her rules and her secret. Two Poseidon seals leave it.', [C.seals, C.input]),
  rules: box(1, 1, 'Rules', 'one page per shop', 'A switch per fact, and the one range this shop may ask about.', [C.page, C.range]),
  prover: box(1, 2, 'Prover', 'circom + snarkjs, Groth16', 'Runs the circuit in her browser. The private inputs stay there.', [C.range, C.climb, C.signals, C.prove, C.tag]),
  wallet: box(1, 3, 'Wallet', 'approve, then pay', 'Signs for the money. It never touches the shared list.', [C.pay]),
  list: box(2, 0, 'SharedList.sol', 'Merkle tree, depth 10', 'One Poseidon root over all sealed vaults. A new rule raises the era.', [C.write, C.accepts, C.join, C.change]),
  verifier: box(2, 1, 'Groth16Verifier', '0x0b add, 0x0c msm, 0x0f pairing', 'Checks the pairing equation with the BLS12-381 precompiles.', [C.pairing, C.msm, C.addresses]),
  deal: box(2, 2, 'Deal.sol', 'escrow and state machine', 'Checks the proof, holds the USDC, opens the case, pays by the ruling.', [C.pay, C.question, C.hold, C.open, C.accept, C.ruled, C.post, C.pack]),
  usdc: box(2, 3, 'USDC', 'ERC-20, 6 decimals', 'The payment waits in Deal.sol, not with the shop.', [C.hold, C.ruled]),
  court: box(3, 0, 'Court 34', 'three jurors', 'Three jurors are drawn and vote. In this copy they are simulated.', [C.court]),
  core: box(3, 1, 'KlerosCore', 'draws, periods, ruling', 'Runs the case through its periods and holds the ruling.', [C.core, C.accept]),
  resolver: box(3, 2, 'DisputeResolver', 'files the case', 'Files a case for contracts like ours, with the question for the jurors.', [C.kleros, C.open]),
  evidence: box(3, 3, 'EvidenceModule', 'records, statements', 'What the contract recorded, then what each side says.', [C.evidence, C.open]),
}

export interface Edge { d: string; label: string; at: [number, number]; private?: boolean }
export const edges: Record<EdgeId, Edge> = {
  talk: { d: 'M120 98 V136', label: 'messages', at: [120, 117] },
  claude: { d: 'M120 198 V236', label: 'tool calls', at: [120, 217] },
  ask: { d: 'M230 167 H400', label: 'termsId, keep', at: [312, 167] },
  join: { d: 'M620 56 H790', label: 'join(seals, key)', at: [705, 56] },
  facts: { d: 'M400 67 H382 V262 H400', label: 'secret, facts', at: [440, 117], private: true },
  limits: { d: 'M540 198 V236', label: 'switches, lows, highs', at: [540, 217], private: true },
  place: { d: 'M790 80 H705 V250 H620', label: 'root, siblings', at: [705, 150] },
  question: { d: 'M790 280 H620', label: 'question, order', at: [705, 280] },
  give: { d: 'M510 298 V336', label: 'a, b, c, tag', at: [510, 317] },
  pay: { d: 'M620 354 H752 V292 H790', label: 'payWithProof()', at: [684, 354] },
  approve: { d: 'M620 383 H790', label: 'approve()', at: [705, 383] },
  verify: { d: 'M880 236 V198', label: 'verifyProof()', at: [880, 217] },
  accepts: { d: 'M1010 254 H1032 V67 H1010', label: 'accepts(root)', at: [975, 117] },
  hold: { d: 'M900 298 V336', label: 'safeTransferFrom()', at: [900, 317] },
  case: { d: 'M1010 270 H1180', label: 'createDisputeForTemplate()', at: [1095, 270] },
  say: { d: 'M1010 288 H1095 V367 H1180', label: 'submitEvidence()', at: [1095, 330] },
  open: { d: 'M1290 236 V198', label: 'createDispute()', at: [1290, 217] },
  draw: { d: 'M1290 136 V98', label: 'draw, votes', at: [1290, 117] },
  ruling: { d: 'M1180 167 H1095 V248 H1010', label: 'currentRuling()', at: [1095, 208] },
}

export type StageId = 'seal' | 'root' | 'offer' | 'prove' | 'cheat' | 'pay' | 'verify' | 'pack' | 'arrive' | 'case' | 'votes' | 'ruling' | 'refund'
export interface Stage { id: StageId; name: string; line: string; at: BoxId; path: { edge: EdgeId; back?: boolean }[]; code: Passage[] }
export const stages: Stage[] = [
  { id: 'seal', name: 'Seal', at: 'vault', line: 'Two Poseidon seals of her vault go on the shared list.', path: [{ edge: 'join' }], code: [C.seals, C.join] },
  { id: 'root', name: 'Root', at: 'list', line: 'The list hashes its tree up to one new root.', path: [{ edge: 'place' }], code: [C.write, C.siblings] },
  { id: 'offer', name: 'Ask', at: 'rules', line: "The shop's question comes from its posted terms.", path: [{ edge: 'ask' }, { edge: 'question' }], code: [C.question, C.post, C.page] },
  { id: 'prove', name: 'Prove', at: 'prover', line: 'The circuit runs in her browser and gives one Groth16 proof.', path: [{ edge: 'facts' }, { edge: 'limits' }, { edge: 'give' }], code: [C.range, C.climb, C.prove, C.signals, C.tag] },
  { id: 'cheat', name: 'Cheat', at: 'verifier', line: 'One public number is changed. The contract refuses the proof.', path: [{ edge: 'pay' }, { edge: 'verify' }], code: [C.pay, C.pairing] },
  { id: 'pay', name: 'Pay', at: 'deal', line: 'Proof and payment go in one transaction, both or neither.', path: [{ edge: 'approve' }, { edge: 'pay' }, { edge: 'accepts' }, { edge: 'hold' }], code: [C.pay, C.hold, C.accepts] },
  { id: 'verify', name: 'Verify', at: 'verifier', line: 'Inside that transaction: one MSM, one addition, one check of four pairings.', path: [{ edge: 'verify' }], code: [C.pairing, C.msm, C.addresses] },
  { id: 'pack', name: 'Pack', at: 'deal', line: 'The shop records the parcel as the item she ordered.', path: [{ edge: 'talk', back: true }], code: [C.pack] },
  { id: 'arrive', name: 'Arrive', at: 'agent', line: 'The shirt arrives in the wrong size. The money is still held.', path: [{ edge: 'talk' }], code: [C.pack, C.ana] },
  { id: 'case', name: 'Case', at: 'resolver', line: 'Ana opens a case. The contract writes the evidence itself.', path: [{ edge: 'case' }, { edge: 'open' }, { edge: 'say' }], code: [C.open, C.kleros] },
  { id: 'votes', name: 'Votes', at: 'court', line: 'Three simulated jurors vote in court 34.', path: [{ edge: 'draw' }], code: [C.core, C.court] },
  { id: 'ruling', name: 'Ruling', at: 'core', line: 'Deal.sol reads the ruling from Kleros.', path: [{ edge: 'draw', back: true }, { edge: 'ruling' }], code: [C.accept, C.core] },
  { id: 'refund', name: 'Refund', at: 'usdc', line: 'The ruling moves the USDC back to Ana.', path: [{ edge: 'hold' }], code: [C.ruled, C.accept] },
]
