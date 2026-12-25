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
import { d, lines, Token } from './scenes.tsx'

export type { Runs } from './order.ts'
/** The bytes of a proof as the contract gets it: eight coordinates of two words. */
export const PROOF_BYTES = (2 + 4 + 2) * 2 * 32
export const hexOf = (v: string | bigint, n = 6) => { const h = BigInt(v).toString(16).padStart(64, '0'); return `0x${h.slice(0, n)}…${h.slice(-n)}` }
const T = ({ x, y, s = 24, mono, soft, end, mid, children }: { x: number; y: number; s?: number; mono?: boolean; soft?: boolean; end?: boolean; mid?: boolean; children: ReactNode }) =>
  <text x={x} y={y} textAnchor={end ? 'end' : mid ? 'middle' : undefined} className={mono ? 'hw-m' : 'hw-l'} style={{ fontSize: s, fill: soft ? 'var(--on-water-soft)' : 'var(--on-water)' }}>{children}</text>
const Tick = ({ x, y, at }: { x: number; y: number; at: number }) => <g transform={`translate(${x} ${y})`}><circle r="17" fill="none" stroke="var(--on-water-soft)" strokeWidth="3" /><g className="pop" style={d(at)}><circle r="18" fill="var(--proof)" /><path d="M-8 0 L-2 7 L9 -7" fill="none" stroke="var(--ink)" strokeWidth="5" /></g></g>

const own = factsSeal(vaultWith())
const Vault = ({ runs }: { runs: Runs }) => { const seal = BigInt(runs.seal?.values.factsSeal ?? own); return <>
  {lines.map((l, i) => <g key={l.name} className="into" style={d(3 + i * 0.22)}><rect x="40" y={112 + i * 62} width="196" height="46" rx="3" fill="var(--fact)" /><text x="56" y={143 + i * 62} className="hw-l" style={{ fontSize: 22, fill: 'var(--ink)' }}>{l.name}</text><text x="222" y={143 + i * 62} textAnchor="end" className="hw-l" style={{ fontSize: 22, fill: 'var(--ink)' }}>{l.value.replace(' cm', '')}</text></g>)}
  <path d="M262 236 H352" stroke="var(--on-water-soft)" strokeWidth="3" markerEnd="url(#hw-tip)" />
  <g transform="translate(520 224)"><g className="pop" style={d(4.3)}><Weave value={seal} r={112} /></g></g>
  <g className="in" style={d(5)}><T x={520} y={384} s={25} mono mid>{hexOf(seal)}</T></g>
</> }
const Rules = () => <>{[...lines.map((l) => [l.name, true] as const), ['Birthday', false] as const, ['Address', false] as const].map(([name, on], i) => <g key={name} transform={`translate(40 ${122 + i * 50})`}>
  <T x={0} y={8} s={25}>{name}</T>{['never', 'prove', 'share'].map((s, j) => <g key={s} transform={`translate(${290 + j * 116} 0)`}><rect x="-4" y="-20" width="112" height="40" fill="none" stroke="rgb(169 180 234 / .3)" />
    {!on && j === 0 && <rect x="-4" y="-20" width="112" height="40" fill="var(--water-2)" />}<text x="52" y="7" textAnchor="middle" className="hw-m" style={{ fontSize: 20, fill: 'var(--on-water-soft)' }}>{s}</text>
    {on && j === 1 && <g className="in" style={d(2.6 + i * 0.2)}><rect x="-4" y="-20" width="112" height="40" fill="var(--paper)" /><text x="52" y="7" textAnchor="middle" className="hw-m" style={{ fontSize: 20, fill: 'var(--ink)' }}>{s}</text></g>}</g>)}</g>)}</>
const Bars = ({ hidden, from }: { hidden?: boolean; from: number }) => <>{lines.map((l, i) => <g key={l.name} transform={`translate(40 ${132 + i * 72})`}>
  <T x={0} y={8} s={25}>{l.name}</T><g className="in" style={d(from + i * 0.3)}><path d="M190 0 H430" stroke="var(--on-water-soft)" strokeWidth="14" /><path d="M190 -15 V15 M430 -15 V15" stroke="var(--on-water)" strokeWidth="4" /><T x={190} y={38} s={18} mono soft mid>{l.low}</T><T x={430} y={38} s={18} mono soft mid>{l.high}</T></g>
  {hidden && <><g className="in" style={d(from + 0.5 + i * 0.5)}><rect x="200" y="-13" width="220" height="26" fill="var(--fact)" /><text x="310" y="7" textAnchor="middle" className="hw-m" style={{ fontSize: 18, fill: 'var(--ink)' }}>stays with her</text></g><Tick x={478} y={0} at={from + 1.1 + i * 0.5} /></>}</g>)}</>
const Terms = ({ runs }: { runs: Runs }) => <><Bars from={2.8} /><g transform="translate(596 236)"><g className="pop" style={d(4.4)}><path d="M-52 -72 H52 V72 H-52 Z" fill="var(--paper)" /><path d="M-32 -46 H32 M-32 -24 H32 M-32 -2 H10" stroke="var(--ink)" strokeWidth="6" /><text y="46" textAnchor="middle" className="hw-m" style={{ fontSize: 19, fill: 'var(--ink)' }}>{runs.offer ? `offer ${runs.offer.values.termsId}` : 'offer'}</text></g></g></>
const Prover = () => <><Bars hidden from={1.6} /><g transform="translate(612 236)"><circle className="ring" style={d(4.7)} r="50" pathLength={100} fill="none" stroke="var(--proof)" strokeWidth="9" /><g className="pop" style={d(5.3)}><Token r={27} /></g></g></>
const Verifier = ({ runs }: { runs: Runs }) => <>
  <g className="in" style={d(1.6)}><rect x="40" y="130" width="230" height="130" fill="var(--water-2)" /><T x={155} y={182} s={24} mid>Her proof is for</T><T x={155} y={224} s={29} mid>this order</T></g>
  <g className="in" style={d(2.2)}><rect x="430" y="130" width="230" height="130" fill="var(--water-2)" /><T x={545} y={182} s={24} mid>Now it is sent for</T><T x={545} y={224} s={29} mid>another order</T></g>
  <g transform="translate(350 196)"><g className="pop" style={d(3.3)}><circle r="46" fill="var(--leak)" /><path d="M-19 -9 H19 M-19 9 H19 M11 -25 L-11 25" stroke="var(--paper)" strokeWidth="7" /></g></g>
  <g className="in" style={d(4)}><rect x="40" y="308" width="620" height="68" fill="none" stroke="var(--leak)" strokeWidth="3" /><T x={350} y={352} s={29} mono mid>{`revert ${runs.cheat?.values.refused ?? 'ProofRefused'}()`}</T></g>
</>
const Escrow = () => <>
  {[['Used before? No.', 'tagUsed'], ['Still on the list? Yes.', 'accepts'], ['Is the proof valid? Yes.', 'verifyProof']].map(([say, fn], i) => <g key={fn} transform={`translate(40 ${132 + i * 88})`}><Tick x={18} y={0} at={2 + i * 0.6} /><T x={54} y={2} s={25}>{say}</T><T x={54} y={29} s={19} mono soft>{fn}</T></g>)}
  <path d="M440 330 V160 M660 330 V160 M432 330 H668" stroke="var(--on-water)" strokeWidth="7" /><g transform="translate(550 252)"><g className="drop" style={d(4.4)}><Coin r={66} text={price} /></g></g><g className="in" style={d(5)}><T x={550} y={376} s={24} mid>held for both</T></g>
</>
const Case = ({ runs }: { runs: Runs }) => <>
  {[["The shop's promise", 'written before she paid'], ['What the contract recorded', 'the order and the four ranges'], ['What Ana says', runs.case?.values.statement ?? '']].map(([a, b], i) => <g key={a} className="in" style={d(1.8 + i * 0.7)}><rect x={40 + i * 14} y={112 + i * 88} width="430" height="76" fill="var(--paper)" /><text x={60 + i * 14} y={144 + i * 88} className="hw-l" style={{ fontSize: 24, fill: 'var(--ink)' }}>{a}</text><text x={60 + i * 14} y={171 + i * 88} className="hw-l" style={{ fontSize: 17, fill: 'var(--soft)' }}>{b}</text></g>)}
  <path className="draw" style={d(4)} pathLength={100} d="M512 236 H556" stroke="var(--fact)" strokeWidth="6" />{runs.case && <g className="in" style={d(4.3)}><T x={612} y={226} s={24} mid soft>case</T><T x={612} y={262} s={34} mid>{runs.case.values.caseId}</T></g>}
</>
const Core = () => <>
  {[0, 1, 2].map((i) => <g key={i} transform={`translate(${135 + i * 215} 176)`}><g className="pop" style={d(2.2 + i * 0.8)}><g transform="scale(2.400)"><Ballot vote={2} /></g></g><g className="in" style={d(2.4 + i * 0.8)}><T x={0} y={76} s={23} mid>does not match</T></g></g>)}
  <g className="in" style={d(5)}><T x={350} y={318} s={32} mid>The shop broke its promise.</T><T x={350} y={362} s={21} mid soft>Simulated votes, real Kleros contracts</T></g>
</>
const Money = () => <>
  {[['Deal.sol', false], ['Ana', true]].map(([name, up], i) => <g key={String(name)} transform={`translate(${130 + i * 300} 0)`}><rect x="0" y="118" width="140" height="210" fill="var(--water-2)" /><rect className={up ? 'fill' : 'drain'} style={d(2)} x="0" y="118" width="140" height="210" fill="var(--paper)" /><T x={70} y={372} s={27} mid>{String(name)}</T></g>)}
  <path className="draw" style={d(1.8)} pathLength={100} d="M290 210 H410" stroke="var(--fact)" strokeWidth="6" /><g className="in" style={d(2.6)}><T x={350} y={188} s={28} mid>{price}</T></g>
</>

export interface Part { box: BoxId; name: string; sub: string; edges: EdgeId[]; draw: (p: { runs: Runs }) => ReactNode; mark: MarkName; bad?: boolean; /** where the line to it starts, in the scene */ from: [number, number] }
export const parts: Part[] = [
  { box: 'vault', mark: 'browser', name: 'Vault', sub: 'Poseidon hash', edges: ['join'], draw: Vault, from: [675, -210] },
  { box: 'rules', mark: 'browser', name: 'Rules', sub: 'sealed with the vault', edges: ['limits'], draw: Rules, from: [675, -210] },
  { box: 'deal', mark: 'arbitrum', name: 'Deal.sol', sub: 'questionFor()', edges: ['question'], draw: Terms, from: [532, -374] },
  { box: 'prover', mark: 'browser', name: 'Prover', sub: `${numbers.circuit.constraints.toLocaleString('en')} constraints`, edges: ['facts', 'limits', 'give'], draw: Prover, from: [778, -240] },
  { box: 'verifier', mark: 'arbitrum', name: 'Groth16Verifier', sub: 'verifyProof()', edges: ['pay', 'verify'], draw: Verifier, bad: true, from: [640, -150] },
  { box: 'deal', mark: 'arbitrum', name: 'Deal.sol', sub: 'payWithProof()', edges: ['pay', 'verify', 'hold'], draw: Escrow, from: [622, -136] },
  { box: 'resolver', mark: 'kleros', name: 'DisputeResolver', sub: 'openCase()', edges: ['case', 'say'], draw: Case, from: [716, -300] },
  { box: 'core', mark: 'kleros', name: 'KlerosCore', sub: 'court 34', edges: ['draw'], draw: Core, from: [560, -240] },
  { box: 'usdc', mark: 'usdc', name: 'USDC', sub: 'acceptRuling()', edges: ['ruling', 'hold'], draw: Money, from: [640, -150] },
]
export const QUESTIONS = asks.length
