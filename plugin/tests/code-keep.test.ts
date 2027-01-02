import { expect, test } from 'claude-code/testing'
import { keepCode, register, report } from '../hooks/register'

// The whole way in one thread: it starts, reports, and then saves what its branch changed.
const K = '01AbCdEfGhJkMnPqRsTuVwXy'
const OWN = `cmsg_${K}abc`
const NOW = Date.parse('2027-01-02T12:00:00Z')

test('a thread saves its code after a report, and none while its owner keeps code off the page', async () => {
  const docs = new Map<string, any>()
  const git: any[] = []
  let canRead = true
  const $: any = {
    clock: { now: async () => NOW, after() {}, every() {}, sleep: async () => {} },
    store: { get: async () => undefined, set: async () => undefined },
    session: { messages: async () => [], usage: async () => ({ rateLimits: [] }), info: async () => ({}) },
    fs: { read: async () => '', exists: async (path: string) => path === '/w/app/.git', list: async () => [{ name: 'app' }] },
    plugin: { root: '/' },
    process: { run: async (argv: string[], init: any) => {
      git.push([argv, init])
      const a = argv.slice(3).join(' ')
      const out = a.startsWith('symbolic-ref') ? (a.includes('remotes') ? 'origin/main' : 'topic') : a.startsWith('rev-parse') ? 'a'.repeat(40) : a.startsWith('merge-base') ? 'b'.repeat(40)
        : a.startsWith('remote') ? 'https://github.com/owner/app' : a.includes('--numstat') ? '1\t0\ta.txt\0' : 'diff --git a/a.txt b/a.txt\n--- a/a.txt\n+++ b/a.txt\n@@ -0,0 +1 @@\n+hi\n'
      return { exitCode: 0, stdout: out, stderr: '' }
    } },
    mcp: { call: async (_: string, tool: string, args: any) => {
      let texts = ['{}']
      if (tool === 'list_artifacts') texts = ['{"artifacts":[{"slug":"page-1","title":"Control Center","rel":"mine"}]}']
      if (tool === 'list_threads') texts = [JSON.stringify({ sessions: [{ thread_id: OWN, session_id: 'cse_1', title: 'Plan', state: 'done', resolved: false, last_activity_at: '2027-01-02T09:00:00Z' }] })]
      if (tool === 'get_session') texts = ['{"ccr":{"id":"session_1"}}']
      if (tool === 'db_get') {
        if (!canRead && args.path === 'prefs/options') return { isError: true, content: [{ type: 'text', text: 'no' }] }
        texts = [JSON.stringify({ exists: docs.has(args.path), version: 1 }), JSON.stringify(docs.get(args.path) ?? {})]
      }
      if (tool === 'db_write') for (const op of args.ops) op.op === 'delete' ? docs.delete(op.path) : docs.set(op.path, op.op === 'set' ? op.data : { ...docs.get(op.path), ...op.data })
      return { content: texts.map(text => ({ type: 'text', text })) }
    } },
  }
  const handlers: Record<string, any> = {}
  register(((name: string, a: any, b: any) => { handlers[name] = b ?? a }) as any)
  expect(await keepCode($)).toBe('not now')
  await handlers['session.start']($, { cwd: '/w' }, async () => ({}))
  await report($)
  // Without an answer about the switch, nothing is read or saved.
  canRead = false
  await keepCode($).then(() => { throw new Error('should fail') }, () => undefined)
  expect(git).toEqual([])
  canRead = true
  expect(await keepCode($)).toBe('saved 1 files')
  expect(docs.get(`patches/${OWN}`).text).toEqual({ 0: '@@ -0,0 +1 @@\n+hi' })
  expect(docs.get(`code/chan_${K}`)[OWN].branches[0].web).toBe('https://github.com/owner/app')
  expect(git[0][0].slice(0, 3)).toEqual(['git', '-C', '/w/app'])
  // Git may not wait for a password, nor hold up what Claude does in the same repository.
  for (const [, init] of git) expect(init.env).toEqual({ GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0' })
  docs.set('prefs/options', { code: false })
  await keepCode($)
  expect(docs.has(`patches/${OWN}`)).toBe(false)
  expect(docs.get(`code/chan_${K}`)[OWN].parts).toBe(0)
})
