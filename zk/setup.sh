#!/usr/bin/env bash
# Compiles the circuit and makes its keys. Only needed after a change to circuits/answer.circom:
# the finished keys are in app/public/zk, and the matching checker is contracts/src/Verifier.sol.
# The first setup file is public and checked by hash. The second step uses fresh randomness from
# this computer, so whoever runs it has to be trusted. A real product would hold a public ceremony.
set -euo pipefail
cd "$(dirname "$0")/.."
command -v circom >/dev/null || export PATH="$HOME/.cargo/bin:$PATH"
B=.zk/build; OUT=app/public/zk; SJ=node_modules/.bin/snarkjs
PTAU=.zk/pot28_bls12381_0008_prepared_14.ptau
PTAU_HASH=c74e0651cacee1b36aa895a3473411382247ecd62e1c41a8ab0dc608d7e34821012be81e0fc749bc7094ffece53012c2292ffcaf0b999634e11cb347dde92b83
mkdir -p "$B" "$OUT"
[ -f "$PTAU" ] || { echo "Put pot28_bls12381_0008_prepared_14.ptau from circom.info into .zk/ (see the snarkjs README)"; exit 1; }
node -e 'const h=require("crypto").createHash("blake2b512").update(require("fs").readFileSync(process.argv[1])).digest("hex");if(h!==process.argv[2]){console.error("The setup file is not the published one");process.exit(1)}' "$PTAU" "$PTAU_HASH"

node zk/make-poseidon.ts
circom circuits/answer.circom --r1cs --wasm --sym --O2 --prime bls12381 -l node_modules -o "$B"
$SJ groth16 setup "$B/answer.r1cs" "$PTAU" "$B/first.zkey" >/dev/null
$SJ zkey contribute "$B/first.zkey" "$OUT/answer.zkey" --name=stillwater -e="$(head -c 64 /dev/urandom | xxd -p -c 128)" >/dev/null
rm "$B/first.zkey"
$SJ zkey export verificationkey "$OUT/answer.zkey" "$OUT/answer.vk.json" >/dev/null
$SJ zkey export solidityverifier "$OUT/answer.zkey" contracts/src/Verifier.sol >/dev/null
cp "$B/answer_js/answer.wasm" "$OUT/answer.wasm"
ls -la "$OUT"
