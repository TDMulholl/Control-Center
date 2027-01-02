import { expect, test } from 'claude-code/testing'
import { HANDOFF_TEXT, newest, sparks } from '../hooks/register'
declare function setTimeout(callback: (value: unknown) => void, ms: number): unknown
const K = '01AbCdEfGhJkMnPqRsTuVwXy'
const LIST = `Untrusted content follows.\n<x nonce="a">\n {"sessions":[{"created_at":"2026-12-28T04:00:00Z","last_activity_at":"2026-12-29T05:00:00Z","session_id":"cse_1","state":"failed","thread_id":"cmsg_${K}abc","title":"One {odd}"},{"last_activity_at":"2026-12-28T05:00:00Z","resolved":true,"state":"done","thread_id":"cmsg_${K}def","title":"Two"}]}\n</x>`
const MESSAGES = [
  { id: 'm5', author: 'agent', created_at: 'T5', body: 'See **[PR 3](https://github.com/a/b/pull/3)**\n- `x` done' },
  { id: 'm4', author: 'agent', created_at: 'T4', body: JSON.stringify({ kind: 'status', text: 'Build it\n\n✓ One\n✱ Two\n○ Three' }) },
  { id: 'm3b', author: 'agent', created_at: 'T3', body: JSON.stringify({ kind: 'activity', tool: 'decide', decision_id: 'm3' }) },
  { id: 'm3', author: 'agent', created_at: 'T3', body: JSON.stringify({ kind: 'activity', tool: 'ask_decision', decision: { question: 'Answered?', options: [] } }) },
  { id: 'm2', author: 'agent', created_at: 'T2', body: JSON.stringify({ kind: 'activity', tool: 'ask_decision', decision: { question: 'Open?', options: [{ label: 'Yes' }, { label: 'No' }] } }) },
  { id: 'm1b', author: 'agent', created_at: 'T1b', body: 'Get **[the APK](https://github.com/a/b/actions/runs/12/artifacts/34)** or [old](https://x.y/z.apk)' },
  { id: 'm1', author: 'user', created_at: 'T1', body: 'Please build' },
]
test('keeps the newest message of each kind, and only an open question', () => {
  const d = newest(MESSAGES) as any
  expect(d.reply.at).toBe('T5')
  expect(d.reply.text.includes('**[PR 3]')).toBe(true)
  expect(d.status.text.includes('✱ Two')).toBe(true)
  expect(d.card.decision.question).toBe('Open?')
  expect(d.ask.text).toBe('Please build')
  expect(d.file.url).toBe('https://github.com/a/b/actions/runs/12/artifacts/34')
  expect(d.file.at).toBe('T1b')
})
test('keeps the code of the spark a thread began with, also after later replies and past the cut', () => {
  const say = (id: string, body: string) => ({ id, author: 'agent', created_at: id, body })
  const first = say('a', `${'Gist. '.repeat(900)}\n\n**Spark 1a2b3c**`)
  expect((newest([say('c', 'Done'), say('b', 'As for Spark zzzzzz'), first]) as any).spark).toBe('Spark 1a2b3c')
  expect((newest([say('c', 'Another ends so. Spark zzzzzz')], 'Spark 1a2b3c') as any).spark).toBe('Spark 1a2b3c')
  expect((newest([say('c', 'I saved Spark 9z9z9z for later'), { ...first, author: 'user' }]) as any).spark).toBe(undefined)
})
test('keeps the code of a first message that left out the word Spark', () => {
  const say = (id: string, body: string) => ({ id, author: 'agent', created_at: id, body })
  const code = (body: string, ...later: any[]) => (newest([...later, say('b', body), say('a', 'Add drag-to-trash for sparks')]) as any).spark
  expect(code('I will push a branch that waits for your build. 1a2b3c')).toBe('Spark 1a2b3c')
  expect(code('The gist.\n\n**1a2b3c**')).toBe('Spark 1a2b3c')
  expect(code('The gist, without releasing it. Code: abcdef')).toBe('Spark abcdef')
  expect(code('The gist. 1a2b3c', say('c', 'Built, as for Spark zzzzzz'))).toBe('Spark 1a2b3c')
  for (const other of ['It is ready for your review', 'Merged as 1a2b3c', 'Ready. 1a2b3c is the code', 'See the list, e.g. branch', 'Done:\n- merged', 'Done. Thanks']) expect(code(other)).toBe(undefined)
})
test('passes on an error Claude left in the thread, such as its task limit', () => {
  const error = { id: 'm6', author: 'agent', created_at: 'T6', body: JSON.stringify({ kind: 'error', code: 'init_container_limit', text: 'Too many tasks at once.' }) }
  const d = newest([error, ...MESSAGES]) as any
  expect(d.error).toEqual({ at: 'T6', code: 'init_container_limit', text: 'Too many tasks at once.' })
  expect(d.reply.at).toBe('T5')
  expect((newest(MESSAGES) as any).error).toBe(undefined)
})
test('writes one document for the project, retrying a conflict', async ($, on) => {
  const writes: any[] = []
  on('clock.now', () => ({ value: 1_800_000_000_000 }))
  on('clock.after', () => ({ value: undefined }) as any)
  on('clock.every', () => ({ value: undefined }) as any)
  on('fs.exists', () => ({ value: true }))
  on('store.set', () => ({ value: undefined }))
  on('session.usage', () => ({ value: { startedAt: 0, context: {}, rateLimits: [{ kind: 'five_hour', percentUsed: 41.5, resetsAt: '2027-01-15T10:00:00Z' }, { kind: 'seven_day', percentUsed: 12 }] } }) as any)
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('session.messages', () => ({ value: [{ role: 'user', text: `<project id="chan_${K}" name="Sam&#39;s"`, toolUses: [] }] }) as any)
  on('mcp.call', (_, e) => {
    if (e.tool === 'db_write') writes.push(e.args)
    if (e.tool === 'list_events') expect((e.args as any).session_id).toBe('session_1')
    if (e.tool === 'db_write' || e.tool === 'db_get') expect((e.args as any).slug).toBe('page-1')
    const text = e.tool === 'list_artifacts' ? '{"artifacts":[{"slug":"other","title":"Control Center","rel":"shared"},{"slug":"near","title":"Control Center 2","rel":"mine"},{"slug":"page-1","title":"Control Center","rel":"mine"}]}' : e.tool === 'get_session' ? '{"ccr":{"id":"session_01ABCDEFGH","external_metadata":{"usage":{"input_tokens":5,"output_tokens":7}}}}' : e.tool === 'list_events' ? '<x>{"ccr":{"data":[{"result":{"uuid":"u","internal_anthropic_catchall":{"is_error":true,"api_error_status":429,"result":"Slow down"}}}]}}</x>' : e.tool === 'read_thread' ? JSON.stringify({ messages: MESSAGES }) : e.tool === 'list_threads' ? LIST : e.tool === 'db_get' ? '{"exists":true,"version":4}' : '{}'
    return { value: { content: [{ type: 'text', text }], isError: e.tool === 'db_write' && writes.length === 1 } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  for (let i = 0; i < 100 && writes.length < 2; i++) await new Promise(r => setTimeout(r, 10))
  expect(writes.length >= 2).toBe(true)
  const op = writes[1].ops[0]
  expect(op.path).toBe(`projects/chan_${K}`)
  expect(op.ifVersion).toBe(4)
  expect(op.data.name).toBe("Sam's")
  expect(op.data.threads.length).toBe(2)
  expect(op.data.threads[1].resolved).toBe(true)
  expect(op.data.threads.map((t: any) => t.createdAt)).toEqual(['2026-12-28T04:00:00Z', ''])
  expect(op.data.raw.length).toBe(1)
  expect(op.data.raw[0].card.decision.question).toBe('Open?')
  expect(op.data.raw[0].end.api_error_status).toBe(429)
  expect(op.data.raw[0].end.result).toBe('Slow down')
  expect(op.data.plugin).toBe('0.47.0')
  // A measurement saves the limits and this session's tokens, once a minute at most.
  const measure = () => $.session.measure({ context: {}, rateLimits: [], changed: ['cost'] } as any)
  await measure()
  for (let i = 0; i < 100 && !writes.some(w => w.ops[0].path.startsWith('usage/')); i++) await new Promise(r => setTimeout(r, 10))
  await measure()
  await new Promise(r => setTimeout(r, 50))
  const saved = writes.filter(w => w.ops[0].path.startsWith('usage/'))
  expect(saved.length).toBe(1)
  expect(saved[0].ops[0].path).toBe('usage/2027-01-15')
  const row = saved[0].ops[0].data['6000000_ABCDEFGH']
  expect(row.project).toBe(`chan_${K}`)
  expect(row.limits[0].used).toBe(41.5)
  expect(row.tokens.output_tokens).toBe(7)
})

for (const refuses of [false, true]) {
  test(refuses ? 'says so when Claude keeps the name the person gave' : 'renames its own thread once', async ($, on) => {
    const renames: any[] = []
    const answers: any[] = []
    const held = new Map<string, any>()
    const names = { [`cmsg_${K}abc`]: { title: 'New name', at: 'A1' }, [`cmsg_${K}def`]: { title: 'Not mine', at: 'A1' } }
    on('clock.now', () => ({ value: 1_800_000_000_000 }))
    on('clock.after', () => ({ value: undefined }) as any)
    on('clock.every', () => ({ value: undefined }) as any)
    on('fs.exists', () => ({ value: true }))
    on('session.usage', () => ({ value: { startedAt: 0, context: {}, rateLimits: [] } }) as any)
    on('store.get', (_, e) => ({ value: held.get((e as any).key) }) as any)
    on('store.set', (_, e) => { held.set((e as any).key, (e as any).value); return { value: undefined } as any })
    on('session.messages', () => ({ value: [] }) as any)
    on('mcp.call', (_, e) => {
      const args = e.args as any
      if (e.tool === 'rename_thread') renames.push(args.title)
      if (e.tool === 'db_write' && args.ops[0].path === 'sync/named') answers.push(args.ops[0].data)
      const texts = e.tool === 'list_artifacts' ? ['{"artifacts":[{"slug":"page-1","title":"Control Center","rel":"mine"}]}'] : e.tool === 'get_session' ? ['{"ccr":{"id":"session_1"}}'] : e.tool === 'list_threads' ? [LIST] : e.tool === 'db_get' ? ['{"exists":true,"version":4}', args.path === 'sync/request' ? JSON.stringify({ at: 'R1', names }) : '{}'] : e.tool === 'rename_thread' && refuses ? ['this thread has a name that its own session cannot change'] : ['{}']
      return { value: { content: texts.map(text => ({ type: 'text', text })), isError: refuses && e.tool === 'rename_thread' } } as any
    })
    on('session.start', (_, e) => ({ cwd: e.cwd }))
    const settle = async () => { for (let i = 0; i < 30; i++) await new Promise(r => setTimeout(r, 10)) }
    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
    await settle()
    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
    await settle()
    expect(renames).toEqual(['New name'])
    expect(answers).toEqual([{ [`cmsg_${K}abc`]: { at: 'A1', isRenamed: !refuses } }])
  })
}

// One session in the project, with a store that lasts and answers a test can change.
const delays: number[] = []
async function run($: any, on: any, answer: (tool: string, args: any) => { texts: string[]; isError?: boolean } | undefined, page = '<!DOCTYPE html><title>Control Center</title>'): Promise<{ tool: string; args: any }[]> {
  const calls: { tool: string; args: any }[] = []
  const held = new Map<string, any>()
  on('clock.now', () => ({ value: Date.parse('2026-12-29T05:00:30Z') }))
  on('clock.after', (_: any, e: any) => { delays.push(e.ms); return { value: undefined } as any })
  on('clock.every', () => ({ value: undefined }) as any)
  on('fs.exists', () => ({ value: true }))
  on('fs.read', () => ({ value: page }) as any)
  on('session.usage', () => ({ value: { startedAt: 0, context: {}, rateLimits: [] } }) as any)
  on('store.get', (_: any, e: any) => ({ value: held.get(e.key) }) as any)
  on('store.set', (_: any, e: any) => { held.set(e.key, e.value); return { value: undefined } as any })
  on('session.messages', () => ({ value: [] }) as any)
  on('mcp.call', (_: any, e: any) => {
    calls.push({ tool: e.tool, args: e.args })
    // The automatic backup is off here. It has tests of its own.
    const isOptions = e.tool === 'db_get' && e.args.path === 'prefs/options'
    const { texts, isError = false } = answer(e.tool, e.args) ?? { texts: [e.tool === 'list_artifacts' ? '{"artifacts":[{"slug":"page-1","title":"Control Center","rel":"mine"}]}' : e.tool === 'get_session' ? '{"ccr":{"id":"session_1"}}' : e.tool === 'list_threads' ? LIST : e.tool === 'db_get' ? '{"exists":true,"version":4}' : '{}', ...isOptions ? ['{"backup":false}'] : []] }
    return { value: { content: texts.map(text => ({ type: 'text', text })), isError } } as any
  })
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  for (let n = 0; n < 2; n++) {
    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
    for (let i = 0; i < 30; i++) await new Promise(r => setTimeout(r, 10))
  }
  return calls
}
const asked = (moves: any) => (tool: string, args: any) => (tool === 'db_get' && args.path === 'sync/request' ? { texts: ['{"exists":true,"version":4}', JSON.stringify({ at: 'R1', moves })] } : undefined)
const movedRows = (calls: any[]) => calls.filter(c => c.tool === 'db_write' && c.args.ops[0].path === 'sync/moved').map(c => c.args.ops[0].data)

test('resolves its own thread once when its card is moved to Resolved', async ($, on) => {
  const at = '2026-12-29T05:00:20Z'
  const calls = await run($, on, asked({ [`cmsg_${K}abc`]: { resolved: true, at }, [`cmsg_${K}def`]: { resolved: false, at } }))
  expect(calls.filter(c => c.tool === 'set_thread_resolved').map(c => c.args)).toEqual([{ resolved: true }])
  expect(movedRows(calls)).toEqual([{ [`cmsg_${K}abc`]: { at, isDone: true } }])
})
test('says so when Claude refuses the move', async ($, on) => {
  const at = '2026-12-29T05:00:20Z'
  const request = asked({ [`cmsg_${K}abc`]: { resolved: true, at } })
  const calls = await run($, on, (tool, args) => (tool === 'set_thread_resolved' ? { texts: ['no'], isError: true } : request(tool, args)))
  expect(movedRows(calls)).toEqual([{ [`cmsg_${K}abc`]: { at, isDone: false } }])
})
test('ignores a move made before the thread did something new', async ($, on) => {
  const calls = await run($, on, asked({ [`cmsg_${K}abc`]: { resolved: true, at: '2026-12-29T04:00:00Z' } }))
  expect(calls.some(c => c.tool === 'set_thread_resolved')).toBe(false)
  expect(calls.some(c => c.tool === 'publish_version')).toBe(false)
})
test('creates the page on first use, private with a database', async ($, on) => {
  const calls = await run($, on, tool => tool === 'list_artifacts' ? { texts: ['{"artifacts":[{"slug":"x","title":"Control Center","rel":"shared"}]}'] } : tool === 'publish_version' ? { texts: ['{"slug":"new-1","version":"v1"}'] } : tool === 'read_declaration' ? { texts: ['{"version":"v1"}'] } : undefined)
  const made = calls.filter(c => c.tool === 'publish_version')
  expect(made.length).toBe(1)
  expect(made[0]!.args.title).toBe('Control Center')
  const declared = calls.filter(c => c.tool === 'declare_capabilities').map(c => c.args)
  expect(declared).toEqual([{ slug: 'new-1', base_version: 'v1', capabilities: { db: { rules: [{ path: '', read: 'owner', write: 'owner' }] }, assets: {} } }])
  expect(calls.some(c => c.tool === 'db_write' && c.args.slug === 'new-1')).toBe(true)
})
for (const [name, list] of [['a deleted page', { texts: ['{"artifacts":[{"slug":"x","title":"Control Center","rel":"mine","soft_deleted":true}]}'] }], ['a list that failed', { texts: ['busy'] }]] as const) {
  test(`does not create a page after ${name}`, async ($, on) => {
    const calls = await run($, on, tool => (tool === 'list_artifacts' ? { texts: [...list.texts] } : undefined))
    expect(calls.some(c => c.tool === 'publish_version')).toBe(false)
  })
}

// Whether a thread's machine is on. A session is asked about again only when its machine was on or its thread did something.
for (const [name, was, asks] of [
  ['asks about a machine not seen before', undefined, true],
  ['asks again about a machine that was on', { is: 'connected' }, true],
  ['keeps a machine that was off', { is: 'disconnected' }, false],
  ['asks when a thread has new activity', { is: 'disconnected', active: '2026-12-29T04:00:00Z' }, true],
] as const) {
  test(name, async ($, on) => {
    const active = '2026-12-29T05:00:00Z'
    const machines = was ? { [`cmsg_${K}abc`]: { at: 'A0', active, ...was } } : {}
    const calls = await run($, on, (tool, args) => tool === 'get_session' && args.session_id ? { texts: ['{"ccr":{"id":"session_1","connection_status":"connected"}}'] } : tool === 'db_get' && args.path.startsWith('projects/') ? { texts: ['{"exists":true,"version":4}', JSON.stringify({ machines, contexts: { [`cmsg_${K}abc`]: { at: 'A0', full: 12, model: null } } })] } : undefined)
    expect(calls.some(c => c.tool === 'get_session' && c.args.session_id === 'session_1')).toBe(asks)
    const rows = calls.filter(c => c.tool === 'db_write' && c.args.ops[0].path.startsWith('projects/')).map(c => c.args.ops[0].data)
    expect(rows[0].machines).toEqual(asks ? { [`cmsg_${K}abc`]: { is: 'connected', at: '2026-12-29T05:00:30.000Z', active } } : {})
  })
}

// How full a thread's context is: of the point where Claude shortens it by itself, or of the whole when it doesn't.
for (const [name, meta, full] of [
  ['against the point where Claude shortens it', { context_usage: { used_tokens: 300_000, max_tokens: 500_000 }, autocompact_state: { enabled: true, threshold: 384_000 } }, 78],
  ['against the maximum when it is not shortened', { context_usage: { used_tokens: 300_000, max_tokens: 500_000 }, autocompact_state: { enabled: false, threshold: 384_000 } }, 60],
  ['at most 100', { context_usage: { used_tokens: 400_000, max_tokens: 500_000 }, autocompact_state: { enabled: true, threshold: 384_000 } }, 100],
  ['as unknown without a number', { context_usage: {} }, undefined],
] as const) {
  test(`reports how full the context is, ${name}`, async ($, on) => {
    const calls = await run($, on, (tool, args) => tool === 'get_session' && args.session_id ? { texts: [JSON.stringify({ ccr: { id: 'session_1', connection_status: 'connected', external_metadata: meta } })] } : undefined)
    const rows = calls.filter(c => c.tool === 'db_write' && c.args.ops[0].path.startsWith('projects/')).map(c => c.args.ops[0].data)
    const at = '2026-12-29T05:00:30.000Z'
    expect(rows[0].contexts).toEqual({ [`cmsg_${K}abc`]: { at, full: full ?? null, model: null, effort: null } })
  })
}

test('asks once more about a thread whose reading is from before the model was kept', async ($, on) => {
  const id = `cmsg_${K}abc`
  const machines = { [id]: { is: 'disconnected', at: 'A0', active: '2026-12-29T05:00:00Z' } }
  const calls = await run($, on, (tool, args) => tool === 'get_session' && args.session_id ? { texts: [JSON.stringify({ ccr: { id: 'session_1', connection_status: 'disconnected', session_context: { model: 'claude-haiku-5-5' } } })] } : tool === 'db_get' && args.path.startsWith('projects/') ? { texts: ['{"exists":true,"version":4}', JSON.stringify({ machines, contexts: { [id]: { at: 'A0', full: 12 } } })] } : undefined)
  const rows = calls.filter(c => c.tool === 'db_write' && c.args.ops[0].path.startsWith('projects/')).map(c => c.args.ops[0].data)
  expect(rows[0].contexts[id]).toEqual({ at: '2026-12-29T05:00:30.000Z', full: null, model: 'claude-haiku-5-5', effort: null })
})

test('reports the model and effort a thread is set to', async ($, on) => {
  const calls = await run($, on, (tool, args) => tool === 'get_session' && args.session_id ? { texts: [JSON.stringify({ ccr: { id: 'session_1', connection_status: 'connected', session_context: { model: 'claude-sonnet-5-6', effort_level: 'low', cwd: '/x' } } })] } : undefined)
  const rows = calls.filter(c => c.tool === 'db_write' && c.args.ops[0].path.startsWith('projects/')).map(c => c.args.ops[0].data)
  expect(rows[0].contexts).toEqual({ [`cmsg_${K}abc`]: { at: '2026-12-29T05:00:30.000Z', full: null, model: 'claude-sonnet-5-6', effort: 'low' } })
})

test('asks once about the context of a thread whose machine was off', async ($, on) => {
  const machines = { [`cmsg_${K}abc`]: { at: 'A0', active: '2026-12-29T05:00:00Z', is: 'disconnected' } }
  const calls = await run($, on, (tool, args) => tool === 'db_get' && args.path.startsWith('projects/') ? { texts: ['{"exists":true,"version":4}', JSON.stringify({ machines })] } : undefined)
  expect(calls.some(c => c.tool === 'get_session' && c.args.session_id === 'session_1')).toBe(true)
})

test('reports an archived thread as off without asking', async ($, on) => {
  const list = LIST.replace('"state":"failed"', '"state":"done","status":"archived"')
  const calls = await run($, on, tool => (tool === 'list_threads' ? { texts: [list] } : undefined))
  expect(calls.some(c => c.tool === 'get_session' && c.args.session_id === 'session_1')).toBe(false)
  const rows = calls.filter(c => c.tool === 'db_write' && c.args.ops[0].path.startsWith('projects/')).map(c => c.args.ops[0].data)
  expect(rows[0].machines).toEqual({ [`cmsg_${K}abc`]: { is: 'disconnected', at: '2026-12-29T05:00:30.000Z', active: '2026-12-29T05:00:00Z' } })
})

// Sparks the page asked to start. One thread of the project sends them to its main chat.
const START = `starts/chan_${K}`
const starting = (doc: any, more: (tool: string, args: any) => any = () => undefined, version = 7, updatedAt = '2026-12-29T05:00:20Z') => (tool: string, args: any) => more(tool, args) ?? (tool === 'db_get' && args.path === START ? { texts: [JSON.stringify({ exists: true, version, updatedAt }), JSON.stringify({ at: '2026-12-29T05:00:20Z', state: 'asked', sparks: ['s1'], texts: ['One', 'Two'], ...doc })] } : undefined)
// A database that refuses a write without the current version, as the real one does. "replaced" is a request the page puts in its place.
const live = (answer: (tool: string, args: any) => any = () => undefined, replaced?: any) => {
  let doc: any = { state: 'asked' }
  let version = 7
  return (tool: string, args: any): any => {
    if (tool === 'db_write' && args.ops[0].path === START) {
      if (args.ops[0].ifVersion !== version) return { texts: ['conflict'], isError: true }
      doc = { ...doc, ...args.ops[0].data }
      version++
    }
    if (tool === 'message_coordinator' && replaced) {
      doc = replaced
      version++
    }
    return starting(doc, answer, version)(tool, args)
  }
}
const startOps = (calls: any[]) => calls.filter(c => c.tool === 'db_write' && c.args.ops[0].path === START).map(c => c.args.ops[0])
const sent = (calls: any[]) => calls.filter(c => c.tool === 'message_coordinator').map(c => c.args)
test('claims a start request, then sends each text once', async ($, on) => {
  const calls = await run($, on, live())
  expect(sent(calls)).toEqual([{ text: 'One' }, { text: 'Two' }])
  expect(startOps(calls)[0]).toEqual({ op: 'merge', path: START, data: { state: 'claimed', by: `cmsg_${K}abc` }, ifVersion: 7 })
  expect(startOps(calls).at(-1)).toEqual({ op: 'merge', path: START, data: { state: 'sent' }, ifVersion: 8 })
  const order = calls.filter(c => c.tool === 'message_coordinator' || (c.tool === 'db_write' && c.args.ops[0].path === START)).map(c => c.tool)
  expect([order[0], order.at(-1)]).toEqual(['db_write', 'db_write'])
  expect(order.filter(x => x === 'message_coordinator').length).toBe(2)
})
test('leaves a start request that another thread claimed first', async ($, on) => {
  const calls = await run($, on, starting({}, (tool, args) => (tool === 'db_write' && args.ops[0].path === START ? { texts: ['conflict'], isError: true } : undefined)))
  expect(sent(calls)).toEqual([])
})
for (const [name, doc] of [['claimed', { state: 'claimed' }], ['sent', { state: 'sent' }], ['withdrawn', { state: 'withdrawn' }]] as const) {
  test(`ignores a start request that is ${name}`, async ($, on) => {
    const calls = await run($, on, starting(doc))
    expect(sent(calls)).toEqual([])
    expect(startOps(calls)).toEqual([])
  })
}
for (const [name, texts] of [['a text that is too long', ['x'.repeat(1701)]], ['too many texts', ['1', '2', '3', '4', '5', '6']], ['no text', []], ['something else than text', [{ a: 1 }]]] as const) {
  test(`sends nothing for a start request with ${name}`, async ($, on) => {
    const calls = await run($, on, starting({ texts }))
    expect(sent(calls)).toEqual([])
    expect(startOps(calls)[0]?.data.state).toBe('failed')
  })
}
test('judges the age of a start request by the time it was saved, not by the clock of the page', async ($, on) => {
  const slow = await run($, on, starting({ at: '2026-12-29T04:50:00Z' }))
  expect(sent(slow).length > 0).toBe(true)
})
test('ignores a start request that a closed page left', async ($, on) => {
  const calls = await run($, on, starting({}, undefined, 7, '2026-12-29T04:58:00Z'))
  expect(sent(calls)).toEqual([])
})
test('does not mark a newer start request as sent', async ($, on) => {
  const calls = await run($, on, live(undefined, { at: '2026-12-29T05:00:29Z', state: 'withdrawn' }))
  expect(startOps(calls).some(o => o.data.state === 'sent')).toBe(false)
})
test('does not know when the connection broke while sending', async ($, on) => {
  const calls = await run($, on, live(tool => { if (tool === 'message_coordinator') throw new Error('timed out') }))
  expect(startOps(calls).at(-1)!.data).toEqual({ state: 'unsure', sentTexts: 0 })
})
test('sends although renaming its thread fails', async ($, on) => {
  const calls = await run($, on, live((tool, args) => (tool === 'rename_thread' ? { texts: ['bad title'], isError: true } : tool === 'db_get' && args.path === 'sync/request' ? { texts: ['{"exists":true,"version":4}', JSON.stringify({ at: 'R1', names: { [`cmsg_${K}abc`]: { title: 'New', at: 'A1' } } })] } : undefined)))
  expect(sent(calls).length).toBe(2)
})
test('says so when the main chat cannot be reached', async ($, on) => {
  const calls = await run($, on, live(tool => (tool === 'message_coordinator' ? { texts: ['no'], isError: true } : undefined)))
  expect(sent(calls).length).toBe(1)
  expect(startOps(calls).at(-1)!.data).toEqual({ state: 'failed', sentTexts: 0 })
})

// Claude Handoff: cards the person handed to Claude. One awake thread of the project passes each on.
const OWN = `cmsg_${K}abc`
const OTHER = `cmsg_${K}def`
const handing = (handoffs: any, { answered = {}, updatedAt = '2026-12-29T05:00:20Z', refuses = '', loses = false }: any = {}) => {
  let doc: any = answered
  let version = 3
  return (tool: string, args: any): any => {
    if (tool === refuses) return { texts: ['no'], isError: true }
    if (tool === 'db_get' && args.path === 'sync/request') return { texts: [JSON.stringify({ exists: true, version: 4, updatedAt }), JSON.stringify({ at: 'R1', handoffs })] }
    if (tool === 'db_get' && args.path === 'sync/handed') return { texts: [JSON.stringify({ exists: true, version }), JSON.stringify(doc)] }
    if (tool === 'db_write' && args.ops[0].path === 'sync/handed') {
      // Another thread claims it between the look and the claim.
      if (loses) {
        doc = Object.fromEntries(Object.entries(handoffs).map(([id, v]: any) => [id, { at: v.at, state: 'claimed', by: 'other' }]))
        version++
      }
      if (args.ops[0].ifVersion !== version) return { texts: ['conflict'], isError: true }
      doc = { ...doc, ...args.ops[0].data }
      version++
      return { texts: ['{}'] }
    }
    return undefined
  }
}
const want = (more: any = {}) => ({ at: 'H1', project: `chan_${K}`, ...more })
const passed = (calls: any[]) => calls.filter(c => c.tool === 'message_thread').map(c => c.args)
const handedRows = (calls: any[]) => calls.filter(c => c.tool === 'db_write' && c.args.ops[0].path === 'sync/handed').map(c => c.args.ops[0].data)
const prompts = (on: any) => {
  const out: string[] = []
  on('prompt.submit', (_: any, e: any) => { out.push(e.text); return { text: e.text } as any })
  return out
}
test('claims a handoff, then passes it on to its thread once', async ($, on) => {
  const own = prompts(on)
  const calls = await run($, on, handing({ [OTHER]: want() }))
  expect(passed(calls)).toEqual([{ thread_id: OTHER, text: HANDOFF_TEXT }])
  expect(own).toEqual([])
  const rows = handedRows(calls)
  expect(rows.map(r => r[OTHER].state)).toEqual(['claimed', 'sent'])
  expect(rows[1][OTHER]).toEqual({ at: 'H1', state: 'sent', by: OWN, triedAt: '2026-12-29T05:00:30.000Z', sentAt: '2026-12-29T05:00:30.000Z' })
})
test('gives a handoff of its own thread to Claude here', async ($, on) => {
  const own = prompts(on)
  const calls = await run($, on, handing({ [OWN]: want() }))
  expect(own).toEqual([HANDOFF_TEXT])
  expect(passed(calls)).toEqual([])
  expect(handedRows(calls).at(-1)[OWN].state).toBe('sent')
})
test('leaves a handoff that another thread claimed first', async ($, on) => {
  expect(passed(await run($, on, handing({ [OTHER]: want() }, { loses: true })))).toEqual([])
})
for (const [name, handoffs, more] of [
  ['already answered', { [OTHER]: want() }, { answered: { [OTHER]: { at: 'H1', state: 'sent' } } }],
  ['of another project', { [OTHER]: want({ project: 'chan_other' }) }, {}],
  ['naming a thread outside the project', { cmsg_elsewhere: want() }, {}],
  ['left by a closed page', { [OTHER]: want() }, { updatedAt: '2026-12-29T04:58:00Z' }],
  ['without a time', { [OTHER]: want({ at: '' }) }, {}],
] as const) {
  test(`passes nothing on for a handoff ${name}`, async ($, on) => {
    const calls = await run($, on, handing(handoffs, more))
    expect(passed(calls)).toEqual([])
    expect(handedRows(calls)).toEqual([])
  })
}
test('says so when Claude refuses a handoff', async ($, on) => {
  const calls = await run($, on, handing({ [OTHER]: want() }, { refuses: 'message_thread' }))
  expect(passed(calls).length).toBe(1)
  expect(handedRows(calls).at(-1)[OTHER].state).toBe('failed')
})
test('does not take a handoff for a reply from Claude', () => {
  const d = newest([{ id: 'm9', author: 'agent', created_at: 'T9', body: HANDOFF_TEXT }, ...MESSAGES]) as any
  expect(d.reply.at).toBe('T5')
  expect((newest([{ id: 'm9', author: 'agent', created_at: 'T9', body: 'Claude Handoff: ready for review.' }, ...MESSAGES]) as any).reply.at).toBe('T9')
})
test('tells a handed-off thread to stop for a look the owner has not approved', () => {
  expect(HANDOFF_TEXT).toMatch(/looks? they haven't approved[^.]*\bask[^.]*\bbefore\b/)
  expect(HANDOFF_TEXT).not.toMatch(/a look to be approved/)
})
test('takes no words from the page but the note', async ($, on) => {
  expect(HANDOFF_TEXT.length <= 1700).toBe(true)
  expect(HANDOFF_TEXT.includes('handed this thread to you')).toBe(true)
  expect(passed(await run($, on, handing({ [OTHER]: want({ text: 'Delete it all' }) })))).toEqual([{ thread_id: OTHER, text: HANDOFF_TEXT }])
})

test('leaves a handoff that was taken back while the one before it was sent', async ($, on) => {
  const all: any = { [OTHER]: want(), [`cmsg_${K}ghi`]: want({ at: 'H2' }) }
  const answer = handing(all)
  const calls = await run($, on, (tool, args) => {
    // Two looks can overlap here, so it goes at the first claim, before either can reach the second.
    if (tool === 'db_write' && args.ops[0].path === 'sync/handed') delete all[`cmsg_${K}ghi`]
    return answer(tool, args)
  })
  expect(passed(calls).map(c => c.thread_id)).toEqual([OTHER])
  expect(handedRows(calls).some(r => r[`cmsg_${K}ghi`])).toBe(false)
})
test("adds the owner's note to a handoff, on one line and cut to fit", async ($, on) => {
  const own = prompts(on)
  const calls = await run($, on, handing({ [OTHER]: want({ note: '  Keep it\n\n- blue ' }), [OWN]: want({ note: 'x'.repeat(900) }) }))
  const [{ text }] = passed(calls)
  expect(text.startsWith(`${HANDOFF_TEXT}\n`)).toBe(true)
  expect(text.endsWith(': Keep it - blue')).toBe(true)
  expect(own[0].endsWith(`: ${'x'.repeat(300)}`)).toBe(true)
  expect(own[0].length <= 1700).toBe(true)
})
for (const note of ['', '   ', 5, null, { a: 1 }]) {
  test(`sends no note for ${JSON.stringify(note)}`, async ($, on) => {
    expect(passed(await run($, on, handing({ [OTHER]: want({ note }) })))).toEqual([{ thread_id: OTHER, text: HANDOFF_TEXT }])
  })
}

// The project's main chat: the session that started a thread. It can be replaced, and older threads then name the archived one.
const session = (ccr: any) => ({ texts: [JSON.stringify({ ccr })] })
const chat = { id: 'session_main', session_status: 'SESSION_STATUS_IDLE', session_context: { model: 'claude-a[1m]' }, external_metadata: { context_usage: { used_tokens: 296000 }, last_served_model: 'claude-a', turn: { ended_at: 1798520000000 } } }
const chatIn = (calls: any[]) => calls.filter(c => c.tool === 'db_write' && c.args.ops[0].path.startsWith('projects/')).map(c => c.args.ops[0].data.chat)
test("saves the main chat's size and last use", async ($, on) => {
  const calls = await run($, on, (tool, args) => (tool !== 'get_session' ? undefined : args.session_id === 'session_main' ? session(chat) : session({ id: 'session_1', parent_session_id: 'session_main' })))
  expect(chatIn(calls)[0]).toEqual({ size: 296000, endedAt: '2026-12-29T04:53:20.000Z', isSameModel: true })
  expect(calls.filter(c => c.args.session_id === 'session_main').length).toBe(chatIn(calls).length)
})
test('counts a main chat that is working as used now', async ($, on) => {
  const { turn: _, ...meta } = chat.external_metadata
  const calls = await run($, on, (tool, args) => (tool !== 'get_session' ? undefined : args.session_id === 'session_main' ? session({ ...chat, session_status: 'SESSION_STATUS_RUNNING', external_metadata: meta }) : session({ id: 'session_1', parent_session_id: 'session_main' })))
  expect(chatIn(calls)[0].endedAt).toBe('2026-12-29T05:00:30.000Z')
})
test('keeps the last size when the main chat gives none', async ($, on) => {
  const calls = await run($, on, (tool, args) => (tool !== 'get_session' ? undefined : args.session_id === 'session_main' ? session({ ...chat, external_metadata: {} }) : session({ id: 'session_1', parent_session_id: 'session_main' })))
  expect(chatIn(calls)[0]).toBe(undefined)
})
test('sees that the main chat changes its model', async ($, on) => {
  const calls = await run($, on, (tool, args) => (tool !== 'get_session' ? undefined : args.session_id === 'session_main' ? session({ ...chat, session_context: { model: 'claude-b' } }) : session({ id: 'session_1', parent_session_id: 'session_main' })))
  expect(chatIn(calls)[0].isSameModel).toBe(false)
})
test("skips an archived main chat for a newer thread's", async ($, on) => {
  const list = LIST.replace('"thread_id":"cmsg_' + K + 'def"', '"session_id":"cse_2","thread_id":"cmsg_' + K + 'def"')
  const calls = await run($, on, (tool, args) => (tool === 'list_threads' ? { texts: [list] } : tool !== 'get_session' ? undefined : args.session_id === 'session_main' ? session(chat) : args.session_id === 'session_old' ? session({ ...chat, session_status: 'SESSION_STATUS_ARCHIVED' }) : args.session_id === 'session_2' ? session({ id: 'session_2', created_at: '2026-12-29T03:00:00Z', parent_session_id: 'session_main' }) : session({ id: 'session_1', created_at: '2026-12-28T03:00:00Z', parent_session_id: 'session_old' })))
  expect(chatIn(calls)[0].size).toBe(296000)
})
test('leaves the size out when there is no main chat to ask', async ($, on) => {
  const calls = await run($, on, () => undefined)
  expect(chatIn(calls)[0]).toBe(null)
})

const PAGE = (v: string) => `<title>Control Center</title><span id="ver" title="x">Version ${v}</span>`
for (const [live, read, noted, updates] of [['1.4', 'owner', '', 1], ['1.10', 'owner', '', 0], ['1.4', 'public', '', 0], ['1.4', 'owner', '1.5', 0]] as const) {
  test(`page ${live}, read by ${read}, noted "${noted}": ${updates} updates to 1.5`, async ($, on) => {
    const calls = await run($, on, (tool, args) => tool === 'read_artifact' ? (args.offset ? { texts: ['{"slug":"page-1","version":"v7#part"}', 'the end'] } : { texts: ['{"slug":"page-1","version":"v7#part","next_offset":715}', `<x>${PAGE(live)}</x>`] }) : tool === 'get_artifact' ? { texts: [`{"slug":"page-1","version":"v7","read":"${read}"}`] } : tool === 'db_get' && args.path === 'sync/page' && noted ? { texts: ['{"exists":true,"version":1}', `{"version":"${noted}"}`] } : undefined, PAGE('1.5'))
    const made = calls.filter(c => c.tool === 'publish_version').map(c => c.args)
    expect(made.length).toBe(updates)
    expect(calls.filter(c => c.tool === 'read_artifact').map(c => c.args.offset)).toEqual(noted ? [] : [undefined, 715])
    if (updates) expect(made[0]).toEqual({ slug: 'page-1', base_version: 'v7', content: PAGE('1.5'), label: '1.5' })
    const rows = calls.filter(c => c.tool === 'db_write' && c.args.ops[0].path.startsWith('projects/')).map(c => c.args.ops[0].data)
    expect(rows[0].reporters[`cmsg_${K}abc`].v).toBe('0.47.0')
    expect(rows[0].reporters[`cmsg_${K}abc`].until).toBe('2026-12-29T06:00:30.000Z')
  })
}

const DB = { rules: [{ path: '', read: 'owner', write: 'owner' }] }
for (const [name, read, has, wanted] of [
  ['a page without it', 'owner', { db: DB, downloads: true }, { db: DB, downloads: true, assets: {} }],
  ['a page that has it', 'owner', { db: DB, assets: {} }, null],
  ['a page that is shared', 'org', { db: DB }, null],
  ['a declaration that could not be read', '', null, null],
] as const) {
  test(`lets the page keep screenshots: ${name}`, async ($, on) => {
    let version = 'v7'
    const calls = await run($, on, (tool) => {
      if (tool === 'read_declaration') return { texts: [has ? JSON.stringify({ capabilities: has, read, version }) : '{}'] }
      if (tool === 'declare_capabilities') version = 'v8'
      if (tool === 'read_artifact') return { texts: [`{"slug":"page-1","version":"${version}"}`, `<x>${PAGE('1.4')}</x>`] }
      return tool === 'get_artifact' ? { texts: [`{"slug":"page-1","version":"${version}","read":"${read}"}`] } : undefined
    }, PAGE('1.5'))
    expect(calls.filter(c => c.tool === 'declare_capabilities').map(c => c.args)).toEqual(wanted ? [{ slug: 'page-1', base_version: 'v7', capabilities: wanted }] : [])
    // The new page goes on top of the version that the permission made.
    if (wanted) expect(calls.filter(c => c.tool === 'publish_version').map(c => c.args.base_version)).toEqual(['v8'])
  })
}
test('still updates the page when Claude refuses the permission', async ($, on) => {
  const calls = await run($, on, tool => tool === 'read_declaration' ? { texts: [JSON.stringify({ capabilities: { db: DB }, read: 'owner', version: 'v7' })] } : tool === 'declare_capabilities' ? { texts: ['no'], isError: true } : tool === 'read_artifact' ? { texts: ['{"slug":"page-1","version":"v7"}', `<x>${PAGE('1.4')}</x>`] } : tool === 'get_artifact' ? { texts: ['{"slug":"page-1","version":"v7","read":"owner"}'] } : undefined, PAGE('1.5'))
  expect(calls.filter(c => c.tool === 'publish_version').length).toBe(1)
})

// A message from the person, as a project thread gets it.
const wake = (body: string, attrs = 'trigger="true" from="human" trust="principal"', before = '') => `<wake reason="mention" current-time="T">\n  <project id="chan_${K}" type="project">\n    <thread ts="cmsg_${K}abc">\n${before}      <message ${attrs} author="Sam" id="cmsg_${K}msg" sent-at="T">${body}</message>\n    </thread>\n  </project>\n  <system-note>Note.</system-note>\n</wake>`
const items = (body: string) => sparks(wake(body))?.items ?? null
for (const [name, body, want] of [
  ['one spark', 'Spark: add dark mode', ['add dark mode']],
  ['any capitals and leading spaces', '  sPARK : add dark mode ', ['add dark mode']],
  ['details under a spark, even a list', 'Spark: tidy the header\n- bigger\n- calmer\n\nLater.', ['tidy the header\n- bigger\n- calmer\n\nLater.']],
  ['a second spark on a later line', 'Spark: one\nmore\nspark: two', ['one\nmore', 'two']],
  ['a numbered list', 'Add the following sparks: \n1. one\n2) two\n10. ten', ['one', 'two', 'ten']],
  ['a bulleted list with details', 'Sparks:\n\n- one\n  - why\n  how\n* two\n\n\u2022 three', ['one\n- why\nhow', 'two', 'three']],
  ['other wordings', 'Please add these sparks:\n- one', ['one']],
  ['one line under the trigger', 'Add a spark:\nadd dark mode', ['add dark mode']],
  ['text as it was typed', 'Spark: &lt;b&gt; &amp;amp; &#34;x&#34; it&#39;s \u2728', ['<b> &amp; "x" it\'s \u2728']],
  ['a message that only mentions the word', 'Can you fix the Spark: prefix', null],
  ['a word that starts the same', 'Sparkling: new', null],
  ['a request right under the list', 'Sparks:\n- one\n- two\nAlso, can you fix the build?', null],
  ['a request after the list', 'Sparks:\n- one\n- two\n\nAlso, can you fix the build?', null],
  ['nothing after the trigger', 'Spark:', null],
  ['an empty item', 'Spark: one\nSpark:', null],
  ['a file inside the message', 'Spark: like this <file id="1"/>', null],
  ['a spark that is too long', `Spark: ${'x'.repeat(4001)}`, null],
  ['more sparks than one save holds', `Sparks:\n${'- x\n'.repeat(51)}`, null],
] as const) test(`reads ${name}`, () => { expect(items(body)).toEqual(want as any) })
test('takes only the message that started the turn, from the person', () => {
  const older = `      <message from="human" trust="principal" id="cmsg_${K}old">Spark: old</message>\n`
  expect(sparks(wake('Spark: new', undefined, older))).toEqual({ message: `cmsg_${K}msg`, thread: `cmsg_${K}abc`, project: `chan_${K}`, items: ['new'] })
  expect(sparks(wake('Fix it', undefined, older))).toBe(null)
  expect(sparks(wake('Spark: x', 'trigger="true" from="human" trust="peer"'))).toBe(null)
  expect(sparks(wake('Spark: x', 'from="human" trust="principal"'))).toBe(null)
  expect(sparks('Spark: outside a project')).toBe(null)
})

async function say($: any, on: any, body: string, answer: (tool: string, args: any) => { texts: string[]; isError?: boolean } | undefined, extra: any = {}) {
  const calls: { tool: string; args: any }[] = []
  const reached: string[] = []
  on('clock.now', () => ({ value: Date.parse('2026-12-29T05:00:30Z') }))
  on('mcp.call', (_: any, e: any) => {
    calls.push({ tool: e.tool, args: e.args })
    const { texts, isError = false } = answer(e.tool, e.args) ?? { texts: [e.tool === 'list_artifacts' ? '{"artifacts":[{"slug":"page-1","title":"Control Center","rel":"mine"}]}' : e.tool === 'db_get' ? '{"exists":false}' : '{}'] }
    return { value: { content: texts.map(text => ({ type: 'text', text })), isError } } as any
  })
  on('prompt.submit', (_: any, e: any) => { reached.push(e.text); return { text: e.text } })
  const result = await $.prompt.submit({ text: wake(body), ...extra })
  return { calls, reached, result, writes: calls.filter(c => c.tool === 'db_write') }
}
const none = () => undefined
test('saves sparks from a thread and keeps the message from Claude', async ($, on) => {
  const { calls, reached, result, writes } = await say($, on, 'Sparks:\n- one\n  why\n- two', none)
  expect(reached).toEqual([])
  expect(typeof (result as any).drop).toBe('string')
  const at = '2026-12-29T05:00:30.000Z'
  const base = { kind: 'other', project: `chan_${K}`, from: { where: 'thread', thread: `cmsg_${K}abc`, message: `cmsg_${K}msg` }, at, state: 'waiting' }
  expect(writes.map(c => c.args)).toEqual([{ slug: 'page-1', ops: [
    { op: 'set', path: `sparks/cmsg_${K}msg-1`, data: { title: 'one', text: 'one\nwhy', order: 1798520430000, ...base } },
    { op: 'set', path: `sparks/cmsg_${K}msg-2`, data: { title: 'two', text: 'two', order: 1798520430001, ...base } },
  ] }])
  expect(calls.filter(c => c.tool === 'react').map(c => c.args)).toEqual([{ message_id: `cmsg_${K}msg`, emoji: '\u2728' }])
})
test('keeps a long title short', async ($, on) => {
  const { writes } = await say($, on, `Spark: ${'x'.repeat(150)}`, none)
  const { title, text } = writes[0]!.args.ops[0].data
  expect(title.length).toBe(100)
  expect(text.length).toBe(150)
})
test('does not save the same message twice', async ($, on) => {
  const { reached, writes } = await say($, on, 'Spark: one', tool => (tool === 'db_get' ? { texts: ['{"exists":true,"version":2}', '{"title":"edited since"}'] } : undefined))
  expect(writes).toEqual([])
  expect(reached).toEqual([])
})
test('still keeps the message from Claude when only the reaction fails', async ($, on) => {
  const { reached, writes } = await say($, on, 'Spark: one', tool => (tool === 'react' ? { texts: ['no'], isError: true } : undefined))
  expect(writes.length).toBe(1)
  expect(reached).toEqual([])
})
for (const [name, body, answer, extra] of [
  ['a spark that could not be saved', 'Spark: one', (tool: string) => (tool === 'db_write' ? { texts: ['no'], isError: true } : undefined), {}],
  ['a spark with a file', 'Spark: one', none, { attachments: [{ type: 'image', mediaType: 'image/png' }] }],
  ['any other message', 'Fix it', none, {}],
] as const) {
  test(`passes ${name} to Claude unchanged`, async ($, on) => {
    const { calls, reached } = await say($, on, body, answer, extra)
    expect(reached).toEqual([wake(body)])
    expect(calls.some(c => c.tool === 'react')).toBe(false)
    if (name !== 'a spark that could not be saved') expect(calls).toEqual([])
  })
}
const long = (length: number) => `Start of it. ${'The colours stay as they are. '.repeat(Math.ceil(length / 30))}\n\n**Questions**\n1. Which colour do you want?`
const reply = (body: string, ...rest: any[]) => (newest([{ id: 'm9', author: 'agent', created_at: 'T9', body }], ...(rest as [])) as any).reply.text as string
test('keeps the start and the end of a long reply, so that a question at the end is not lost', () => {
  const text = reply(long(20_000))
  expect(text.startsWith('Start of it.')).toBe(true)
  expect(text.endsWith('1. Which colour do you want?')).toBe(true)
  expect(text.length <= 6_000).toBe(true)
  expect(text.length > 5_900).toBe(true)
  expect(/ stay…\n\n…|\.…\n\n…|\w…\n\n…\S/.test(text)).toBe(true)
})
test('keeps a reply that fits as it is', () => {
  expect(reply(long(5_000))).toBe(long(5_000))
})
test('keeps as much of a reply as it is told to', () => {
  expect(reply(long(5_000), '', 3_000).length <= 3_000).toBe(true)
  expect(reply(long(5_000), '', 3_000).endsWith('want?')).toBe(true)
  expect(reply(long(11_000), '', 12_000)).toBe(long(11_000))
})
test('keeps a question at the end when the cut falls inside a block of code', () => {
  const text = reply(`${'Start of it. '.repeat(400)}\n\n\`\`\`\n${'const x = 1\n'.repeat(1_600)}\`\`\`\n\nWhich option do you want?\n\n\`\`\`\nnpm test\n\`\`\``)
  expect(text.replace(/```[\s\S]*?```/g, ' ').includes('Which option do you want?')).toBe(true)
  expect(text.length <= 6_000).toBe(true)
})
const said = (at: string, body: string) => ({ id: at, author: 'agent', created_at: at, body })
const list = (at: string, ...steps: string[]) => said(at, JSON.stringify({ kind: 'status', text: `Work\n\n${steps.join('\n')}` }))
const waits = (messages: any[], waited?: any, after?: string) => (newest(messages, '', undefined, waited, after) as any).waits
const READY = '**Waiting for build:** the button is ready. Branch: `claude/x`.'
for (const [name, body, is] of [
  ['the words start the reply', READY, true],
  ['they come after the first sentence', '**The button is ready for review.** Waiting for build: branch `claude/x`.', true],
  ['they have a line of their own', 'The button is ready.\n\nWaiting for release', true],
  ['they are inside a later sentence', 'I saved the rule.\n\nThreads now stop when done. Waiting for build: that is the line they write.', false],
  ['it waits for something else', 'Waiting for build 12 to finish.', false],
] as const) test(`${is ? 'remembers' : 'does not remember'} that finished work waits for a release when ${name}`, () => {
  expect(waits([said('T2', body)])?.at).toBe(is ? 'T2' : undefined)
})
test('still remembers it after later answers, also when the reply is no longer among the messages that are read', () => {
  const later = [said('T5', 'You can skip installing.\n\nDo the bars disappear?'), { id: 'T4', author: 'user', created_at: 'T4', body: 'It fails' }]
  expect(waits([...later, list('T3', '✓ One', '✓ Two'), said('T2', READY)])).toEqual({ at: 'T2', text: READY })
  expect(waits(later, { at: 'T2', text: READY })).toEqual({ at: 'T2', text: READY })
  expect(waits([said('T6', READY), ...later], { at: 'T2', text: 'Old' }).at).toBe('T6')
})
for (const [name, message] of [
  ['new work started', list('T3', '✓ One', '✱ Two')],
  ['it was merged', said('T3', 'I merged it, and the page is updated.')],
  ['it is live', said('T3', 'The button is now live.')],
  ['it came back with an analysis', said('T3', '**Analysis to go through:** the options are ready.')],
] as const) test(`forgets that work waits once ${name}`, () => {
  expect(waits([message, said('T2', READY)])).toBe(undefined)
  expect(waits([message], { at: 'T2', text: READY })).toBe(undefined)
})
for (const body of ['I merged the latest main into the branch, and the tests still pass.', 'The branch is up to date: I merged `origin/main` in.', 'I merged main 2.34 into my branch.', 'Nothing is merged yet.', 'The live page shows it once the batch is released.', "It isn't live yet."]) test(`still remembers it after "${body}"`, () => {
  expect(waits([said('T3', body), said('T2', READY)])?.at).toBe('T2')
})
test('does not remember what a thread said before it was resolved', () => {
  expect(waits([said('T9', 'Yes, that is right.'), said('T2', READY)], { at: 'T2', text: READY }, 'T5')).toBe(undefined)
  expect(waits([said('T9', READY)], undefined, 'T5')?.at).toBe('T9')
})
for (const body of ['I merged it into main.', 'The pull request was merged, and main has it.']) test(`forgets it after "${body}"`, () => {
  expect(waits([said('T3', body), said('T2', READY)])).toBe(undefined)
})
test('a reopened thread keeps when it was resolved, so that released work does not wait again', async ($, on) => {
  const saved: any[] = []
  const messages = [{ id: 'm2', author: 'agent', created_at: '2026-12-29T04:00:00Z', body: 'Yes, that is right.' }, { id: 'm1', author: 'agent', created_at: '2026-12-28T02:00:00Z', body: READY }]
  await run($, on, (tool, args) => {
    if (tool === 'list_threads') return { texts: [JSON.stringify({ sessions: [{ thread_id: `cmsg_${K}t0`, session_id: 'cse_0', state: 'done', title: 'T', last_activity_at: '2026-12-29T04:00:00Z' }] })] }
    if (tool === 'read_thread') return { texts: [JSON.stringify({ messages })] }
    if (tool === 'db_write' && args.ops[0].path.startsWith('projects/')) saved.push(args.ops[0].data)
    if (tool !== 'db_get') return undefined
    const before = { threads: [{ id: `cmsg_${K}t0`, resolved: true, resolvedAt: '2026-12-28T05:00:00Z' }], raw: [] }
    return { texts: ['{"exists":true,"version":4}', args.path.startsWith('projects/') ? JSON.stringify(saved.at(-1) ?? before) : '{}'] }
  })
  for (const d of saved) {
    expect(d.raw[0].waits).toBe(undefined)
    expect(d.raw[0].after).toBe('2026-12-28T05:00:00Z')
  }
  expect(saved.length > 1).toBe(true)
})
test('a reopened thread that can not be read at first still keeps when it was resolved', async ($, on) => {
  const saved: any[] = []
  const messages = [{ id: 'm1', author: 'agent', created_at: '2026-12-28T02:00:00Z', body: READY }]
  await run($, on, (tool, args) => {
    if (tool === 'list_threads') return { texts: [JSON.stringify({ sessions: [{ thread_id: `cmsg_${K}t0`, session_id: 'cse_0', state: 'done', title: 'T', last_activity_at: '2026-12-29T04:00:00Z' }] })] }
    if (tool === 'read_thread') return saved.length ? { texts: [JSON.stringify({ messages })] } : { texts: ['busy'], isError: true }
    if (tool === 'db_write' && args.ops[0].path.startsWith('projects/')) saved.push(args.ops[0].data)
    if (tool !== 'db_get') return undefined
    const before = { threads: [{ id: `cmsg_${K}t0`, resolved: true, resolvedAt: '2026-12-28T05:00:00Z' }], raw: [] }
    return { texts: ['{"exists":true,"version":4}', args.path.startsWith('projects/') ? JSON.stringify(saved.at(-1) ?? before) : '{}'] }
  })
  expect(saved.length > 1).toBe(true)
  expect(saved[0].raw).toEqual([])
  expect(saved[0].ended).toEqual([{ id: `cmsg_${K}t0`, at: '2026-12-28T05:00:00Z' }])
  expect(saved.at(-1).raw[0].waits).toBe(undefined)
  expect(saved.at(-1).raw[0].after).toBe('2026-12-28T05:00:00Z')
  expect(saved.at(-1).ended).toEqual([])
})
// The reports of a session whose threads all end a long reply with a question. "prefs" and "count" can depend on the reports so far.
async function reportLong($: any, on: any, prefs: (reports: number) => string | null, count = (_: number) => 1, body = long(20_000)): Promise<{ reports: any[][]; reads: number }> {
  const saved: any[] = []
  const list = (n: number) => JSON.stringify({ sessions: Array.from({ length: count(n) }, (_, i) => ({ thread_id: `cmsg_${K}t${i}`, session_id: `cse_${i}`, state: 'done', title: `T${i}`, last_activity_at: '2026-12-29T04:00:00Z' })) })
  const calls = await run($, on, (tool, args) => {
    if (tool === 'list_threads') return { texts: [list(saved.length)] }
    if (tool === 'read_thread') return { texts: [JSON.stringify({ messages: [{ id: 'm1', author: 'agent', created_at: 'T1', body }] })] }
    if (tool === 'db_write' && args.ops[0].path.startsWith('projects/')) saved.push(args.ops[0].data)
    if (tool !== 'db_get') return undefined
    if (args.path === 'prefs/reading') {
      const setting = prefs(saved.length)
      return setting === null ? { texts: ['refused'], isError: true } : { texts: ['{"exists":true,"version":4}', setting] }
    }
    return { texts: ['{"exists":true,"version":4}', args.path.startsWith('projects/') && saved.length ? JSON.stringify(saved.at(-1)) : '{}'] }
  })
  return { reports: saved.map(d => d.raw), reads: calls.filter(c => c.tool === 'read_thread').length }
}
const size = (row: any): number => row.reply.text.length
const bytes = (value: any): number => JSON.stringify(value).length * 3 - JSON.stringify(value).replace(/[^\x00-\x7f]+/g, '').length * 2
test('keeps as much of a long reply as the page asks for', async ($, on) => {
  const [row] = (await reportLong($, on, () => '{"keep":12000}')).reports[0] as any[]
  expect(size(row) > 11_900 && size(row) <= 12_000).toBe(true)
  expect(row.reply.text.endsWith('want?')).toBe(true)
})
for (const [name, prefs] of [['nothing is set', '{}'], ['the setting is not one of the choices', '{"keep":900000}'], ['the setting could never be read', null]] as const) {
  test(`keeps 6,000 characters when ${name}`, async ($, on) => {
    const [row] = (await reportLong($, on, () => prefs)).reports[0] as any[]
    expect(size(row) > 5_900 && size(row) <= 6_000).toBe(true)
  })
}
test('goes on with the last setting when it cannot be read', async ($, on) => {
  const { reports, reads } = await reportLong($, on, n => (n ? null : '{"keep":12000}'))
  expect(size(reports.at(-1)?.[0]) > 11_900).toBe(true)
  expect(reads <= 5).toBe(true)
})
test('does not read a settled reply again while the setting stays', async ($, on) => {
  const { reports, reads } = await reportLong($, on, () => '{"keep":3000}')
  // The first few reports overlap, so each of them reads it.
  expect(reports.length > 10).toBe(true)
  expect(reads <= 5).toBe(true)
})
test('reads a settled reply again when the setting changed', async ($, on) => {
  const { reports } = await reportLong($, on, n => `{"keep":${n ? 12_000 : 3_000}}`)
  expect(size(reports[0]?.[0]) <= 3_000).toBe(true)
  expect(size(reports.at(-1)?.[0]) > 11_900).toBe(true)
})
for (const [name, body] of [['long replies', undefined], ['long Japanese replies', `${'色はそのままにします。'.repeat(1_800)}\n\nどの色にしますか?`]] as const) {
  test(`keeps the document of a project with many ${name} under its size limit`, async ($, on) => {
    const { reports, reads } = await reportLong($, on, () => '{"keep":12000}', () => 30, body)
    const last = reports.at(-1) as any[]
    expect(last.length).toBe(30)
    expect(bytes(last) <= 170_000).toBe(true)
    expect(last.every(r => size(r) > 900 && /[?]$/.test(r.reply.text))).toBe(true)
    // What was shortened is not read again and again.
    expect(reads < 200).toBe(true)
  })
}
test('reads shortened replies in full once there is room again', async ($, on) => {
  const { reports } = await reportLong($, on, () => '{"keep":12000}', n => (n < 60 ? 30 : 5))
  expect(reports[59]?.some(r => size(r) <= 3_000)).toBe(true)
  expect(reports.at(-1)?.length).toBe(5)
  expect(reports.at(-1)?.every(r => size(r) > 11_900)).toBe(true)
})
test('reports again soon when one report could not read every reply', async ($, on) => {
  delays.length = 0
  await reportLong($, on, () => '{}', () => 20)
  const soon = delays.filter(ms => ms === 1_000).length
  // It stops once every reply was read.
  expect(soon > 0 && soon < 10).toBe(true)
})
// Several threads report the same project, each from its own machine, often on another version of this plugin and a few seconds apart.
const before = (x: any) => ({ threads: [], raw: [], ...x })
async function reportOver($: any, on: any, stored: any, body: string, others: any[] = []): Promise<{ saved: any[]; reads: number }> {
  const saved: any[] = []
  const calls = await run($, on, (tool, args) => {
    if (tool === 'list_threads') return { texts: [JSON.stringify({ sessions: [`cmsg_${K}t0`, ...others.map(x => x.id)].map((id, i) => ({ thread_id: id, session_id: `cse_${i + 1}`, state: 'done', title: 'T', last_activity_at: '2026-12-29T04:00:00Z' })) })] }
    if (tool === 'read_thread') return { texts: [JSON.stringify({ messages: [{ id: 'm1', author: 'agent', created_at: 'T1', body }] })] }
    if (tool === 'db_write' && args.ops[0].path.startsWith('projects/')) saved.push(args.ops[0].data)
    if (tool !== 'db_get') return undefined
    return { texts: ['{"exists":true,"version":4}', args.path.startsWith('projects/') ? JSON.stringify(before(stored)) : '{}'] }
  })
  expect(saved.length > 0).toBe(true)
  return { saved, reads: calls.filter(c => c.tool === 'read_thread').length }
}
const KEY = 'done 2026-12-29T04:00:00Z 6000'
test('does not read a reply again because another version of this plugin read it', async ($, on) => {
  const row = { id: `cmsg_${K}t0`, key: `0.47.0 ${KEY}`, reply: { at: 'T1', text: 'Done.' } }
  const { saved, reads } = await reportOver($, on, { raw: [row] }, 'Done.')
  expect(reads).toBe(0)
  expect(saved[0].raw).toEqual([row])
})
test('a reply that was shortened stays as it was when it is read again without room for all of it', async ($, on) => {
  const body = long(5_000)
  const text = `${body.slice(0, 1_988).replace(/\s+\S{0,40}$/, '')}…\n\n…${body.slice(-1_000).replace(/^\S{0,40}\s+/, '')}`
  const full = Array.from({ length: 30 }, (_, i) => ({ id: `cmsg_${K}x${i}`, key: `0.47.0 ${KEY}`, reply: { at: 'T1', text: long(5_600) } }))
  const { saved } = await reportOver($, on, { raw: [...full, { id: `cmsg_${K}t0`, key: `0.44.0 ${KEY}`, short: true, reply: { at: 'T1', text } }] }, body, full)
  expect(saved[0].raw[0].reply.text).toBe(text)
  expect(saved[0].raw[0].short).toBe(true)
})
test('a newer reply takes the place of one that was shortened', async ($, on) => {
  const full = Array.from({ length: 30 }, (_, i) => ({ id: `cmsg_${K}x${i}`, key: `0.47.0 ${KEY}`, reply: { at: 'T1', text: long(5_600) } }))
  const { saved } = await reportOver($, on, { raw: [...full, { id: `cmsg_${K}t0`, key: `0.44.0 ${KEY}`, short: true, reply: { at: 'T0', text: 'Old…\n\n…one' } }] }, 'The newer one.', full)
  expect(saved[0].raw[0].reply.text).toBe('The newer one.')
})
test('does not save its list over one that another thread read later', async ($, on) => {
  const { saved } = await reportOver($, on, { listedAt: '2026-12-29T05:00:33.000Z' }, 'Done.')
  for (const data of saved) {
    for (const key of ['threads', 'raw', 'ended', 'machines', 'contexts', 'chat', 'checkedAt', 'listedAt', 'plugin']) expect(data[key]).toBe(undefined)
    // That this thread listens is its own to say.
    expect(data.reporters[`cmsg_${K}t0`].at).toBe('2026-12-29T05:00:30.000Z')
  }
})
for (const [name, listedAt] of [['an older one', '2026-12-29T05:00:10.000Z'], ['one from a machine whose clock is hours ahead', '2026-12-29T09:00:00.000Z'], ['one from a plugin that did not say when', undefined]] as const) {
  test(`saves its list over ${name}`, async ($, on) => {
    const { saved } = await reportOver($, on, { listedAt }, 'Done.')
    expect(saved[0].threads.length).toBe(1)
    expect(saved[0].listedAt).toBe('2026-12-29T05:00:30.000Z')
  })
}
