declare module 'snarkjs' {
  export const groth16: {
    fullProve(input: unknown, wasm: string, zkey: string, logger?: unknown): Promise<{ proof: any; publicSignals: string[] }>
    verify(key: unknown, publicSignals: string[], proof: unknown): Promise<boolean>
    exportSolidityCallData(proof: unknown, publicSignals: string[]): Promise<string>
  }
}
