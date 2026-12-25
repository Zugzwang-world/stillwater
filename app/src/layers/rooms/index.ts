import type { LayerId } from '../data.ts'
import type { Room } from '../Layers.tsx'
import { Shop } from './Shop.tsx'
import { Agent } from './Agent.tsx'
import { Rules } from './Rules.tsx'
import { Vault } from './Vault.tsx'
import { Proof } from './Proof.tsx'
import { Contract } from './Contract.tsx'
import { Kleros } from './Kleros.tsx'

export const rooms: Record<LayerId, Room> = { shop: Shop, agent: Agent, rules: Rules, vault: Vault, proof: Proof, contract: Contract, kleros: Kleros }
