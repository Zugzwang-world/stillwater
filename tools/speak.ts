// Records the voice of the website with ElevenLabs. Only what is new or changed is recorded, so one line can be done again by itself:
//   node --env-file=<your keys> tools/speak.ts            all lines that are missing or changed
//   node --env-file=<your keys> tools/speak.ts ran        only ids that begin with this
//   node --env-file=<your keys> tools/speak.ts --again judge.ask
// The key is read here and nowhere else. The website only gets the sound files and the time of every word.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { lines, type Line } from '../app/src/listen/script.ts'

// The best model ElevenLabs has for speech, by its own list on 26 December 2026: elevenlabs.io/docs/overview/models
const MODEL = 'eleven_v4', VOICE = process.env.VOICE_ID ?? 'nPczCjzI2devNBz1zQrb' /* Brian */, STABILITY = Number(process.env.STABILITY ?? 0.5)
/** Names the voice would otherwise spell. One word for one word, so the subtitles keep their place. */
const ALOUD: Record<string, string> = { xDAI: 'ex-dye', USDC: 'U.S.D.C.', PIN: 'pin', 'M.': 'M.' }

const root = new URL('../app/', import.meta.url).pathname, out = join(root, 'public/voice'), list = join(root, 'src/listen/voice.json')
interface Spoken { file: string; of: string; s: number; words: [string, number, number][]; cues: [string, number][] }
const key = process.env.STILLWATER_ELEVENLABS_API_KEY ?? process.env.ELEVENLABS_API_KEY
if (!key) throw new Error('ELEVENLABS_API_KEY is missing')
mkdirSync(out, { recursive: true })
const voice: Record<string, Spoken> = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : {}
const args = process.argv.slice(2), again = args.includes('--again'), only = args.filter((a) => !a.startsWith('--'))
const save = () => writeFileSync(list, `{\n${lines.filter((l) => voice[l.id]).map((l) => `${JSON.stringify(l.id)}: ${JSON.stringify(voice[l.id])}`).join(',\n')}\n}\n`)
const hash = (l: Line) => createHash('sha256').update(JSON.stringify([l.say.replace(/\{\w+\}\s*/g, ''), l.how ?? '', MODEL, VOICE, STABILITY, ALOUD])).digest('hex').slice(0, 10)

/** The words as they are shown, the words as they are said, and before which word each cue stands. */
function read(l: Line) {
  const shown: string[] = [], cues: [string, number][] = []
  for (const w of l.say.trim().split(/\s+/)) { const cue = /^\{(\w+)\}$/.exec(w); if (cue) cues.push([cue[1], shown.length]); else shown.push(w) }
  return { shown, cues, said: shown.map((w) => { const [, a, core, z] = /^(\W*)(.*?)(\W*)$/.exec(w)!; return ALOUD[core] ? a + ALOUD[core] + z : w }) }
}

async function record(l: Line) {
  const { shown, cues, said } = read(l), lead = l.how ? `[${l.how}] ` : ''
  const r = await fetch('https://api.elevenlabs.io/v1/text-to-dialogue/with-timestamps?output_format=mp3_44100_192', {
    method: 'POST', headers: { 'xi-api-key': key!, 'content-type': 'application/json' },
    body: JSON.stringify({ model_id: MODEL, language_code: 'en', settings: { stability: STABILITY }, inputs: [{ voice_id: VOICE, text: lead + said.join(' ') }] }),
  })
  if (!r.ok) throw new Error(`${l.id}: ${r.status} ${(await r.text()).slice(0, 300)}`)
  const { audio_base64, alignment: a } = await r.json() as { audio_base64: string; alignment: { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] } }
  // Every word gets the time of its first and its last letter.
  const text = a.characters.join(''), words: Spoken['words'] = []
  let at = lead && text.startsWith(lead.trim()) ? lead.length : 0
  for (const [i, w] of said.entries()) {
    const from = text.indexOf(w, at)
    if (from < 0) throw new Error(`${l.id}: the times do not hold the word "${w}"`)
    at = from + w.length
    words.push([shown[i], +a.character_start_times_seconds[from].toFixed(2), +a.character_end_times_seconds[at - 1].toFixed(2)])
  }
  const s = +(words.at(-1)![2] + 0.35).toFixed(2), dir = mkdtempSync(join(tmpdir(), 'speak-')), raw = join(dir, 'raw.mp3'), done = join(dir, 'done.mp3')
  writeFileSync(raw, Buffer.from(audio_base64, 'base64'))
  // Every line equally loud, and cut after its last word. First it is measured, then moved, so nothing pumps.
  const loud = 'loudnorm=I=-17:TP=-1.5:LRA=11', ff = (...x: string[]) => execFileSync('ffmpeg', ['-hide_banner', '-y', ...x], { stdio: ['ignore', 'pipe', 'pipe'] })
  const seen = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "$1" -t "$2" -af ${loud}:print_format=json -f null - 2>&1`, 'sh', raw, String(s)]).toString(), m = JSON.parse(seen.slice(seen.lastIndexOf('{'), seen.lastIndexOf('}') + 1))
  ff('-i', raw, '-t', String(s), '-af', `${loud}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,afade=t=out:st=${(s - 0.12).toFixed(2)}:d=0.12`, '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', done)
  const of = hash(l), file = `${l.id}.${createHash('sha256').update(readFileSync(done)).digest('hex').slice(0, 6)}.mp3`
  for (const old of readdirSync(out)) if (old.startsWith(`${l.id}.`) && /^[0-9a-f]{6}\.mp3$/.test(old.slice(l.id.length + 1))) unlinkSync(join(out, old))
  renameSync(done, join(out, file))
  voice[l.id] = { file, of, s, words, cues: cues.map(([name, i]) => [name, i ? words[Math.min(i, words.length - 1)][1] : 0]) }
  save()
  console.log(l.id.padEnd(18), `${s.toFixed(1)} s`.padStart(7), ` ${shown.join(' ').slice(0, 80)}`)
}

const mine = lines.filter((l) => !only.length || only.some((o) => l.id === o || l.id.startsWith(`${o}.`)))
const todo = mine.filter((l) => again || voice[l.id]?.of !== hash(l) || !existsSync(join(out, voice[l.id].file)))
console.log(`${todo.length} of ${mine.length} lines to record, with ${MODEL}`)
for (let i = 0; i < todo.length; i += 3) await Promise.all(todo.slice(i, i + 3).map(record))
// A cue that only moved needs no new sound.
for (const l of mine) if (voice[l.id]) { const { cues } = read(l), v = voice[l.id]; v.cues = cues.map(([name, i]) => [name, i ? v.words[Math.min(i, v.words.length - 1)][1] : 0]) }
save()
const all = lines.filter((l) => voice[l.id]); console.log(`${all.length} lines, ${Math.round(all.reduce((n, l) => n + voice[l.id].s, 0))} seconds`)
