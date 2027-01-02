import { expect, test } from 'claude-code/testing'
import { reading } from '../hooks/register'

// A day of readings goes on in another document once its first one is nearly full: Claude refuses a document over 256 KB.
const MOST = 262_144
const DAY = 'usage/2031-03-04'
const size = (data: unknown) => new TextEncoder().encode(JSON.stringify(data)).length
// The plugin takes one reading every few minutes, so each test is an hour later.
let now = Date.parse('2031-03-04T08:00:00Z')
function world(docs: Record<string, any> = {}) {
  now += 60 * 60_000
  const w = { docs: new Map(Object.entries(docs)), version: 1, meanwhile: undefined as undefined | (() => void) }
  const answers: Record<string, (args: any) => string[]> = {
    list_artifacts: () => ['{"artifacts":[{"slug":"page","title":"Control Center","rel":"mine"}]}'],
    get_session: () => ['{"ccr":{"id":"session_ownabcdefgh"}}'],
    db_get: a => [JSON.stringify(w.docs.has(a.path) ? { exists: true, version: w.version } : { exists: false }), JSON.stringify(w.docs.get(a.path) ?? {})],
    db_write: a => {
      w.meanwhile?.()
      w.meanwhile = undefined
      const next = new Map(a.ops.map((x: any) => [x.path, { ...w.docs.get(x.path), ...x.data }]))
      if (a.ops.some((x: any) => x.ifVersion !== undefined && x.ifVersion !== w.version)) throw new Error('conflict')
      if ([...next.values()].some(data => size(data) > MOST)) throw new Error('too large')
      for (const [path, data] of next) w.docs.set(path as string, data)
      return ['{}']
    },
  }
  const $: any = {
    clock: { now: async () => now, after: () => undefined, every: () => undefined },
    fs: { read: async () => '<title>Control Center</title>', exists: async () => false },
    plugin: { root: '' },
    store: { get: async () => undefined, set: async () => undefined },
    session: { messages: async () => [], usage: async () => ({ rateLimits: [{ kind: 'five_hour', percentUsed: 12, resetsAt: '2031-03-04T20:00:00Z' }] }) },
    mcp: { call: async (_: string, tool: string, args: any) => ({ content: (answers[tool]?.(args) ?? ['{}']).map(text => ({ type: 'text', text })) }) },
  }
  const own = (path: string) => Object.keys(w.docs.get(path) ?? {}).filter(k => k.endsWith('_abcdefgh'))
  return { ...w, docs: w.docs, $, own, set: (o: Partial<typeof w>) => Object.assign(w, o) }
}
const filled = (bytes: number) => ({ '1_other': { at: '2031-03-04T01:00:00Z', limits: [], pad: 'x'.repeat(bytes) } })

test('a reading goes into the document of its day while there is room', async () => {
  const w = world({ [DAY]: filled(150_000) })
  await reading(w.$)
  expect(w.own(DAY).length).toBe(1)
  expect(w.docs.get(DAY).more).toBe(undefined)
  expect([...w.docs.keys()]).toEqual([DAY])
})
test('a reading goes on in a second document when the first is nearly full', async () => {
  const w = world({ [DAY]: filled(MOST - 300) })
  await reading(w.$)
  expect(w.docs.get(DAY).more).toBe(true)
  expect(w.own(DAY)).toEqual([])
  expect(w.docs.get(`${DAY}-2`)[w.own(`${DAY}-2`)[0]!].limits).toEqual([{ kind: 'five_hour', used: 12, resetsAt: '2031-03-04T20:00:00Z' }])
})
test('and in a third when the second is', async () => {
  const w = world({ [DAY]: { ...filled(MOST - 300), more: true }, [`${DAY}-2`]: filled(MOST - 300) })
  await reading(w.$)
  expect(w.docs.get(`${DAY}-2`).more).toBe(true)
  expect(w.own(`${DAY}-3`).length).toBe(1)
})
test('a reading is saved when another thread writes at the same moment', async () => {
  const w = world({ [DAY]: filled(1000) })
  w.set({ meanwhile: () => w.set({ version: 2 }) })
  await reading(w.$)
  expect(w.own(DAY).length).toBe(1)
})
