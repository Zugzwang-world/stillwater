// The website's only server: /api/ana, /api/shop, /api/suggest, /api/attack and /api/talk on Vercel. The count of
// what the day has cost lies in Vercel's Runtime Cache, which all copies of this function share. There
// is one cache for each region, so the function runs in one region only (vercel.json).
import { getCache, ipAddress } from '@vercel/functions'
import { openPurse, visitorOf } from '../app/server/limit.ts'
import { TALKING_PACE, handle } from '../app/server/routes.ts'
import { TALK_HEADERS, talk } from '../app/server/talk.ts'

const DAY = 24 * 3600
// The cache is asked for inside a request, because outside of one it is only this copy's own memory.
const purse = openPurse({
  get: (key) => getCache({ namespace: 'credit' }).get(key),
  set: (key, value) => getCache({ namespace: 'credit' }).set(key, value, { ttl: 2 * DAY, name: 'credit' }),
})
const answer = (status: number, body: unknown) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') return answer(405, { error: 'There is nothing to see here.' })
    // The assistants work for this page and not for other people's websites.
    if (request.headers.get('sec-fetch-site') === 'cross-site') return answer(403, { error: 'Please open the website itself.' })
    const text = await request.text()
    if (text.length > 100_000) return answer(413, { error: 'This conversation is too long. Please start a new one.' })
    let body: unknown
    try { body = JSON.parse(text) } catch { return answer(400, { error: 'The request is not readable.' }) }
    const url = new URL(request.url)
    const path = `/api/${url.searchParams.get('route') ?? url.pathname.split('/').at(-1)}`
    const visitor = visitorOf(ipAddress(request))
    const log = (status: number, recorded: boolean) => console.log(JSON.stringify({ path, status, recorded, visitorUsd: +purse.used(visitor).toFixed(4), dayUsd: +purse.used().toFixed(4) }))
    if (path === '/api/talk') {
      const spoken = await talk(body, { visitor, purse })
      if (!('parts' in spoken)) { log(spoken.status, false); return answer(spoken.status, { error: spoken.error }) }
      const { parts } = spoken
      const lines = new TextEncoder()
      return new Response(new ReadableStream({
        async pull(to) { const { value, done } = await parts.next(); if (done) { log(200, false); to.close() } else to.enqueue(lines.encode(`${JSON.stringify(value)}\n`)) },
        async cancel() { await parts.return(undefined) },
      }), { headers: TALK_HEADERS })
    }
    const reply = await handle(path, body, { visitor, purse, pace: TALKING_PACE })
    log(reply.status, 'recorded' in reply.body)
    return answer(reply.status, reply.body)
  },
}
