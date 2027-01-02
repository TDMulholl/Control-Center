import { expect, test } from 'claude-code/testing'
import { report } from '../hooks/register'

// A project's document holds 256 KB. Threads that are asleep go to documents of their own, asleep/<project>, so that a project
// can have any number of them.
const MOST = 262_144
const K = '01AbCdEfGhJkMnPqRsTuVwXy'
const PROJECT = `chan_${K}`
const MAIN = `projects/${PROJECT}`
const PUT = `asleep/${PROJECT}`
const id = (x: string) => `cmsg_${K}${x}`
const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR
const size = (data: unknown) => new TextEncoder().encode(JSON.stringify(data)).length
const isDelete = (v: any): boolean => v !== null && typeof v === 'object' && v.__delete__ === true
// A merge as the page's database does it.
function merged(old: any, data: any): any {
  const out: any = { ...old }
  for (const [k, v] of Object.entries<any>(data)) {
    if (isDelete(v)) delete out[k]
    else if (v !== null && typeof v === 'object' && !Array.isArray(v)) out[k] = merged(old?.[k] !== null && typeof old?.[k] === 'object' && !Array.isArray(old[k]) ? old[k] : {}, v)
    else out[k] = v
  }
  return out
}

type Row = { id: string; body?: string; resolved?: boolean; state?: string; active?: number; done?: number; on?: boolean; archived?: boolean; title?: string; noSession?: boolean }
let now = Date.parse('2031-05-01T10:00:00Z')
const at = (ms: number) => new Date(now + ms).toISOString()
const iso = (ms: number) => new Date(ms).toISOString()
// A project with this thread and those asked for. Each world is later than the last, so that it is a session of its own.
function world(rows: Row[], { reads = true } = {}) {
  now += 30 * MIN
  const start = now
  const w = { rows, docs: new Map<string, any>(), versions: new Map<string, number>(), writes: [] as any[], calls: [] as { tool: string; args: any }[], refuse: undefined as undefined | ((op: any) => boolean) }
  const sorted = () => [{ id: 'own', state: 'working', active: now - start } as Row, ...w.rows].map(r => ({ thread_id: id(r.id), ...(r.noSession ? {} : { session_id: `cse_${r.id}` }), title: r.title ?? `Thread ${r.id}`, state: r.state ?? 'done', resolved: r.resolved, resolved_at: r.resolved ? iso(start + (r.done ?? -HOUR)) : undefined, created_at: iso(start - 9 * DAY), last_activity_at: iso(start + (r.active ?? -2 * HOUR)), status: r.archived ? 'archived' : 'active' }))
    .sort((a, b) => Math.max(Date.parse(b.last_activity_at), Date.parse(b.resolved_at ?? '') || 0) - Math.max(Date.parse(a.last_activity_at), Date.parse(a.resolved_at ?? '') || 0))
  const answers: Record<string, (args: any) => string[]> = {
    list_artifacts: () => ['{"artifacts":[{"slug":"page-1","title":"Control Center","rel":"mine"}]}'],
    list_threads: a => { const all = sorted(), from = Number(a.cursor) || 0; return [JSON.stringify({ sessions: all.slice(from, from + 100), next_cursor: from + 100 < all.length ? String(from + 100) : '' })] },
    read_thread: a => [JSON.stringify({ messages: [{ id: 'm1', author: 'agent', created_at: at(-3 * HOUR), body: w.rows.find(r => id(r.id) === a.thread_id)?.body ?? `Reply of ${a.thread_id}` }] })],
    get_session: a => { const r = w.rows.find(r => `session_${r.id}` === a.session_id); return [JSON.stringify({ ccr: { id: a.session_id ?? 'session_own', parent_session_id: 'session_main', ...(a.session_id ? { connection_status: r?.on || !r ? 'connected' : 'disconnected', session_context: { model: 'claude-opus-5-5', effort_level: 'high' } } : {}) } })] },
    db_get: a => [JSON.stringify(w.docs.has(a.path) ? { exists: true, version: w.versions.get(a.path) } : { exists: false }), JSON.stringify(w.docs.get(a.path) ?? {})],
    db_write: a => {
      for (const op of a.ops) if (w.docs.has(op.path) && op.ifVersion !== w.versions.get(op.path)) throw new Error('version_mismatch')
      const next = a.ops.map((op: any) => [op.path, merged(w.docs.get(op.path) ?? {}, op.data)])
      if (a.ops.some((op: any) => w.refuse?.(op)) || next.some(([, data]: any) => size(data) > MOST) || size(a.ops) > 960_000) throw new Error('refused')
      for (const [path, data] of next) { w.docs.set(path, data); w.versions.set(path, (w.versions.get(path) ?? 0) + 1) }
      w.writes.push(...a.ops)
      return ['{}']
    },
  }
  const $: any = {
    clock: { now: async () => now, after: () => undefined, every: () => undefined, sleep: async () => undefined },
    fs: { read: async () => '<title>Control Center</title>', exists: async () => false },
    plugin: { root: '' },
    store: { get: async () => undefined, set: async () => undefined },
    session: { messages: async () => [], usage: async () => ({ rateLimits: [] }), info: async () => ({}) },
    mcp: { call: async (_: string, tool: string, args: any) => { w.calls.push({ tool, args }); try { return { content: (answers[tool]?.(args) ?? ['{}']).map(text => ({ type: 'text', text })) } } catch (error) { return { content: [{ type: 'text', text: String(error) }], isError: true } } } },
  }
  const set = (path: string, data: any) => { w.docs.set(path, data); w.versions.set(path, (w.versions.get(path) ?? 0) + 1) }
  if (reads) set('sync/page', { version: '9.0', readsAsleep: true })
  const short = (x: string) => x.slice(29)
  return Object.assign(w, {
    $, set, start,
    main: () => (w.docs.get(MAIN)?.threads ?? []).map((t: any) => short(t.id)),
    put: () => Object.fromEntries([...w.docs].filter(([path]) => path.startsWith(PUT)).flatMap(([, data]) => Object.entries<any>(data).filter(([k]) => k !== 'more').map(([k, r]) => [short(k), r]))),
    report: async (later = MIN) => { now += later; w.writes.length = w.calls.length = 0; return report($) },
    asked: (tool: string) => w.calls.filter(c => c.tool === tool),
  })
}

test('puts a resolved thread away once its machine is off', async () => {
  const w = world([{ id: 'open', active: -5 * MIN }, { id: 'done', resolved: true }])
  await w.report()
  expect(w.main()).toEqual(['own', 'open'])
  const t = now - MIN
  expect(w.put()).toEqual({ done: { title: 'Thread done', state: 'done', resolved: true, lastActivity: iso(t - 2 * HOUR), resolvedAt: iso(t - HOUR), createdAt: iso(t - 9 * DAY), off: iso(now), model: 'claude-opus-5-5', effort: 'high' } })
  // Its notes go along.
  const main = w.docs.get(MAIN)
  expect(Object.keys(main.machines).sort()).toEqual([id('open'), id('own')].sort())
  expect(Object.keys(main.contexts).sort()).toEqual([id('open'), id('own')].sort())
})
test('keeps a resolved thread with the others while its machine is on', async () => {
  const w = world([{ id: 'done', resolved: true, on: true }])
  await w.report()
  expect(w.main()).toEqual(['own', 'done'])
  expect(w.put()).toEqual({})
  w.rows[0]!.on = false
  await w.report()
  expect(w.main()).toEqual(['own'])
  expect(Object.keys(w.put())).toEqual(['done'])
})
test('puts one away that was archived, or that has no session', async () => {
  const w = world([{ id: 'arch', resolved: true, archived: true }, { id: 'none', resolved: true, noSession: true }])
  await w.report()
  expect(w.main()).toEqual(['own'])
  expect(w.put().arch.off).toBe(iso(now))
  expect('off' in w.put().none).toBe(false)
})
test('does not touch what was put away when nothing changed, and asks nothing about it', async () => {
  const w = world([{ id: 'a', resolved: true }, { id: 'b', resolved: true, archived: true }])
  await w.report()
  await w.report()
  expect(w.writes.map(op => op.path)).toEqual([MAIN])
  expect(w.asked('get_session').some(c => c.args.session_id === 'session_a')).toBe(false)
  expect(w.asked('db_get').some(c => c.args.path.startsWith('asleep/'))).toBe(false)
  expect(w.main()).toEqual(['own'])
  expect(Object.keys(w.docs.get(MAIN).machines)).toEqual([id('own')])
})
test('looks again now and then at what was put away, because another thread may have changed it', async () => {
  const w = world([{ id: 'a', resolved: true }])
  await w.report()
  w.docs.delete(PUT)
  await w.report(11 * MIN)
  expect(w.main()).toEqual(['own'])
  expect(Object.keys(w.put())).toEqual(['a'])
})
test('puts nothing away while the page cannot read it, and puts back what was', async () => {
  const w = world([{ id: 'a', resolved: true }], { reads: false })
  await w.report()
  expect(w.main()).toEqual(['own', 'a'])
  expect(w.put()).toEqual({})
  w.set('sync/page', { version: '9.0', readsAsleep: true })
  await w.report(11 * MIN)
  expect(w.main()).toEqual(['own'])
  // An older page was opened, which writes its version alone.
  w.set('sync/page', { version: '2.40' })
  await w.report(11 * MIN)
  expect(w.main()).toEqual(['own', 'a'])
})
test('leaves a thread where it was when it cannot be put away', async () => {
  const w = world([{ id: 'a', resolved: true }])
  w.refuse = op => op.path.startsWith('asleep/')
  await w.report()
  expect(w.main()).toEqual(['own', 'a'])
  expect(w.docs.get(MAIN).machines[id('a')].is).toBe('disconnected')
  w.refuse = undefined
  await w.report()
  expect(w.main()).toEqual(['own'])
  expect(Object.keys(w.put())).toEqual(['a'])
})
test('a thread is never in neither place, also when the project cannot be saved', async () => {
  const w = world([{ id: 'a', resolved: true, on: true }])
  await w.report()
  w.rows[0]!.on = false
  w.refuse = op => op.path === MAIN
  await w.report().catch(() => undefined)
  expect(w.main()).toEqual(['own', 'a'])
  expect(Object.keys(w.put())).toEqual(['a'])
  w.refuse = undefined
  await w.report()
  expect(w.main()).toEqual(['own'])
})
test('a thread that was opened again is back with the others, and what waited before counts as done with', async () => {
  const w = world([{ id: 'a', resolved: true }])
  await w.report()
  const was = w.put().a.resolvedAt
  w.rows[0] = { id: 'a', active: 30_000 }
  await w.report()
  expect(w.main().sort()).toEqual(['a', 'own'])
  expect(w.put()).toEqual({})
  expect(w.docs.get(MAIN).raw.find((r: any) => r.id === id('a')).after).toBe(was)
})
test('knows when it was resolved also when another thread put it away', async () => {
  const w = world([{ id: 'other', active: -5 * MIN }])
  await w.report()
  const resolvedAt = at(-5 * MIN)
  w.set(PUT, { [id('b')]: { title: 'Thread b', state: 'done', resolved: true, lastActivity: at(-HOUR), resolvedAt, createdAt: at(-DAY), off: at(-4 * MIN) } })
  w.rows.push({ id: 'b', active: 30_000 })
  await w.report()
  expect(w.docs.get(MAIN).raw.find((r: any) => r.id === id('b')).after).toBe(resolvedAt)
  expect(w.put()).toEqual({})
})
test('a time it remembers of an earlier end does not replace a later one', async () => {
  const w = world([{ id: 'a', resolved: true }])
  await w.report()
  // Meanwhile others saw it opened, resolved and opened again.
  const later = at(10_000)
  w.docs.delete(PUT)
  const main = w.docs.get(MAIN)
  w.set(MAIN, { ...main, threads: [...main.threads, { id: id('a'), title: 'Thread a', state: 'done', resolved: false, lastActivity: at(20_000), resolvedAt: '', createdAt: '' }], raw: [...main.raw, { id: id('a'), key: 'x', after: later }] })
  w.rows[0] = { id: 'a', active: 50_000 }
  await w.report()
  expect(w.docs.get(MAIN).raw.find((r: any) => r.id === id('a')).after).toBe(later)
})
test('one that was resolved again, or renamed, has one row with nothing left of the old one', async () => {
  const w = world([{ id: 'a', resolved: true }, { id: 'b', resolved: true, title: 'Old name' }])
  await w.report()
  w.rows[0] = { id: 'a', resolved: true, active: 20_000, done: 30_000, noSession: true }
  w.rows[1]!.title = 'New name'
  await w.report()
  expect(w.main()).toEqual(['own'])
  expect('off' in w.put().a).toBe(false)
  expect(w.put().b.title).toBe('New name')
  expect(typeof w.put().b.off).toBe('string')
})
test('one that was deleted in Claude goes from there too', async () => {
  const w = world([{ id: 'a', resolved: true }, { id: 'b', resolved: true }])
  await w.report()
  w.rows.shift()
  await w.report()
  expect(Object.keys(w.put())).toEqual(['b'])
})
test('makes the project small again after a thread with an older plugin wrote all of it', async () => {
  const w = world([{ id: 'a', resolved: true }])
  await w.report()
  const main = w.docs.get(MAIN)
  w.set(MAIN, { ...main, threads: [...main.threads, { id: id('a'), title: 'Thread a', state: 'done', resolved: true }], machines: { ...main.machines, [id('a')]: { is: 'disconnected', at: at(0), active: 'x' } }, contexts: { ...main.contexts, [id('a')]: { model: 'm' } } })
  await w.report()
  expect(w.main()).toEqual(['own'])
  expect(Object.keys(w.docs.get(MAIN).machines)).toEqual([id('own')])
  expect(Object.keys(w.docs.get(MAIN).contexts)).toEqual([id('own')])
})
test('an older list of threads changes nothing in the project', async () => {
  const w = world([{ id: 'a', resolved: true, on: true }])
  await w.report()
  const main = w.docs.get(MAIN)
  w.rows[0]!.on = false
  w.set(MAIN, { ...main, listedAt: at(MIN + 30_000), threads: main.threads.map((t: any) => ({ ...t, title: 'Newer' })) })
  await w.report()
  expect(w.docs.get(MAIN).threads.every((t: any) => t.title === 'Newer')).toBe(true)
  expect(Object.keys(w.docs.get(MAIN).machines).sort()).toEqual([id('a'), id('own')].sort())
})
test('a resolved thread that Claude says nothing about for a day is put away without a word on its machine', async () => {
  const w = world([{ id: 'new', resolved: true }, { id: 'old', resolved: true, active: -3 * DAY, done: -2 * DAY }])
  const call = w.$.mcp.call
  w.$.mcp.call = (s: string, tool: string, args: any) => (tool === 'get_session' && /new|old/.test(args.session_id) ? { content: [{ type: 'text', text: 'not found' }], isError: true } : call(s, tool, args))
  await w.report()
  expect(w.main()).toEqual(['own', 'new'])
  expect('off' in w.put().old).toBe(false)
})
test('asks about the machines of threads that need it, also when the newest ones do not', async () => {
  const w = world([...Array.from({ length: 40 }, (_, i) => ({ id: `n${i}`, active: -10 * MIN })), ...Array.from({ length: 20 }, (_, i) => ({ id: `r${i}`, resolved: true, active: -5 * HOUR, done: -4 * HOUR }))])
  await w.report()
  expect(w.asked('get_session').filter(c => c.args.session_id).length <= 32).toBe(true)
  await w.report()
  await w.report()
  expect(Object.keys(w.put()).length).toBe(20)
})
test('puts a thread away that is not resolved once it was quiet for an hour, with its newest messages', async () => {
  const w = world([{ id: 'late', active: -50 * MIN }, { id: 'on', on: true }, { id: 'work', state: 'working' }, { id: 'a', body: 'All done.\n\n**Spark abc123**' }])
  await w.report()
  expect(w.main()).toEqual(['own', 'late', 'on', 'work'])
  const { raw, ...row } = w.put().a
  expect(row).toEqual({ title: 'Thread a', state: 'done', lastActivity: iso(now - MIN - 2 * HOUR), resolvedAt: '', createdAt: iso(now - MIN - 9 * DAY), off: iso(now), model: 'claude-opus-5-5', effort: 'high' })
  expect(raw.reply.text).toBe('All done.\n\n**Spark abc123**')
  expect(w.docs.get(MAIN).raw.some((r: any) => r.id === id('a'))).toBe(false)
  await w.report()
  expect(w.writes.map(op => op.path)).toEqual([MAIN])
  expect(w.asked('read_thread').some(c => c.args.thread_id === id('a'))).toBe(false)
  await w.report(15 * MIN)
  expect(Object.keys(w.put()).sort()).toEqual(['a', 'late'])
})
test('a thread that wakes up is back with the others, with what is remembered of it', async () => {
  const w = world([{ id: 'a', body: 'All done.\n\n**Spark abc123**' }])
  await w.report()
  w.rows[0] = { id: 'a', active: 30_000, state: 'working', body: 'I go on.' }
  await w.report()
  expect(w.main().sort()).toEqual(['a', 'own'])
  expect(w.put()).toEqual({})
  const row = w.docs.get(MAIN).raw.find((r: any) => r.id === id('a'))
  expect(row.reply.text).toBe('I go on.')
  expect(row.spark).toBe('Spark abc123')
})
test('nothing stays of older messages when a thread goes to sleep again', async () => {
  const w = world([{ id: 'a', body: JSON.stringify({ kind: 'error', code: 'init_container_limit', text: 'Too many.' }) }])
  await w.report()
  expect(w.put().a.raw.error.code).toBe('init_container_limit')
  // Its old row could not be taken out when it woke up.
  w.rows[0] = { id: 'a', active: 30_000, state: 'working', body: 'I go on.' }
  w.refuse = op => op.path === PUT
  await w.report()
  w.rows[0] = { id: 'a', active: 40_000, body: 'Done now.' }
  w.refuse = undefined
  await w.report(70 * MIN)
  expect(w.main()).toEqual(['own'])
  expect(w.put().a.raw.reply.text).toBe('Done now.')
  expect('error' in w.put().a.raw).toBe(false)
})
const older = (ms: number) => ({ [id('elder')]: { v: '0.48.0', at: at(0), until: at(ms) } })
test('while a thread with an older plugin listens, those with messages stay with the others, without reading them again', async () => {
  const w = world([{ id: 'a' }, { id: 'b', resolved: true }])
  await w.report()
  expect(w.main()).toEqual(['own'])
  const main = w.docs.get(MAIN)
  w.set(MAIN, { ...main, reporters: { ...main.reporters, ...older(HOUR) } })
  await w.report()
  expect(w.main()).toEqual(['own', 'a'])
  expect(w.docs.get(MAIN).raw.map((r: any) => r.id)).toEqual([id('own'), id('a')])
  expect(w.docs.get(MAIN).machines[id('a')].is).toBe('disconnected')
  expect(w.docs.get(MAIN).contexts[id('a')].model).toBe('claude-opus-5-5')
  expect(w.asked('read_thread').some(c => c.args.thread_id === id('a'))).toBe(false)
  // It stopped listening.
  await w.report(61 * MIN)
  expect(w.main()).toEqual(['own'])
  expect(w.writes.map(op => op.path)).toEqual([MAIN])
})
test('says that it knows about them, so that a newer thread does not take it for an older one', async () => {
  const w = world([])
  await w.report()
  expect(w.docs.get(MAIN).reporters[id('own')].sleeps).toBe(true)
})
test('reads sleeping threads again after the setting for long replies changed, without waking them', async () => {
  const w = world(Array.from({ length: 30 }, (_, i) => ({ id: `a${i}` })))
  for (let n = 0; n < 4; n++) await w.report()
  expect(w.main()).toEqual(['own'])
  w.set('prefs/reading', { keep: 3000 })
  const seen = new Set<string>()
  for (let n = 0; n < 4; n++) { await w.report(); expect(w.main()).toEqual(['own']); for (const c of w.asked('read_thread')) seen.add(c.args.thread_id) }
  expect(seen.size).toBe(31)
  expect(Object.values<any>(w.put()).every(r => r.raw.key.endsWith(' 3000'))).toBe(true)
  await w.report()
  expect(w.asked('read_thread').length).toBe(1)
})
test('a thread in the line for room stays in it while it is asleep', async () => {
  const w = world([{ id: 'a', state: 'blocked' }])
  const call = w.$.mcp.call
  w.$.mcp.call = (s: string, tool: string, args: any) => (tool === 'read_thread' && args.thread_id === id('a') ? { content: [{ type: 'text', text: JSON.stringify({ messages: [{ id: 'e', author: 'agent', created_at: iso(now - 2 * HOUR), body: JSON.stringify({ kind: 'error', code: 'init_container_limit', text: 'Too many.' }) }] }) }] } : call(s, tool, args))
  await w.report()
  expect(Object.keys(w.put())).toEqual(['a'])
  await w.report()
  await w.report()
  expect(Object.keys(w.docs.get('sync/queue') ?? {})).toEqual([id('a')])
})
test('fills the room that threads leave when they wake up', async () => {
  const body = 'The colours stay as they are. '.repeat(190)
  const w = world(Array.from({ length: 60 }, (_, i) => ({ id: `a${i}`, body })))
  for (let n = 0; n < 7; n++) await w.report()
  expect(Object.keys(w.put()).length).toBe(60)
  const parts = () => [...w.docs.keys()].filter(path => path.startsWith(PUT)).length
  const before = parts()
  expect(before >= 2).toBe(true)
  for (let round = 0; round < 12; round++) {
    for (let i = 0; i < 10; i++) w.rows[(round * 10 + i) % 60]!.active = now + 30_000 - w.start
    await w.report()
    await w.report(61 * MIN)
  }
  expect(Object.keys(w.put()).length).toBe(60)
  expect(parts() <= before + 1).toBe(true)
  expect([...w.docs.values()].every(data => size(data) <= MOST)).toBe(true)
})
test('too many threads for one document are kept apart also for an older page or plugin', async () => {
  const w = world(Array.from({ length: 900 }, (_, i) => ({ id: `r${i}`, resolved: true, archived: true, active: -(i + 3) * HOUR, done: -(i + 2) * HOUR })), { reads: false })
  await w.report()
  expect(w.main()).toEqual(['own'])
  expect(Object.keys(w.put()).length).toBe(900)
})
test('a project with 3,000 threads fits, and none is missing', async () => {
  const w = world([...Array.from({ length: 60 }, (_, i) => ({ id: `o${i}`, active: -20 * MIN })), ...Array.from({ length: 2940 }, (_, i) => ({ id: `r${i}`, resolved: true, archived: true, active: -(i + 3) * HOUR, done: -(i + 2) * HOUR, title: `A thread about the map of the city, number ${i}` }))])
  await w.report()
  expect(w.main().length).toBe(61)
  expect(Object.keys(w.put()).length).toBe(2940)
  expect([...w.docs.values()].every(data => size(data) <= MOST)).toBe(true)
  expect(w.docs.get(PUT).more).toBe(true)
  await w.report()
  expect(w.writes.map(op => op.path)).toEqual([MAIN])
})
test('reads a long list of threads only until what it already knew', async () => {
  const w = world(Array.from({ length: 1500 }, (_, i) => ({ id: `r${i}`, resolved: true, archived: true, active: -(i + 3) * HOUR, done: -(i + 2) * HOUR })))
  await w.report()
  expect(w.asked('list_threads').length).toBe(16)
  await w.report()
  expect(w.asked('list_threads').length).toBe(1)
  expect(Object.keys(w.put()).length).toBe(1500)
  // One from the end of the list was opened again by a message.
  w.rows[1400] = { id: 'r1400', active: 2.5 * MIN }
  await w.report()
  expect(w.asked('list_threads').length).toBe(1)
  expect(w.main().sort()).toEqual(['own', 'r1400'])
  expect(Object.keys(w.put()).length).toBe(1499)
  // What changes without a word, such as a name, is seen when the whole list is read again.
  w.rows[1300]!.title = 'Another name'
  await w.report(11 * MIN)
  expect(w.asked('list_threads').length).toBe(16)
  expect(w.put().r1300.title).toBe('Another name')
})
