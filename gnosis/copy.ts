// A copy of Gnosis on this computer, to rehearse on. Kleros' real contracts and its real jurors' stakes
// are there. SIMULATED: the random number's waiting time, the clock, and the votes.
import { spawn } from 'node:child_process'
import { createTestClient, createWalletClient, encodePacked, http, keccak256, parseEther, toHex, type Address } from 'viem'
import { foundry } from 'viem/chains'
import { COURT, JURORS, PRACTICE, RPC, addressOf, connect, courtAbi, keyName, roles, type Net } from './net.ts'

export async function startCopy(port: number): Promise<Net & { stop: () => void }> {
  // Made-up keys, also when the real ones are in the environment. Everybody can work them out.
  for (const role of roles) process.env[keyName(role)] = keccak256(toHex(`stillwater rehearsal, not a real key: ${role}`))
  const node = spawn('anvil', ['--fork-url', process.env.FORK_RPC ?? RPC, '--chain-id', String(PRACTICE), '--port', String(port), '--hardfork', 'prague', '--silent', '--retries', '10', '--timeout', '60000'], { stdio: 'ignore' })
  const stop = () => { node.kill('SIGINT') }
  process.on('exit', stop)
  const url = `http://127.0.0.1:${port}`
  for (let i = 0; ; i++) {
    try {
      const net = await connect(url)
      const test = createTestClient({ chain: foundry, transport: http(url), mode: 'anvil' })
      for (const role of roles) await test.setBalance({ address: addressOf(role), value: role === 'main' ? parseEther('9.9') : 0n })
      return { ...net, stop }
    } catch (error) {
      if (i > 60 || node.exitCode !== null) throw new Error(`The copy of Gnosis did not start: ${(error as Error).message}`)
      await new Promise((r) => setTimeout(r, 500))
    }
  }
}

/** Plays the jurors and moves the clock, one step at a time. `votes` has one answer for each seat. */
export function jurors(net: Net, votes: number[]) {
  const transport = http(net.url, { timeout: 60_000 })
  const test = createTestClient({ chain: foundry, transport, mode: 'anvil' })
  const wallet = createWalletClient({ chain: foundry, transport })
  const later = async (seconds: number) => { await test.increaseTime({ seconds }); await test.mine({ blocks: 1 }) }
  const as = async (who: Address, functionName: string, args: unknown[]) => {
    await test.impersonateAccount({ address: who }); await test.setBalance({ address: who, value: parseEther('1') })
    const hash = await wallet.writeContract({ account: who, address: COURT, abi: courtAbi, functionName, args, gas: 3_000_000n } as any)
    if ((await net.pub.waitForTransactionReceipt({ hash })).status !== 'success') throw new Error(`${functionName} failed on the copy`)
    await test.stopImpersonatingAccount({ address: who })
  }
  /** True when there was something for the jurors or the clock to do. */
  return async (id: bigint): Promise<boolean> => {
    const [, , , period, , drawn, commits] = await net.court('disputes', [id])
    if (period === 0 && drawn < JURORS) {
      const phase = await net.court('phase')
      if (phase === 2) return false
      if (phase === 0) await later(3600); else await test.mine({ blocks: 20 })
      return true
    }
    if (period === 0) { await later(1800); return true }
    const seats = await Promise.all(votes.map((_, i) => net.court('getVote', [id, 0n, BigInt(i)])))
    if (period === 1 && commits < JURORS) { for (const [i, [who]] of seats.entries()) await as(who, 'castCommit', [id, [BigInt(i)], keccak256(encodePacked(['uint256', 'uint256'], [BigInt(votes[i]), 7n]))]); return true }
    if (period === 2 && !seats[0][3]) { for (const [i, [who]] of seats.entries()) await as(who, 'castVote', [id, [BigInt(i)], BigInt(votes[i]), 7n]); return true }
    if (period === 3) { await later(3600); return true }
    return false
  }
}
