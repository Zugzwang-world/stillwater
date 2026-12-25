// The one way to drive the shop from code. The screens call these same functions, so whoever drives
// (a visitor's tap, or the judges' mode) gets the same result. Every action returns when the screen
// shows its result, animation included. Nothing here throws: look at `error` afterwards.
//
//   await enter('shirt'); await startFresh(); await fillAna(); await seal()
//   await setRules('check and deliver'); await saveRules()
//   await buy(); await approve(); await pack('mismatch'); await openCase(); await juror('no'); await accept()
//
// To point at something on screen: document.querySelector('[data-guide="approve"]'), names in `Guide`.
export {
  drive, useFlow, enter, goTo, startFresh, again, canOpen,
  fillAna, seal, sayRules, setRules, chooseSize, saveRules,
  buy, say, approve, decline,
  openSheet, closeSheet, tryOldProof,
  pack, arrived, refund, waitThreeDays,
  openCase, juror, accept, waitForFinalRuling,
  STEPS, retry,
} from './flow.ts'
export type { Flow, StepId, Place, Preset, Packing, JurorAnswer, Sheet, Phase, Busy, OrderView } from './flow.ts'

/** Values of `data-guide` on the elements worth pointing at. */
export type Guide =
  | 'rail' // the steps along the top
  | 'fish' | 'use-ana' | 'seal' // 1 facts
  | 'say-rules' | 'sizes' | 'depths' | 'learns' | 'save-rules' // 2 rules
  | 'buy' | 'talk' | 'approval' | 'approve' // 3 buy
  | 'contract' | 'proof-time' | 'received' | 'told' | 'old-proof' | 'next' // 4 proof
  | 'pack' | 'pack-right' | 'pack-wrong' | 'pack-mismatch' | 'arrived' | 'refund' | 'silence' // 5 parcel
  | 'statement' | 'open-case' | 'case-text' | 'jurors' | 'juror-yes' | 'juror-no' | 'juror-refuse' | 'accept' | 'final' // 6 court
  | 'end' | 'again' | 'to-club' | 'to-attack' // 7 end
