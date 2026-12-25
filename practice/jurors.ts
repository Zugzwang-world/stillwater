// SIMULATED JURORS. On the practice copy no juror is watching, so this file plays their part inside
// the real Kleros contracts: it delivers a random number, lets Kleros draw real staked jurors, and
// votes in their name. Only the votes and the random number are made up. The case, the draw, the
// count, the ruling and the payment run through the same contracts as on Arbitrum One.
import { keccak256, parseAbi, parseEther, toHex, type Address } from 'viem'
import { passTime, type Chain } from './clients.ts'

export const coreAbi = parseAbi([
  'function sortitionModule() view returns (address)',
  'function disputeKits(uint256) view returns (address)',
  'function disputes(uint256) view returns (uint96 courtId, address arbitrated, uint8 period, bool ruled, uint256 lastPeriodChange)',
  'function getTimesPerPeriod(uint96) view returns (uint256[4])',
  'function getNumberOfVotes(uint256) view returns (uint256)',
  'function draw(uint256, uint256) returns (uint256)',
  'function passPeriod(uint256)',
  'function currentRuling(uint256) view returns (uint256 ruling, bool tied, bool overridden)',
])
export const sortitionAbi = parseAbi([
  'function phase() view returns (uint8)',
  'function rng() view returns (address)',
  'function minStakingTime() view returns (uint256)',
  'function maxDrawingTime() view returns (uint256)',
  'function passPhase()',
])
export const rngAbi = parseAbi([
  'function s_vrfCoordinator() view returns (address)',
  'function lastRequestId() view returns (uint256)',
  'function rawFulfillRandomWords(uint256, uint256[])',
])
export const kitAbi = parseAbi([
  'function getVoteInfo(uint256, uint256, uint256) view returns (address account, bytes32 commit, uint256 choice, bool voted)',
  'function hashVote(uint256, uint256, string) view returns (bytes32)',
  'function castCommit(uint256, uint256[], bytes32)',
  'function castVote(uint256, uint256[], uint256, uint256, string)',
])

/** Chainlink's part. The same number for the same case every time, so practice stays quick, and so
 *  that the recording for the web page holds every juror who can be drawn. The 7 is chosen: with it the
 *  first dozen cases get three different people. Kleros can also draw one person for two of the votes. */
const numberFor = (caseId: bigint) => BigInt(keccak256(toHex(`practice draw 7, case ${caseId}`)))

export async function court(chain: Chain, core: Address, random = numberFor) {
  const { pub, wallet, test } = chain
  const read = (address: Address, abi: any, functionName: string, args: any[] = []): Promise<any> =>
    pub.readContract({ address, abi, functionName, args } as any)
  const sortition: Address = await read(core, coreAbi, 'sortitionModule')
  const kit: Address = await read(core, coreAbi, 'disputeKits', [1n])

  // Sends a transaction in somebody else's name, which only a practice chain allows.
  async function as(who: Address, address: Address, abi: any, functionName: string, args: any[] = []) {
    await test.impersonateAccount({ address: who })
    await test.setBalance({ address: who, value: parseEther('1') })
    const hash = await wallet.writeContract({ account: who, address, abi, functionName, args, gas: 12_000_000n } as any)
    const receipt = await pub.waitForTransactionReceipt({ hash })
    await test.stopImpersonatingAccount({ address: who })
    if (receipt.status !== 'success') throw new Error(`${functionName} failed on the practice chain`)
    return receipt
  }
  const anyone: Address = '0x00000000000000000000000000000000000a11ce'

  async function drawJurors(caseId: bigint) {
    const votes: bigint = await read(core, coreAbi, 'getNumberOfVotes', [caseId])
    let phase: number = await read(sortition, sortitionAbi, 'phase')
    if (phase === 2) { // a draw for somebody else's case was running when we copied the chain
      await passTime(chain, Number(await read(sortition, sortitionAbi, 'maxDrawingTime')) + 1)
      await as(anyone, sortition, sortitionAbi, 'passPhase'); phase = 0
    }
    if (phase === 0) {
      await passTime(chain, Number(await read(sortition, sortitionAbi, 'minStakingTime')) + 1)
      await as(anyone, sortition, sortitionAbi, 'passPhase')
    }
    // Chainlink delivers this number on the real network.
    const rng: Address = await read(sortition, sortitionAbi, 'rng')
    const coordinator: Address = await read(rng, rngAbi, 's_vrfCoordinator')
    const request: bigint = await read(rng, rngAbi, 'lastRequestId')
    await as(coordinator, rng, rngAbi, 'rawFulfillRandomWords', [request, [random(caseId)]])
    await as(anyone, sortition, sortitionAbi, 'passPhase')

    // A try can land on somebody whose stake is taken by other cases, so Kleros is asked until every seat is filled.
    const seats = Array.from({ length: Number(votes) }, (_, v) => v)
    for (let tries = 0; tries < 6; tries++) {
      await as(anyone, core, coreAbi, 'draw', [caseId, votes * 4n])
      const jurors: (Address | null)[] = await Promise.all(seats.map((v) => read(kit, kitAbi, 'getVoteInfo', [caseId, 0n, BigInt(v)]).then((info) => info[0], () => null)))
      if (jurors.every((j) => j)) return jurors as Address[]
    }
    throw new Error(`Kleros could not draw ${votes} jurors for case ${caseId}`)
  }

  /** Every drawn juror votes for the same answer. Ends with the ruling known and open to appeal. */
  async function vote(caseId: bigint, answer: bigint, reason: string) {
    const jurors = await drawJurors(caseId)
    const times: readonly bigint[] = await read(core, coreAbi, 'getTimesPerPeriod', [(await read(core, coreAbi, 'disputes', [caseId]))[0]])
    await passTime(chain, Number(times[0]) + 1)
    await as(anyone, core, coreAbi, 'passPeriod', [caseId]) // evidence closes, sealed votes open

    const hash = await read(kit, kitAbi, 'hashVote', [answer, 7n, reason])
    const ballots = [...new Set(jurors)].map((j) => [j, jurors.flatMap((k, i) => (k === j ? [BigInt(i)] : []))] as const)
    for (const [juror, ids] of ballots) await as(juror, kit, kitAbi, 'castCommit', [caseId, ids, hash])
    await as(anyone, core, coreAbi, 'passPeriod', [caseId]) // all sealed, now they are opened
    for (const [juror, ids] of ballots) await as(juror, kit, kitAbi, 'castVote', [caseId, ids, answer, 7n, reason])
    const cast = await Promise.all(jurors.map((_, v) => read(kit, kitAbi, 'getVoteInfo', [caseId, 0n, BigInt(v)])))
    if (!cast.every(([, , choice, voted]) => voted && choice === answer)) throw new Error(`Not every vote in case ${caseId} was cast`)
    await as(anyone, core, coreAbi, 'passPeriod', [caseId]) // the ruling is known, appeals are open
    return { jurors, appealSeconds: Number(times[3]) }
  }

  return { vote }
}
