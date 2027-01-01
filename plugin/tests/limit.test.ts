import { expect, test } from 'claude-code/testing'
import { countOn, learn, lookAtLimit, newest, NUDGE, report, sendReleases, stoppedAt, workQueue } from '../hooks/register'

const K = '01AbCdEfGhJkMnPqRsTuVwXy'
const PROJECT = `chan_${K}`
const id = (x: string) => `cmsg_${K}${x}`
const MIN = 60_000
const REFUSED = JSON.stringify({ kind: 'error', code: 'init_container_limit', text: 'Too many tasks at once.' })

test('learns the limit from a refusal, and that it is higher when more machines work', () => {
  const at = 'T'
  const one = learn({ worked: 0, refused: 0, at: '' }, { kind: 'refused', on: 12, at })
  expect(one).toEqual({ worked: 0, refused: 12, at })
  const two = learn(one, { kind: 'worked', on: 12, at })
  expect(two).toEqual({ worked: 12, refused: 12, at })
  const three = learn(two, { kind: 'worked', on: 13, at })
  expect(three).toEqual({ worked: 13, refused: 0, at })
  expect(learn(three, { kind: 'refused', on: 9, at })).toEqual({ worked: 9, refused: 9, at })
  expect(learn(one, { kind: 'refused', on: 0, at })).toEqual(one)
})
test('sees a thread as stopped only while nothing newer happened there', () => {
  const error = { at: '2026-12-31T07:43:06Z', code: 'init_container_limit' }
  expect(stoppedAt({ error, ask: { at: '2026-12-31T07:43:06Z' } })).toBe(error.at)
  expect(stoppedAt({ error, reply: { at: '2026-12-31T07:46:06Z' } })).toBe('')
  expect(stoppedAt({ error: { ...error, code: 'other' } })).toBe('')
})

// A project, its threads and the page's database, which refuses a write without the current version.
let clock = Date.parse('2026-12-31T10:00:00Z')
type Row = { x: string; state?: string; resolved?: number; on?: boolean; stopped?: number; asked?: number; wentOn?: boolean; archived?: boolean; running?: boolean; says?: Record<string, unknown> }
// What the plugin calls, answered here.
let $: any
async function world(rows: Row[], { docs = {}, others = {}, refuses = '', lost = '', chatStopped = false }: any = {}) {
  // Each test starts an hour later, so nothing the plugin remembers from the last one holds it up.
  clock += 60 * MIN
  const iso = (minutesAgo: number) => new Date(clock - minutesAgo * MIN).toISOString()
  const db = new Map<string, { version: number; data: any }>()
  for (const [path, data] of Object.entries(docs)) db.set(path, { version: 1, data })
  for (const [name, count] of Object.entries(others)) db.set(`projects/chan_${name}`, { version: 1, data: { machines: Object.fromEntries([...Array(count as number)].map((_, i) => [`${name}${i}`, { is: 'connected', at: iso(3) }])) } })
  const calls: { tool: string; args: any }[] = []
  const deep = (a: any, b: any): any => {
    const out = { ...a }
    for (const [k, v] of Object.entries(b) as any) {
      if (v?.__delete__) delete out[k]
      else out[k] = v && typeof v === 'object' && !Array.isArray(v) ? deep(out[k] ?? {}, v) : v
    }
    return out
  }
  const start = clock
  const failing = { now: '' }
  const error = (r: Row) => new Date(start - r.stopped! * MIN).toISOString()
  $ = {
    clock: { now: async () => clock, after: () => undefined },
    fs: { read: async () => '<title>Control Center</title>' },
    plugin: { root: '' },
    store: { get: async () => undefined, set: async () => undefined },
    session: { messages: async () => [] },
    mcp: { call: async (_: string, tool: string, args: any) => mcp(tool, args) },
  }
  const mcp = (tool: string, args: any): any => {
    calls.push({ tool, args })
    const row = rows.find(r => args.session_id === `session_${r.x}`)
    const answer = (): any => {
      if (tool === refuses || tool === failing.now) return null
      if (tool === 'list_artifacts') return ['{"artifacts":[{"slug":"page-1","title":"Control Center","rel":"mine"}]}']
      if (tool === 'list_threads') return [JSON.stringify({ sessions: rows.map(r => ({ thread_id: id(r.x), session_id: `cse_${r.x}`, title: r.x, state: r.state ?? 'done', resolved: r.resolved !== undefined, resolved_at: r.resolved === undefined ? '' : iso(r.resolved), last_activity_at: '2026-12-31T00:00:00Z', status: r.archived ? 'archived' : 'active' })) })]
      if (tool === 'read_thread') { const r = rows.find(r => id(r.x) === args.thread_id)!; return [JSON.stringify({ messages: r.stopped === undefined || r.wentOn ? [] : [{ id: 'e', created_at: error(r), author: 'agent', body: REFUSED }, ...(r.asked === undefined ? [] : [{ id: 'a', created_at: new Date(start - r.asked * MIN).toISOString(), author: 'user', body: 'Again?' }])] })] }
      if (tool === 'read_project_chat') return [JSON.stringify({ messages: chatStopped ? [{ id: 'e', created_at: new Date(start - 2 * MIN).toISOString(), author: 'agent', body: REFUSED }] : [] })]
      if (tool === 'get_session') return [JSON.stringify({ ccr: row ? { id: `session_${row.x}`, session_status: row.archived ? 'SESSION_STATUS_ARCHIVED' : row.running ? 'SESSION_STATUS_RUNNING' : 'SESSION_STATUS_IDLE', ...(row.archived ? {} : { connection_status: row.on ? 'connected' : 'disconnected' }), ...row.says } : { id: 'session_own' } })]
      if (tool === 'archive_session') { row!.archived = true; row!.on = false; return ['{}'] }
      if (tool === 'unarchive_session') { row!.archived = false; return ['{}'] }
      if (tool === 'db_get') { if (args.path === lost) return null; const d = db.get(args.path); return [JSON.stringify(d ? { exists: true, version: d.version } : { exists: false }), JSON.stringify(d?.data ?? {})] }
      if (tool === 'db_list') return ['{"count":1,"nextCursor":""}', `<untrusted-document-x>\n${[...db].filter(([p]) => p.startsWith(`${args.collection}/`)).map(([p, d]) => JSON.stringify({ id: p.split('/')[1], version: d.version, data: d.data })).join('\n')}\n</untrusted-document-x>`]
      if (tool === 'db_write') {
        const { path, data, ifVersion } = args.ops[0]
        const d = db.get(path)
        if (d ? ifVersion !== d.version : ifVersion !== undefined) return null
        db.set(path, { version: (d?.version ?? 0) + 1, data: deep(d?.data ?? {}, data) })
      }
      return ['{}']
    }
    const texts = answer()
    return { content: (texts ?? ['no']).map((text: string) => ({ type: 'text', text })), isError: texts === null }
  }
  await report($)
  return {
    calls,
    failing,
    iso,
    doc: (path: string) => db.get(path)?.data,
    put: (path: string, data: any) => db.set(path, { version: (db.get(path)?.version ?? 0) + 1, data }),
    named: (tool: string) => calls.filter(c => c.tool === tool).map(c => c.args),
    later: async (minutes: number) => { clock += minutes * MIN },
  }
}
const own: Row = { x: 'own', state: 'working', on: true, running: true }

test('counts the machines that are on in every project, and not old reports', async () => {
  const w = await world([own, { x: 'a', on: true }, { x: 'b' }, { x: 'c', state: 'working', stopped: 2 }], { others: { other: 3 }, docs: { 'projects/chan_old': { machines: { o: { is: 'connected', at: '2026-12-30T00:00:00Z' } } }, 'projects/chan_main': { chat: { on: true, at: new Date(clock + 58 * MIN).toISOString() } } } })
  expect(w.doc('sync/limit').refused).toBe(6)
})
test('learns nothing from an old refusal, or from the same one twice', async () => {
  const w = await world([own, { x: 'c', state: 'working', stopped: 30 }])
  expect(w.doc('sync/limit')).toBe(undefined)
  const again = await world([own, { x: 'c', state: 'working', stopped: 2 }])
  again.put('sync/limit', { ...again.doc('sync/limit'), refused: 44 })
  await lookAtLimit($)
  expect(again.doc('sync/limit').refused).toBe(44)
})
test('puts a stopped thread in the line and takes it out when it goes on', async () => {
  const rows: Row[] = [own, { x: 'c', state: 'working', stopped: 2 }]
  const w = await world(rows)
  expect(w.doc('sync/queue')[id('c')]).toEqual({ since: w.iso(2), tries: 0, project: PROJECT })
  delete rows[1]!.stopped
  await report($)
  expect(w.doc('sync/queue')[id('c')]).toBe(undefined)
})
test('takes a resolved thread out of the line', async () => {
  const rows: Row[] = [own, { x: 'c', state: 'working', stopped: 2 }]
  const w = await world(rows)
  rows[1]!.resolved = 0
  await report($)
  expect(w.doc('sync/queue')[id('c')]).toBe(undefined)
})

const nudged = (w: any) => w.named('message_thread').map((a: any) => a.thread_id)
test('tries again at growing gaps while there is no sign of room', async () => {
  const w = await world([own, { x: 'c', state: 'working', stopped: 2 }])
  await workQueue($)
  expect(nudged(w)).toEqual([])
  await w.later(4) // 5 minutes after it stopped
  await workQueue($)
  expect(w.named('message_thread')).toEqual([{ thread_id: id('c'), text: NUDGE }])
  for (const [wait, total] of [[8, 1], [3, 2], [18, 2], [3, 3], [38, 3], [3, 4], [58, 4], [3, 5], [61, 6]] as const) {
    await w.later(wait)
    await report($)
    await workQueue($)
    expect(nudged(w).length).toBe(total)
  }
})
test('gives up after 12 hours', async () => {
  const w = await world([own, { x: 'c', state: 'working', stopped: 2 }])
  await w.later(12 * 60)
  await workQueue($)
  expect(nudged(w)).toEqual([])
})
test('goes on at once when there is room, the oldest first and one a minute', async () => {
  const w = await world([own, { x: 'new', state: 'working', stopped: 7 }, { x: 'old', state: 'working', stopped: 9 }], { docs: { 'sync/limit': { worked: 5, refused: 8, at: 'T', seen: '' } } })
  await workQueue($)
  await workQueue($)
  expect(nudged(w)).toEqual([id('old')])
  await w.later(1.1)
  await workQueue($)
  expect(nudged(w)).toEqual([id('old'), id('new')])
})
test('lets an older thread of another project go first while that project is awake', async () => {
  const at = new Date(clock + 60 * MIN).toISOString()
  const older = { since: new Date(clock + 20 * MIN).toISOString(), tries: 0, project: 'chan_other' }
  const docs = (awake: any) => ({ 'sync/limit': { worked: 5, refused: 8, at: 'T', seen: '' }, 'sync/queue': { cmsg_other: older, _awake: awake } })
  const w = await world([own, { x: 'c', state: 'working', stopped: 7 }], { docs: docs({ chan_other: at }) })
  await workQueue($)
  expect(nudged(w)).toEqual([])
  await w.later(5)
  await workQueue($)
  expect(nudged(w)).toEqual([id('c')])
})

const FULL = { 'sync/limit': { worked: 2, refused: 2, at: 'T', seen: '' } }
test('archives the thread resolved longest ago when it is full and something waits', async () => {
  const w = await world([own, { x: 'r1', resolved: 30, on: true }, { x: 'r2', resolved: 50, on: true }, { x: 'c', state: 'working', stopped: 8 }], { docs: FULL })
  await workQueue($)
  expect(w.named('archive_session')).toEqual([{ session_id: 'session_r2' }])
  expect(w.doc('sync/released')[id('r2')]).toEqual({ at: w.iso(0), state: 'done', to: 'off', by: 'line' })
  expect(w.doc(`projects/${PROJECT}`).machines[id('r2')].is).toBe('disconnected')
})
for (const [name, row] of [
  ['resolved a moment ago', { resolved: 5, on: true }],
  ['not resolved', { on: true }],
  ['still working', { resolved: 40, on: true, running: true }],
  ['off', { resolved: 40 }],
  ['archived', { resolved: 40, archived: true }],
] as const) test(`never archives a thread that is ${name}`, async () => {
  const w = await world([own, { x: 'r', ...row }, { x: 'o', on: true }, { x: 'c', state: 'working', stopped: 3 }], { docs: FULL })
  await workQueue($)
  expect(w.named('archive_session')).toEqual([])
})
test('archives nothing while there is room, or while nothing waits', async () => {
  const w = await world([own, { x: 'r', resolved: 40, on: true }, { x: 'c', state: 'working', stopped: 7 }], { docs: { 'sync/limit': { worked: 5, refused: 8, at: 'T', seen: '' } } })
  await workQueue($)
  expect(w.named('archive_session')).toEqual([])
  const idle = await world([own, { x: 'r', resolved: 40, on: true }], { docs: { ...FULL, 'sync/queue': {} } })
  await workQueue($)
  expect(idle.named('archive_session')).toEqual([])
})
const NO_ROOM = { docs: { ...FULL, 'prefs/options': { room: false } } }
const waits = (): Row[] => [own, { x: 'r', resolved: 40, on: true }, { x: 'o', on: true }, { x: 'c', state: 'working', stopped: 8 }]
test('archives nothing when making room by itself is switched off, and still tries the waiting thread', async () => {
  const w = await world(waits(), NO_ROOM)
  await workQueue($)
  expect(w.named('archive_session')).toEqual([])
  expect(nudged(w)).toEqual([id('c')])
})
test('archives when the options say nothing about room, or say yes', async () => {
  for (const data of [{}, { room: true }, { calm: true }]) {
    const w = await world(waits(), { docs: { ...FULL, 'prefs/options': data } })
    await workQueue($)
    expect(w.named('archive_session')).toEqual([{ session_id: 'session_r' }])
  }
})
test('archives nothing when the options can not be read', async () => {
  const w = await world(waits(), { docs: FULL, lost: 'prefs/options' })
  await workQueue($)
  expect(w.named('archive_session')).toEqual([])
  expect(nudged(w)).toEqual([id('c')])
})
test('makes one step a minute, also when another project made it', async () => {
  const w = await world([own, { x: 'r', resolved: 40, on: true }, { x: 'c', state: 'working', stopped: 8 }], { docs: { ...FULL, 'sync/queue': { _last: new Date(clock + 60 * MIN).toISOString() } } })
  await workQueue($)
  expect(w.named('archive_session').length + nudged(w).length).toBe(0)
})
test('nudges the main chat when the limit stopped it', async () => {
  const w = await world([own], { chatStopped: true })
  expect(w.doc('sync/queue')[PROJECT].tries).toBe(0)
  await w.later(4)
  await workQueue($)
  expect(w.named('message_coordinator')).toEqual([{ text: NUDGE }])
})

const wants = (w: any, x: string, more: any = {}) => ({ [id(x)]: { at: 'R1', project: PROJECT, to: 'off', ...more } })
const released = { docs: { 'sync/released': {} } }
test('releases a thread once', async () => {
  const w = await world([own, { x: 'a', on: true }], released)
  await sendReleases($, w.iso(0), wants(w, 'a'))
  await sendReleases($, w.iso(0), wants(w, 'a'))
  expect(w.named('archive_session')).toEqual([{ session_id: 'session_a' }])
  expect(w.doc('sync/released')[id('a')]).toEqual({ at: 'R1', state: 'done', to: 'off', by: id('own') })
  expect(w.doc(`projects/${PROJECT}`).machines[id('a')].is).toBe('disconnected')
})
test('brings a released thread back', async () => {
  const w = await world([own, { x: 'a', archived: true }], released)
  await sendReleases($, w.iso(0), wants(w, 'a', { to: 'on' }))
  expect(w.named('unarchive_session')).toEqual([{ session_id: 'session_a' }])
  expect(w.doc('sync/released')[id('a')].state).toBe('done')
})
test('stops a working thread only when the person is sure', async () => {
  const w = await world([own, { x: 'a', state: 'working', on: true, running: true }], released)
  await sendReleases($, w.iso(0), wants(w, 'a'))
  expect(w.named('archive_session')).toEqual([])
  expect(w.doc('sync/released')[id('a')].state).toBe('busy')
  await sendReleases($, w.iso(0), wants(w, 'a', { at: 'R2', sure: true }))
  expect(w.named('archive_session').length).toBe(1)
})
// A thread at work is never turned off by itself, so anything but a clear "idle" keeps it on.
const AT_WORK = [
  ['gives no status', { session_status: undefined }],
  ['gives a status that is not known', { session_status: 'SESSION_STATUS_STARTING' }],
  ['is idle with work under way', { status_bucket: 'SESSION_STATUS_BUCKET_WORKING' }],
  ['is idle with something in front', { foreground_active: true }],
] as const
for (const [name, says] of AT_WORK) test(`keeps a thread on that ${name}`, async () => {
  const w = await world([own, { x: 'a', on: true, says }], released)
  await sendReleases($, w.iso(0), wants(w, 'a'))
  expect(w.named('archive_session')).toEqual([])
  expect(w.doc('sync/released')[id('a')].state).toBe('busy')
  const room = await world([own, { x: 'r', resolved: 40, on: true, says }, { x: 'c', state: 'working', stopped: 8 }], { docs: FULL })
  await workQueue($)
  expect(room.named('archive_session')).toEqual([])
})
for (const [name, says] of AT_WORK.slice(0, 2)) test(`lets the person turn off a thread that ${name}`, async () => {
  const w = await world([own, { x: 'a', on: true, says }], released)
  await sendReleases($, w.iso(0), wants(w, 'a', { hand: true }))
  expect(w.named('archive_session').length).toBe(1)
  expect(w.doc('sync/released')[id('a')].state).toBe('done')
})
test('asks first when the person turns off a thread at work', async () => {
  for (const says of [{ session_status: 'SESSION_STATUS_RUNNING' }, AT_WORK[2][1], AT_WORK[3][1]]) {
    const w = await world([own, { x: 'a', on: true, says }], released)
    await sendReleases($, w.iso(0), wants(w, 'a', { hand: true }))
    expect(w.named('archive_session')).toEqual([])
  }
})
test('keeps a thread on when Claude does not say what it is doing', async () => {
  const w = await world([own, { x: 'a', on: true }], released)
  w.failing.now = 'get_session'
  await sendReleases($, w.iso(0), wants(w, 'a'))
  expect(w.named('archive_session')).toEqual([])
  expect(w.doc('sync/released')[id('a')].state).toBe('failed')
})
test('does not archive twice', async () => {
  const w = await world([own, { x: 'a', archived: true }], released)
  await sendReleases($, w.iso(0), wants(w, 'a'))
  expect(w.named('archive_session')).toEqual([])
  expect(w.doc('sync/released')[id('a')].state).toBe('done')
})
test('says so when Claude refuses a release', async () => {
  const w = await world([own, { x: 'a', on: true }], { ...released, refuses: 'archive_session' })
  await sendReleases($, w.iso(0), wants(w, 'a'))
  expect(w.doc('sync/released')[id('a')].state).toBe('failed')
})
for (const [name, more, ago] of [['of another project', { project: 'chan_x' }, 0], ['that is old', {}, 3], ['with no time', { at: '' }, 0]] as const) test(`ignores a release ${name}`, async () => {
  const w = await world([own, { x: 'a', on: true }], released)
  await sendReleases($, w.iso(ago), wants(w, 'a', more))
  expect(w.named('archive_session')).toEqual([])
})

// Found in review.
test('does not archive a thread that was reopened since the last report', async () => {
  const rows: Row[] = [own, { x: 'r', resolved: 40, on: true }, { x: 'c', state: 'working', stopped: 8 }]
  const w = await world(rows, { docs: FULL })
  delete rows[1]!.resolved
  await workQueue($)
  expect(w.named('archive_session')).toEqual([])
})
test('does not archive a thread whose card was just moved out of Resolved', async () => {
  const w = await world([own, { x: 'r', resolved: 40, on: true }, { x: 'c', state: 'working', stopped: 8 }], { docs: { ...FULL, 'sync/request': { moves: { [id('r')]: { resolved: false, at: 'M' } } } } })
  await workQueue($)
  expect(w.named('archive_session')).toEqual([])
})
test('still tries the waiting thread when nothing could be archived', async () => {
  const w = await world([own, { x: 'r', resolved: 40, on: true }, { x: 'c', state: 'working', stopped: 8 }], { docs: FULL, refuses: 'archive_session' })
  await workQueue($)
  expect(nudged(w)).toEqual([id('c')])
})
test('does not nudge a thread that went on by itself since the last report', async () => {
  const rows: Row[] = [own, { x: 'c', state: 'working', stopped: 8 }]
  const w = await world(rows, { docs: { 'sync/limit': { worked: 5, refused: 8, at: 'T', seen: '' } } })
  rows[1]!.wentOn = true
  await workQueue($)
  expect(nudged(w)).toEqual([])
  expect(w.doc('sync/queue')[id('c')]).toBe(undefined)
})
test('starts over for a message sent after it gave up', async () => {
  const w = await world([own, { x: 'c', state: 'working', stopped: 2, asked: 2 }], { docs: { 'sync/queue': { [id('c')]: { since: new Date(clock - 13 * 60 * MIN).toISOString(), tries: 9, triedAt: 'T', project: PROJECT } } } })
  expect(w.doc('sync/queue')[id('c')]).toEqual({ since: w.iso(2), tries: 0, project: PROJECT })
})
test('starts the waits over for a message sent again, and keeps the place', async () => {
  const since = new Date(clock - 60 * MIN).toISOString()
  const w = await world([own, { x: 'c', state: 'working', stopped: 2, asked: 2 }], { docs: { 'sync/queue': { [id('c')]: { since, tries: 4, triedAt: new Date(clock + 30 * MIN).toISOString(), project: PROJECT } } } })
  expect(w.doc('sync/queue')[id('c')]).toEqual({ since, tries: 0, triedAt: w.iso(2), project: PROJECT })
})
test('leaves a waiting thread alone when its card was moved to Resolved', async () => {
  const w = await world([own, { x: 'r', resolved: 40, on: true }, { x: 'c', state: 'working', stopped: 8 }], { docs: { ...FULL, 'sync/request': { moves: { [id('c')]: { resolved: true, at: 'M' } } } } })
  await workQueue($)
  expect([...nudged(w), ...w.named('archive_session')]).toEqual([])
})
test('does not take a nudge for a reply from Claude, but sees that something happened', () => {
  const out: any = newest([{ id: 'n', created_at: 'T2', author: 'agent', body: NUDGE }, { id: 'r', created_at: 'T1', author: 'agent', body: 'Blue it is.' }])
  expect(out.reply.text).toBe('Blue it is.')
  expect(out.event.at).toBe('T2')
})
test('keeps the main chat in the line when it cannot be read for once', async () => {
  const w = await world([own], { chatStopped: true })
  w.failing.now = 'read_project_chat'
  await w.later(1)
  await report($)
  expect(w.doc('sync/queue')[PROJECT].tries).toBe(0)
})
test('a claim says what was asked for', async () => {
  const w = await world([own, { x: 'a', archived: true }], { docs: { 'sync/released': {} } })
  await sendReleases($, w.iso(0), { [id('a')]: { at: 'R1', project: PROJECT, to: 'on' } })
  const claims = w.calls.filter(c => c.tool === 'db_write' && c.args.ops[0].path === 'sync/released').map(c => c.args.ops[0].data[id('a')])
  expect(claims[0].to).toBe('on')
})
test('counts only recent reports as proof that more machines work', async () => {
  const w = await world([own], { others: { other: 3 }, docs: { 'projects/chan_old': { machines: { o: { is: 'connected', at: new Date(clock + 50 * MIN).toISOString() } } } } })
  expect(await countOn($, 15 * MIN)).toBe(5)
  expect(await countOn($, 7 * MIN)).toBe(4)
})
