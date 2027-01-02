// The code changes of a thread, for the page to show: what its branch on GitHub has that the main branch doesn't. Read with
// git in the thread's own container, so it uses no tokens.
//   code/<project id> = {thread id: {at, key, isOn, branches: [{repo, web, branch, base, from, head}], files, added, removed, parts, bytes, why}}
//   patches/<thread id>, and on in <thread id>-2 and so on = {project, key, files: [{p: path, o: old path, s: state, a: added, d: removed, r: number of its branch, x}], text: {number of the file: its patch}}. A large
//   patch goes on in the next document, from the next line on
// "x" says why a file's code isn't there or isn't whole: "binary", "left" (no room) or "cut". "key" is the same in both, so
// that the page can tell half a save. The row stays when the code is deleted, because its links go on working.
type Rec = Record<string, unknown>
export type Api = {
  now: () => Promise<number>
  // The names in a folder, and whether a folder is a repository.
  folders: (folder: string) => Promise<string[]>
  isRepo: (folder: string) => Promise<boolean>
  run: (folder: string, args: string[]) => Promise<{ isOk: boolean; out: string; isCut: boolean }>
  read: (path: string) => Promise<{ isThere: boolean; version: unknown; data: Rec }>
  write: (op: Rec) => Promise<unknown>
}
type Branch = { repo: string; web: string; branch: string; base: string; from: string; head: string }
type Changed = { path: string; old: string; added: number; removed: number; isBinary: boolean }
type File = Changed & { state: string; repo: number; text: string }
type Shown = { p: string; o: string; s: string; a: number; d: number; r: number; x: string }
type Part = { files: Shown[]; text: Record<string, string> }

// A document holds 256 KB. Five of them are more than anyone reads on a page, and GitHub has the rest.
const ROOM = 180_000
const MAX_PARTS = 5
const MAX_FILES = 400
const MAX_REPOS = 4
// A resolved thread keeps its code this long, in case it was resolved by mistake.
const DONE_FOR_MS = 60 * 60_000
const MAX_ROWS = 600
const PER_TIDY = 10

const obj = (v: unknown): Rec => (v !== null && typeof v === 'object' ? (v as Rec) : {})
const str = (v: unknown): string => (typeof v === 'string' ? v : '')
// In bytes as it is saved, with 3 for each character that isn't plain English.
const sizeOf = (value: unknown): number => {
  const text = JSON.stringify(value)
  return text.length * 3 - text.replace(/[^\x00-\x7f]+/g, '').length * 2
}

// Where a remote leads. Only what names the repository is taken, because a remote can hold a password.
export function hostOf(remote: string): { repo: string; web: string } {
  const at = /^(?:https?:\/\/(?:[^@/]*@)?127\.0\.0\.1:\d+\/git\/|(?:https?|ssh|git):\/\/(?:[^@/]*@)?github\.com(?::\d+)?\/|(?:[^@/\s]*@)?github\.com:)([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(remote)?.[1]
  if (at) return { repo: at, web: `https://github.com/${at}` }
  const path = remote.replace(/^\w+:\/\/[^/]*\/|^[^/\s]*:/, '').replace(/\.git\/?$/, '')
  return { repo: remote.startsWith('/') || remote.startsWith('.') ? path.split('/').pop() ?? '' : path, web: '' }
}

// A line of code begins with a space, "+", "-" or "\", so one that begins with "diff --git" is always the next file.
export function splitPatch(text: string): { state: string; text: string }[] {
  return text.split(/^(?=diff --git )/m).filter(x => x.startsWith('diff --git ')).map(part => {
    const start = part.search(/^@@ /m)
    const head = start < 0 ? part : part.slice(0, start)
    const state = /^new file mode/m.test(head) ? 'A' : /^deleted file mode/m.test(head) ? 'D' : /^rename from/m.test(head) ? 'R' : 'M'
    return { state, text: start < 0 ? '' : part.slice(start).replace(/\n$/, '') }
  })
}

// "added TAB removed TAB path NUL", and for a renamed file "added TAB removed TAB NUL old path NUL path NUL".
export function readNumstat(text: string): Changed[] {
  const out: Changed[] = []
  const bits = text.split('\0')
  for (let n = 0; n < bits.length; n++) {
    const m = /^(\d+|-)\t(\d+|-)\t([\s\S]*)$/.exec(bits[n] ?? '')
    if (!m) continue
    const isMoved = !m[3]
    out.push({ path: isMoved ? bits[n + 2] ?? '' : m[3]!, old: isMoved ? bits[n + 1] ?? '' : '', added: Number(m[1]) || 0, removed: Number(m[2]) || 0, isBinary: m[1] === '-' })
    if (isMoved) n += 2
  }
  return out
}

// Small files go first, so that one huge file doesn't keep the others out.
export function pack(files: File[], room = ROOM, most = MAX_PARTS): Part[] {
  const shown: Shown[] = files.slice(0, MAX_FILES).map(f => ({ p: f.path, o: f.old, s: f.state, a: f.added, d: f.removed, r: f.repo, x: f.isBinary ? 'binary' : '' }))
  const parts: Part[] = [{ files: shown, text: {} }]
  let used = Math.min(sizeOf(shown), room / 2)
  const list = files.slice(0, MAX_FILES).map((f, n) => ({ n, lines: f.text ? f.text.split('\n') : [], size: f.text.length })).sort((a, b) => a.size - b.size)
  for (const { n, lines } of list) {
    let at = 0
    while (at < lines.length) {
      const start = at
      for (used += 10; at < lines.length; at++) {
        const size = sizeOf(lines[at])
        if (used + size > room) break
        used += size
      }
      if (at > start) parts.at(-1)!.text[n] = lines.slice(start, at).join('\n')
      if (at === lines.length) break
      // A line that is larger than a whole document ends its file here.
      if (parts.length === most || sizeOf(lines[at]) + 10 > room) { shown[n]!.x = at ? 'cut' : 'left'; break }
      parts.push({ files: [], text: {} })
      used = 0
    }
  }
  return parts
}

const pathOf = (thread: string, n: number): string => `patches/${thread}${n ? `-${n + 1}` : ''}`

export class Coder {
  private last = ''
  constructor(private api: Api) {}

  // The branch each repository is on, against the main branch. Only what is on GitHub counts, so the page and its links say the same.
  private async look(cwd: string): Promise<{ folder: string; of: Branch }[]> {
    const inside = (await this.api.folders(cwd).catch(() => [])).filter(name => !name.startsWith('.')).slice(0, 40).map(name => `${cwd.replace(/\/$/, '')}/${name}`)
    const out: { folder: string; of: Branch }[] = []
    for (const folder of [cwd, ...inside]) {
      if (out.length >= MAX_REPOS || !(await this.api.isRepo(folder))) continue
      const ask = async (...args: string[]): Promise<string> => this.api.run(folder, args).then(r => (r.isOk ? r.out.trim() : ''))
      const branch = await ask('symbolic-ref', '--short', '-q', 'HEAD')
      if (!branch) continue
      let base = (await ask('symbolic-ref', '--short', '-q', 'refs/remotes/origin/HEAD')).replace(/^origin\//, '')
      for (const name of ['main', 'master']) if (!base && (await ask('rev-parse', '--verify', '-q', `refs/remotes/origin/${name}`))) base = name
      const head = base && branch !== base ? await ask('rev-parse', '--verify', '-q', `refs/remotes/origin/${branch}`) : ''
      if (!head) continue
      const from = await ask('merge-base', `refs/remotes/origin/${base}`, head)
      if (from !== head) out.push({ folder, of: { ...hostOf(await ask('remote', 'get-url', 'origin')), branch, base, from, head } })
    }
    return out
  }

  async save({ project, thread, cwd, isOn }: { project: string; thread: string; cwd: string; isOn: boolean }): Promise<string> {
    const found = await this.look(cwd)
    if (!found.length) return 'none'
    const key = found.map(({ of }) => `${of.from.slice(0, 12)}-${of.head.slice(0, 12)}`).join(' ')
    if (this.last === `${key} ${isOn}`) return 'same'
    const before = obj((await this.api.read(`code/${project}`)).data[thread])
    if (before.key !== key || before.isOn !== isOn) {
      const files: File[] = []
      for (const [repo, { folder, of }] of found.entries()) {
        if (!of.from) continue
        // Nothing that a repository's own settings name is run, and they can't change the form of what comes out.
        const diff = ['-c', 'core.quotepath=off', '-c', 'diff.noprefix=false', '-c', 'diff.mnemonicPrefix=false', 'diff', '--no-color', '--no-ext-diff', '--no-textconv', '-M', '--ignore-submodules=none']
        const [list, patch] = [await this.api.run(folder, [...diff, '--numstat', '-z', of.from, of.head]), await this.api.run(folder, [...diff, of.from, of.head])]
        if (!list.isOk || !patch.isOk) throw new Error('git diff failed')
        const parts = splitPatch(patch.out)
        // Past what one answer holds, the last file there may be cut anywhere.
        if (patch.isCut) parts.pop()
        readNumstat(list.out).forEach((f, n) => files.push({ ...f, state: parts[n]?.state ?? 'M', text: parts[n]?.text ?? '', repo }))
      }
      const docs = isOn && files.length ? pack(files) : []
      // A file without lines, such as one that was only renamed, has nothing to leave out.
      for (const [n, f] of (docs[0]?.files ?? []).entries()) if (!f.x && f.a + f.d && !files[n]!.text) f.x = 'left'
      for (const [n, doc] of docs.entries()) await this.put('set', pathOf(thread, n), { project, key, ...doc })
      const sum = (k: 'added' | 'removed'): number => files.reduce((n, f) => n + f[k], 0)
      const row = { at: new Date(await this.api.now()).toISOString(), key, isOn, branches: found.map(f => f.of), files: files.length, added: sum('added'), removed: sum('removed'), parts: docs.length, bytes: docs.reduce((n, d) => n + sizeOf(d), 0), why: found.every(f => !f.of.from) ? 'history' : '' }
      await this.put('merge', `code/${project}`, { [thread]: row })
      for (let n = docs.length; n < (Number(before.parts) || 0); n++) await this.drop(pathOf(thread, n))
      this.last = `${key} ${isOn}`
      return `saved ${files.length} files`
    }
    this.last = `${key} ${isOn}`
    return 'same'
  }

  // Deletes the code of threads that are done, or all of it when its owner keeps code off the page. Any thread of the project does it.
  async tidy({ project, threads, isOn }: { project: string; threads: Rec[]; isOn: boolean }): Promise<void> {
    const rows = Object.entries((await this.api.read(`code/${project}`)).data).map(([id, row]) => [id, obj(row)] as const)
    const now = await this.api.now()
    const by = new Map(threads.map(t => [str(t.id), t]))
    const isDone = (id: string): boolean => {
      const t = by.get(id)
      return !t || (t.resolved === true && !(now - Date.parse(str(t.resolvedAt)) < DONE_FOR_MS))
    }
    for (const [id, row] of rows.filter(([id, row]) => Number(row.parts) > 0 && (!isOn || isDone(id))).slice(0, PER_TIDY)) {
      for (let n = 0; n < Number(row.parts); n++) await this.drop(pathOf(id, n))
      if (isDone(id)) await this.drop(`codeseen/${id}`)
      await this.put('merge', `code/${project}`, { [id]: { parts: 0, bytes: 0, ...(isOn ? {} : { isOn }) } })
    }
    const old = rows.length > MAX_ROWS ? rows.filter(([id, row]) => isDone(id) && !Number(row.parts)).sort((a, b) => (str(a[1].at) < str(b[1].at) ? -1 : 1)).slice(0, rows.length - MAX_ROWS) : []
    if (old.length) await this.put('merge', `code/${project}`, Object.fromEntries(old.map(([id]) => [id, { __delete__: true }])))
  }

  // Claude takes a change to a document that is there only with its version. Another thread may write at the same moment, so it is tried again.
  private async put(op: string, path: string, data: Rec): Promise<void> {
    for (let attempt = 0; ; attempt++) {
      const { isThere, version } = await this.api.read(path)
      try {
        await this.api.write({ op, path, data, ...(isThere ? { ifVersion: version } : {}) })
        return
      } catch (error) {
        if (attempt >= 2) throw error
      }
    }
  }

  private async drop(path: string): Promise<void> {
    const { isThere, version } = await this.api.read(path)
    if (isThere) await this.api.write({ op: 'delete', path, ifVersion: version })
  }
}
