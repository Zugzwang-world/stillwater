// Runs the prover. In the browser the two files come from the app itself, so nothing private is sent.
import * as snarkjs from 'snarkjs'
import type { ProverInput } from './vault.ts'

export interface Answer {
  tag: bigint
  proof: { a: bigint[]; b: bigint[]; c: bigint[] }
  shown: bigint[] // the five public numbers: tag, list, shop, question, order
  raw: unknown // the same proof the way snarkjs writes it, for checking without a chain
}

/** The vault never says why there is no proof: which fact failed would itself be an answer. */
export class NoProof extends Error {
  constructor() { super('No proof is available.') }
}

export async function prove(input: ProverInput, files: { wasm: string; zkey: string }): Promise<Answer> {
  let result
  try {
    result = await snarkjs.groth16.fullProve(input, files.wasm, files.zkey)
  } catch (error) {
    if (/Assert Failed/i.test(String(error))) throw new NoProof()
    throw error
  }
  const text: string = await snarkjs.groth16.exportSolidityCallData(result.proof, result.publicSignals)
  const [a, b, c, shown] = (JSON.parse(`[${text}]`) as string[][]).map((list) => list.map(BigInt))
  return { tag: shown[0], proof: { a, b, c }, shown, raw: result.proof }
}
