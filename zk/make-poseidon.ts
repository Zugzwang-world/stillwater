// Writes the Poseidon constants for the three places that hash: the circuit, the app and the contract.
// All three come from one source, circomlibjs' parameters for the BLS12-381 scalar field.
import { writeFileSync } from 'node:fs'

const library = new URL('../node_modules/circomlibjs/src/poseidon_constants_bls12381.js', import.meta.url)
const { C, M } = (await import(library.href)).default as { C: string[][]; M: string[][][] }
const partialRounds: Record<number, number> = { 3: 57, 4: 56, 5: 60 } // by state size: inputs plus one
const sizes = [3, 4, 5]
const note = 'Made by zk/make-poseidon.ts from circomlibjs 0.2.0. Do not edit.'
const root = new URL('..', import.meta.url)
const big = (x: string) => BigInt(x)

for (const t of sizes) if (C[t - 2].length !== t * (8 + partialRounds[t])) throw new Error(`Unexpected constants for ${t}`)

let circom = `pragma circom 2.2.0;\n// ${note}\n`
circom += `function POSEIDON_PARTIAL_ROUNDS(t) {\n${sizes.map((t) => `    if (t == ${t}) return ${partialRounds[t]};`).join('\n')}\n    return 0;\n}\n`
for (const t of sizes) {
  circom += `function POSEIDON_C${t}() {\n    return [${C[t - 2].map(big).join(',')}];\n}\n`
  circom += `function POSEIDON_M${t}() {\n    return [${M[t - 2].map((row) => `[${row.map(big).join(',')}]`).join(',')}];\n}\n`
}
writeFileSync(new URL('circuits/poseidon_constants.circom', root), circom)

const json = Object.fromEntries(sizes.map((t) => [t, {
  partial: partialRounds[t], C: C[t - 2].map((x) => '0x' + big(x).toString(16)), M: M[t - 2].map((r) => r.map((x) => '0x' + big(x).toString(16))),
}]))
writeFileSync(new URL('zk/poseidon-constants.json', root), JSON.stringify({ note, sizes: json }) + '\n')

const word = (x: string) => big(x).toString(16).padStart(64, '0')
const m = M[1].map((r) => r.map((x) => '0x' + word(x)))
writeFileSync(new URL('contracts/src/Poseidon.sol', root), `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Poseidon hash of two numbers on the BLS12-381 scalar field, the same hash the circuit uses.
/// ${note}
library Poseidon {
    uint256 internal constant P = 0x73eda753299d7d483339d80809a1d80553bda402fffe5bfeffffffff00000001;
    bytes private constant C =
        hex"${C[1].map(word).join('')}";

    function hash(uint256 left, uint256 right) external pure returns (uint256 a) {
        bytes memory c = C;
        assembly ("memory-safe") {
            function pow5(x) -> y {
                y := mulmod(x, x, P)
                y := mulmod(mulmod(y, y, P), x, P)
            }
            let b := left
            let d := right
            let at := add(c, 32)
            for { let r := 0 } lt(r, 65) { r := add(r, 1) } {
                a := pow5(addmod(a, mload(at), P))
                b := addmod(b, mload(add(at, 32)), P)
                d := addmod(d, mload(add(at, 64)), P)
                at := add(at, 96)
                // 4 full rounds, 57 partial rounds, 4 full rounds
                if or(lt(r, 4), gt(r, 60)) {
                    b := pow5(b)
                    d := pow5(d)
                }
                let x := addmod(addmod(mulmod(a, ${m[0][0]}, P), mulmod(b, ${m[0][1]}, P), P), mulmod(d, ${m[0][2]}, P), P)
                let y := addmod(addmod(mulmod(a, ${m[1][0]}, P), mulmod(b, ${m[1][1]}, P), P), mulmod(d, ${m[1][2]}, P), P)
                d := addmod(addmod(mulmod(a, ${m[2][0]}, P), mulmod(b, ${m[2][1]}, P), P), mulmod(d, ${m[2][2]}, P), P)
                a := x
                b := y
            }
        }
    }
}
`)
console.log('Poseidon constants written for the circuit, the app and the contract')
