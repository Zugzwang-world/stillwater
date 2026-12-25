// The state of the practice chain that runs inside the page. Underneath is a recording of Arbitrum
// One, which never changes: every account, contract and storage slot our flows read. On top is what
// this visitor has done. A read that was never recorded is a hole: it counts as zero, and is told.
import { SimpleStateManager } from '@ethereumjs/statemanager'
import { Account, Address, bytesToHex, hexToBytes, type PrefixedHexString as Hex } from '@ethereumjs/util'
import { keccak256 } from 'viem'

/** The recording, as `npm run snapshot` writes it into app/public/chain.json. */
export interface Snapshot {
  block: number
  time: number // seconds
  deployment: any // what /network.json says on the Mac, without the run
  codes: string[] // contract code, each one once
  accounts: Record<string, Recorded> // by address, without 0x
}
export interface Recorded {
  b?: string // balance
  n?: number // nonce
  c?: number // which code
  whole?: 1 // our own contract, made in the recording, so a slot that is not here is really zero
  s?: string // slots that hold something: 64 digits for the slot, 2 for the length, then the value
  z?: string // slots that were read and are empty: the first 8 digits of each
}

/** What lies under the visitor's own changes. The recorder puts a line to a real copy here. */
export interface Base {
  account(address: string): Account | undefined | Promise<Account | undefined>
  code(address: string): Uint8Array | Promise<Uint8Array>
  slot(address: string, slot: string): Uint8Array | Promise<Uint8Array>
}

const NOTHING = new Uint8Array(0)
const NO_CODE = keccak256(NOTHING, 'bytes')
export const trimmed = (bytes: Uint8Array) => { let i = 0; while (i < bytes.length && !bytes[i]) i++; return i ? bytes.slice(i) : bytes }

export class Recording implements Base {
  readonly holes = new Set<string>()
  private codes: { bytes: Uint8Array; hash: Uint8Array }[]
  private accounts = new Map<string, { account: Account; code: Uint8Array; whole: boolean; slots: Map<string, Uint8Array>; empty: Set<string> }>()

  constructor(snapshot: Snapshot) {
    this.codes = snapshot.codes.map((code) => { const bytes = hexToBytes(`0x${code}`); return { bytes, hash: keccak256(bytes, 'bytes') } })
    for (const [address, r] of Object.entries(snapshot.accounts)) {
      const code = r.c === undefined ? undefined : this.codes[r.c]
      const slots = new Map<string, Uint8Array>()
      for (let at = 0, s = r.s ?? ''; at < s.length;) {
        const end = at + 66 + 2 * parseInt(s.slice(at + 64, at + 66), 16)
        slots.set(s.slice(at, at + 64), hexToBytes(`0x${s.slice(at + 66, end)}`))
        at = end
      }
      this.accounts.set(address, {
        account: new Account(BigInt(r.n ?? 0), BigInt(r.b ?? 0), undefined, code?.hash ?? NO_CODE),
        code: code?.bytes ?? NOTHING, whole: Boolean(r.whole), slots, empty: new Set(r.z?.match(/.{8}/g)),
      })
    }
  }

  private hole(what: string) {
    if (this.holes.has(what)) return
    this.holes.add(what)
    console.warn(`The practice chain has no recording of ${what}. It counts as empty.`)
  }
  account(address: string) {
    const found = this.accounts.get(address)
    if (!found) { this.hole(`account 0x${address}`); return undefined }
    return found.account.isEmpty() ? undefined : new Account(found.account.nonce, found.account.balance, undefined, found.account.codeHash)
  }
  code(address: string) { return this.accounts.get(address)?.code ?? NOTHING }
  slot(address: string, slot: string) {
    const found = this.accounts.get(address)
    const value = found?.slots.get(slot)
    if (value) return value
    if (!found?.whole && !found?.empty.has(slot.slice(0, 8))) this.hole(`slot 0x${slot} of 0x${address}`)
    return NOTHING
  }
}

/** Everything a visitor has changed. Plain data, so that the browser can keep it over a reload. */
export interface Changes {
  accounts: Map<string, { nonce: bigint; balance: bigint; codeHash: Uint8Array } | null>
  codes: Map<string, Uint8Array>
  slots: Map<string, Uint8Array>
}

export class ChainState extends SimpleStateManager {
  private readonly base: Base
  constructor(base: Base) { super(); this.base = base }

  async getAccount(address: Address): Promise<Account | undefined> {
    const key = address.toString()
    return this.topAccountStack().has(key) ? super.getAccount(address) : this.base.account(key.slice(2))
  }
  async getCode(address: Address): Promise<Uint8Array> {
    const key = address.toString()
    return this.topCodeStack().get(key) ?? this.base.code(key.slice(2))
  }
  async getStorage(address: Address, slot: Uint8Array): Promise<Uint8Array> {
    const [key, name] = [address.toString(), bytesToHex(slot)]
    const changed = this.topStorageStack().get(`${key}_${name}`)
    // A contract that was put here after the recording has nothing underneath.
    return changed ?? (this.topCodeStack().has(key) ? NOTHING : this.base.slot(key.slice(2), name.slice(2)))
  }

  changes(): Changes {
    return {
      accounts: new Map([...this.topAccountStack()].map(([key, a]) => [key, a ? { nonce: a.nonce, balance: a.balance, codeHash: a.codeHash } : null])),
      codes: new Map(this.topCodeStack()), slots: new Map(this.topStorageStack()),
    }
  }
  /** Puts earlier changes in place of the ones here now. */
  takeBack({ accounts, codes, slots }: Changes) {
    const fill = <K, V>(live: Map<K, V>, from: Iterable<[K, V]>) => { live.clear(); for (const [k, v] of from) live.set(k, v) }
    fill(this.topAccountStack(), [...accounts].map(([key, a]) => [key as Hex, a ? new Account(a.nonce, a.balance, undefined, a.codeHash) : undefined]))
    fill(this.topCodeStack(), codes as Map<Hex, Uint8Array>)
    fill(this.topStorageStack(), slots)
    this.originalStorageCache.clear()
  }
}
