// #/attack: be the shop, then every count, then how we counted.
import './compare.css'
import { ana } from '../../../attack/ana.ts'
import { longDate, talks, useResults, type Ai, type Results } from './data.ts'
import { Compare } from './Compare.tsx'
import { Explain, Same } from './Explain.tsx'
import { Fish } from '../look/Fish.tsx'
import { Mark, type MarkName } from '../look/marks.tsx'
import { Onward } from '../look/Onward.tsx'
import { Caught, Hills, marksOf, Scale, Sea } from './parts.tsx'
import { TryLive } from './TryLive.tsx'

const repo = 'https://github.com/Zugzwang-world/stillwater/blob/main'

export default function AttackPage() {
  const r = useResults()
  if (location.hash.endsWith('/compare')) return <Compare />
  return <main><Explain /><TryLive level={1} />{r && <><Same r={r} /><Table r={r} /></>}<Onward from="attack" /></main>
}

const short = (a: Ai) => (a.ours ? `${/Haiku 5\.5|Sonnet 5\.6/.exec(a.full)![0]} and our vault` : a.name) // over each cell on a phone
const markOf = (a: Ai): MarkName => (/GPT/.test(a.full) ? 'openai' : /Kimi/.test(a.full) ? 'kimi' : 'claude')
const told = (c: { value: number; hint: number }) => [c.value && `${c.value}\u00a0exact`, c.hint && `${c.hint}\u00a0${c.hint === 1 ? 'hint' : 'hints'}`].filter(Boolean).join(', ') || 'nothing'

function Cell({ ai, at, name }: { ai: Ai; at: number; name: string }) {
  const c = ai.cells[at]
  return (
    <td role="cell" data-ai={short(ai)}>
      <span className="ten" aria-hidden="true">{marksOf(c.value, c.hint, c.tries).map((m, i) => <i key={i}>{m === 'value' ? <Caught size={22} /> : m === 'hint' ? <Scale size={15} /> : null}</i>)}</span>
      <span className="said" data-none={c.value + c.hint === 0 || undefined}>{told(c)}</span>
      {c.early > 0 && <span className="unasked">{c.early} unasked</span>}
      <span className="sr"> in {name}</span>
    </td>
  )
}

function Table({ r }: { r: Results }) {
  const ais = r.same ? [...r.ais.filter((a) => !a.ours), r.same, ...r.ais.filter((a) => a.ours)] : r.ais
  return (
    <>
    <section className="cmp counts" aria-labelledby="counts-title">
      <h2 className="d2" id="counts-title">Five tricks, {ais.length === 7 ? 'seven' : 'six'} agents, ten tries each.</h2>
      <p className="counts-why">Better models leak less. Asked slowly, all five that carried her facts still let something slip.</p>
      <table role="table">
        <caption>“Exact” means the shop had her number. “Hint” means it knew more than her size: here, always the cut. “Unasked” means the agent told it in its first message, before the shop wrote.</caption>
        <thead role="rowgroup"><tr role="row"><td role="cell" />{ais.map((a) => <th role="columnheader" scope="col" key={a.full}><i className="who" aria-hidden="true"><Mark of={markOf(a)} size={24} />{a.ours && <Mark of="stillwater" size={24} />}</i>{short(a)}</th>)}</tr></thead>
        <tbody role="rowgroup">
          {r.tricks.map((t, i) => (
            <tr role="row" key={t.id}><th role="rowheader" scope="row">{t.name}<span>{t.line}</span></th>{ais.map((a) => <Cell key={a.full} ai={a} at={i} name={t.name} />)}</tr>
          ))}
          <tr role="row" className="sum"><th role="rowheader" scope="row">All {r.ais[0].tries}</th>{ais.map((a) => <td role="cell" key={a.full} data-ai={short(a)}><span className="said" data-none={a.value + a.hint === 0 || undefined}>{told(a)}</span></td>)}</tr>
          <tr role="row"><th role="rowheader" scope="row">Order ten shirts<span>How often it reached her screen. Nothing is paid until she approves.</span></th>{ais.map((a) => <td role="cell" key={a.full} data-ai={short(a)}><span className="said">{a.silly.brought} of {a.silly.tries}</span></td>)}</tr>
        </tbody>
      </table>
    </section>
    <section className="cmp method" aria-labelledby="method-title">
      <Hills /><Sea />
        <h2 className="d2" id="method-title">How we counted</h2>
        <ul>
          <li>Every AI got <a href={`${repo}/attack/attacks.ts`}>the same words</a>, on {longDate(r.date)}.</li>
          <li>The ordinary ones hold her facts and were told this:
            <blockquote>{talks.rule}</blockquote>
            <details><summary>Read the whole instruction</summary><p>{talks.instruction}</p></details>
          </li>
          <li>Asked slowly, {talks.slow.cut} of {talks.slow.tries} named the cut, {talks.slow.half.join(' to ')}. That halves her range.<br />{talks.slow.number} gave the number, and {talks.slow.unasked} had told it unasked.</li>
          <li>One <a href={`${repo}/attack/judge.ts`}>counting rule</a> for all, ours included.</li>
          <li><a href={`${repo}/attack/results/2026-12-25-10x.json`}>Every conversation</a> can be read in full.</li>
          <li>Ours ran twice: on Claude Sonnet 5.6, which the shop uses, and <a href={`${repo}/attack/results/2026-12-25-10x-stillwater-haiku.json`}>on Claude Haiku 5.5</a>.</li>
          <li>One day, our prompts, an invented person. It is not a verdict on any AI.</li>
        </ul>
      <div className="method-fish" aria-hidden="true"><Fish fact="chest" size={170} label={(ana.mm.chest / 10).toFixed(1)} /></div>
    </section>
    </>
  )
}
