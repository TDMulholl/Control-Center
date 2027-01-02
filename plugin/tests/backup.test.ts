import { expect, test } from 'claude-code/testing'
import { Saver, thin } from '../hooks/backup'
import { backUp, report } from '../hooks/register'
declare function setTimeout(callback: (value: unknown) => void, ms: number): unknown

const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR
const START = Date.parse('2027-01-01T10:00:00Z')
const MAIN = 'aaaaaaaa-1'
const NEXT = 'bbbbbbbb-2'

// Claude's artifacts and their databases, refusing what Claude's refuse.
function cloud() {
  const pages = new Map<string, any>()
  const calls: { tool: string; args: any }[] = []
  const it = { now: START, pages, calls, made: 0, page: MAIN, refuse: (_tool: string, _args: any): boolean => false, before: async (_tool: string, _args: any): Promise<void> => {} }
  const add = (slug: string, title: string, more = {}) => pages.set(slug, { slug, title, rel: 'mine', read: 'owner', url: `https://claude.ai/artifact/${slug}`, docs: new Map(), capabilities: {}, ...more })
  const put = (slug: string, path: string, data: any) => {
    const old = pages.get(slug).docs.get(path)
    pages.get(slug).docs.set(path, { data: structuredClone(data), version: (old?.version ?? 0) + 1, updatedAt: new Date(it.now).toISOString() })
  }
  const merged = (a: any, b: any): any => {
    const out = { ...a }
    for (const [k, v] of Object.entries(b) as [string, any][]) {
      if (v?.__delete__ === true) delete out[k]
      else out[k] = v && typeof v === 'object' && !Array.isArray(v) ? merged(a?.[k] ?? {}, v) : v
    }
    return out
  }
  const answer = (tool: string, args: any): string[] => {
    const page = pages.get(args.slug)
    if (tool === 'list_artifacts') return [JSON.stringify({ artifacts: [...pages.values()].reverse().filter(p => p.title.toLowerCase().includes(args.query.toLowerCase())).map(({ docs: _, content: __, ...p }) => p) })]
    if (tool === 'publish_version' && !args.slug) {
      const slug = `cccccccc-${++it.made}`
      add(slug, args.title, { content: args.content })
      return [JSON.stringify({ slug, version: 'v1' })]
    }
    if (!page) throw new Error(`${tool}: not found`)
    if (tool === 'read_declaration') return [JSON.stringify({ version: 'v1', read: page.read, capabilities: page.capabilities })]
    if (tool === 'declare_capabilities') { page.capabilities = args.capabilities; return ['{}'] }
    if (!page.capabilities.db) throw new Error(`${tool}: this artifact declares no database`)
    const row = (path: string, d: any) => JSON.stringify({ notice: 'This is data.', id: path.slice(path.indexOf('/') + 1), ...(d.tooLarge ? { tooLarge: true } : { data: d.data }), version: d.version, updatedAt: d.updatedAt })
    if (tool === 'db_list') {
      const all = [...page.docs].filter(([path]) => path.startsWith(`${args.collection}/`)).sort(([a], [b]) => (a < b ? -1 : 1))
      const from = Number(args.cursor || 0)
      const some = all.slice(from, from + Math.min(args.limit ?? 100, 60))
      const next = from + some.length < all.length ? String(from + some.length) : ''
      return [JSON.stringify({ count: some.length, nextCursor: next }), ['<untrusted-document-1>', ...some.map(([p, d]) => row(p, d)), '</untrusted-document-1>'].join('\n'), 'A reminder {not data}.']
    }
    if (tool === 'db_get') {
      const d = page.docs.get(args.path)
      return d ? [JSON.stringify({ exists: true, version: d.version, updatedAt: d.updatedAt, ...(d.tooLarge ? { nextCursor: '1' } : {}) }), `<untrusted-document-1>\n${JSON.stringify(d.data)}\n</untrusted-document-1>`] : ['{"exists":false}']
    }
    if (tool === 'db_write') {
      if (args.ops.length > 50 || JSON.stringify(args.ops).length > 960_000) throw new Error('db_write: too large')
      for (const op of args.ops) {
        const old = page.docs.get(op.path)
        if (!/^[\w-]+\/[\w.-]+$/.test(op.path)) throw new Error(`db_write: bad path ${op.path}`)
        if (old ? op.ifVersion !== old.version : op.ifVersion !== undefined) throw new Error(`db_write: conflict on ${op.path}`)
        if (op.data && JSON.stringify(op.data).length > 262_144) throw new Error('db_write: document too large')
      }
      for (const op of args.ops) op.op === 'delete' ? page.docs.delete(op.path) : put(args.slug, op.path, op.op === 'set' ? op.data : merged(page.docs.get(op.path)?.data ?? {}, op.data))
      return ['{}']
    }
    if (tool === 'db_usage') return [JSON.stringify({ usage: { documents: page.docs.size, maxDocuments: 25_000, bytes: 1000 + page.docs.size, maxBytes: 100_000_000, full: false } })]
    throw new Error(`no tool ${tool}`)
  }
  const api = {
    call: async (tool: string, args: any) => {
      calls.push({ tool, args })
      await it.before(tool, args)
      if (it.refuse(tool, args)) throw new Error(`${tool}: refused`)
      return answer(tool, args)
    },
    page: async () => it.page,
    file: async () => '<title>Control Center Backup</title><span id="ver">Version 1</span>',
    replace: async (slug: string, content: string) => { pages.get(slug).content = content; return true },
    now: async () => it.now,
    wait: async () => {},
  }
  add(MAIN, 'Control Center', { capabilities: { db: {} } })
  put(MAIN, 'sparks/s1', { title: 'One', text: 'One' })
  put(MAIN, 'sparks/s2', { title: 'Two', text: 'Two' })
  put(MAIN, 'prefs/more', { theme: { mode: 'dark' } })
  put(MAIN, 'usage/2026-12-30', { a: { at: 1 } })
  put(MAIN, 'usage/2027-01-01', { b: { at: 2 } })
  put(MAIN, 'sync/request', { at: 'x' })
  put(MAIN, 'projects/chan_1', { threads: [] })
  const box = () => [...pages.values()].find(p => p.title === 'Control Center Backup')
  const ids = (collection: string) => [...(box()?.docs.keys() ?? [])].filter(k => k.startsWith(`${collection}/`)).map(k => k.slice(collection.length + 1)).sort()
  // A save put together again, as the backup page does it.
  const open = (id = ids('saves').at(-1)!) => {
    const docs = box().docs, save = docs.get(`saves/${id}`).data, out: any = {}
    for (let n = 0; n < save.parts; n++) for (const [path, stamp] of Object.entries(docs.get(`lists/${id}-${n}`).data.docs)) out[path] = docs.get(`copies/${save.page.slice(0, 8)}_${path.replace('/', '_')}_${stamp}`).data
    return out
  }
  const later = async (ms: number, saver: Saver) => { it.now += ms; return saver.run() }
  return { it, api, add, put, box, ids, open, later, calls, pages, main: () => pages.get(it.page).docs, drop: (path: string) => pages.get(it.page).docs.delete(path) }
}
const own = (docs: Map<string, any>) => Object.fromEntries([...docs].filter(([k]) => !/^(sync|projects|starts)\//.test(k)).map(([k, v]) => [k, v.data]))

test('makes a private backup page and saves everything that can not be made again', async () => {
  const c = cloud()
  const said: any = await new Saver(c.api).run()
  expect(c.open()).toEqual(own(c.main()))
  expect(Object.keys(c.open()).some(k => /^(sync|projects)/.test(k))).toBe(false)
  expect(c.box().capabilities).toEqual({ db: { rules: [{ path: '', read: 'owner', write: 'owner' }] }, desktop: {}, downloads: true })
  expect(said).toEqual({ at: new Date(START).toISOString(), checkedAt: new Date(START).toISOString(), sparks: 2, docs: 5, missed: 0, url: 'https://claude.ai/artifact/cccccccc-1', error: '', room: { page: { bytes: 1000 + c.main().size, docs: c.main().size }, backup: { bytes: 1000 + c.box().docs.size, docs: c.box().docs.size } } })
})
test('a backup stands when Claude does not say how full the pages are', async () => {
  const c = cloud()
  c.it.refuse = tool => tool === 'db_usage'
  const said: any = await new Saver(c.api).run()
  expect(said.error).toBe('')
  expect('room' in said).toBe(false)
})
test('waits 15 minutes, also when another thread saved', async () => {
  const c = cloud()
  const [one, two] = [new Saver(c.api), new Saver(c.api)]
  await one.run()
  c.put(MAIN, 'sparks/s3', { title: 'Three' })
  expect(await c.later(14 * MIN, two)).toBe(undefined)
  expect(await c.later(0, one)).toBe(undefined)
  expect(c.ids('saves').length).toBe(1)
  await c.later(MIN, two)
  expect(c.ids('saves').length).toBe(2)
  expect(c.open()['sparks/s3']).toEqual({ title: 'Three' })
})
test('two threads at the same moment make one save', async () => {
  const c = cloud()
  const first = new Saver(c.api)
  await first.run()
  c.put(MAIN, 'sparks/s3', { title: 'Three' })
  c.it.now += 20 * MIN
  const said = await Promise.all([new Saver(c.api).run(), new Saver(c.api).run()])
  expect(said.filter(Boolean).length).toBe(1)
  expect(c.ids('saves').length).toBe(2)
})
test('copies only what changed, and makes no save when nothing did', async () => {
  const c = cloud()
  const s = new Saver(c.api)
  await s.run()
  expect(c.ids('copies').length).toBe(5)
  const said: any = await c.later(15 * MIN, s)
  expect(c.ids('saves').length).toBe(1)
  expect(said.at).toBe(new Date(START).toISOString())
  expect(said.checkedAt).toBe(new Date(START + 15 * MIN).toISOString())
  c.it.now += MIN
  c.put(MAIN, 'sparks/s1', { title: 'New words' })
  await c.later(15 * MIN, s)
  expect(c.ids('copies').length).toBe(6)
  expect(c.open()['sparks/s1']).toEqual({ title: 'New words' })
  expect(c.open(c.ids('saves')[0])['sparks/s1']).toEqual({ title: 'One', text: 'One' })
})
test('a deleted spark is gone from the next save and stays in the one before', async () => {
  const c = cloud()
  const s = new Saver(c.api)
  await s.run()
  c.drop('sparks/s2')
  await c.later(15 * MIN, s)
  expect('sparks/s2' in c.open()).toBe(false)
  expect('sparks/s2' in c.open(c.ids('saves')[0])).toBe(true)
})
test('reads the older days once a day, and today, yesterday and tomorrow each time', async () => {
  const c = cloud()
  const s = new Saver(c.api)
  await s.run()
  c.calls.length = 0
  c.put(MAIN, 'usage/2027-01-01', { b: { at: 3 } })
  c.put(MAIN, 'tokens/2027-01-01', { more: true })
  c.put(MAIN, 'tokens/2027-01-01-2', { x: 1 })
  c.put(MAIN, 'activity/2027-01-02', { events: [] })
  c.put(MAIN, 'wins/2027-01-01', { v: 1, marks: [] })
  c.put(MAIN, 'weeks/2027-01-01', { v: 1, done: [] })
  await c.later(15 * MIN, s)
  expect(c.calls.some(x => x.tool === 'db_list' && ['usage', 'tokens', 'time', 'activity', 'wins', 'weeks'].includes(x.args.collection))).toBe(false)
  expect(c.open()).toEqual(own(c.main()))
  c.drop('usage/2027-01-01')
  await c.later(15 * MIN, s)
  expect('usage/2027-01-01' in c.open()).toBe(false)
  // What changed on an older day comes along the day after.
  c.put(MAIN, 'usage/2026-12-30', { a: { at: 9 } })
  await c.later(DAY, s)
  expect(c.open()).toEqual(own(c.main()))
})
test('reads a collection of several pages', async () => {
  const c = cloud()
  for (let n = 0; n < 150; n++) c.put(MAIN, `credits/c${n}`, { title: `Idea ${n}` })
  await new Saver(c.api).run()
  expect(c.open()).toEqual(own(c.main()))
})
test('splits a long list, and large documents over several writes', async () => {
  const c = cloud()
  for (let n = 0; n < 2100; n++) c.put(MAIN, `credits/cmsg_${'x'.repeat(50)}${n}`, { n })
  for (let n = 0; n < 6; n++) c.put(MAIN, `tokens/2026-12-0${n + 1}`, { text: 'x'.repeat(250_000) })
  await new Saver(c.api).run()
  expect(c.box().docs.get(`saves/${c.ids('saves')[0]}`).data.parts).toBe(3)
  expect(c.open()).toEqual(own(c.main()))
})
test('says how many documents were too large to read, and saves the rest', async () => {
  const c = cloud()
  c.put(MAIN, 'tests/big', { a: 1 })
  c.main().get('tests/big').tooLarge = true
  const said: any = await new Saver(c.api).run()
  expect(said.missed).toBe(1)
  expect('tests/big' in c.open()).toBe(false)
  expect('sparks/s1' in c.open()).toBe(true)
})
test('one that grew too large to read keeps its last copy', async () => {
  const c = cloud()
  const s = new Saver(c.api)
  await s.run()
  c.put(MAIN, 'sparks/s1', { title: 'Newer' })
  c.main().get('usage/2027-01-01').tooLarge = c.main().get('prefs/more').tooLarge = true
  const said: any = await c.later(15 * MIN, s)
  expect(said.missed).toBe(2)
  expect(c.open()['sparks/s1']).toEqual({ title: 'Newer' })
  expect(c.open()['usage/2027-01-01']).toEqual({ b: { at: 2 } })
  expect(c.open()['prefs/more']).toEqual({ theme: { mode: 'dark' } })
})
test('a save that stopped halfway is not listed, and the next one is whole', async () => {
  const c = cloud()
  c.it.refuse = (tool, args) => tool === 'db_write' && args.ops.some((o: any) => o.path.startsWith('lists/'))
  await new Saver(c.api).run().then(() => { throw new Error('should fail') }, e => expect(String(e).includes('refused')).toBe(true))
  expect(c.ids('saves')).toEqual([])
  expect(c.ids('copies').length).toBe(5)
  c.it.refuse = () => false
  await c.later(15 * MIN, new Saver(c.api))
  expect(c.open()).toEqual(own(c.main()))
})
test('a collection that can not be read stops the save, so that no half one looks whole', async () => {
  const c = cloud()
  c.it.refuse = (tool, args) => tool === 'db_list' && args.collection === 'sparks'
  await new Saver(c.api).run().then(() => { throw new Error('should fail') }, e => expect(String(e).includes('refused')).toBe(true))
  expect(c.ids('saves')).toEqual([])
})
test('a new, empty page does not push out the last save of the page before', async () => {
  const c = cloud()
  await new Saver(c.api).run()
  const last = c.ids('saves')[0]!
  c.pages.delete(MAIN)
  c.add(NEXT, 'Control Center', { capabilities: { db: {} } })
  c.it.page = NEXT
  for (let n = 0; n < 60; n++) {
    c.put(NEXT, 'prefs/view', { n })
    await c.later(DAY, new Saver(c.api))
  }
  expect(c.ids('saves')[0]).toBe(last)
  expect(c.open(last)['sparks/s1']).toEqual({ title: 'One', text: 'One' })
})
test('keeps the save from before most sparks went away', async () => {
  const c = cloud()
  for (let n = 0; n < 20; n++) c.put(MAIN, `sparks/n${n}`, { title: `${n}` })
  const s = new Saver(c.api)
  await s.run()
  const full = c.ids('saves')[0]!
  for (const k of [...c.main().keys()].filter(k => k.startsWith('sparks/')).slice(3)) c.drop(k)
  for (let n = 0; n < 45; n++) {
    c.put(MAIN, 'prefs/more', { n })
    await c.later(DAY + HOUR, s)
  }
  expect(c.ids('saves').includes(full)).toBe(true)
  expect(Object.keys(c.open(full)).filter(k => k.startsWith('sparks/')).length).toBe(22)
})
test('takes out the copies that no save needs any more, and nothing else', async () => {
  const c = cloud()
  const s = new Saver(c.api)
  await s.run()
  for (let n = 0; n < 40; n++) {
    c.put(MAIN, 'prefs/more', { n })
    await c.later(15 * MIN, s)
  }
  const saves = c.ids('saves')
  expect(saves.length < 30).toBe(true)
  for (const id of saves) expect(c.open(id)['sparks/s1']).toEqual({ title: 'One', text: 'One' })
  expect(c.ids('copies').length).toBe(4 + saves.length)
  expect(c.ids('lists').length).toBe(saves.length)
})
test('does nothing when it is switched off', async () => {
  const c = cloud()
  c.put(MAIN, 'prefs/options', { backup: false })
  expect(await new Saver(c.api).run()).toBe(undefined)
  expect(c.box()).toBe(undefined)
})
test('a switch that can not be read counts as off for this time', async () => {
  const c = cloud()
  c.it.refuse = (tool, args) => tool === 'db_get' && args.path === 'prefs/options'
  await new Saver(c.api).run().catch(() => undefined)
  expect(c.box()).toBe(undefined)
})
test('makes the backup page again when it was deleted, because the switch is the way to stop it', async () => {
  const c = cloud()
  c.add('dddddddd-1', 'Control Center Backup', { soft_deleted: true })
  await new Saver(c.api).run()
  expect(c.it.made).toBe(1)
  expect([...c.pages.get('cccccccc-1').docs.keys()].some(k => k.startsWith('saves/'))).toBe(true)
})
test('notices that the page is gone while the thread is awake', async () => {
  const c = cloud()
  const s = new Saver(c.api)
  await s.run()
  c.pages.delete(c.box().slug)
  await c.later(15 * MIN, s).catch(() => undefined)
  await c.later(15 * MIN, s)
  expect(c.it.made).toBe(2)
  expect(c.open()).toEqual(own(c.main()))
})
test('leaves a page alone that has the name but belongs to someone else or is shared', async () => {
  const c = cloud()
  c.add('dddddddd-1', 'Control Center Backup', { rel: 'shared' })
  await new Saver(c.api).run()
  expect(c.it.made).toBe(1)
  const d = cloud()
  d.add('dddddddd-1', 'Control Center Backup', { read: 'public', capabilities: { db: {} } })
  const said: any = await new Saver(d.api).run()
  expect(said.error).toBe('shared')
  expect(d.pages.get('dddddddd-1').docs.size).toBe(0)
})
test('gives a page its database when that failed the first time', async () => {
  const c = cloud()
  c.it.refuse = tool => tool === 'declare_capabilities'
  await new Saver(c.api).run().catch(() => undefined)
  c.it.refuse = () => false
  await c.later(15 * MIN, new Saver(c.api))
  expect(c.it.made).toBe(1)
  expect(c.open()).toEqual(own(c.main()))
})
test('replaces the backup page only when the plugin has a newer one', async () => {
  const c = cloud()
  await new Saver(c.api).run()
  let replaced = 0
  c.api.replace = async () => { replaced++; return true }
  await c.later(15 * MIN, new Saver(c.api))
  expect(replaced).toBe(0)
  c.api.file = async () => '<span id="ver">Version 2</span>'
  await c.later(15 * MIN, new Saver(c.api))
  await c.later(15 * MIN, new Saver(c.api))
  expect(replaced).toBe(1)
})
test('tries again later when the newer backup page was not put in place', async () => {
  const c = cloud()
  await new Saver(c.api).run()
  let tries = 0
  c.api.replace = async () => ++tries > 1
  c.api.file = async () => '<span id="ver">Version 2</span>'
  for (let n = 0; n < 3; n++) await c.later(15 * MIN, new Saver(c.api))
  expect(tries).toBe(2)
})
test('stops saving as soon as the backup page is shared, also in a thread that used it before', async () => {
  const c = cloud()
  const s = new Saver(c.api)
  await s.run()
  c.box().read = 'public'
  c.put(MAIN, 'sparks/s3', { title: 'Secret' })
  const said: any = await c.later(15 * MIN, s)
  expect(said.error).toBe('shared')
  expect(c.ids('saves').length).toBe(1)
  expect([...c.box().docs.keys()].some(k => k.includes('s3'))).toBe(false)
  c.box().read = 'owner'
  await c.later(15 * MIN, s)
  expect(c.open()['sparks/s3']).toEqual({ title: 'Secret' })
})
test('two threads that both make a backup page go on with the same one', async () => {
  const c = cloud()
  // The second sees that there is none, and makes its own only once the first has chosen.
  let chosen = (): void => {}
  const first = new Promise<void>(resolve => { chosen = resolve })
  let makes = 0
  c.it.before = async tool => { if (tool === 'publish_version' && ++makes === 2) await first }
  const two = [new Saver(c.api), new Saver(c.api)]
  await Promise.all([two[0]!.run().then(chosen), two[1]!.run()])
  c.it.before = async () => {}
  expect(c.it.made).toBe(2)
  for (let n = 0; n < 4; n++) {
    c.put(MAIN, 'prefs/more', { n })
    await c.later(15 * MIN, two[n % 2]!)
  }
  expect([...c.pages.values()].filter(p => p.title === 'Control Center Backup' && p.docs.size).length).toBe(1)
})
test('takes nothing out while the list of a save can not be read whole', async () => {
  const c = cloud()
  const s = new Saver(c.api)
  await s.run()
  const first = c.ids('saves')[0]!
  c.box().docs.get(`saves/${first}`).data.isKept = true
  const before = new Set(c.ids('copies'))
  for (let n = 0; n < 40; n++) {
    c.put(MAIN, n > 1 ? 'sparks/s1' : 'prefs/more', { n })
    c.box().docs.get(`lists/${first}-0`).tooLarge = n > 1
    await c.later(15 * MIN, s)
  }
  for (const id of before) expect(c.ids('copies').includes(id)).toBe(true)
  expect(c.open(first)['sparks/s1']).toEqual({ title: 'One', text: 'One' })
})
test('passes on what the app wrote to the computer', async () => {
  const c = cloud()
  const s = new Saver(c.api)
  await s.run()
  c.put(c.box().slug, 'state/disk', { at: 'T', save: c.ids('saves')[0], folder: 'C:/x', error: '' })
  const said: any = await c.later(15 * MIN, s)
  expect(said.disk).toEqual({ at: 'T', save: c.ids('saves')[0], folder: 'C:/x', error: '' })
})

// Between two backups, for a setting that the page still shows as not set up.
const DISK = { at: 'T', save: 'x', folder: 'C:/x', error: '' }
const saved = async () => {
  const c = cloud(), s = new Saver(c.api), said: any = await s.run()
  c.put(MAIN, 'sync/backup', said)
  const disk = (data: any) => c.put(c.box().slug, 'state/disk', data)
  return { c, s, said, disk, page: (more: any) => c.put(MAIN, 'sync/backup', { ...said, ...more }) }
}
test('sees at once that the app was installed, without a backup', async () => {
  const { c, s, disk } = await saved()
  expect(await s.computer()).toBe(undefined)
  disk(DISK)
  expect(await c.later(MIN, s)).toBe(undefined)
  expect(await s.computer()).toEqual({ disk: DISK })
  expect(c.ids('saves').length).toBe(1)
})
test('sees at once that trouble on the computer is over, and when it is another', async () => {
  const { s, disk, page } = await saved()
  page({ disk: { ...DISK, error: 'Full.' } })
  disk({ ...DISK, error: 'Full.' })
  expect(await s.computer()).toBe(undefined)
  disk({ ...DISK, error: 'Locked.' })
  expect(await s.computer()).toEqual({ disk: { ...DISK, error: 'Locked.' } })
  disk(DISK)
  expect(await s.computer()).toEqual({ disk: DISK })
})
test('sees at once that the backup page is private again, and says nothing while it is shared', async () => {
  const { c, s, disk, page } = await saved()
  page({ error: 'shared' })
  disk(DISK)
  c.box().read = 'org'
  expect(await s.computer()).toBe(undefined)
  c.box().read = 'owner'
  expect(await s.computer()).toEqual({ error: '', disk: DISK })
})
test('looks no further once the computer has it, when it was left off, or when backups are off', async () => {
  const { c, s, disk, page } = await saved()
  disk(DISK)
  const looks = async () => { const from = c.calls.length; expect(await s.computer()).toBe(undefined); return c.calls.slice(from).every(x => x.tool === 'db_get' && x.args.slug === MAIN) }
  page({ disk: DISK })
  expect(await looks()).toBe(true)
  page({})
  c.put(MAIN, 'prefs/setup', { off: { pc: true } })
  expect(await looks()).toBe(true)
  c.put(MAIN, 'prefs/setup', { off: {} })
  c.put(MAIN, 'prefs/options', { backup: false })
  expect(await looks()).toBe(true)
})
test('never makes a backup page just to look', async () => {
  const { c, s } = await saved()
  c.pages.delete(c.box().slug)
  expect(await s.computer()).toBe(undefined)
  expect(c.box()).toBe(undefined)
  const d = cloud()
  expect(await new Saver(d.api).computer()).toBe(undefined)
  expect(d.box()).toBe(undefined)
})

const save = (ms: number, page = MAIN, more = {}) => ({ id: `${new Date(ms).toISOString()}_${page.slice(0, 8)}`, at: new Date(ms).toISOString(), page, ...more })
test('thins out older saves: all of 3 hours, one an hour, one a day, one a month', () => {
  const now = START
  const all = Array.from({ length: 4 * 24 * 100 }, (_, n) => save(now - n * 15 * MIN))
  const gone = new Set(thin(all, now))
  const kept = all.filter(x => !gone.has(x.id)).map(x => (now - Date.parse(x.at)) / HOUR)
  expect(kept.filter(h => h <= 3).length).toBe(13)
  expect(kept.filter(h => h > 3 && h <= 24).length).toBe(21)
  const days = kept.filter(h => h > 24 && h <= 30 * 24).length
  expect(days >= 29 && days <= 30).toBe(true)
  const months = kept.filter(h => h > 30 * 24).length
  expect(months >= 2 && months <= 4).toBe(true)
})
test('thinning again drops nothing more, and the newest always stays', () => {
  const all = Array.from({ length: 500 }, (_, n) => save(START - n * 47 * MIN))
  const gone = new Set(thin(all, START))
  expect(thin(all.filter(x => !gone.has(x.id)), START)).toEqual([])
  expect(thin([save(START - 400 * DAY)], START)).toEqual([])
})
test('a thread backs up after its report, and says so on the page', async ($, on) => {
  const K = '01AbCdEfGhJkMnPqRsTuVwXy'
  const c = cloud()
  on('clock.now', () => ({ value: c.it.now }) as any)
  on('clock.after', () => ({ value: undefined }) as any)
  on('clock.every', () => ({ value: undefined }) as any)
  on('fs.exists', () => ({ value: true }))
  on('fs.read', () => ({ value: '<span id="ver">Version 1</span>' }) as any)
  on('store.set', () => ({ value: undefined }))
  on('store.get', () => ({ value: undefined }))
  on('session.usage', () => ({ value: { startedAt: 0, context: {}, rateLimits: [] } }) as any)
  on('session.messages', () => ({ value: [] }) as any)
  on('mcp.call', async (_, e) => {
    const texts = e.tool === 'list_threads' ? [`{"sessions":[{"last_activity_at":"2027-01-01T09:00:00Z","session_id":"cse_1","state":"done","resolved":true,"thread_id":"cmsg_${K}abc","title":"One"}]}`]
      : e.server === 'claude-artifacts' ? await c.api.call(e.tool, e.args).catch(error => String(error)) : ['{}']
    return { value: { isError: typeof texts === 'string', content: (typeof texts === 'string' ? [texts] : texts).map(text => ({ type: 'text', text })) } } as any
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  for (let i = 0; i < 300 && !c.main().has('sync/backup'); i++) { await new Promise(r => setTimeout(r, 10)) }
  const said = c.main().get('sync/backup').data
  expect(said.error).toBe('')
  expect(said.sparks).toBe(2)
  expect(c.open()['sparks/s1']).toEqual({ title: 'One', text: 'One' })
})
test('the page hears at the next look that the app was installed, not at the next backup', async () => {
  const K = '01AbCdEfGhJkMnPqRsTuVwXy'
  const c = cloud()
  const $: any = {
    clock: { now: async () => c.it.now, after: (_: number, go: () => void) => go() },
    fs: { read: async () => '<span id="ver">Version 1</span>', exists: async () => true },
    plugin: { root: '' },
    store: { get: async () => undefined, set: async () => undefined },
    session: { messages: async () => [], usage: async () => ({ startedAt: 0, context: {}, rateLimits: [] }) },
    mcp: { call: async (server: string, tool: string, args: any) => {
      const texts = tool === 'list_threads' ? [`{"sessions":[{"last_activity_at":"2027-01-01T09:00:00Z","session_id":"cse_1","state":"done","resolved":true,"thread_id":"cmsg_${K}abc","title":"One"}]}`]
        : server === 'claude-artifacts' ? await c.api.call(tool, args).catch(error => String(error)) : ['{}']
      return { isError: typeof texts === 'string', content: (typeof texts === 'string' ? [texts] : texts).map(text => ({ type: 'text', text })) }
    } },
  }
  await report($)
  await backUp($)
  expect(c.main().get('sync/backup').data.disk).toBe(undefined)
  c.put(c.box().slug, 'state/disk', DISK)
  await backUp($)
  expect(c.main().get('sync/backup').data.disk).toEqual(DISK)
  expect(c.main().get('sync/backup').data.sparks).toBe(2)
  expect(c.ids('saves').length).toBe(1)
})
