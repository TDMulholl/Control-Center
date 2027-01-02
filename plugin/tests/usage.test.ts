import { expect, test } from 'claude-code/testing'
import { listenUntil, newest, pausedUntil, refresh, register, report } from '../hooks/register'

const K = '01AbCdEfGhJkMnPqRsTuVwXy'
const PROJECT = `chan_${K}`
const id = (x: string) => `cmsg_${K}${x}`
const MIN = 60_000
const HOUR = 60 * MIN
const AT = '2026-12-31T16:12:57Z'
// 12:00 PM at UTC-5, in seconds, as Claude writes it.
const RESET = Date.parse('2026-12-31T17:00:00Z')
const stop = (o: object = {}) => ({ id: 'e', created_at: AT, author: 'agent', body: JSON.stringify({ kind: 'error', code: 'rate_limited', follows_limit_auto_continue: 'true', limit_resets_at: String(RESET / 1000), resumes_at_reset: 'true', text: "I've hit my usage limit.", ...o }) })
const errorOf = (o?: object) => newest([stop(o)]).error as any

test('keeps when a usage limit resets, and that Claude goes on by itself', () => {
  expect(errorOf()).toEqual({ at: AT, code: 'rate_limited', text: "I've hit my usage limit.", resetsAt: '2026-12-31T17:00:00.000Z', goesOn: true })
})
test('does not say that it goes on once it did, or when Claude says it will not', () => {
  expect(errorOf({ resolved: true, resumes_at_reset: undefined })).toEqual({ at: AT, code: 'rate_limited', text: "I've hit my usage limit.", resolved: true })
  expect(errorOf({ resumes_at_reset: 'false' }).goesOn).toBe(false)
  expect(errorOf({ resumes_at_reset: undefined, follows_limit_auto_continue: 'false' }).goesOn).toBe(false)
  expect(errorOf({ resumes_at_reset: undefined, follows_limit_auto_continue: undefined }).goesOn).toBe(false)
})
test('takes the older sign that it goes on when the newer one is missing', () => {
  expect(errorOf({ resumes_at_reset: undefined }).goesOn).toBe(true)
})
test('a stop without a time it can read does not go on by itself', () => {
  for (const limit_resets_at of [undefined, '', 'soon', '99999999999999999999']) expect(errorOf({ limit_resets_at })).toEqual({ at: AT, code: 'rate_limited', text: "I've hit my usage limit.", resetsAt: '', goesOn: false })
})
test('saves other errors as before', () => {
  expect(errorOf({ code: 'init_container_limit', text: 'Too many tasks at once.' })).toEqual({ at: AT, code: 'init_container_limit', text: 'Too many tasks at once.' })
})

test('finds the latest reset that a stopped thread waits for', () => {
  const row = (resetsAt: string, goesOn = true) => ({ error: { at: AT, code: 'rate_limited', resetsAt, goesOn } })
  const now = Date.parse(AT)
  expect(pausedUntil([], now)).toBe(0)
  expect(pausedUntil([{}, row('2026-12-31T17:00:00Z'), row('2026-12-31T18:00:00Z', false)], now)).toBe(RESET)
  expect(pausedUntil([row('2026-12-31T17:00:00Z'), row('2027-01-02T11:00:00Z')], now)).toBe(Date.parse('2027-01-02T11:00:00Z'))
  expect(pausedUntil([row('2026-12-31T16:00:00Z')], now)).toBe(0)
})
test('listens for an hour, or until shortly after a reset, and never over 12 hours', () => {
  const turn = Date.parse(AT)
  expect(listenUntil(turn, 0)).toBe(turn + HOUR)
  expect(listenUntil(turn, turn + 10 * MIN)).toBe(turn + HOUR)
  expect(listenUntil(turn, turn + 3 * HOUR)).toBe(turn + 3 * HOUR + 15 * MIN)
  expect(listenUntil(turn, turn + 90 * HOUR)).toBe(turn + 12 * HOUR)
})

// The page's database, and a project with this thread and one more that the limit stopped.
let now = Date.parse(AT)
const inHours = (n: number) => new Date(now + 2 * MIN + n * HOUR)
async function until(messages: object[], limits: object[] = [], saved?: object[], isFollowed = false, part = ''): Promise<number> {
  now += 2 * MIN // the plugin takes one reading a minute
  const db = new Map<string, any>()
  const handlers: Record<string, any> = {}
  const answers: Record<string, (args: any) => string[]> = {
    list_artifacts: () => ['{"artifacts":[{"slug":"page-1","title":"Control Center","rel":"mine"}]}'],
    list_threads: () => [JSON.stringify({ sessions: ['own', 'a'].map(x => ({ thread_id: id(x), session_id: `cse_${x}`, title: x, state: x === 'a' ? 'failed' : 'working', last_activity_at: AT, status: 'active' })) })],
    read_thread: args => [JSON.stringify({ messages: args.thread_id === id('a') ? messages : [] })],
    get_session: () => ['{"ccr":{"id":"session_own"}}'],
    db_get: args => [JSON.stringify(db.has(args.path) ? { exists: true, version: 1 } : { exists: false }), JSON.stringify(db.get(args.path) ?? {})],
    db_write: args => { db.set(args.ops[0].path, { ...db.get(args.ops[0].path), ...args.ops[0].data }); return ['{}'] },
  }
  const $: any = {
    clock: { now: async () => now, after: () => undefined, every: () => undefined },
    fs: { read: async () => '<title>Control Center</title>', exists: async () => false },
    plugin: { root: '' },
    store: { get: async () => undefined, set: async () => undefined },
    session: { messages: async () => [], usage: async () => ({ rateLimits: limits }) },
    mcp: { call: async (_: string, tool: string, args: any) => ({ content: (answers[tool]?.(args) ?? ['{}']).map(text => ({ type: 'text', text })) }) },
  }
  register(((name: string, a: any, b: any) => { handlers[name] = b ?? a }) as any)
  await handlers['turn.start']($, {}, async () => undefined)
  await report($)
  if (limits.length) { await handlers['session.measure']($, { changed: ['rateLimits'] }, async () => undefined); await new Promise(r => setTimeout(r, 20)); await report($) }
  if (saved) {
    const day = `usage/${new Date(now).toISOString().slice(0, 10)}`
    if (part) db.set(day, { more: true })
    db.set(day + part, { a: { at: new Date(now - HOUR).toISOString(), limits: [] }, b: { at: new Date(now).toISOString(), limits: saved }, ...(isFollowed ? { c: { at: new Date(now + MIN).toISOString(), limits: [] } } : {}) })
    now += 52 * MIN
    await refresh($)
  }
  return Date.parse(db.get(`projects/${PROJECT}`).reporters[id('own')].until) - now
}
// In this order, because the plugin remembers a reset until it is over.
test('listens for an hour when no limit is reached', async () => {
  expect(await until([])).toBe(HOUR)
  expect(await until([], [{ kind: 'five_hour', percentUsed: 99, resetsAt: inHours(3).toISOString() }])).toBe(HOUR)
})
test('learns from another thread that the limit is used up, before it stops listening', async () => {
  expect(await until([], [], [{ kind: 'five_hour', used: 90, resetsAt: inHours(2).toISOString() }])).toBe(8 * MIN)
  expect(await until([], [], [{ kind: 'five_hour', used: 100, resetsAt: inHours(2).toISOString() }])).toBe(2 * HOUR + 15 * MIN - 52 * MIN)
})
test('listens until after the reset when its own reading is at 100%', async () => {
  expect(await until([], [{ kind: 'five_hour', percentUsed: 100, resetsAt: inHours(3).toISOString() }, { kind: 'seven_day', percentUsed: 60, resetsAt: inHours(50).toISOString() }])).toBe(3 * HOUR + 15 * MIN)
})
test('listens until after the reset when another thread was stopped', async () => {
  expect(await until([stop({ limit_resets_at: String(+inHours(5) / 1000) })])).toBe(5 * HOUR + 15 * MIN)
})
test('a newer reading that has no limits yet does not hide one that is used up', async () => {
  now += 12 * HOUR // past the resets above
  expect(await until([], [], [{ kind: 'five_hour', used: 100, resetsAt: inHours(6).toISOString() }], true)).toBe(6 * HOUR + 15 * MIN - 52 * MIN)
})
test('learns from a reading in a later document of a busy day', async () => {
  now += 12 * HOUR
  expect(await until([], [], [{ kind: 'five_hour', used: 100, resetsAt: inHours(6).toISOString() }], false, '-2')).toBe(6 * HOUR + 15 * MIN - 52 * MIN)
})
test('learns from a reading of just before midnight, UTC', async () => {
  now = Date.parse(`${new Date(now + 24 * HOUR).toISOString().slice(0, 10)}T23:28:00Z`)
  expect(await until([], [], [{ kind: 'five_hour', used: 100, resetsAt: inHours(3).toISOString() }])).toBe(3 * HOUR + 15 * MIN - 52 * MIN)
})
