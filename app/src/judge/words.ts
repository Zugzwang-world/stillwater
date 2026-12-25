// Every word a judge reads in the guided mode, in the order they meet it.
export const REPO = 'https://github.com/Zugzwang-world/stillwater'

export interface StepWords {
  id: string
  say: string // one line, 12 words at most
  proves: string // what this step shows, in the judges' words
  lens: 'privacy' | 'kleros' | 'both'
  proof: string // the name of the evidence that can be opened
}
export const steps: StepWords[] = [
  { id: 'facts', say: 'Her facts stay on her device.', proves: 'Data sovereignty', lens: 'privacy', proof: 'What left her device' },
  { id: 'rule', say: 'Every new shop starts at Never. She allows one question.', proves: 'Permission is hers', lens: 'privacy', proof: 'What her AI is told' },
  { id: 'deal', say: 'Two AIs make the deal. She approves the real price.', proves: 'An AI without the secrets', lens: 'privacy', proof: 'Search every request' },
  { id: 'proof', say: 'The proof passes on chain. The contract holds the money.', proves: 'Permission inside the proof', lens: 'privacy', proof: 'The five public numbers' },
  { id: 'cheat', say: 'Now we cheat. The contract refuses every try.', proves: 'Rules nobody can go around', lens: 'privacy', proof: "The contract's own answers" },
  { id: 'court', say: 'The wrong shirt arrives. Kleros rules, and her money comes back.', proves: 'The ruling moves the money', lens: 'kleros', proof: 'What the jurors read' },
  { id: 'club', say: 'Same engine, another shop: a club learns “20 or over”.', proves: 'Useful beyond shirts', lens: 'both', proof: 'What the club got' },
  { id: 'attack', say: 'Same questions, two AIs. One was never given the secret.', proves: 'Privacy under attack', lens: 'privacy', proof: 'The counted test' },
  { id: 'end', say: 'We never gave it the secret.', proves: 'Works from start to finish', lens: 'both', proof: '' },
]
/** The 60 second version: the rule, the proof, the attack. */
export const short: Record<string, string> = {
  rule: 'She allows one question, and nothing else.',
  proof: 'The proof passes on chain. No measurement leaves her device.',
}
export const lenses = { privacy: 'Privacy and data sovereignty', kleros: 'Kleros', both: 'Both' }

export const start = {
  title: 'See it all work in three minutes.',
  go: 'Show me', quick: 'I have 60 seconds', drive: 'I will drive',
  keys: 'Space goes on. Click anything to take over.', touch: 'Tap anything to take over.', opening: 'Opening',
}
/** When a step fails twice. The picture stays. */
export const stuck = { say: 'This step did not finish.', once: 'Trying this step again.', again: 'Try again', skip: 'Skip', wait: 'Getting the next picture ready' }
export const real = {
  title: 'Real or simulated',
  real: ['The contracts, the proof and every refusal', 'The Kleros contracts, copied from Arbitrum One'],
  claude: { live: 'Claude, live', both: 'Claude, live, unless it says recorded', none: 'Claude, unless it says recorded', taped: "Claude's answers, recorded earlier" },
  simulated: ['The network: a practice copy, on this device', 'The jurors, the ID office and the money', 'Ana, and all her facts'],
}
/** Who gave the answer that is on screen. */
export const sources = {
  device: 'On her device', contract: 'Contract, live', asking: 'Asking Claude', claude: 'Claude, live', recorded: 'Recorded conversation',
  jurors: 'Simulated jurors', office: 'Simulated ID office',
} as const
export type Source = keyof typeof sources
export const end = {
  above: 'Web2 asks your AI to keep your secret.', below: 'We never gave it the secret.',
  links: [['#/layers', 'Open the architecture'], [REPO, 'Read the code'], ['#/attack', 'See how we attacked it']] as [string, string][],
  again: 'Watch again', drive: 'Drive it yourself',
}
