// Saves what the page holds and the plugin can't make again to a second private page, "Control Center Backup". Each save
// is whole: saves/<id> says what it is, lists/<id>-<n> name its documents, and copies/ hold them as they were. A copy is
// shared by every save that has the same version of a document, so a save takes only the room of what changed.
// That page reads this too, and writes each save to a file on the computer. What it needs of this is described there.
type Rec = Record<string, unknown>
export type Api = {
  call: (tool: string, args: Rec) => Promise<string[]>
  // The Control Center page, the backup page that the plugin ships, and a way to put a new version of it in place.
  page: () => Promise<string>
  file: () => Promise<string>
  // Says whether it was put in place.
  replace: (slug: string, content: string) => Promise<boolean>
  now: () => Promise<number>
  wait: (ms: number) => Promise<void>
}
export type Save = { id: string; at: string; page: string; parts?: number; sparks?: number; isKept?: boolean }

const TITLE = 'Control Center Backup'
// Everything the page's database holds, except what the plugin makes again (projects) and what asks for something to be
// done (sync, starts), which must not happen twice. The code of threads (code, patches, codeseen) is left out too: it can be
// large, and GitHub has it. A new collection of the page goes here, or it has no backup.
const WHOLE = ['prefs', 'sparks', 'credits', 'limits', 'tests', 'tested']
// Named by day. Older days seldom change, so they are read once a day.
const DAILY = ['time', 'activity', 'usage', 'tokens', 'wins', 'weeks']
const HOUR = 60 * 60_000
const DAY = 24 * HOUR
// At most one save in this time in the whole account.
const EVERY_MS = 15 * 60_000
// A write holds 50 documents and 960 KB at most. Claude asks for a pause after a large one.
const MAX_OPS = 25
const MAX_SIZE = 400_000
const PAUSE_MS = 2_000
const IN_LIST = 750
const CAPABILITIES = { db: { rules: [{ path: '', read: 'owner', write: 'owner' }] }, desktop: {}, downloads: true }
const PAGE_VERSION = /id="ver"[^>]*>Version (\d+)</

const obj = (v: unknown): Rec => (v !== null && typeof v === 'object' ? (v as Rec) : {})
const str = (v: unknown): string => (typeof v === 'string' ? v : '')
// An answer comes in a tag, with a notice before and a reminder after it. Each document is one line.
const lines = (texts: string[]): Rec[] => texts.slice(1).join('\n').split('\n').filter(l => l.startsWith('{')).map(l => obj(JSON.parse(l)))
const head = (texts: string[]): Rec => {
  const text = texts[0] ?? ''
  return obj(JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1) || '{}'))
}
const stampOf = (row: Rec): string => `${Number(row.version).toString(36)}-${Date.parse(str(row.updatedAt)).toString(36)}`
const copyOf = (page: string, path: string, stamp: string): string => `copies/${page.slice(0, 8)}_${path.replace('/', '_')}_${stamp}`
const isSpark = (path: string): boolean => path.startsWith('sparks/')

// The saves to take out: all of the last 3 hours stay, one an hour for a day, one a day for 30 days and one a month after
// that. The newest save of every page stays, so that a new, empty page can't push out what an earlier one held.
export function thin(saves: Save[], now: number): string[] {
  const taken = new Set<string>()
  const pages = new Set<string>()
  return [...saves].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).filter(s => {
    const age = now - Date.parse(s.at)
    const isNewest = !pages.has(s.page)
    pages.add(s.page)
    const slot = s.at.slice(0, age <= DAY ? 13 : age <= 30 * DAY ? 10 : 7)
    const isFirst = !taken.has(slot)
    taken.add(slot)
    return !(isNewest || s.isKept || age <= 3 * HOUR || isFirst)
  }).map(s => s.id)
}

export class Saver {
  private nextAt = 0
  private isBusy = false
  constructor(private api: Api) {}

  // What to tell on the page, or nothing when it is not time yet or switched off.
  async run(): Promise<Rec | undefined> {
    if (this.isBusy || (await this.api.now()) < this.nextAt) return undefined
    this.isBusy = true
    try {
      return await this.look()
    } finally {
      this.isBusy = false
    }
  }

  // What changed on the computer since the last backup, for a setting that the page still shows as not set up. The next
  // backup would say so too, up to 15 minutes later. Nothing is saved or made here.
  async computer(): Promise<Rec | undefined> {
    const page = await this.api.page()
    const { data: told } = await this.get(page, 'sync/backup')
    const was = obj(told.disk)
    const isShared = told.error === 'shared'
    if (!told.url || (was.at && !was.error && !isShared)) return undefined
    const [setup, options] = await Promise.all([this.get(page, 'prefs/setup'), this.get(page, 'prefs/options')])
    if (obj(setup.data.off).pc === true || options.data.backup === false) return undefined
    const slug = str((await this.pick())?.slug)
    if (!slug || head(await this.api.call('read_declaration', { slug })).read !== 'owner') return undefined
    const disk = await this.get(slug, 'state/disk')
    const isNew = disk.isThere && (disk.data.at !== was.at || disk.data.error !== was.error)
    return isNew || isShared ? { ...(isNew ? { disk: disk.data } : {}), ...(isShared ? { error: '' } : {}) } : undefined
  }

  private async look(): Promise<Rec | undefined> {
    const now = await this.api.now()
    this.nextAt = now + EVERY_MS
    const page = await this.api.page()
    if ((await this.get(page, 'prefs/options')).data.backup === false) return undefined
    const box = await this.findBox()
    if (typeof box === 'string') return { error: box }
    const { slug, url } = box
    const run = await this.get(slug, 'state/run')
    const last = Date.parse(str(run.data.at)) || 0
    if (now - last < EVERY_MS) {
      this.nextAt = last + EVERY_MS
      return undefined
    }
    // The first thread to write this makes the save. For the others the version is no longer right.
    const at = new Date(now).toISOString()
    const isMine = await this.write(slug, [{ op: 'merge', path: 'state/run', data: { at }, ...run.version }]).then(() => true, () => false)
    if (!isMine) return undefined
    await this.renew(slug).catch(() => undefined)
    const saves = (await this.list(slug, 'saves')).map(r => ({ ...obj(r.data), id: str(r.id) }) as Save).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    const newest = saves.at(-1)
    const before = newest?.page === page ? newest : undefined
    const old = before ? await this.stamps(slug, before) : new Map<string, string>()
    const { rows, kept, missed } = await this.read(page, old, now, !before || before.at.slice(0, 10) !== at.slice(0, 10))
    const stamps = new Map([...kept, ...[...rows].map(([path, row]): [string, string] => [path, stampOf(row)])])
    const changed = [...rows].filter(([path]) => old.get(path) !== stamps.get(path))
    const sparks = [...stamps.keys()].filter(isSpark).length
    let savedAt = before?.at ?? at
    if (!before || changed.length || stamps.size !== old.size) {
      await this.copy(slug, page, changed, stamps)
      const id = `${at.replace(/[-:]|\.\d+/g, '')}_${page.slice(0, 8)}`
      const entries = [...stamps]
      const parts = Math.ceil(entries.length / IN_LIST)
      for (let n = 0; n < parts; n++) await this.write(slug, [{ op: 'set', path: `lists/${id}-${n}`, data: { docs: Object.fromEntries(entries.slice(n * IN_LIST, (n + 1) * IN_LIST)) } }])
      // Last, so that a save that is there is whole.
      const save: Save = { id, at, page, parts, sparks }
      const { id: _, ...data } = save
      await this.write(slug, [{ op: 'set', path: `saves/${id}`, data: { ...data, docs: stamps.size } }])
      savedAt = at
      // Most sparks are gone: the save from before that stays for good.
      const had = Number(before?.sparks) || 0
      if (before && had >= 10 && sparks < had / 2) {
        before.isKept = true
        await this.write(slug, [{ op: 'merge', path: `saves/${before.id}`, data: { isKept: true }, ...(await this.get(slug, `saves/${before.id}`)).version }])
      }
      await this.tidy(slug, [...saves, save], now).catch(() => undefined)
    }
    const disk = await this.get(slug, 'state/disk')
    return { at: savedAt, checkedAt: at, sparks, docs: stamps.size, missed, url, error: '', ...(disk.isThere ? { disk: disk.data } : {}), ...(await this.room(page, slug)) }
  }

  // How much both pages hold, for the page's report of its storage.
  private async room(page: string, box: string): Promise<Rec> {
    const of = async (slug: string): Promise<Rec> => {
      const { bytes, documents } = obj(head(await this.api.call('db_usage', { slug })).usage)
      if (typeof bytes !== 'number') throw new Error('no size')
      return { bytes, docs: documents }
    }
    return Promise.all([of(page), of(box)]).then(([a, b]) => ({ room: { page: a, backup: b } }), () => ({}))
  }

  // The documents to compare, and those of older days that were not read this time.
  private async read(page: string, old: Map<string, string>, now: number, isFull: boolean): Promise<{ rows: Map<string, Rec>; kept: Map<string, string>; missed: number }> {
    const rows = new Map<string, Rec>()
    const kept = new Map<string, string>()
    let missed = 0
    // One that is too large to read keeps its last copy, if it has one.
    const miss = (path: string): void => {
      missed++
      const stamp = old.get(path)
      if (stamp) kept.set(path, stamp)
    }
    for (const collection of isFull ? [...WHOLE, ...DAILY] : WHOLE) {
      for (const row of await this.list(page, collection)) {
        const path = `${collection}/${str(row.id)}`
        if (row.data) rows.set(path, row)
        else miss(path)
      }
    }
    if (isFull) return { rows, kept, missed }
    for (const [path, stamp] of old) if (DAILY.some(c => path.startsWith(`${c}/`))) kept.set(path, stamp)
    // The page names some days by the time of the computer, which can be a day off.
    const days = [-1, 0, 1].map(n => new Date(now + n * DAY).toISOString().slice(0, 10))
    for (const collection of DAILY) {
      for (const day of days) {
        // A day of token use goes on in <day>-2 and so on.
        for (let n = 1, isMore = true; isMore; n++) {
          const path = `${collection}/${day}${n > 1 ? `-${n}` : ''}`
          const found = await this.get(page, path)
          kept.delete(path)
          if (found.isLarge) miss(path)
          else if (found.isThere) rows.set(path, found.row)
          isMore = found.data.more === true
        }
      }
    }
    return { rows, kept, missed }
  }

  private async copy(slug: string, page: string, changed: [string, Rec][], stamps: Map<string, string>): Promise<void> {
    let ops: Rec[] = []
    let size = 0
    const send = async (): Promise<void> => {
      if (!ops.length) return
      // A save that stopped halfway left some of them, and then Claude refuses the whole write.
      await this.write(slug, ops).catch(async () => {
        for (const op of ops) if (!(await this.get(slug, str(op.path))).isThere) await this.write(slug, [op])
      })
      ops = []
      size = 0
      await this.api.wait(PAUSE_MS)
    }
    for (const [path, row] of changed) {
      const length = JSON.stringify(row.data).length
      if (ops.length === MAX_OPS || size + length > MAX_SIZE) await send()
      ops.push({ op: 'set', path: copyOf(page, path, stamps.get(path) ?? ''), data: row.data })
      size += length
    }
    await send()
  }

  private async tidy(slug: string, saves: Save[], now: number): Promise<void> {
    const gone = new Set(thin(saves, now))
    if (!gone.size) return
    const needed = new Set<string>()
    const spare = new Set<string>()
    for (const s of saves) for (const [path, stamp] of await this.stamps(slug, s)) (gone.has(s.id) ? spare : needed).add(copyOf(s.page, path, stamp))
    for (const s of saves) {
      if (!gone.has(s.id)) continue
      // First what names the save, so that it is never there without its documents.
      await this.drop(slug, [`saves/${s.id}`])
      await this.drop(slug, Array.from({ length: s.parts ?? 0 }, (_, n) => `lists/${s.id}-${n}`))
    }
    await this.drop(slug, [...spare].filter(path => !needed.has(path)))
  }

  private async drop(slug: string, paths: string[]): Promise<void> {
    for (const path of paths) {
      const found = await this.get(slug, path)
      if (found.isThere) await this.write(slug, [{ op: 'delete', path, ...found.version }])
    }
  }

  private async stamps(slug: string, save: Save): Promise<Map<string, string>> {
    const out = new Map<string, string>()
    for (let n = 0; n < (save.parts ?? 0); n++) {
      const part = await this.get(slug, `lists/${save.id}-${n}`)
      // Taken as empty, it would let tidy take out copies that this save needs.
      if (!part.isThere || part.isLarge) throw new Error(`the list of ${save.id} could not be read`)
      for (const [path, stamp] of Object.entries(obj(part.data.docs))) out.set(path, str(stamp))
    }
    return out
  }

  // The backup page, made the first time. Says why there is none to use, if so.
  private async findBox(): Promise<string | { slug: string; url: string }> {
    // Looked up each time: two threads can each have made one, and then all go on with the same.
    let box = await this.pick()
    if (!box) {
      await this.api.call('publish_version', { title: TITLE, icon: 'archive', content: await this.api.file() })
      box = await this.pick()
      if (!box) throw new Error('the backup page could not be made')
    }
    const slug = str(box.slug)
    const { version, capabilities, read } = head(await this.api.call('read_declaration', { slug }))
    // It holds everything the owner wrote, so nothing goes to a page that others can open, or that may be one.
    if (read !== 'owner') return 'shared'
    if (!obj(capabilities).db) await this.api.call('declare_capabilities', { slug, base_version: version, capabilities: CAPABILITIES })
    return { slug, url: str(box.url) }
  }

  // One that was deleted is made again: the switch on the page is the way to stop this.
  private async pick(): Promise<Rec | undefined> {
    const found = head(await this.api.call('list_artifacts', { query: TITLE })).artifacts
    if (!Array.isArray(found)) throw new Error('the list of artifacts could not be read')
    return found.map(obj).filter(a => a.rel === 'mine' && a.title === TITLE && a.soft_deleted !== true).sort((a, b) => (str(a.slug) < str(b.slug) ? -1 : 1))[0]
  }

  // The app asks again for access to the files after each new version, so this page has a version of its own.
  private async renew(slug: string): Promise<void> {
    const content = await this.api.file()
    const ships = Number(PAGE_VERSION.exec(content)?.[1]) || 0
    const noted = await this.get(slug, 'state/page')
    if (ships <= (Number(noted.data.version) || 0)) return
    if (noted.isThere && !(await this.api.replace(slug, content))) return
    await this.write(slug, [{ op: 'set', path: 'state/page', data: { version: ships }, ...noted.version }])
  }

  private async get(slug: string, path: string): Promise<{ isThere: boolean; isLarge: boolean; data: Rec; row: Rec; version: Rec }> {
    const texts = await this.api.call('db_get', { slug, path })
    const row = head(texts)
    const isThere = row.exists === true
    // A document too large for one answer comes in parts, which this does not put together.
    const isLarge = Boolean(row.nextCursor)
    const data = isThere && !isLarge ? obj(lines(texts)[0]) : {}
    return { isThere, isLarge, data, row: { ...row, data }, version: isThere ? { ifVersion: row.version } : {} }
  }

  private async list(slug: string, collection: string): Promise<Rec[]> {
    const out: Rec[] = []
    for (let cursor = ''; ; ) {
      const texts = await this.api.call('db_list', { slug, collection, limit: 1000, ...(cursor ? { cursor } : {}) })
      out.push(...lines(texts))
      cursor = str(head(texts).nextCursor)
      if (!cursor) return out
    }
  }

  private write(slug: string, ops: Rec[]): Promise<string[]> {
    return this.api.call('db_write', { slug, ops })
  }
}
