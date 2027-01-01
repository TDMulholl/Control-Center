import { expect, test } from 'claude-code/testing'
import { isFromPerson, register, report } from '../hooks/register'
declare function setTimeout(callback: (value: unknown) => void, ms: number): unknown

const K = '01AbCdEfGhJkMnPqRsTuVwXy'
const id = (x: string) => `cmsg_${K}${x}`
const SEC = 1000
const MIN = 60 * SEC
const prompt = (attrs: string) => `<wake reason="mention"><project id="chan_${K}"><thread ts="${id('own')}"><message ${attrs}>Hello</message></thread></project></wake>`
const PERSON = prompt(`trigger="true" from="human" trust="principal" author="Sam" id="${id('m')}"`)

let now = Date.parse('2027-02-01T10:00:00Z')
const at = () => String(Math.floor(now / SEC))
// A thread of a project. "late" holds what the plugin planned for later, "rows" the usage rows it saved.
let finish = async (_: number): Promise<void> => undefined
async function start() {
  await finish(5 * MIN) // what the last test planned, because the plugin remembers that it did
  now += 60 * MIN
  const handlers: Record<string, any> = {}
  const rows: any[] = []
  const late: { due: number; run: () => void }[] = []
  const state = { isRefused: false }
  const answers: Record<string, (args: any) => string[]> = {
    list_artifacts: () => ['{"artifacts":[{"slug":"page-1","title":"Control Center","rel":"mine"}]}'],
    list_threads: () => [JSON.stringify({ sessions: [{ thread_id: id('own'), session_id: 'cse_own', title: 'Own', state: 'working', last_activity_at: new Date(now).toISOString(), status: 'active' }] })],
    read_thread: () => ['{"messages":[]}'],
    get_session: () => ['{"ccr":{"id":"session_own"}}'],
    db_get: () => ['{"exists":false}', '{}'],
    db_write: args => { if (args.ops[0].path.startsWith('usage/')) rows.push(...Object.values(args.ops[0].data)); return ['{}'] },
  }
  const $: any = {
    clock: { now: async () => now, after: (ms: number, run: () => void) => { late.push({ due: now + ms, run }) }, every: () => undefined },
    fs: { read: async () => '<title>Control Center</title>', exists: async () => false },
    plugin: { root: '' },
    store: { get: async () => undefined, set: async () => undefined },
    session: { messages: async () => [], usage: async () => ({ rateLimits: [] }) },
    mcp: { call: async (_: string, tool: string, args: any) => {
      const isError = state.isRefused && tool === 'db_write' && args.ops[0].path.startsWith('usage/')
      return { content: (isError ? ['no'] : answers[tool]?.(args) ?? ['{}']).map(text => ({ type: 'text', text })), isError }
    } },
  }
  register(((name: string, a: any, b: any) => { handlers[name] = b ?? a }) as any)
  await report($)
  const rest = () => new Promise(r => setTimeout(r, 15))
  const fire = async (name: string, e: object = {}) => { await handlers[name]($, e, async () => undefined); await rest() }
  const measure = () => fire('session.measure', { changed: ['cost'] })
  const later = async (ms: number): Promise<void> => {
    const end = now + ms
    for (;;) {
      const next = late.filter(x => x.due <= end).sort((a, b) => a.due - b.due)[0]
      if (!next) break
      late.splice(late.indexOf(next), 1)
      now = Math.max(now, next.due)
      next.run()
      await rest()
    }
    now = end
  }
  finish = later
  // Clears what an earlier test left, such as a turn that still ran.
  await fire('turn.complete', { durationMs: 0 })
  await later(5 * MIN)
  rows.length = 0
  return { rows, state, fire, measure, later }
}

test('saves when a turn started and how long it took', async () => {
  const { rows, fire, measure } = await start()
  const began = at()
  await fire('turn.start', { turnId: 't' })
  now += 7 * MIN
  await fire('turn.complete', { durationMs: 7 * MIN })
  await measure()
  expect(rows.map(r => r.work)).toEqual([{ [began]: 420 }])
})
test('saves a turn that is still running, as long as it has taken so far', async () => {
  const { rows, fire, measure } = await start()
  const began = at()
  await fire('turn.start', { turnId: 't' })
  now += 3 * MIN
  await measure()
  now += 4 * MIN
  await measure()
  expect(rows.map(r => r.work)).toEqual([{ [began]: 180 }, { [began]: 420 }])
})
test('does not count the turns of a subagent, which run inside the thread’s own', async () => {
  const { rows, fire, measure } = await start()
  const began = at()
  await fire('turn.start', { turnId: 't' })
  now += MIN
  await fire('turn.start', { turnId: 'a', agentId: 'a1' })
  now += MIN
  await fire('turn.complete', { durationMs: MIN, agentId: 'a1' })
  now += MIN
  await measure()
  expect(rows.map(r => r.work)).toEqual([{ [began]: 180 }])
})
test('notes when the person wrote, and not when something else did', async () => {
  const { rows, fire, measure } = await start()
  const wrote = at()
  await fire('prompt.submit', { text: PERSON })
  now += MIN
  await fire('prompt.submit', { text: prompt('trigger="true" from="agent" trust="relay" author="Claude"') })
  await measure()
  expect(rows.map(r => r.you)).toEqual([{ [wrote]: 1 }])
})
test('knows a message of the person from the rest', () => {
  expect(isFromPerson(PERSON)).toBe(true)
  expect(isFromPerson(prompt('trigger="true" from="system" trust="principal"'))).toBe(false)
  expect(isFromPerson(prompt('from="human" trust="principal"'))).toBe(false) // shown for context, not new
  expect(isFromPerson('An ordinary prompt')).toBe(false)
  expect(isFromPerson(prompt('trigger="true" from="human" trust="peer"'))).toBe(false)
})
test('keeps what a refused save held, for the next one', async () => {
  const { rows, state, fire, measure } = await start()
  const began = at()
  await fire('prompt.submit', { text: PERSON })
  await fire('turn.start', { turnId: 't' })
  now += 2 * MIN
  await fire('turn.complete', { durationMs: 2 * MIN })
  state.isRefused = true
  await measure()
  expect(rows).toEqual([])
  state.isRefused = false
  now += 2 * MIN
  await measure()
  expect(rows.map(r => [r.work, r.you])).toEqual([[{ [began]: 120 }, { [began]: 1 }]])
})
test('saves a turn that ended within a minute of the last reading a little later', async () => {
  const { rows, fire, measure, later } = await start()
  await measure()
  const began = at()
  await fire('turn.start', { turnId: 't' })
  now += 20 * SEC
  await fire('turn.complete', { durationMs: 20 * SEC })
  await measure()
  expect(rows.length).toBe(1)
  await later(61 * SEC)
  expect(rows.map(r => r.work)).toEqual([{}, { [began]: 20 }])
})
test('makes no extra save when the reading after the turn has it all', async () => {
  const { rows, fire, measure, later } = await start()
  await fire('turn.start', { turnId: 't' })
  now += 2 * MIN
  await measure()
  await fire('turn.complete', { durationMs: 2 * MIN })
  await later(61 * SEC)
  expect(rows.length).toBe(1)
})
test('a reading with nothing new still says that this plugin counts turns', async () => {
  const { rows, measure } = await start()
  await measure()
  expect(rows.map(r => [r.work, r.you])).toEqual([[{}, undefined]])
})
test('saves a turn that ended while a later save was planned, though another reading came first', async () => {
  const { rows, fire, measure, later } = await start()
  await measure()
  now += 20 * SEC
  await fire('turn.start', { turnId: 'a' })
  now += 20 * SEC
  await fire('turn.complete', { durationMs: 20 * SEC }) // plans a save 61 seconds from here
  await later(25 * SEC)
  await measure() // saves the first turn
  const began = at()
  await fire('turn.start', { turnId: 'b' })
  now += 20 * SEC
  await fire('turn.complete', { durationMs: 20 * SEC })
  await later(3 * MIN)
  expect(Object.assign({}, ...rows.map(r => r.work))[began]).toBe(20)
})
test('tries a refused later save again, but not for ever', async () => {
  const { rows, state, fire, measure, later } = await start()
  await measure()
  const began = at()
  await fire('turn.start', { turnId: 't' })
  now += 20 * SEC
  await fire('turn.complete', { durationMs: 20 * SEC })
  state.isRefused = true
  await later(70 * SEC)
  state.isRefused = false
  await later(70 * SEC)
  expect(rows.at(-1).work).toEqual({ [began]: 20 })
  const saved = rows.length
  await fire('turn.start', { turnId: 'u' })
  now += 20 * SEC
  await fire('turn.complete', { durationMs: 20 * SEC })
  state.isRefused = true
  await later(20 * MIN)
  state.isRefused = false
  await later(20 * MIN)
  expect(rows.length).toBe(saved)
})
