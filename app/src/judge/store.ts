// What the judge page shows right now. The choreography writes it, React reads it.
import { useSyncExternalStore } from 'react'
import { steps, type Source } from './words.ts'
import type { Evidence } from './evidence.ts'

export interface State {
  phase: 'start' | 'play' | 'paused' | 'stuck' | 'end'
  busy: boolean // the next picture is being made, and the last one is still on show
  again: boolean // the step is tried once more
  front: number // which of the two frames is on show
  quick: boolean // the 60 second version
  at: number // which step
  source?: Source
  said?: { who: 'agent' | 'shop'; text: string } // on a phone: what one AI has just told the other
  say?: string // the step's line, once its result has another one
  live: boolean // an answer came from Claude, now
  taped: boolean // an answer came from a recording
  evidence?: Evidence
  open?: 'evidence' | 'real'
  took: boolean // the judge pressed something on the real screen
  passed: string[] // steps that reached their result
}
const first: State = { phase: 'start', busy: false, again: false, live: false, taped: false, front: 0, quick: false, at: 0, took: false, passed: [] }
let state = first
const listeners = new Set<() => void>()
export const get = () => state
export const set = (change: Partial<State>) => { state = { ...state, ...change }; listeners.forEach((l) => l()) }
export const fresh = (change: Partial<State>) => { state = { ...first, live: state.live, taped: state.taped, ...change }; listeners.forEach((l) => l()) }
export const useTour = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, get)
export const quickSteps = ['rule', 'proof', 'attack']
export const route = (quick: boolean) => (quick ? steps.filter((s) => quickSteps.includes(s.id) || s.id === 'end') : steps)
