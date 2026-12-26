// Every word a judge reads in the guided mode, in the order they meet it.
export const REPO = 'https://github.com/Zugzwang-world/stillwater'

export interface StepWords {
  id: string
  say: string // one line, 12 words at most
  lens: 'privacy' | 'kleros' | 'both'
  proof: string // the name of the evidence that can be opened
}
export const steps: StepWords[] = [
  { id: 'ask', say: 'Ana is new in Chiang Mai. She asks her AI for clothes.', lens: 'privacy', proof: '' },
  { id: 'facts', say: 'Her facts stay on her device.', lens: 'privacy', proof: 'What left her device' },
  { id: 'rule', say: 'Every new shop starts at Never. She allows one question.', lens: 'privacy', proof: 'What her AI is told' },
  { id: 'deal', say: 'Two AIs make the deal. She approves the real price.', lens: 'privacy', proof: 'Search every request' },
  { id: 'proof', say: 'The practice contract checks the proof and holds the money.', lens: 'privacy', proof: 'The five public numbers' },
  { id: 'cheat', say: 'Now we cheat. The contract refuses both tries.', lens: 'privacy', proof: 'The two refusals' },
  { id: 'court', say: 'The wrong shirt arrives. Kleros rules, and her money comes back.', lens: 'kleros', proof: 'What the jurors read' },
  { id: 'ran', say: 'That was practice. This order is real, with AI jurors at Kleros.', lens: 'kleros', proof: '' },
  { id: 'club', say: 'Someone vouched for her birthday. The club learns only: 20 or over.', lens: 'both', proof: 'What the club got' },
  { id: 'hood', say: 'The same steps under the hood: circuit, proof, contract, court.', lens: 'both', proof: 'The code that runs' },
  { id: 'attack', say: 'Same AI, same questions. Only one was given the secret.', lens: 'privacy', proof: 'The counted test' },
  { id: 'end', say: 'We never gave it the secret.', lens: 'both', proof: '' },
]
/** The presenter's path. It waits after every step, so the lines can be short: somebody is speaking. */
export const talk: StepWords[] = [
  { id: 'ask', say: 'Ana wants a red shirt for Christmas.', lens: 'privacy', proof: '' },
  { id: 'deal', say: 'One question allowed: does M fit? Two AIs make the deal.', lens: 'privacy', proof: 'Search every request' },
  { id: 'proof', say: 'A proof goes out, not her numbers.', lens: 'privacy', proof: 'The five public numbers' },
  { id: 'court', say: 'The wrong shirt arrives. Kleros rules.', lens: 'kleros', proof: 'What the jurors read' },
  { id: 'ran', say: 'That was practice. This one is real.', lens: 'kleros', proof: '' },
  { id: 'hood', say: 'The same order, under the hood.', lens: 'both', proof: 'The code that runs' },
  { id: 'attack', say: 'Now somebody attacks.', lens: 'privacy', proof: 'The counted test' },
  { id: 'end', say: 'We never gave it the secret.', lens: 'both', proof: '' },
]
/** The short version, about a minute: the rule, the proof, the court. The counted test is a line on the last screen. */
export const short: Record<string, string> = {
  rule: 'She allows one question, and nothing else.',
  proof: 'A proof goes out, not her numbers. The practice contract checks it.',
}
export const lenses = { privacy: 'Privacy and data sovereignty', kleros: 'Kleros', both: 'Privacy, data sovereignty, Kleros' }

export const start = {
  title: 'See it all work in three minutes.',
  go: 'Show me', hear: 'With a voice, five minutes', quick: 'I have a minute', film: 'Watch the film',
  present: 'Present it, step by step (P)',
  proto: 'A working prototype, on a practice chain.', use: 'Use it yourself',
  example: 'Play her talk', // the presenter may also press the microphone and talk
  keys: 'Space goes on. Click anything to take over.', touch: 'Tap anything to take over.', opening: 'Opening',
}
/** When a step fails twice. The picture stays. */
export const stuck = { say: 'This step did not finish.', once: 'Trying this step again.', again: 'Try again', skip: 'Skip', wait: 'Getting the next picture ready' }
export const real = {
  title: 'Real or simulated',
  real: ['The contracts, the proof and every refusal', 'The Kleros contracts, copied from Arbitrum One', 'On the page "The real run": the chain, the money, the court and its AI jurors'],
  claude: { live: 'Claude, live', both: 'Claude, live, unless it says recorded', none: 'Claude, unless it says recorded', taped: "Claude's answers, recorded earlier" },
  simulated: ['Everywhere else, the network: a practice copy, on this device', 'The jurors, the ID office and the money', 'Ana, and all her facts'],
}
/** Who gave the answer that is on screen. */
export const sources = {
  device: 'On her device', contract: 'Practice contract', asking: 'Asking Claude', claude: 'Claude, live', recorded: 'Recorded conversation', example: 'Example talk, written for this',
  code: 'Our code', jurors: 'Simulated jurors', office: 'Simulated ID office', gnosis: 'Read from Gnosis Chain',
} as const
export type Source = keyof typeof sources
export const end = {
  above: 'Ordinary agents are asked to keep your secret.', below: 'We never gave ours the secret.',
  links: [['#/real', 'See the real run'], ['#/layers', 'Open the architecture'], [REPO, 'Read the code'], ['#/attack', 'See how we attacked it']] as [string, string][],
  again: 'Watch again', drive: 'Drive it yourself',
}
