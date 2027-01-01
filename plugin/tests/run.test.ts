import { expect, test } from 'claude-code/testing'
import { setRun } from '../hooks/register'

const OWN = 'cmsg_own'
const NOW = Date.parse('2026-12-31T18:00:00Z')
const at = '2026-12-31T17:59:00Z'

function world({ refuses = '', ran = {} as any, unsaid = 0 } = {}) {
  const calls: { tool: string; args: any }[] = []
  const store = new Map<string, unknown>()
  const $: any = {
    clock: { now: async () => NOW },
    store: { get: async (k: string) => store.get(k), set: async (k: string, v: unknown) => { store.set(k, v) } },
    mcp: { call: async (_: string, tool: string, args: any) => {
      calls.push({ tool, args })
      if (tool === refuses || (tool === 'db_write' && unsaid-- > 0)) return { isError: true, content: [{ type: 'text', text: 'no' }] }
      const texts = tool === 'list_artifacts' ? ['{"artifacts":[{"slug":"page-1","title":"Control Center","rel":"mine"}]}'] : ['{"exists":true,"version":1}', JSON.stringify(ran)]
      return { content: texts.map(text => ({ type: 'text', text })) }
    } },
  }
  const set = () => calls.filter(c => c.tool === 'switch_model' || c.tool === 'set_effort_level').map(c => [c.tool, c.args])
  const answer = () => calls.filter(c => c.tool === 'db_write').map(c => [c.args.ops[0].path, c.args.ops[0].data])
  return { $, set, answer }
}

test('sets the model and then the effort that its owner picked, and says so', async () => {
  const { $, set, answer } = world()
  await setRun($, { [OWN]: { at, model: 'sonnet', effort: 'low' }, cmsg_other: { at, model: 'haiku' } }, OWN)
  expect(set()).toEqual([['switch_model', { model: 'sonnet' }], ['set_effort_level', { effort: 'low' }]])
  expect(answer()).toEqual([['sync/ran', { [OWN]: { at, isDone: true, no: [] } }]])
})
test('does it once', async () => {
  const { $, set } = world()
  await setRun($, { [OWN]: { at, effort: 'low' } }, OWN)
  await setRun($, { [OWN]: { at, effort: 'low' } }, OWN)
  expect(set()).toEqual([['set_effort_level', { effort: 'low' }]])
})
test('takes only known models and efforts, and nothing for another thread or from over 30 days ago', async () => {
  const { $, set } = world()
  await setRun($, { [OWN]: { at, model: 'fable', effort: 'silly' } }, OWN)
  await setRun($, { cmsg_other: { at, model: 'haiku' } }, OWN)
  await setRun($, { [OWN]: { at: '2026-11-29T17:59:00Z', model: 'haiku' } }, OWN)
  await setRun($, { [OWN]: { at: 'soon', model: 'haiku' } }, OWN)
  await setRun($, { [OWN]: { at, model: 'haiku' } }, '')
  expect(set()).toEqual([])
})
test('takes an older version by its id, and Fable only when its owner ticked the box for it', async () => {
  const older = world()
  await setRun(older.$, { [OWN]: { at, model: 'claude-opus-5-5' } }, OWN)
  expect(older.set()).toEqual([['switch_model', { model: 'claude-opus-5-5' }]])
  for (const sure of [undefined, false, 'yes', 1]) {
    const { $, set } = world()
    await setRun($, { [OWN]: { at, model: 'claude-fable-5-2', sure } }, OWN)
    expect(set()).toEqual([])
  }
  const sure = world()
  await setRun(sure.$, { [OWN]: { at, model: 'claude-fable-5-2', sure: true } }, OWN)
  expect(sure.set()).toEqual([['switch_model', { model: 'claude-fable-5-2' }]])
})
test('says what Claude refused, still does the rest, and does not try again', async () => {
  const { $, set, answer } = world({ refuses: 'set_effort_level' })
  expect(await setRun($, { [OWN]: { at, model: 'sonnet', effort: 'low' } }, OWN)).toBe(true)
  await setRun($, { [OWN]: { at, model: 'sonnet', effort: 'low' } }, OWN)
  expect(set()).toEqual([['switch_model', { model: 'sonnet' }], ['set_effort_level', { effort: 'low' }]])
  expect(answer()).toEqual([['sync/ran', { [OWN]: { at, isDone: false, no: ['effort'] } }]])
})
test('a refused model alone counts as no change', async () => {
  const { $, answer } = world({ refuses: 'switch_model' })
  expect(await setRun($, { [OWN]: { at, model: 'opus' } }, OWN)).toBe(false)
  expect(answer()).toEqual([['sync/ran', { [OWN]: { at, isDone: false, no: ['model'] } }]])
})
test('says it later when the page could not be written, without changing it twice', async () => {
  const { $, set, answer } = world({ unsaid: 3 })
  expect(await setRun($, { [OWN]: { at, model: 'haiku' } }, OWN)).toBe(true)
  await setRun($, { [OWN]: { at, model: 'haiku' } }, OWN)
  await setRun($, { [OWN]: { at, model: 'haiku' } }, OWN)
  expect(set()).toEqual([['switch_model', { model: 'haiku' }]])
  expect(answer().length).toBe(4)
  expect(answer()[3]).toEqual(['sync/ran', { [OWN]: { at, isDone: true, no: [] } }])
})
test('a new machine does not repeat what an earlier one did', async () => {
  const { $, set, answer } = world({ ran: { [OWN]: { at, isDone: true, no: [] } } })
  expect(await setRun($, { [OWN]: { at, model: 'haiku' } }, OWN)).toBe(false)
  expect(set()).toEqual([])
  expect(answer()).toEqual([])
})
test('a look that comes while the change is being made does not say that it was refused', async () => {
  const { $, set, answer } = world()
  const quick = $.mcp.call
  $.mcp.call = async (server: string, tool: string, args: any) => {
    if (tool === 'switch_model') await new Promise(r => setTimeout(r, 30))
    return quick(server, tool, args)
  }
  const first = setRun($, { [OWN]: { at, model: 'haiku' } }, OWN)
  await new Promise(r => setTimeout(r, 10))
  expect(await setRun($, { [OWN]: { at, model: 'haiku' } }, OWN)).toBe(false)
  expect(await first).toBe(true)
  expect(set()).toEqual([['switch_model', { model: 'haiku' }]])
  expect(answer()).toEqual([['sync/ran', { [OWN]: { at, isDone: true, no: [] } }]])
})
