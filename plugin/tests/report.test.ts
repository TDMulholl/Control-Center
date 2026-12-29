import { expect, test } from 'claude-code/testing'
import { newest } from '../hooks/register'
declare function setTimeout(callback: (value: unknown) => void, ms: number): unknown
const K = '01AbCdEfGhJkMnPqRsTuVwXy'
const LIST = `Untrusted content follows.\n<x nonce="a">\n {"sessions":[{"last_activity_at":"2026-12-29T05:00:00Z","session_id":"cse_1","state":"failed","thread_id":"cmsg_${K}abc","title":"One {odd}"},{"last_activity_at":"2026-12-28T05:00:00Z","resolved":true,"state":"done","thread_id":"cmsg_${K}def","title":"Two"}]}\n</x>`
const MESSAGES = [
  { id: 'm5', author: 'agent', created_at: 'T5', body: 'See **[PR 3](https://github.com/a/b/pull/3)**\n- `x` done' },
  { id: 'm4', author: 'agent', created_at: 'T4', body: JSON.stringify({ kind: 'status', text: 'Build it\n\n✓ One\n✱ Two\n○ Three' }) },
  { id: 'm3b', author: 'agent', created_at: 'T3', body: JSON.stringify({ kind: 'activity', tool: 'decide', decision_id: 'm3' }) },
  { id: 'm3', author: 'agent', created_at: 'T3', body: JSON.stringify({ kind: 'activity', tool: 'ask_decision', decision: { question: 'Answered?', options: [] } }) },
  { id: 'm2', author: 'agent', created_at: 'T2', body: JSON.stringify({ kind: 'activity', tool: 'ask_decision', decision: { question: 'Open?', options: [{ label: 'Yes' }, { label: 'No' }] } }) },
  { id: 'm1', author: 'user', created_at: 'T1', body: 'Please build' },
]
test('keeps the newest message of each kind, and only an open question', () => {
  const d = newest(MESSAGES) as any
  expect(d.reply.at).toBe('T5')
  expect(d.reply.text.includes('**[PR 3]')).toBe(true)
  expect(d.status.text.includes('✱ Two')).toBe(true)
  expect(d.card.decision.question).toBe('Open?')
  expect(d.ask.text).toBe('Please build')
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
  expect(op.data.raw.length).toBe(1)
  expect(op.data.raw[0].card.decision.question).toBe('Open?')
  expect(op.data.raw[0].end.api_error_status).toBe(429)
  expect(op.data.raw[0].end.result).toBe('Slow down')
  expect(op.data.plugin).toBe('0.6.1')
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
