// The other half of every beat: the one part of the system that does it, enlarged. 700 by 430.
import type { ReactNode } from 'react'
import { Ballot, Coin } from '../layers/art.tsx'
import { asks, vaultWith } from '../layers/ana.ts'
import { numbers, price } from '../layers/data.ts'
import { Weave } from '../layers/seal.tsx'
import { factsSeal } from '../../../zk/vault.ts'
import type { MarkName } from '../look/marks.tsx'
import type { Runs } from './order.ts'
import type { BoxId, EdgeId } from './map.ts'
import { d, Fly, lines, Lock, size, Switch, Token } from './scenes.tsx'

export type { Runs } from './order.ts'
/** The bytes of a proof as the contract gets it: eight coordinates of two words. */
export const PROOF_BYTES = (2 + 4 + 2) * 2 * 32
export const hexOf = (v: string | bigint, n = 6) => { const h = BigInt(v).toString(16).padStart(64, '0'); return `0x${h.slice(0, n)}…${h.slice(-n)}` }
const T = ({ x, y, s = 24, mono, soft, end, mid, children }: { x: number; y: number; s?: number; mono?: boolean; soft?: boolean; end?: boolean; mid?: boolean; children: ReactNode }) =>
  <text x={x} y={y} textAnchor={end ? 'end' : mid ? 'middle' : undefined} className={mono ? 'hw-m' : 'hw-l'} style={{ fontSize: s, fill: soft ? 'var(--on-water-soft)' : 'var(--on-water)' }}>{children}</text>
const Tick = ({ x, y, at }: { x: number; y: number; at: number }) => <g transform={`translate(${x} ${y})`}><circle r="17" fill="none" stroke="var(--on-water-soft)" strokeWidth="3" /><g className="pop" style={d(at)}><circle r="18" fill="var(--proof)" /><path d="M-8 0 L-2 7 L9 -7" fill="none" stroke="var(--ink)" strokeWidth="5" /></g></g>

const own = factsSeal(vaultWith())
const Vault = ({ runs }: { runs: Runs }) => { const seal = BigInt(runs.seal?.values.factsSeal ?? own); return <g className="hw-s" data-on>
  {lines.map((l, i) => { const y = 132 + i * 58, at = 3.5 + i * 0.3, chip = <><rect x="-39" y="-19" width="78" height="38" rx="3" fill="var(--fact)" /><text y="8" textAnchor="middle" className="hw-l" style={{ fontSize: 23, fill: 'var(--ink)' }}>{l.value.replace(' cm', '')}</text></>
    return <g key={l.name}><T x={40} y={y + 8} s={25}>{l.name}</T><rect x="173" y={y - 18} width="76" height="36" rx="3" fill="none" stroke="var(--on-water-soft)" strokeWidth="2" strokeDasharray="5 6" opacity=".5" />
      <g transform={`translate(212 ${y})`}><g className="out" style={d(at)}>{chip}</g></g><Fly path={`M212 ${y} C270 ${y} 300 236 344 236`} at={at} take={0.9}>{chip}</Fly></g> })}
  <g transform="translate(344 216)"><g className="pop" style={d(2.9)}><Lock s={2.4} hole="var(--deep)" /></g></g><g className="in" style={d(5.1)}><T x={344} y={318} s={22} mid>numbers stay</T></g>
  <path className="draw" style={d(5.1)} pathLength={100} d="M406 236 H446 M433 223 L447 236 L433 249" fill="none" stroke="var(--on-water-soft)" strokeWidth="5" /><g transform="translate(560 216)"><g className="pop" style={d(5.5)}><Weave value={seal} r={98} /></g></g>
  <g className="in" style={d(6)}><T x={560} y={352} s={24} mono mid>{hexOf(seal)}</T><T x={560} y={386} s={22} mid>this code is public</T></g>
</g> }
const Rules = () => <g className="hw-s" data-on>
  <rect x="28" y="98" width="644" height="48" rx="4" fill="var(--paper)" /><text x="44" y="131" className="hw-l" style={{ fontSize: 26, fill: 'var(--ink)' }}>{`Does ${size} fit?`}</text><g transform="translate(630 122)"><Switch at={3.1} /></g>
  <path className="draw" style={d(3.5)} pathLength={100} d={`M46 146 V${148 + lines.length * 42}`} fill="none" stroke="var(--fact)" strokeWidth="6" />
  {[...lines.map((l) => [l.name, true] as const), ['Birthday', false] as const, ['Address', false] as const].map(([name, on], i) => <g key={name} transform={`translate(40 ${176 + i * 42})`}>
    <T x={on ? 28 : 0} y={8} s={24}>{name}</T>{['never', 'prove', 'share'].map((s, j) => <g key={s} transform={`translate(${290 + j * 116} 0)`}><rect x="-4" y="-18" width="112" height="36" fill="none" stroke="rgb(169 180 234 / .3)" />
      {!on && j === 0 && <rect x="-4" y="-18" width="112" height="36" fill="var(--water-2)" />}<text x="52" y="7" textAnchor="middle" className="hw-m" style={{ fontSize: 20, fill: 'var(--on-water-soft)' }}>{s}</text>
      {on && j === 1 && <g className="in" style={d(3.8 + i * 0.3)}><rect x="-4" y="-18" width="112" height="36" fill="var(--paper)" /><text x="52" y="7" textAnchor="middle" className="hw-m" style={{ fontSize: 20, fill: 'var(--ink)' }}>{s}</text></g>}</g>)}</g>)}
</g>
const Bars = ({ hidden, from }: { hidden?: boolean; from: number }) => <>{lines.map((l, i) => <g key={l.name} transform={`translate(40 ${132 + i * 72})`}>
  <T x={0} y={8} s={25}>{l.name}</T><g className="in" style={d(from + i * 0.3)}><path d="M190 0 H430" stroke="var(--on-water-soft)" strokeWidth="14" /><path d="M190 -15 V15 M430 -15 V15" stroke="var(--on-water)" strokeWidth="4" /><T x={190} y={38} s={18} mono soft mid>{l.low}</T><T x={430} y={38} s={18} mono soft mid>{l.high}</T></g>
  {hidden && <><g className="in" style={d(from + 0.5 + i * 0.5)}><rect x="200" y="-13" width="220" height="26" fill="var(--fact)" /><text x="310" y="7" textAnchor="middle" className="hw-m" style={{ fontSize: 18, fill: 'var(--ink)' }}>stays with her</text></g><Tick x={478} y={0} at={from + 1.1 + i * 0.5} /></>}</g>)}</>
const Terms = ({ runs }: { runs: Runs }) => <>
  <g transform="translate(596 182)"><g className="pop" style={d(2.7)}><path d="M-66 -72 H66 V72 H-66 Z" fill="var(--paper)" /><text y="-40" textAnchor="middle" className="hw-l" style={{ fontSize: 21, fill: 'var(--ink)' }}>Size chart</text><text y="28" textAnchor="middle" className="hw-l" style={{ fontSize: 62, fontWeight: 700, fill: 'var(--ink)' }}>{size}</text><text y="58" textAnchor="middle" className="hw-m" style={{ fontSize: 18, fill: 'var(--ink)' }}>{runs.offer ? `offer ${runs.offer.values.termsId}` : 'offer'}</text></g></g>
  <Bars from={3.2} />
  <g transform="translate(596 312)"><g className="in" style={d(4.4)}><rect x="-66" y="-22" width="132" height="44" rx="3" fill="var(--fact)" /><text x="-8" y="7" textAnchor="middle" className="hw-l" style={{ fontSize: 20, fill: 'var(--ink)' }}>Exact cm?</text></g><g transform="translate(62 -18)"><g className="pop" style={d(4.8)}><circle r="20" fill="var(--leak)" /><path d="M-7 -7 L7 7 M7 -7 L-7 7" stroke="var(--paper)" strokeWidth="5" /></g></g></g>
  <g className="in" style={d(4.8)}><T x={596} y={362} s={20} mid>may not ask</T></g>
</>
const Prover = () => <><Bars hidden from={1.6} />{lines.map((l, i) => <path key={l.name} className="draw" style={d(4.4)} pathLength={100} d={`M500 ${132 + i * 72} C540 ${132 + i * 72} 530 240 566 240`} fill="none" stroke="var(--proof)" strokeWidth="4" />)}
  <g transform="translate(616 240)"><g className="pop" style={d(4.9)}><Token r={54} /></g></g><g className="in" style={d(5.4)}><text x="616" y="346" textAnchor="middle" className="hw-l" style={{ fontSize: 46, fill: 'var(--proof)' }}>Yes</text></g></>
const Verifier = ({ runs }: { runs: Runs }) => <>
  <g className="in" style={d(1.6)}><rect x="40" y="104" width="236" height="186" fill="var(--water-2)" /><T x={158} y={140} s={22} soft mid>Her yes is for</T><T x={158} y={172} s={28} mid>this order</T><g transform="translate(158 234)"><Token r={40} /></g></g>
  <g className="in" style={d(2.2)}><rect x="424" y="104" width="236" height="186" fill="var(--water-2)" /><T x={542} y={140} s={22} soft mid>It was sent for</T><T x={542} y={172} s={28} mid>another order</T><rect x="510" y="202" width="64" height="64" fill="var(--bottom)" stroke="var(--on-water-soft)" strokeWidth="4" /></g>
  <g transform="translate(350 197)"><g className="pop" style={d(3.1)}><circle r="46" fill="var(--leak)" /><path d="M-19 -9 H19 M-19 9 H19 M11 -25 L-11 25" stroke="var(--paper)" strokeWidth="7" /></g></g>
  <g className="in" style={d(4)}><rect x="40" y="320" width="620" height="68" fill="none" stroke="var(--leak)" strokeWidth="3" /><T x={350} y={364} s={29} mono mid>{`Deal.sol: revert ${runs.cheat?.values.refused ?? 'ProofRefused'}()`}</T></g>
</>
const Escrow = () => <>
  {[['Used before? No.', 'tagUsed'], ['List of vaults still valid? Yes.', 'accepts'], ['Is the proof valid? Yes.', 'verifyProof']].map(([say, fn], i) => <g key={fn} transform={`translate(40 ${132 + i * 88})`}><Tick x={18} y={0} at={3 + i * 0.7} /><T x={54} y={2} s={25}>{say}</T><T x={54} y={29} s={19} mono soft>{fn}</T></g>)}
  <path d="M474 330 V160 M660 330 V160 M466 330 H668" stroke="var(--on-water)" strokeWidth="7" /><g transform="translate(567 256)"><g className="drop" style={d(5.1)}><Coin r={62} text={price} /></g></g><g className="in" style={d(5.7)}><T x={567} y={376} s={24} mid>held for both</T></g>
</>
const Case = ({ runs }: { runs: Runs }) => <>
  {[["The shop's promise", 'written before she paid'], ['What the contract recorded', 'the order and the four ranges'], ['What Ana says', runs.case?.values.statement ?? '']].map(([a, b], i) => <g key={a} className="in" style={d(1.8 + i * 0.7)}><rect x={40 + i * 14} y={112 + i * 88} width="430" height="76" fill="var(--paper)" /><text x={60 + i * 14} y={144 + i * 88} className="hw-l" style={{ fontSize: 24, fill: 'var(--ink)' }}>{a}</text><text x={60 + i * 14} y={171 + i * 88} className="hw-l" style={{ fontSize: 17, fill: 'var(--soft)' }}>{b}</text></g>)}
  <path className="draw" style={d(4)} pathLength={100} d="M512 236 H556" stroke="var(--fact)" strokeWidth="6" />{runs.case && <g className="in" style={d(4.3)}><T x={612} y={226} s={24} mid soft>case</T><T x={612} y={262} s={34} mid>{runs.case.values.caseId}</T></g>}
  <g className="in" style={d(4.8)}><g transform="translate(58 396)"><Lock s={0.75} /></g><T x={88} y={405} s={24}>Her measurements are not in it.</T></g>
</>
const Core = () => <>
  {[0, 1, 2].map((i) => <g key={i} transform={`translate(${135 + i * 215} 176)`}><g className="pop" style={d(2.2 + i * 0.8)}><g transform="scale(2.400)"><Ballot vote={2} /></g></g><g className="in" style={d(2.4 + i * 0.8)}><T x={0} y={76} s={23} mid>does not match</T></g><T x={0} y={-60} s={21} mid soft>{`AI juror ${i + 1}`}</T></g>)}
  <g className="in" style={d(5)}><T x={350} y={318} s={32} mid>The shop broke its promise.</T><T x={350} y={362} s={21} mid soft>Simulated votes, real Kleros contracts</T></g>
</>
const Money = () => <>
  {[['Deal.sol', false], ['Ana', true]].map(([name, up], i) => <g key={String(name)} transform={`translate(${130 + i * 300} 0)`}><rect x="0" y="118" width="140" height="210" fill="var(--water-2)" /><rect className={up ? 'fill' : 'drain'} style={d(2.8)} x="0" y="118" width="140" height="210" fill="var(--paper)" /><T x={70} y={372} s={27} mid>{String(name)}</T></g>)}
  <path className="draw" style={d(2.6)} pathLength={100} d="M290 210 H410" stroke="var(--fact)" strokeWidth="6" /><g className="in" style={d(3.2)}><T x={350} y={188} s={28} mid>{price}</T></g>
  <g transform="translate(200 223)"><g className="pop" style={d(1.7)}><g transform="scale(2.200)"><Ballot vote={2} /></g></g></g><g className="in" style={d(1.9)}><T x={112} y={231} s={24} end>Ruling</T></g>
</>

export interface Part { box: BoxId; name: string; /** what it is, in everyday words */ plain: string; sub: string; edges: EdgeId[]; draw: (p: { runs: Runs }) => ReactNode; mark: MarkName; bad?: boolean; /** where the line to it starts, in the scene */ from: [number, number] }
export const parts: Part[] = [
  { box: 'vault', mark: 'browser', name: 'Vault', plain: 'her locked facts', sub: 'Poseidon hash', edges: ['join'], draw: Vault, from: [675, -210] },
  { box: 'rules', mark: 'browser', name: 'Rules', plain: 'what each shop may ask', sub: 'sealed with the vault', edges: ['limits'], draw: Rules, from: [675, -210] },
  { box: 'deal', mark: 'arbitrum', name: 'Deal.sol', plain: 'the contract', sub: 'questionFor()', edges: ['question'], draw: Terms, from: [532, -374] },
  { box: 'prover', mark: 'browser', name: 'Prover', plain: 'makes the proof, on her phone', sub: `${numbers.circuit.constraints.toLocaleString('en')} constraints`, edges: ['facts', 'limits', 'give'], draw: Prover, from: [778, -240] },
  { box: 'verifier', mark: 'arbitrum', name: 'Groth16Verifier', plain: 'checks the proof', sub: 'verifyProof()', edges: ['pay', 'verify'], draw: Verifier, bad: true, from: [640, -150] },
  { box: 'deal', mark: 'arbitrum', name: 'Deal.sol', plain: 'the contract', sub: 'payWithProof()', edges: ['pay', 'verify', 'hold'], draw: Escrow, from: [398, -222] },
  { box: 'resolver', mark: 'kleros', name: 'DisputeResolver', plain: 'files the case', sub: 'called by openCase()', edges: ['case', 'say'], draw: Case, from: [716, -300] },
  { box: 'core', mark: 'kleros', name: 'KlerosCore', plain: 'the court', sub: 'court 34', edges: ['draw'], draw: Core, from: [560, -240] },
  { box: 'usdc', mark: 'usdc', name: 'USDC', plain: 'digital dollars', sub: 'transfer()', edges: ['ruling', 'hold'], draw: Money, from: [640, -150] },
]
export const QUESTIONS = asks.length
