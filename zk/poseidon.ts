// Poseidon on the BLS12-381 scalar field, for the vault. Same constants as the circuit and the contract.
import constants from './poseidon-constants.json' with { type: 'json' }

export const FIELD = 0x73eda753299d7d483339d80809a1d80553bda402fffe5bfeffffffff00000001n
const tables = Object.fromEntries(Object.entries(constants.sizes).map(([t, s]) =>
  [t, { partial: s.partial, C: s.C.map(BigInt), M: s.M.map((r) => r.map(BigInt)) }]))
const pow5 = (x: bigint) => { const s = (x * x) % FIELD; return (((s * s) % FIELD) * x) % FIELD }

export function poseidon(inputs: bigint[]): bigint {
  const t = inputs.length + 1
  const { partial, C, M } = tables[t]
  let state = [0n, ...inputs]
  for (let r = 0; r < 8 + partial; r++) {
    state = state.map((x, i) => (x + C[r * t + i]) % FIELD)
    const full = r < 4 || r >= 4 + partial
    state = state.map((x, i) => (full || i === 0 ? pow5(x) : x))
    state = M.map((row) => row.reduce((sum, m, j) => sum + m * state[j], 0n) % FIELD)
  }
  return state[0]
}
