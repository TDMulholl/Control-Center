import { expect, test } from 'claude-code/testing'
import { HOLD_TEXT, findHold, register, withHold } from '../hooks/register'

const KEY = 'a'.repeat(24)
const PROJECT = `chan_${KEY}`

function world({ hold = undefined as any, threads = [{ thread_id: `cmsg_${KEY}one` }] as any[], pages = ['page-1'], fails = '' } = {}) {
  const calls: string[] = []
  const $: any = {
    clock: { now: async () => 1_000_000_000_000, sleep: () => new Promise(() => undefined) },
    mcp: { call: async (_: string, tool: string) => {
      calls.push(tool)
      if (tool === fails) return { isError: true, content: [{ type: 'text', text: 'no' }] }
      const texts = tool === 'list_artifacts' ? [JSON.stringify({ artifacts: pages.map(slug => ({ slug, title: 'Control Center', rel: 'mine' })) })]
        : tool === 'list_threads' ? [JSON.stringify({ sessions: threads })]
        : hold ? ['{"exists":true,"version":1}', JSON.stringify(hold)] : ['{"exists":false}']
      return { content: texts.map(text => ({ type: 'text', text })) }
    } },
  }
  return { $, calls }
}

// First, while this module has not found a page yet.
test('looking for the rule before there is a page does not put off making the page', async () => {
  const { $, calls } = world({ pages: [] })
  await findHold($).catch(() => undefined)
  await findHold($).catch(() => undefined)
  expect(calls.filter(t => t === 'list_artifacts').length).toBe(2)
})
test('a project that is switched on gets the rule', async () => {
  expect(await findHold(world({ hold: { projects: { [PROJECT]: true } } }).$)).toBe(true)
})
test('a project that is off, unanswered or unknown gets none', async () => {
  for (const hold of [undefined, {}, { projects: null }, { projects: { [PROJECT]: false } }, { projects: { [PROJECT]: 'yes' } }, { projects: { chan_other: true } }]) expect(await findHold(world({ hold }).$)).toBe(false)
  expect(await findHold(world({ hold: { projects: { [PROJECT]: true } }, threads: [] }).$)).toBe(false)
})
test('the rule goes last, after everything that was there', async () => {
  const sections = [{ id: 'a', scope: 'shared', text: 'A' }, { id: 'b', scope: 'session', text: 'B' }] as any
  const { sections: made } = withHold({ sections }, true)
  expect(made.slice(0, 2)).toEqual(sections)
  expect(made.length).toBe(3)
  expect(made[2]).toEqual({ id: 'control-center-sync:hold', scope: 'session', text: HOLD_TEXT })
  expect(withHold({ sections }, false).sections).toEqual(sections)
})
test('the rule says the words that the page looks for, and when it does not apply', () => {
  expect(HOLD_TEXT).toContain('Waiting for build')
  expect(HOLD_TEXT).toContain('build this now')
  expect(HOLD_TEXT).toContain('build a batch')
})

// The hooks as Claude calls them.
async function session(w: ReturnType<typeof world>, isProject = true) {
  const handlers: Record<string, any> = {}
  register(((name: string, a: any, b: any) => { handlers[name] = b ?? a }) as any)
  const $: any = { ...w.$, clock: { ...w.$.clock, every: () => undefined, after: () => undefined }, fs: { exists: async () => isProject }, store: { set: async () => undefined } }
  await handlers['session.start']($, {}, async () => ({}))
  return async () => (await handlers['prompt.compose']($, {}, async () => ({ sections: [{ id: 'a', scope: 'session', text: 'A' }] }))).sections.length
}
test('a thread is told the rule from its first turn on, and the answer stays the same', async () => {
  const hold = { projects: { [PROJECT]: true } }
  const w = world({ hold })
  const compose = await session(w)
  expect(await compose()).toBe(2)
  hold.projects[PROJECT] = false
  const before = w.calls.length
  expect(await compose()).toBe(2)
  expect(w.calls.length).toBe(before)
})
test('tools that come late are asked once more', async () => {
  const w = world({ hold: { projects: { [PROJECT]: true } } })
  const real = w.$.mcp.call
  w.$.mcp.call = async () => { throw new Error('not connected') }
  const compose = await session(w)
  await Promise.resolve()
  w.$.mcp.call = real
  // The session keeps its own copy of the tools' object, so the change reaches it.
  expect(await compose()).toBe(2)
})
test('a page that can not be read means no rule, and the thread still starts', async () => {
  expect(await (await session(world({ fails: 'db_get' })))()).toBe(1)
})
test('an answer that comes too late for the first turn does not change the instructions later', async () => {
  const w = world({ hold: { projects: { [PROJECT]: true } } })
  const real = w.$.mcp.call
  let go = () => {}
  const late = new Promise<void>(done => { go = done })
  w.$.mcp.call = async (...args: [string, string]) => { await late; return real(...args) }
  w.$.clock.sleep = async () => undefined
  const compose = await session(w)
  expect(await compose()).toBe(1)
  go()
  for (let n = 0; n < 20; n++) await Promise.resolve()
  expect(await compose()).toBe(1)
})
