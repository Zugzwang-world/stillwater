// The one way to drive the shop from code. The screens call these same functions, so whoever drives
// (a visitor's tap, or the judges' mode) gets the same result. Every action returns when the screen
// shows its result, animation included. Nothing here throws: look at `error` afterwards.
//
//   await enter('shirt'); await startFresh(); await fillAna(); await seal()
//   await setRules('check and deliver'); await saveRules()
//   await buy(); await approve(); await pack('mismatch'); await openCase(); await juror('no'); await accept()
//
// `drive.state()`, `drive.subscribe(fn)` and `drive.reset()` work without React. The state holds the step,
// what is busy, the conversation (`lines`, `sent`), the last proof (`asked.answer.shown`), the order as the
// contract has it, and what the contract said to each `cheat()`.
//
// The address opens a step from outside too, once it is reached: #/shop/facts, #/shop/rules, #/shop/buy,
// #/shop/proof, #/shop/parcel, #/shop/court, #/shop/end, and the same after #/shop/club.
//
// To point at something on screen: document.querySelector('[data-guide="approve"]'), names in `Guide`.
export {
  drive, useFlow, enter, goTo, startFresh, again, canOpen,
  skipTalk, sizeOnly, fillAna, seal, sayRules, setRules, chooseSize, saveRules,
  buy, say, approve, decline,
  openSheet, closeSheet, cheat, tryOldProof,
  pack, arrived, refund, waitThreeDays,
  openCase, juror, accept, waitForFinalRuling,
  STEPS, retry,
} from './flow.ts'
export type { Flow, StepId, Place, Preset, Packing, JurorAnswer, Sheet, Phase, Busy, OrderView, Cheat, Attempt } from './flow.ts'

/** Values of `data-guide` on the elements worth pointing at. */
export type Guide =
  | 'rail' // the steps along the top
  | 'to-vault' | 'mic' | 'hear-ana' | 'say-number' | 'say-text' | 'vault-drop' | 'options' | `option-${string}` | 'size-only' // 0 the talk
  | 'phone-ana' | 'phone-shop' | 'feed' | 'story' | 'notice' | 'open-order' // the two phones and what stands between them
  | 'fish' | 'use-ana' | 'seal' // 1 facts
  | 'say-rules' | 'sizes' | 'depths' | 'learns' | 'save-rules' // 2 rules
  | `size-${string}` | `rule-${string}-${'never' | 'prove' | 'share'}` // size-M, rule-chest-prove, rule-birthday-never
  | 'buy' | 'talk' | 'approval' | 'price' | 'question' | 'approve' | 'decline' // 3 buy
  | 'contract' | 'proof-time' | 'received' | 'told' | 'cheats' | 'old-proof' | 'cheat-shop' | 'cheat-size' | 'cheat-answer' | 'next' // 4 proof
  | 'pack' | 'pack-right' | 'pack-wrong' | 'pack-mismatch' | 'to-court' | 'arrived' | 'refund' | 'silence' // 5 parcel
  | 'statement' | 'open-case' | 'case-text' | 'jurors' | 'juror-yes' | 'juror-no' | 'juror-refuse' | 'accept' | 'final' // 6 court
  | 'end' | 'again' | 'to-club' | 'to-attack' // 7 end
