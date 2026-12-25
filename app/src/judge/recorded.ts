// The guide waits for Claude's live answer. The server already falls back to a recorded one by itself,
// and says so in the reply. This adds the case of an answer that never comes. The screen says "live" only
// after `line.live`: an answer that really came from Claude now. `line.heard` is called for every answer.
import { replayAna, replayAttack, replayShop, replaySuggest } from '../recorded/replay.ts'

const PATIENCE = 10_000 // for one answer

export function listen(on: Window & typeof globalThis) {
  const live = on.fetch.bind(on)
  const line = { live: false, recorded: false, always: false, heard: () => {} }
  on.fetch = async (input, init) => {
    const kind = /\/api\/(ana|shop|attack|suggest)$/.exec(String(input instanceof Request ? input.url : input))?.[1]
    if (!kind || !init?.body) return live(input, init)
    const body = JSON.parse(String(init.body))
    if (!line.always) {
      try {
        const reply = await live(input, { ...init, signal: AbortSignal.timeout(PATIENCE) })
        if (reply.ok) {
          const said = await reply.clone().json().catch(() => ({}))
          if (said.recorded) line.recorded = true; else line.live = true
          line.heard()
          return reply
        }
      } catch { /* too slow, or no way through: the recording goes on below */ }
    }
    const spoken = kind === 'suggest' ? replaySuggest(body.shopId, body.says) : kind === 'attack' ? replayAttack(body.side, body.messages) : kind === 'ana' ? replayAna(body.shopId, body.allowed, body.messages) : replayShop(body.shopId, body.offers, body.messages)
    if (!spoken) return live(input, init)
    line.recorded = true
    line.heard()
    // About as long as it took that day, so that it can be read.
    await new Promise((done) => on.setTimeout(done, Math.min(1600, Math.max(700, 'ms' in spoken ? Number(spoken.ms) : 0))))
    return new Response(JSON.stringify(spoken), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  return line
}
