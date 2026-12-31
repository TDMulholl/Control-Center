import { expect, test } from 'claude-code/testing'
import { chatRow, keepTokens, report, saveTokens } from '../hooks/register'
import { better, Keeper, Tally } from '../hooks/tokens'

const line = (id: string, at: string, o: any = {}) => JSON.stringify({ type: 'assistant', requestId: id, timestamp: at, effort: 'medium', ...o.line, message: { model: 'claude-opus-5-6', content: [{ type: 'text', text: 'Secret words' }], usage: { input_tokens: 1, cache_creation_input_tokens: 10, cache_read_input_tokens: 100, output_tokens: 5, ...o.usage }, ...o.message } }) + '\n'
const rows = (...texts: string[]) => { const t = new Tally(); for (const x of texts) t.add(x, 'main'); return t.rows() }
const T = '2030-01-15T13:'

test('counts a request once, however many lines it has', () => {
  const r = rows(line('a', T + '10:00.000Z') + line('a', T + '10:01.000Z') + line('a', T + '10:02.000Z'))
  expect([...r.keys()]).toEqual(['2030-01-15 13'])
  expect(r.get('2030-01-15 13')).toEqual({ n: 1, c: [['claude-opus-5-6', 'medium', '', '', '', '', 1, 10, 100, 5, 0, 0, 1]] })
})
test('tells what was saved for five minutes only', () => {
  const r = rows(line('a', T + '10:00.000Z', { usage: { cache_creation: { ephemeral_5m_input_tokens: 7, ephemeral_1h_input_tokens: 3 } } }) + line('b', T + '11:00.000Z'))
  expect(r.get('2030-01-15 13')).toEqual({ n: 2, c: [['claude-opus-5-6', 'medium', '', '', '', '', 2, 20, 200, 10, 0, 0, 2, 7]] })
})
test('puts each request in its own hour', () => {
  const r = rows(line('a', T + '59:59.000Z') + line('b', '2030-01-15T14:01:00.000Z'))
  expect([...r.keys()]).toEqual(['2030-01-15 13', '2030-01-15 14'])
})
test('keeps models, efforts, skills, plugins, connectors and agents apart', () => {
  const r = rows(line('a', T + '01:00.000Z') + line('b', T + '02:00.000Z', { line: { effort: 'high' } }) + line('c', T + '03:00.000Z', { line: { attributionSkill: 'kit:draw', attributionPlugin: 'kit', attributionMcpServer: 'files', attributionAgent: 'Explore' } })).get('2030-01-15 13')!
  expect(r.n).toBe(3)
  expect(r.c.map(x => x.slice(0, 6))).toEqual([['claude-opus-5-6', 'medium', '', '', '', ''], ['claude-opus-5-6', 'high', '', '', '', ''], ['claude-opus-5-6', 'medium', 'kit:draw', 'kit', 'files', 'Explore']])
})
test('tells what is read again after more than an hour', () => {
  const first = line('a', '2030-01-15T10:00:00.000Z', { usage: { input_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 150_000 } })
  const again = (at: string, written = 100_000) => line('b', at, { usage: { cache_creation_input_tokens: written } })
  const cold = (text: string) => [...rows(first + text).values()].at(-1)!.c[0]![10]
  expect(cold(again('2030-01-15T11:01:00.000Z'))).toBe(100_000)
  expect(cold(again('2030-01-15T10:59:00.000Z'))).toBe(0)
  expect(cold(again('2030-01-15T11:01:00.000Z', 75_000))).toBe(0)
})
test('tells what very long conversations re-read', () => {
  const long = (read: number) => [...rows(line('a', T + '00:00.000Z', { usage: { input_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: read } })).values()][0]!.c[0]![11]
  expect(long(200_001)).toBe(200_001)
  expect(long(200_000)).toBe(0)
})
test('waits for the rest of a line, and skips what it cannot read', () => {
  const a = line('a', T + '00:00.000Z')
  const r = rows('not json with "usage" and "assistant"\n' + a.slice(0, 90), a.slice(90), line('b', T + '01:00.000Z', { message: { model: '<synthetic>' } }), line('c', 'no time'))
  expect([...r.values()].map(x => x.n)).toEqual([1])
})
test('keeps the parts of two files apart', () => {
  const t = new Tally(), a = line('a', T + '00:00.000Z'), b = line('b', T + '01:00.000Z')
  t.add(a.slice(0, 50), 'main'); t.add(b, 'agent'); t.add(a.slice(50), 'main')
  expect([...t.rows().values()][0]!.n).toBe(2)
  expect(t.total()).toEqual([2, 20, 200, 10])
})
test('a shorter record never replaces a longer one', () => {
  expect(better({ n: 5, c: [['a']] }, { n: 5, c: [['b']] })).toBe(true)
  expect(better({ n: 5 }, { n: 3 })).toBe(false)
  expect(better({ n: 5 }, { n: 5 })).toBe(false)
  expect(better({ n: 5 }, { n: 6 })).toBe(true)
  expect(better(undefined, { n: 1 })).toBe(true)
})
test('takes the connector from whichever line of a request names it', () => {
  const at = T + '00:00.000Z', c = rows(line('a', at), line('a', at, { line: { attributionMcpServer: 'files' } }), line('a', at, { line: { attributionMcpServer: 'mail' } })).get('2030-01-15 13')!.c
  expect(c).toEqual([['claude-opus-5-6', 'medium', '', '', 'files', '', 1, 10, 100, 5, 0, 0, 1]])
})

// Saving. Files and documents live in memory, and documents merge as Claude's do.
const K = '01AbCdEfGhJkMnPqRsTuVwXy'
const PROJECT = `chan_${K}`, OWN = `cmsg_${K}own`
const MIN = 60_000
const deep = (a: any, b: any): any => (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b) ? Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, k in b ? (k in a ? deep(a[k], b[k]) : b[k]) : a[k]])) : b)
function world(o: any = {}) {
  const w: any = { now: Date.parse('2030-01-15T13:30:00Z'), files: new Map<string, string>(), docs: new Map<string, any>(), store: new Map<string, any>(), reads: [], writes: [], timers: [], fails: '', usage: {}, chat: undefined, ...o }
  const answers: any = {
    list_artifacts: () => [JSON.stringify({ artifacts: [{ slug: 'page', title: 'Control Center', rel: 'mine' }] })],
    list_threads: () => [JSON.stringify({ sessions: [{ thread_id: OWN, state: 'working', title: 'Fix the login', last_activity_at: new Date(w.now).toISOString(), session_id: 'session_ownabcdefgh' }] })],
    get_session: (a: any) => [JSON.stringify({ ccr: a.session_id === 'session_main5678' ? w.chat : { id: 'session_ownabcdefgh', parent_session_id: w.chat ? 'session_main5678' : undefined, external_metadata: { usage: w.usage } } })],
    db_get: (a: any) => [JSON.stringify(w.docs.has(a.path) ? { exists: true, version: 1 } : { exists: false }), JSON.stringify(w.docs.get(a.path) ?? {})],
    db_write: (a: any) => {
      if (w.fails && a.ops.some((x: any) => x.path.startsWith(w.fails))) throw new Error('refused')
      for (const x of a.ops) { w.writes.push(x); w.docs.set(x.path, x.op === 'set' ? x.data : deep(w.docs.get(x.path) ?? {}, x.data)) }
      return ['{}']
    },
  }
  w.$ = {
    clock: { now: async () => w.now, after: (ms: number, f: any) => { w.timers.push([ms, f]) }, every: () => undefined },
    fs: {
      stat: async (p: string) => { if (!w.files.has(p)) throw new Error('missing'); return { size: new TextEncoder().encode(w.files.get(p)).length } },
      read: async (p: string, r?: any) => { if (!w.files.has(p)) return '<title>Control Center</title>'; w.reads.push([p, r.offset, r.length]); return new TextDecoder().decode(new TextEncoder().encode(w.files.get(p)).slice(r.offset, r.offset + r.length)) },
      list: async (d: string) => { const f = [...w.files.keys()].filter((p: string) => p.startsWith(`${d}/`)); if (!f.length) throw new Error('missing'); return f.map((p: string) => ({ name: p.slice(d.length + 1), kind: 'file' })) },
      exists: async () => false,
    },
    plugin: { root: '' },
    store: { get: async (k: string) => w.store.get(k), set: async (k: string, v: any) => { w.store.set(k, v) } },
    session: { messages: async () => [], usage: async () => ({ rateLimits: [] }), info: async () => ({ transcriptPath: '/t/own.jsonl' }) },
    mcp: { call: async (_: string, tool: string, args: any) => ({ content: (answers[tool]?.(args) ?? ['{}']).map((text: string) => ({ type: 'text', text })) }) },
  }
  w.keeper = new Keeper()
  w.save = (project = PROJECT) => keepTokens(w.$, w.keeper, { project, thread: OWN })
  w.rows = (date = '2030-01-15') => w.docs.get(`tokens/${date}`) ?? {}
  return w
}
const OWNKEY = '13_abcdefgh'

test('saves a row for each hour, with names and counts only', async () => {
  const w = world()
  w.files.set('/t/own.jsonl', line('a', '2030-01-15T12:00:00.000Z') + line('b', T + '01:00.000Z'))
  await w.save()
  expect(w.rows()['12_abcdefgh'].n).toBe(1)
  expect(w.rows()[OWNKEY]).toEqual({ p: PROJECT, t: OWN, n: 1, c: [['claude-opus-5-6', 'medium', '', '', '', '', 1, 10, 100, 5, 0, 0, 1]] })
  expect(JSON.stringify([...w.docs])).not.toContain('Secret')
})
test('reads a large record in parts, then only what was added', async () => {
  const w = world(), pad = JSON.stringify({ type: 'user', x: 'é'.repeat(1000) }) + '\n'
  w.files.set('/t/own.jsonl', pad.repeat(4600) + line('a', T + '01:00.000Z'))
  await w.save()
  expect(w.reads.length).toBe(3)
  expect(w.rows()[OWNKEY].n).toBe(1)
  w.reads.length = 0
  const before = new TextEncoder().encode(w.files.get('/t/own.jsonl')).length
  w.files.set('/t/own.jsonl', w.files.get('/t/own.jsonl') + line('b', T + '02:00.000Z'))
  await w.save()
  expect(w.reads.map((r: any) => r[1])).toEqual([before])
  expect(w.rows()[OWNKEY].n).toBe(2)
})
test('writes nothing when there is no new request', async () => {
  const w = world()
  w.files.set('/t/own.jsonl', line('a', T + '01:00.000Z'))
  await w.save()
  const n = w.writes.length
  await w.save()
  expect(w.writes.length).toBe(n)
})
test('keeps a fuller row that was saved before', async () => {
  const w = world()
  w.docs.set('tokens/2030-01-15', { [OWNKEY]: { p: PROJECT, t: OWN, n: 9, c: [] } })
  w.files.set('/t/own.jsonl', line('a', T + '01:00.000Z'))
  await w.save()
  expect(w.rows()[OWNKEY].n).toBe(9)
  expect(w.writes.length).toBe(0)
})
test('counts each subagent under its name', async () => {
  const w = world()
  w.files.set('/t/own.jsonl', line('a', T + '01:00.000Z'))
  for (const x of ['x', 'y']) w.files.set(`/t/own/subagents/agent-${x}.jsonl`, line(x, T + '02:00.000Z', { line: { attributionAgent: x === 'x' ? 'Explore' : 'Plan' } }))
  w.files.set('/t/own/subagents/agent-x.meta.json', line('z', T + '02:00.000Z'))
  await w.save()
  expect(w.rows()[OWNKEY].c.map((c: any) => c[5]).sort()).toEqual(['', 'Explore', 'Plan'])
  expect(w.rows()[OWNKEY].n).toBe(3)
})
test('adds what only the session total knows, once', async () => {
  const w = world({ usage: { input_tokens: 0 } })
  w.files.set('/t/own.jsonl', line('a', T + '01:00.000Z'))
  await w.save()
  expect(w.rows()[OWNKEY].side).toBe(undefined)
  w.files.set('/t/own.jsonl', w.files.get('/t/own.jsonl') + line('b', T + '02:00.000Z'))
  w.usage = { input_tokens: 502, cache_write_tokens: 0, cache_read_tokens: 200, output_tokens: 15 }
  await w.save()
  expect(w.rows()[OWNKEY].side).toEqual([500, 0, 0, 5])
  w.now += 60 * MIN
  w.files.set('/t/own.jsonl', w.files.get('/t/own.jsonl') + line('c', '2030-01-15T14:02:00.000Z'))
  w.usage = { input_tokens: 603, cache_write_tokens: 0, cache_read_tokens: 300, output_tokens: 20 }
  await w.save()
  expect(w.rows()['14_abcdefgh'].side).toEqual([100, 0, 0, 0])
  expect(w.rows()[OWNKEY].side).toEqual([500, 0, 0, 5])
})
test('does not count a whole session again on a new machine', async () => {
  const w = world({ usage: { input_tokens: 90_000, cache_write_tokens: 5e6, cache_read_tokens: 5e7, output_tokens: 9e5 } })
  w.files.set('/t/own.jsonl', line('a', T + '01:00.000Z'))
  await w.save()
  expect(w.rows()[OWNKEY].side).toBe(undefined)
})
test('goes on in another document when one is nearly full', async () => {
  const w = world(), full = { p: PROJECT, t: 'x', n: 1, c: [['x'.repeat(125_000)]] }
  w.docs.set('tokens/2030-01-15', { '01_other': full })
  w.files.set('/t/own.jsonl', line('a', T + '01:00.000Z'))
  await w.save()
  expect(w.rows().more).toBe(true)
  expect(w.rows()[OWNKEY]).toBe(undefined)
  expect(w.rows('2030-01-15-2')[OWNKEY].n).toBe(1)
  w.files.set('/t/own.jsonl', w.files.get('/t/own.jsonl') + line('b', T + '02:00.000Z'))
  await w.save()
  expect(w.rows('2030-01-15-2')[OWNKEY].n).toBe(2)
  w.docs.set('tokens/2030-01-15-2', { ...w.rows('2030-01-15-2'), '02_other': full })
  w.files.set('/t/own.jsonl', w.files.get('/t/own.jsonl') + line('c', '2030-01-15T14:02:00.000Z'))
  await w.save()
  expect(w.rows('2030-01-15-3')['14_abcdefgh'].n).toBe(1)
})
test('saves again what could not be saved', async () => {
  const w = world({ fails: 'tokens/' })
  w.files.set('/t/own.jsonl', line('a', T + '01:00.000Z'))
  await w.save().catch(() => undefined)
  w.fails = ''
  await w.save()
  expect(w.rows()[OWNKEY].n).toBe(1)
})

const now = (sum: number, at = 1, o: any = {}) => ({ id: 'main5678', model: 'claude-a', effort: 'high', end: [sum, 0, 0, 0], at, ...o })
const put = (saved: any, use: any, last?: any) => { const r = chatRow(saved, use, last, PROJECT, 13); return { ...saved, ...r } }
const sum = (saved: any) => Object.values(saved).reduce((n: number, r: any) => n + r.c[0][6], 0)
test('counts what a main chat used since the last reading', () => {
  expect(chatRow({}, now(100), undefined, PROJECT, 13)).toEqual({})
  const one = put({}, now(160, 2), now(100))
  expect(one).toEqual({ '13_main5678_claude-a_high': { p: PROJECT, t: '', n: 0, c: [['claude-a', 'high', '', '', '', '', 60, 0, 0, 0, 0, 0, 0]], end: [160, 0, 0, 0], at: 2 } })
  // Another thread that saw the same total, or an older one.
  expect(sum(put(one, now(160, 3), now(100)))).toBe(60)
  expect(sum(put(one, now(130, 1), now(100)))).toBe(60)
  expect(sum(put(one, now(200, 4), now(100)))).toBe(100)
  // A new model gets a row of its own.
  const two = put(one, now(200, 4, { model: 'claude-b' }), now(100))
  expect(Object.keys(two).length).toBe(2)
  expect(sum(two)).toBe(100)
})
test('starts a main chat again at 0 when its total falls or the chat is another one', () => {
  const one = put({}, now(160, 2), now(100))
  const less = put(one, now(40, 3), now(100))
  expect(sum(less)).toBe(60)
  expect(sum(put(less, now(50, 4)))).toBe(70)
  expect(chatRow({}, now(900, 3, { id: 'other678' }), now(100), PROJECT, 13)).toEqual({})
})
test("the report saves the main chat's use without asking for it again", async () => {
  const w = world(), chat = (n: number) => ({ id: 'session_main5678', session_status: 'SESSION_STATUS_IDLE', session_context: { model: 'claude-a[1m]', effort_level: 'high' }, external_metadata: { context_usage: { used_tokens: 5 }, last_served_model: 'claude-a[1m]', turn: { ended_at: 1 }, usage: { input_tokens: n, cache_write_tokens: 1, cache_read_tokens: 2, output_tokens: 3 } } })
  w.chat = chat(100)
  await report(w.$)
  w.now += 5 * MIN; w.chat = chat(160)
  await report(w.$)
  expect(w.rows()['13_main5678_claude-a_high'].c[0].slice(6, 10)).toEqual([60, 0, 0, 0])
  // A failing save leaves the report working.
  w.now += 5 * MIN; w.chat = chat(200); w.fails = 'tokens/'
  expect(await report(w.$)).toBe('reported 1 threads')
  w.now += 5 * MIN; w.fails = ''
  await report(w.$)
  expect(w.rows()['13_main5678_claude-a_high'].c[0][6]).toBe(100)
})
test('saves at most once a minute, and the rest a little later', async () => {
  const w = world()
  await report(w.$)
  w.files.set('/t/own.jsonl', line('a', T + '01:00.000Z'))
  expect(await saveTokens(w.$)).toBe('saved 1 hours')
  w.files.set('/t/own.jsonl', w.files.get('/t/own.jsonl') + line('b', T + '02:00.000Z'))
  w.now += 20_000
  w.timers.length = 0
  expect(await saveTokens(w.$)).toBe('waiting')
  expect(await saveTokens(w.$)).toBe('waiting')
  expect(w.timers.length).toBe(1)
  expect(w.timers[0][0]).toBe(40_000)
  w.now += 40_000
  w.timers[0][1]()
  await new Promise(r => setTimeout(r, 20))
  expect(w.rows()[OWNKEY].n).toBe(2)
})
