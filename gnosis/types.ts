// The shape of a real run on Gnosis, as the local control page and the website both read it.
// Every number is a string or a plain number, so it goes through JSON unchanged. Times are seconds.

export type Who = 'main' | 'customer' | 'garment' | 'deployer' | 'juror' | 'kleros'

/** One transaction, in the order things happened. */
export interface Happened {
  step: string // the contract's function, or "deploy GnosisDeal"
  words: string // "The customer pays 1.00 xDAI, with a proof that the size fits"
  who: Who
  from: string
  to: string | null
  hash: string
  block: number
  time: number
  gas: number
  run: number | null // null: it belongs to all runs, like putting the contracts up
}

export interface Photo { path: string; name: string; shows: string; side: 'customer' | 'garment'; image?: string } // path: /ipfs/... image: a copy on our site

export interface Vote { juror: string; sealed: boolean; choice: number | null } // null until the juror opens it

export interface Case {
  id: number // the case number at Kleros
  court: { id: number; name: string }
  jurors: number // seats. One person can be drawn for more than one
  fee: string // "2.25"
  openedAt: number
  period: 0 | 1 | 2 | 3 | 4 // evidence, sealed votes, opening, appeal, final
  drawn: number
  periods: { period: number; from: number; until: number | null; ended: boolean }[] // until: planned while it runs, real once ended
  votes: Vote[]
  ruling: 0 | 1 | 2 | null // 0 nobody, 1 the shop kept its promise, 2 it did not. null: no ruling yet
  final: boolean // Kleros has carried its ruling to our contract
  link: string // the case on Kleros' own page
}

export interface Run {
  n: number // 1, 2, 3
  order: number | null // the order's number in the contract
  title: string // "Linen shirt, size M"
  sample: boolean // true: an open test with sample data, there is no real shirt. false: the shirt, its label and its measurements are real
  price: string // "0.50"
  deposit: string | null // "2.25", what the shop locked when it packed. null before that
  state: 'offer' | 'paid' | 'packed' | 'court' | 'settled' | 'new'
  proven: { fact: string; low: number; high: number }[] // cm, what the vault answered yes to
  promise: string
  question: string
  claim: string
  caseFile: string | null // /ipfs/...
  photos: Photo[]
  case: Case | null
  ended: { toBuyer: string; toShop: string; reason: string; time: number } | null
}

/** What app/public/gnosis.json holds, and what GET /history of the control page answers. */
export interface History {
  network: 'gnosis' | 'practice' // practice: a rehearsal on a copy. Always say so on screen
  chainId: number
  readAt: number // when this was read from the chain
  explorer: string // https://gnosisscan.io
  contracts: { deal: string; list: string; verifier: string; court: string } | null
  wallets: { customer: string; garment: string; deployer: string }
  runs: Run[]
  happened: Happened[]
}

// ---------------------------------------------------------------- only the control page

/** One thing a person can start. Nothing happens on the chain without a click on one of these. */
export interface Step {
  key: string // what POST /do takes
  title: string // "Pay for the shirt"
  who: Who // whose phone it belongs on
  state: 'done' | 'next' | 'later' | 'running'
  why?: string // why it cannot be done yet, in words
  plan: string[] // what exactly will happen, one line each. Shown before the click counts
  cost: string // "1.00 xDAI, held by the contract, and less than 0.01 for the network"
}

/** GET /control */
export interface Control {
  practice: boolean
  now: number // the chain's own time. On a copy it runs ahead of the clock on the wall
  run: number // the run the steps are for
  steps: Step[]
  holds: { who: Who; address: string; xdai: string }[]
  following: boolean // the case is pushed along and settled without further clicks
  message: string | null // the last thing that happened or went wrong
  wrong: boolean // the message says that something did not work
}
// POST /do   { "step": key, "run": n }      starts a step, answers at once with { ok } or { error }
// POST /run  { "run": n }                   shows another run
