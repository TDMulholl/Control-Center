import { expect, test } from 'claude-code/testing'
import { tryReport } from '../hooks/register'
const K = '01AbCdEfGhJkMnPqRsTuVwXy'
const PATH = `projects/chan_${K}`
const NOW = Date.parse('2027-01-01T10:00:00Z')
const THREADS = JSON.stringify({ sessions: [{ thread_id: `cmsg_${K}abc`, session_id: 'cse_1', title: 'Plan', state: 'done', resolved: true, last_activity_at: '2027-01-01T09:00:00Z' }] })

// A project whose tools a test can break. "broken" names the tools that fail.
function project(exists = true) {
  const it = { broken: new Set<string>(), writes: [] as any[], refuse: (_: any) => false }
  const $: any = {
    clock: { now: async () => NOW, after() {}, every() {} },
    store: { get: async () => undefined, set: async () => undefined },
    session: { messages: async () => [{ role: 'user', text: `<project id="chan_${K}" name="Home" type="project">` }], usage: async () => ({ rateLimits: [] }) },
    fs: { read: async () => '', exists: async () => true },
    plugin: { root: '/' },
    mcp: {
      call: async (_server: string, tool: string, args: any) => {
        const texts = tool === 'list_artifacts' ? ['{"artifacts":[{"slug":"page-1","title":"Control Center","rel":"mine"}]}']
          : tool === 'list_threads' ? [THREADS]
          : tool === 'db_get' ? [JSON.stringify({ exists: args.path === PATH && exists, version: 4 }), '{}'] : ['{}']
        const isError = it.broken.has(tool) || (tool === 'db_write' && it.refuse(args.ops[0]))
        if (tool === 'db_write' && !isError) it.writes.push(args.ops[0])
        return { isError, content: (isError ? ['SECRET detail'] : texts).map(text => ({ type: 'text', text })) }
      },
    },
  }
  const look = () => tryReport($).then(() => 'ok', e => String(e))
  return { it, look, trouble: () => it.writes.filter(w => w.path === PATH && w.data.trouble), good: () => it.writes.filter(w => w.path === PATH && w.data.checkedAt) }
}

test('saves a failed report from the second failure in a row, without the error itself', async () => {
  const p = project()
  await p.look()
  expect(p.good().length).toBe(1)
  expect(p.good()[0].data.trouble).toBe(null)
  p.it.broken.add('list_threads')
  expect((await p.look()).includes('list_threads')).toBe(true)
  expect(p.trouble().length).toBe(0)
  await p.look()
  expect(p.trouble().map(w => w.data)).toEqual([{ trouble: { at: new Date(NOW).toISOString(), why: 'threads' } }])
  expect(JSON.stringify(p.it.writes).includes('SECRET')).toBe(false)
})
test('starts to count again after a good report', async () => {
  const p = project()
  await p.look()
  p.it.broken.add('list_threads')
  await p.look()
  p.it.broken.clear()
  await p.look()
  expect(p.good().length).toBe(2)
  p.it.broken.add('list_threads')
  await p.look()
  expect(p.trouble().length).toBe(0)
})
test('tells a report that could not be saved from one that could not be read', async () => {
  const p = project()
  await p.look()
  p.it.refuse = op => op.path === PATH && !op.data.trouble
  await p.look()
  await p.look()
  expect(p.trouble().map(w => w.data.trouble.why)).toEqual(['save'])
})
test('writes nothing about a project that the page does not have', async () => {
  const p = project(false)
  await p.look()
  p.it.writes.length = 0
  p.it.broken.add('list_threads')
  await p.look()
  await p.look()
  expect(p.it.writes).toEqual([])
})
test('still gives the error when the failure cannot be saved either', async () => {
  const p = project()
  await p.look()
  p.it.broken.add('list_threads').add('db_write')
  await p.look()
  expect((await p.look()).includes('list_threads')).toBe(true)
  expect(p.trouble().length).toBe(0)
})
