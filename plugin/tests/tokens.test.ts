import { expect, test } from 'claude-code/testing'
import { better, Tally } from '../hooks/tokens'

const line = (id: string, at: string, o: any = {}) => JSON.stringify({ type: 'assistant', requestId: id, timestamp: at, effort: 'medium', ...o.line, message: { model: 'claude-opus-5-6', content: [{ type: 'text', text: 'Secret words' }], usage: { input_tokens: 1, cache_creation_input_tokens: 10, cache_read_input_tokens: 100, output_tokens: 5, ...o.usage }, ...o.message } }) + '\n'
const rows = (...texts: string[]) => { const t = new Tally(); for (const x of texts) t.add(x, 'main'); return t.rows() }
const T = '2030-01-15T13:'

test('counts a request once, however many lines it has', () => {
  const r = rows(line('a', T + '10:00.000Z') + line('a', T + '10:01.000Z') + line('a', T + '10:02.000Z'))
  expect([...r.keys()]).toEqual(['2030-01-15 13'])
  expect(r.get('2030-01-15 13')).toEqual({ n: 1, c: [['claude-opus-5-6', 'medium', '', '', '', '', 1, 10, 100, 5, 0, 0, 1]] })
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
  expect(better({ n: 5 }, { n: 3 })).toBe(false)
  expect(better({ n: 5 }, { n: 5 })).toBe(false)
  expect(better({ n: 5 }, { n: 6 })).toBe(true)
  expect(better(undefined, { n: 1 })).toBe(true)
})
test('takes the connector from whichever line of a request names it', () => {
  const at = T + '00:00.000Z', c = rows(line('a', at), line('a', at, { line: { attributionMcpServer: 'files' } }), line('a', at, { line: { attributionMcpServer: 'mail' } })).get('2030-01-15 13')!.c
  expect(c).toEqual([['claude-opus-5-6', 'medium', '', '', 'files', '', 1, 10, 100, 5, 0, 0, 1]])
})
