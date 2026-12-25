// The system as an engineer would draw it: four lanes, the boxes in them, and what goes over each line.
export const W = 1410, H = 328
export type BoxId = 'shop' | 'agent' | 'claude' | 'vault' | 'rules' | 'prover' | 'wallet' | 'list' | 'verifier' | 'deal' | 'usdc' | 'court' | 'core' | 'resolver' | 'evidence'
export type EdgeId = 'talk' | 'claude' | 'ask' | 'join' | 'facts' | 'limits' | 'place' | 'question' | 'give' | 'pay' | 'approve' | 'verify' | 'accepts' | 'hold' | 'case' | 'say' | 'open' | 'draw' | 'ruling'
export type FileId = 'answer.circom' | 'Deal.sol' | 'SharedList.sol' | 'Verifier.sol' | 'vault.ts' | 'prove.ts' | 'ana.ts' | 'shop.ts' | 'limit.ts' | 'IKleros.sol'
/** A passage of the repository: found by its own words, so the numbers beside it cannot be wrong. */
export interface Passage { file: FileId; from: string; lines: number; hot: string[]; say: string }

export const lanes = [
  { x: 10, name: 'AI' }, { x: 400, name: "Ana's browser" }, { x: 790, name: 'Arbitrum One' }, { x: 1180, name: 'Kleros V2' },
]
export const BOX = { w: 220, h: 50 }
const rows = [30, 110, 190, 270]
const box = (lane: number, row: number, name: string, sub: string, what: string, code: Passage[]) => ({ x: lanes[lane].x, y: rows[row], name, sub, what, code })

/** The three to nine lines that matter, and what they do in plain words. */
const C = {
  seals: { file: 'vault.ts', from: 'export const factsSeal', lines: 2, hot: ['poseidon('], say: 'One fingerprint of her facts, one of her rules. Both are mixed with a secret only she has.' },
  root: { file: 'SharedList.sol', from: 'uint256 h = Poseidon.hash(factsSeal', lines: 9, hot: ['Poseidon.hash', 'root = h'], say: 'Her two seals are hashed together, then with a neighbour, ten times. What comes out on top is the root.' },
  accepts: { file: 'SharedList.sol', from: 'function accepts(', lines: 3, hot: ['eraOf'], say: 'When a rule changes, the era goes up. Proofs against older roots stop counting.' },
  question: { file: 'Deal.sol', from: 'function questionFor(', lines: 6, hot: ['question |='], say: 'The question comes from the terms the shop posted. Nobody can widen it later.' },
  exact: { file: 'Deal.sol', from: '// A range one value wide', lines: 2, hot: ['revert BadAsk'], say: 'A shop may not ask for one exact value. The contract refuses the offer.' },
  rule: { file: 'answer.circom', from: '// 3. On "prove"', lines: 3, hot: ['=== 0;'], say: 'The range the shop asks for has to be exactly the range she allowed.' },
  range: { file: 'answer.circom', from: '// 4. low <= value', lines: 9, hot: ['=== 0;'], say: 'Her number must lie between low and high. If it does not, no proof can be made.' },
  prove: { file: 'prove.ts', from: 'result = await snarkjs.groth16.fullProve', lines: 1, hot: ['fullProve'], say: 'This line makes the proof, in her own browser.' },
  cheat: { file: 'Deal.sol', from: 'uint256 ref = orderRef(', lines: 3, hot: ['ref', 'revert ProofRefused'], say: 'The order is one of the five public values. For another order the values differ, and the proof no longer fits.' },
  pay: { file: 'Deal.sol', from: 'if (tagUsed[tag]) revert', lines: 8, hot: ['revert AnswerAlreadyUsed', 'revert OldProof', 'verifier.verifyProof'], say: 'Used before? List still valid? Proof valid? Only then does the money move.' },
  collect: { file: 'Deal.sol', from: 'usdc.safeTransferFrom(msg.sender', lines: 2, hot: ['safeTransferFrom'], say: 'The contract collects exactly the payment she approved, and holds it.' },
  pairing: { file: 'Verifier.sol', from: 'callPrecompile(BLS12_PAIRING_CHECK', lines: 3, hot: ['callPrecompile', 'isOk'], say: "The chain's own curve code compares the two sides. One means they match." },
  pack: { file: 'Deal.sol', from: 'if (o.state != State.Paid) revert WrongState();', lines: 4, hot: ['State.Packed', 'o.deadline'], say: 'The shop writes down what it packed. From here Ana has a fixed time to complain.' },
  arrive: { file: 'Deal.sol', from: 'if (block.timestamp > o.deadline) revert TooLate();', lines: 2, hot: ['deadline'], say: 'No contract can see into a parcel. This one only knows how long she may complain.' },
  open: { file: 'Deal.sol', from: 'disputeId = resolver.createDisputeForTemplate', lines: 5, hot: ['createDisputeForTemplate', 'evidence.submitEvidence'], say: 'The contract files the case itself, and its own record is the first evidence.' },
  evidence: { file: 'Deal.sol', from: 'evidence.submitEvidence(o.localId, contractRecord', lines: 2, hot: ['contractRecord'], say: 'First what the contract recorded, then what the side that opens the case says.' },
  court: { file: 'Deal.sol', from: 'courtData = abi.encode', lines: 1, hot: ['courtId'], say: 'Which court, how many jurors, which way of voting. Fixed when the contract was made.' },
  ruling: { file: 'Deal.sol', from: 'if (period != APPEAL_PERIOD)', lines: 2, hot: ['core.currentRuling'], say: 'The contract asks Kleros directly. Nobody types the ruling in.' },
  refund: { file: 'Deal.sol', from: 'if (ruling == SHOP_KEPT_PROMISE) _payOut', lines: 3, hot: ['SHOP_BROKE_PROMISE'], say: 'Promise kept: the shop is paid. Promise broken: Ana is. If the jurors refuse to rule: half each.' },
  ana: { file: 'ana.ts', from: 'Her private details are in her vault', lines: 1, hot: ['vault'], say: 'What her AI is told about her facts. There is nothing in it to steal.' },
  limit: { file: 'limit.ts', from: 'export const DAY_USD', lines: 2, hot: ['USD'], say: 'The most that everybody together, and one visitor, may use of the AI in a day.' },
} satisfies Record<string, Passage>

export const boxes: Record<BoxId, ReturnType<typeof box>> = {
  shop: box(0, 0, "Shop's agent", 'Claude, sells', 'Sells the shirt for the shop. The shop posts the questions itself.', [C.exact]),
  agent: box(0, 1, "Ana's agent", 'Claude, buys', 'Deals for Ana. It holds no reference to her vault.', [C.ana]),
  claude: box(0, 2, 'Claude API', 'one function, spending limit', 'Both agents call Claude through one server function with a spending limit.', [C.limit]),
  vault: box(1, 0, 'Vault', 'Poseidon commitments', 'Her facts, her rules and her secret. Two Poseidon seals leave it.', [C.seals]),
  rules: box(1, 1, 'Rules', 'one page per shop', 'A switch per fact, and the one range this shop may ask about.', [C.rule]),
  prover: box(1, 2, 'Prover', 'circom + snarkjs, Groth16', 'Runs the circuit in her browser. The private inputs stay there.', [C.range, C.prove]),
  wallet: box(1, 3, 'Wallet', 'approve, then pay', 'Signs for the money. It never touches the shared list.', [C.collect]),
  list: box(2, 0, 'SharedList.sol', 'Merkle tree, depth 10', 'One Poseidon root over all sealed vaults. A new rule raises the era.', [C.root, C.accepts]),
  verifier: box(2, 1, 'Groth16Verifier', 'precompiles 0x0b, 0x0c, 0x0f', 'Checks the pairing equation with the BLS12-381 precompiles.', [C.pairing]),
  deal: box(2, 2, 'Deal.sol', 'escrow and state machine', 'Checks the proof, holds the USDC, opens the case, pays by the ruling.', [C.pay, C.question]),
  usdc: box(2, 3, 'USDC', 'ERC-20, 6 decimals', 'The payment waits in Deal.sol, not with the shop.', [C.refund]),
  court: box(3, 0, 'Court 34', 'three jurors', 'Three jurors are drawn and vote. In this copy they are simulated.', [C.court]),
  core: box(3, 1, 'KlerosCore', 'draws, periods, ruling', 'Runs the case through its periods and holds the ruling.', [C.ruling]),
  resolver: box(3, 2, 'DisputeResolver', 'files the case', 'Files a case for contracts like ours, with the question for the jurors.', [C.open]),
  evidence: box(3, 3, 'EvidenceModule', 'records, statements', 'What the contract recorded, then what each side says.', [C.evidence]),
}

export interface Edge { d: string; label: string; at: [number, number]; private?: boolean }
export const edges: Record<EdgeId, Edge> = {
  talk: { d: 'M120 80 V110', label: 'messages', at: [120, 95] },
  claude: { d: 'M120 160 V190', label: 'tool calls', at: [120, 175] },
  ask: { d: 'M230 135 H400', label: 'termsId, keep', at: [312, 135] },
  join: { d: 'M620 46 H790', label: 'join(seals, key)', at: [705, 46] },
  facts: { d: 'M400 55 H382 V211 H400', label: 'secret, facts', at: [440, 95], private: true },
  limits: { d: 'M540 160 V190', label: 'switches, lows, highs', at: [540, 175], private: true },
  place: { d: 'M790 65 H705 V201 H620', label: 'root, siblings', at: [705, 121] },
  question: { d: 'M790 225 H620', label: 'question, order', at: [705, 225] },
  give: { d: 'M510 240 V270', label: 'a, b, c, tag', at: [510, 255] },
  pay: { d: 'M620 285 H752 V235 H790', label: 'payWithProof()', at: [684, 285] },
  approve: { d: 'M620 308 H790', label: 'approve()', at: [705, 308] },
  verify: { d: 'M880 190 V160', label: 'verifyProof()', at: [880, 175] },
  accepts: { d: 'M1010 205 H1032 V55 H1010', label: 'accepts(root)', at: [975, 95] },
  hold: { d: 'M900 240 V270', label: 'transferFrom, transfer', at: [900, 255] },
  case: { d: 'M1010 217 H1180', label: 'createDisputeForTemplate', at: [1095, 217] },
  say: { d: 'M1010 232 H1095 V295 H1180', label: 'submitEvidence()', at: [1095, 265] },
  open: { d: 'M1290 190 V160', label: 'createDispute()', at: [1290, 175] },
  draw: { d: 'M1290 110 V80', label: 'draw, votes', at: [1290, 95] },
  ruling: { d: 'M1180 135 H1095 V200 H1010', label: 'currentRuling()', at: [1095, 168] },
}

export type StageId = 'seal' | 'root' | 'offer' | 'prove' | 'cheat' | 'pay' | 'verify' | 'pack' | 'arrive' | 'case' | 'votes' | 'ruling' | 'refund'
/** `short` for the row, `name` when it is lit, `tech` for engineers, and the hard words that turn up in it. */
export interface Stage { id: StageId; short: string; tech: string; name: string; line: string; at: BoxId; path: { edge: EdgeId; back?: boolean }[]; code: Passage[]; terms: string[] }
export const stages: Stage[] = [
  { id: 'seal', short: 'Lock', tech: 'join()', name: 'Lock her vault', at: 'vault', line: 'Her facts and rules are locked into fingerprints nobody can read.', path: [{ edge: 'join' }], code: [C.seals], terms: ['seal', 'poseidon', 'commitment'] },
  { id: 'root', short: 'List', tech: 'Merkle root', name: 'Join the list', at: 'list', line: 'Her fingerprint joins the public list of vaults.', path: [{ edge: 'place' }], code: [C.root], terms: ['root', 'merkle', 'siblings', 'depth'] },
  { id: 'offer', short: 'Ask', tech: 'questionFor()', name: 'The shop asks', at: 'rules', line: 'Does it fit her? The question was fixed before she bought.', path: [{ edge: 'ask' }, { edge: 'question' }], code: [C.question], terms: ['terms', 'switches', 'contract'] },
  { id: 'prove', short: 'Prove', tech: 'Groth16', name: 'Her phone proves it', at: 'prover', line: 'Yes, it fits. No number is given.', path: [{ edge: 'facts' }, { edge: 'limits' }, { edge: 'give' }], code: [C.range], terms: ['groth16', 'circuit', 'constraint', 'witness', 'signals'] },
  { id: 'cheat', short: 'Cheat', tech: 'revert', name: 'Someone cheats', at: 'verifier', line: 'They try her yes on another order. The contract refuses.', path: [{ edge: 'pay' }, { edge: 'verify' }], code: [C.cheat], terms: ['revert', 'tag', 'signals'] },
  { id: 'pay', short: 'Pay', tech: 'payWithProof()', name: 'She pays', at: 'deal', line: 'The proof and the money go in together, or not at all.', path: [{ edge: 'approve' }, { edge: 'pay' }, { edge: 'accepts' }, { edge: 'hold' }], code: [C.pay], terms: ['pay', 'escrow', 'usdc', 'tag', 'gas'] },
  { id: 'verify', short: 'Check', tech: 'pairing', name: 'The contract checks', at: 'verifier', line: "It checks the proof by itself. It trusts nobody's word.", path: [{ edge: 'verify' }], code: [C.pairing], terms: ['equation', 'pairing', 'ic', 'curve', 'precompile'] },
  { id: 'pack', short: 'Pack', tech: 'pack()', name: 'The shop packs', at: 'deal', line: 'The shop records what it sends.', path: [{ edge: 'hold' }], code: [C.pack], terms: ['states', 'escrow'] },
  { id: 'arrive', short: 'Arrive', tech: 'not on chain', name: 'The parcel arrives', at: 'agent', line: 'In this story, the shirt is not what the shop promised.', path: [], code: [C.arrive], terms: ['contract', 'states'] },
  { id: 'case', short: 'Case', tech: 'openCase()', name: 'Ana opens a case', at: 'resolver', line: 'It goes to Kleros, an online court.', path: [{ edge: 'case' }, { edge: 'open' }, { edge: 'say' }], code: [C.open], terms: ['kleros', 'resolver', 'evidence'] },
  { id: 'votes', short: 'Vote', tech: 'court 34', name: 'Jurors vote', at: 'court', line: 'They compare the shirt with the chart. Simulated here.', path: [{ edge: 'draw' }], code: [C.court], terms: ['court34', 'juror', 'draw'] },
  { id: 'ruling', short: 'Ruling', tech: 'currentRuling()', name: 'The ruling is in', at: 'core', line: 'The contract reads it straight from Kleros.', path: [{ edge: 'draw', back: true }, { edge: 'ruling' }], code: [C.ruling], terms: ['ruling', 'core', 'periods'] },
  { id: 'refund', short: 'Refund', tech: 'acceptRuling()', name: 'The money moves', at: 'usdc', line: 'The contract pays Ana back.', path: [{ edge: 'hold' }], code: [C.refund], terms: ['usdc', 'escrow'] },
]
