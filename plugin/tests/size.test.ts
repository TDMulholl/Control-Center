import { expect, test } from 'claude-code/testing'
import { reading, refresh, register, report } from '../hooks/register'

// What keeps the page's documents small and the writes few: every write of a project makes the page draw again.
const K = '01AbCdEfGhJkMnPqRsTuVwXy'
const PROJECT = `chan_${K}`
const id = (x: string) => `cmsg_${K}${x}`
const MIN = 60_000
const HOUR = 60 * MIN
const bytes = (value: unknown): number => JSON.stringify(value).length * 3 - JSON.stringify(value).replace(/[^\x00-\x7f]+/g, '').length * 2
const isDelete = (v: any): boolean => v !== null && typeof v === 'object' && v.__delete__ === true
// A merge as the page's database does it: maps are merged key by key, and a key written as {"__delete__": true} is removed.
function merged(old: any, data: any): any {
  const out: any = { ...old }
  for (const [k, v] of Object.entries<any>(data)) {
    if (isDelete(v)) delete out[k]
    else if (v !== null && typeof v === 'object' && !Array.isArray(v)) out[k] = merged(old?.[k] !== null && typeof old?.[k] === 'object' && !Array.isArray(old[k]) ? old[k] : {}, v)
    else out[k] = v
  }
  return out
}

let now = Date.parse('2030-03-01T10:00:00Z')
const at = (ms: number) => new Date(now + ms).toISOString()
const day = (ms = 0) => at(ms).slice(0, 10)
// A project with this thread and as many more as asked for, and the page's database.
function world({ threads = 1, body = 'Done.', limits = [] as object[] } = {}) {
  now += 10 * MIN // a reading is taken once a minute at most
  const docs = new Map<string, any>()
  const versions = new Map<string, number>()
  const writes: any[] = []
  const timers: { ms: number; run: () => unknown }[] = []
  const handlers: Record<string, any> = {}
  const listed = () => [{ thread_id: id('own'), session_id: 'cse_own', title: 'Own', state: 'working', last_activity_at: at(0), status: 'active' }, ...Array.from({ length: threads - 1 }, (_, i) => ({ thread_id: id(`t${i}`), session_id: `cse_${i}`, title: `Thread number ${i} about the map`, state: 'done', resolved: i >= 30, resolved_at: i >= 30 ? at(-HOUR) : undefined, created_at: at(-2 * HOUR), last_activity_at: at(-HOUR), status: 'active' }))]
  const answers: Record<string, (args: any) => string[]> = {
    list_artifacts: () => ['{"artifacts":[{"slug":"page-1","title":"Control Center","rel":"mine"}]}'],
    list_threads: args => { const all = listed(), from = Number(args.cursor) || 0; return [JSON.stringify({ sessions: all.slice(from, from + 100), next_cursor: from + 100 < all.length ? String(from + 100) : '' })] },
    read_thread: () => [JSON.stringify({ messages: [{ id: 'm1', author: 'agent', created_at: at(-HOUR), body }] })],
    get_session: args => [JSON.stringify({ ccr: { id: args.session_id ?? 'session_own' } })],
    db_get: args => [JSON.stringify(docs.has(args.path) ? { exists: true, version: versions.get(args.path) } : { exists: false }), JSON.stringify(docs.get(args.path) ?? {})],
    db_write: args => {
      for (const op of args.ops) if (docs.has(op.path) && op.ifVersion !== versions.get(op.path)) throw new Error('version_mismatch')
      for (const op of args.ops) { docs.set(op.path, merged(docs.get(op.path) ?? {}, op.data)); versions.set(op.path, (versions.get(op.path) ?? 0) + 1) }
      writes.push(...args.ops)
      return ['{}']
    },
  }
  const $: any = {
    clock: { now: async () => now, after: (ms: number, run: () => unknown) => { timers.push({ ms, run }) }, every: () => undefined, sleep: async () => undefined },
    fs: { read: async () => '<title>Control Center</title>', exists: async () => false },
    plugin: { root: '' },
    store: { get: async () => undefined, set: async () => undefined },
    session: { messages: async () => [], usage: async () => ({ rateLimits: limits }), info: async () => ({}) },
    mcp: { call: async (_: string, tool: string, args: any) => { try { return { content: (answers[tool]?.(args) ?? ['{}']).map(text => ({ type: 'text', text })) } } catch (error) { return { content: [{ type: 'text', text: String(error) }], isError: true } } } },
  }
  register(((name: string, a: any, b: any) => { handlers[name] = b ?? a }) as any)
  const set = (path: string, data: any) => { docs.set(path, data); versions.set(path, (versions.get(path) ?? 0) + 1) }
  return { $, docs, writes, timers, handlers, set, project: () => docs.get(`projects/${PROJECT}`), saved: () => writes.filter(op => op.path === `projects/${PROJECT}`) }
}

test('forgets the check-ins of threads that stopped listening hours ago', async () => {
  const w = world()
  const was = (v: string, said: number, until: number) => ({ v, at: at(said), until: at(until) })
  w.set(`projects/${PROJECT}`, { name: 'P', reporters: { [id('old1')]: was('0.41.0', -9 * HOUR, -8 * HOUR), [id('old2')]: was('0.44.0', -3 * HOUR, -2.5 * HOUR), [id('idle')]: was('0.41.0', -4 * MIN, 50 * MIN), [id('late')]: was('0.44.0', -100 * MIN, -40 * MIN) } })
  await report(w.$)
  expect(Object.keys(w.project().reporters).sort()).toEqual([id('idle'), id('late'), id('own')].sort())
  // Only those are named: a thread that checks in at the same moment keeps what it wrote.
  expect(Object.keys(w.saved().at(-1).data.reporters).sort()).toEqual([id('old1'), id('old2'), id('own')].sort())
})
test('keeps the last check-in with the newest plugin, so that the page still knows that it was installed', async () => {
  const w = world()
  const was = (v: string, said: number) => ({ v, at: at(said), until: at(said + HOUR) })
  w.set(`projects/${PROJECT}`, { name: 'P', reporters: { [id('a')]: was('9.2.0', -30 * HOUR), [id('b')]: was('9.10.0', -50 * HOUR), [id('c')]: was('9.10.0', -40 * HOUR), [id('d')]: was('9.9.0', -20 * HOUR) } })
  await report(w.$)
  expect(Object.keys(w.project().reporters).sort()).toEqual([id('c'), id('own')].sort())
})
test('leaves check-ins alone that it cannot read as such', async () => {
  const w = world()
  w.set(`projects/${PROJECT}`, { name: 'P', reporters: 'none' })
  await report(w.$)
  expect(Object.keys(w.project().reporters)).toEqual([id('own')])
})

test('keeps the whole document of a project with hundreds of threads under its size limit', async () => {
  const w = world({ threads: 700, body: `Start of it. ${'The colours stay as they are. '.repeat(400)}\n\n**Questions**\n1. Which colour do you want?` })
  for (let n = 0; n < 12; n++) await report(w.$)
  const doc = w.project()
  expect(doc.threads.length).toBe(700)
  expect(doc.raw.length).toBe(31)
  expect(bytes(doc) <= 256_000).toBe(true)
  // The end of a reply is where its question is.
  expect(doc.raw.every((r: any) => /[?]$/.test(r.reply.text))).toBe(true)
})
test('keeps replies whole while the document has room', async () => {
  const w = world({ threads: 40, body: `Start of it. ${'The colours stay as they are. '.repeat(150)}\n\n**Questions**\n1. Which colour do you want?` })
  for (let n = 0; n < 6; n++) await report(w.$)
  expect(w.project().raw.length).toBe(31)
  expect(w.project().raw.some((r: any) => r.short)).toBe(false)
})

const reportsOf = (w: ReturnType<typeof world>) => w.saved().length
async function fire(w: ReturnType<typeof world>): Promise<void> {
  // Shortest wait first, as a clock would.
  for (const t of w.timers.splice(0).sort((a, b) => a.ms - b.ms)) { t.run(); for (let i = 0; i < 40; i++) await new Promise(r => setTimeout(r, 1)) }
}
test('leaves out the second look of a turn when a later turn brings its own', async () => {
  const w = world()
  await w.handlers['turn.start'](w.$, {}, async () => undefined)
  await w.handlers['turn.complete'](w.$, {}, async () => undefined)
  // The end of a turn also plans a reading of the limits, a minute later.
  expect(w.timers.map(t => t.ms).filter(ms => ms <= 25_000)).toEqual([2_000, 25_000, 2_000, 25_000])
  await fire(w)
  expect(reportsOf(w)).toBe(3)
})
test('still looks twice after the last turn', async () => {
  const w = world()
  await w.handlers['turn.start'](w.$, {}, async () => undefined)
  await fire(w)
  expect(reportsOf(w)).toBe(2)
})
test('a ticked step does not take the second look away', async () => {
  const w = world()
  await w.handlers['turn.start'](w.$, {}, async () => undefined)
  await w.handlers['tool.call'](w.$, {}, async () => undefined)
  expect(w.timers.map(t => t.ms)).toEqual([2_000, 25_000, 1_500])
  await fire(w)
  expect(reportsOf(w)).toBe(3)
})
test('makes one report at a time, and one more for all that was asked meanwhile', async () => {
  const w = world()
  for (let n = 0; n < 4; n++) await w.handlers['tool.call'](w.$, {}, async () => undefined)
  for (const t of w.timers.splice(0)) t.run()
  for (let i = 0; i < 200; i++) await new Promise(r => setTimeout(r, 1))
  expect(reportsOf(w)).toBe(2)
})

const LIMITS = [{ kind: 'five_hour', percentUsed: 41.5, resetsAt: '2030-03-01T15:00:00Z' }]
const fullDay = () => Object.fromEntries(Array.from({ length: 400 }, (_, i) => [`${i}_other`, { at: at(-HOUR), project: PROJECT, limits: [{ kind: 'five_hour', used: 12, resetsAt: '2030-03-01T15:00:00Z' }, { kind: 'seven_day', used: 40, resetsAt: '2030-03-05T15:00:00Z' }], tokens: { input_tokens: 123_456, output_tokens: 123_456, cache_write_tokens: 123_456, cache_read_tokens: 123_456 }, work: {} }]))
test('goes on in another document when the readings of a day are nearly full', async () => {
  const w = world({ limits: LIMITS })
  await report(w.$)
  w.set(`usage/${day()}`, fullDay())
  expect(bytes(w.docs.get(`usage/${day()}`)) > 120_000).toBe(true)
  expect(await reading(w.$)).toBe('read 1 limits')
  const first = w.docs.get(`usage/${day()}`), second = w.docs.get(`usage/${day()}-2`)
  expect(first.more).toBe(true)
  expect(Object.keys(first).length).toBe(401)
  expect(Object.values<any>(second).map(r => r.limits[0].used)).toEqual([41.5])
  // The next reading of the same five minutes replaces that row where it is.
  now += 61_000
  await reading(w.$)
  expect(Object.keys(w.docs.get(`usage/${day()}-2`)).length).toBe(1)
  expect(w.docs.has(`usage/${day()}-3`)).toBe(false)
})
test('saves a reading in the first document while it has room', async () => {
  const w = world({ limits: LIMITS })
  await report(w.$)
  await reading(w.$)
  expect(Object.keys(w.docs.get(`usage/${day()}`)).length).toBe(1)
  expect(w.docs.get(`usage/${day()}`).more).toBe(undefined)
  expect(w.docs.has(`usage/${day()}-2`)).toBe(false)
})
test('reads every document of a day to learn when a used-up limit resets', async () => {
  const w = world()
  await w.handlers['turn.start'](w.$, {}, async () => undefined)
  await report(w.$)
  const reset = now + 3 * HOUR
  w.set(`usage/${day()}`, { ...fullDay(), more: true })
  w.set(`usage/${day()}-2`, { x_other: { at: at(0), limits: [{ kind: 'five_hour', used: 100, resetsAt: new Date(reset).toISOString() }] } })
  now += 52 * MIN
  await refresh(w.$)
  // It listens until shortly after the reset, which only the second document tells.
  expect(Date.parse(w.project().reporters[id('own')].until) > reset).toBe(true)
})
