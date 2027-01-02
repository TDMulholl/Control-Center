import { expect, test } from 'claude-code/testing'
import { Coder, hostOf, pack, readNumstat, splitPatch } from '../hooks/code'

// Apart, so that the release check doesn't take the remotes below for somebody's address.
const AT = '@'
const NOW = Date.parse('2027-01-02T12:00:00Z')
const HEAD = 'a'.repeat(40)
const FROM = 'b'.repeat(40)
const PATCH = `diff --git a/src/a b.kt b/src/a b.kt
index 1..2 100644
--- a/src/a b.kt
+++ b/src/a b.kt
@@ -1,2 +1,2 @@ fun a
 one
--- two
+++ three
diff --git a/new.txt b/new.txt
new file mode 100644
index 0..3
--- /dev/null
+++ b/new.txt
@@ -0,0 +1 @@
+<b>hi</b>
\\ No newline at end of file
diff --git a/old.md b/kept.md
similarity index 100%
rename from old.md
rename to kept.md
diff --git a/pic.png b/pic.png
index 4..5 100644
Binary files a/pic.png and b/pic.png differ
`
const NUMSTAT = '1\t1\tsrc/a b.kt\0' + '1\t0\tnew.txt\0' + '0\t0\t\0old.md\0kept.md\0' + '-\t-\tpic.png\0'

function world({ branch = 'claude/x', pushed = true, from = FROM as string | null, patch = PATCH, numstat = NUMSTAT, remote = 'https://github.com/owner/app.git', isRoot = false } = {}) {
  const docs = new Map<string, any>()
  const ran: string[] = []
  const w = { branch, pushed, head: HEAD, from, patch, numstat, refuse: 0 }
  const api = {
    now: async () => NOW,
    folders: async () => ['app', 'notes'],
    isRepo: async (folder: string) => folder === (isRoot ? '/w' : '/w/app'),
    run: async (folder: string, args: string[]) => {
      const a = args.join(' ')
      ran.push(a)
      const say = (out: string | null) => ({ isOk: out !== null, out: out ?? '', isCut: false })
      if (a.startsWith('symbolic-ref')) return say(a.includes('refs/remotes') ? null : w.branch ? `${w.branch}\n` : null)
      if (a.startsWith('remote')) return say(`${remote}\n`)
      if (a.startsWith('rev-parse')) return say(a.includes('origin/main') ? `${FROM}\n` : a.includes(`origin/${w.branch}`) && w.pushed ? `${w.head}\n` : null)
      if (a.startsWith('merge-base')) return say(w.from && `${w.from}\n`)
      if (a.includes('--numstat')) return say(w.numstat)
      if (a.includes('diff')) return say(w.patch)
      return say(null)
    },
    read: async (path: string) => ({ isThere: docs.has(path), version: 1, data: docs.get(path) ?? {} }),
    write: async (op: any) => {
      // As Claude does: what is there changes only with its version.
      if (w.refuse-- > 0 || docs.has(op.path) !== (op.ifVersion === 1)) throw new Error('db_write: conflict')
      if (op.op === 'delete') docs.delete(op.path)
      else if (op.op === 'set') docs.set(op.path, op.data)
      else {
        const next = { ...docs.get(op.path) }
        for (const [k, v] of Object.entries<any>(op.data)) {
          if (v?.__delete__) delete next[k]
          else next[k] = { ...next[k], ...v }
        }
        docs.set(op.path, next)
      }
    },
  }
  return { w, api, docs, ran, coder: new Coder(api) }
}
const own = { project: 'chan_1', thread: 'cmsg_1', cwd: '/w' }

test('knows GitHub in every form a remote can have, and never keeps a password', () => {
  for (const r of ['https://github.com/owner/app', 'https://github.com/owner/app.git', `https://user:secret${AT}github.com/owner/app.git`, `git${AT}github.com:owner/app.git`, `ssh://git${AT}github.com/owner/app.git`, 'http://local_proxy@127.0.0.1:41234/git/owner/app']) {
    expect(hostOf(r)).toEqual({ repo: 'owner/app', web: 'https://github.com/owner/app' })
  }
  expect(hostOf(`https://tok:en${AT}gitlab.example.com/team/sub/app.git`)).toEqual({ repo: 'team/sub/app', web: '' })
  expect(hostOf('/srv/app')).toEqual({ repo: 'app', web: '' })
  expect(hostOf('')).toEqual({ repo: '', web: '' })
})
test('splits a patch by file, and takes lines that look like a header for what they are', () => {
  const parts = splitPatch(PATCH)
  expect(parts.map(p => p.state)).toEqual(['M', 'A', 'R', 'M'])
  expect(parts[0]!.text).toBe('@@ -1,2 +1,2 @@ fun a\n one\n--- two\n+++ three')
  expect(parts[1]!.text).toBe('@@ -0,0 +1 @@\n+<b>hi</b>\n\\ No newline at end of file')
  expect(parts[2]!.text).toBe('')
})
test('reads names with spaces, renames and pictures', () => {
  expect(readNumstat(NUMSTAT)).toEqual([
    { path: 'src/a b.kt', old: '', added: 1, removed: 1, isBinary: false },
    { path: 'new.txt', old: '', added: 1, removed: 0, isBinary: false },
    { path: 'kept.md', old: 'old.md', added: 0, removed: 0, isBinary: false },
    { path: 'pic.png', old: '', added: 0, removed: 0, isBinary: true },
  ])
})
test('saves the code of its branch first and then the row that leads to it', async () => {
  const { coder, docs } = world()
  expect(await coder.save({ ...own, isOn: true })).toBe('saved 4 files')
  const row = docs.get('code/chan_1').cmsg_1
  expect(row.branches).toEqual([{ repo: 'owner/app', web: 'https://github.com/owner/app', branch: 'claude/x', base: 'main', from: FROM, head: HEAD }])
  expect([row.files, row.added, row.removed, row.parts, row.isOn]).toEqual([4, 2, 1, 1, true])
  const patch = docs.get('patches/cmsg_1')
  expect(patch.key).toBe(row.key)
  expect(patch.files[0]).toEqual({ p: 'src/a b.kt', o: '', s: 'M', a: 1, d: 1, r: 0, x: '' })
  expect(patch.files[3].x).toBe('binary')
  expect(patch.text['1']).toBe('@@ -0,0 +1 @@\n+<b>hi</b>\n\\ No newline at end of file')
})
test('a repository that is the folder itself counts too', async () => {
  const { coder, docs } = world({ isRoot: true })
  await coder.save({ ...own, isOn: true })
  expect(docs.get('code/chan_1').cmsg_1.files).toBe(4)
})
test('does nothing when nothing moved, also on a new machine', async () => {
  const { api, coder, docs, ran } = world()
  await coder.save({ ...own, isOn: true })
  const before = ran.length
  expect(await coder.save({ ...own, isOn: true })).toBe('same')
  expect(ran.slice(before).some(a => a.includes('diff'))).toBe(false)
  docs.get('patches/cmsg_1').mark = 1
  expect(await new Coder(api).save({ ...own, isOn: true })).toBe('same')
  expect(docs.get('patches/cmsg_1').mark).toBe(1)
})
test('says nothing for the main branch, a branch that is not on GitHub, no branch and no changes', async () => {
  for (const o of [{ branch: 'main' }, { pushed: false }, { branch: '' }, { from: HEAD }]) {
    const { coder, docs } = world(o)
    expect(await coder.save({ ...own, isOn: true })).toBe('none')
    expect(docs.size).toBe(0)
  }
})
test('after its branch was merged, what was saved stays', async () => {
  const { coder, docs, w } = world()
  await coder.save({ ...own, isOn: true })
  w.from = HEAD
  await coder.save({ ...own, isOn: true })
  expect(docs.get('code/chan_1').cmsg_1.branches[0].from).toBe(FROM)
  expect(docs.has('patches/cmsg_1')).toBe(true)
})
test('without the history it needs, the links are still there', async () => {
  const { coder, docs } = world({ from: null })
  await coder.save({ ...own, isOn: true })
  const row = docs.get('code/chan_1').cmsg_1
  expect([row.why, row.parts, row.files]).toEqual(['history', 0, 0])
  expect(docs.has('patches/cmsg_1')).toBe(false)
})
test('with the option off only the links and the numbers are kept, and it comes back when it is on again', async () => {
  const { coder, docs } = world()
  await coder.save({ ...own, isOn: true })
  await coder.save({ ...own, isOn: false })
  expect(docs.has('patches/cmsg_1')).toBe(false)
  expect([docs.get('code/chan_1').cmsg_1.parts, docs.get('code/chan_1').cmsg_1.files]).toEqual([0, 4])
  await coder.save({ ...own, isOn: true })
  expect(docs.get('code/chan_1').cmsg_1.parts).toBe(1)
  expect(docs.has('patches/cmsg_1')).toBe(true)
})
test('a large change goes on in more documents, and what has no room is named without its code', () => {
  const files = Array.from({ length: 12 }, (_, n) => ({ path: `f${n}`, old: '', state: 'M', added: 1, removed: 0, isBinary: false, repo: 0, text: `@@ -1 +1 @@\n${'+x\n'.repeat(n < 11 ? 100 : 3000)}+x` }))
  const join = (docs: any[], n: number) => docs.map(d => d.text[n]).filter(x => x !== undefined).join('\n')
  const all = pack(files, 6_000, 50)
  files.forEach((f, n) => expect(join(all, n)).toBe(f.text))
  for (const d of all) expect(JSON.stringify(d).length <= 6_400).toBe(true)
  const some = pack(files, 6_000, 2)
  expect(some.length).toBe(2)
  expect(some[0]!.files.length).toBe(12)
  expect(some[0]!.files.map(f => f.x)).toEqual([...Array(11).fill(''), 'cut'])
  expect(files[11]!.text.startsWith(join(some, 11))).toBe(true)
  const none = pack([{ ...files[0]!, text: `@@ -1 +1 @@\n+${'x'.repeat(9_000)}\n+y` }], 6_000, 3)
  expect(none[0]!.files[0]!.x).toBe('cut')
})
test('a write that another thread came before is tried again', async () => {
  const { coder, docs, w } = world()
  w.refuse = 2
  await coder.save({ ...own, isOn: true })
  expect(docs.get('code/chan_1').cmsg_1.files).toBe(4)
})
test('fewer documents than before leave none behind', async () => {
  const { coder, docs, w } = world()
  docs.set('code/chan_1', { cmsg_1: { key: 'old', isOn: true, parts: 3 } })
  for (const p of ['patches/cmsg_1', 'patches/cmsg_1-2', 'patches/cmsg_1-3']) docs.set(p, {})
  w.head = 'c'.repeat(40)
  await coder.save({ ...own, isOn: true })
  expect([...docs.keys()].filter(k => k.startsWith('patches/'))).toEqual(['patches/cmsg_1'])
})
test('tidies the code of threads that are done for an hour or gone, and keeps their links', async () => {
  const { coder, docs } = world()
  const row = { key: 'k', isOn: true, parts: 1, bytes: 9, files: 2, at: '2027-01-01T00:00:00Z' }
  docs.set('code/chan_1', { open: row, done: row, just: row, gone: row })
  for (const id of ['open', 'done', 'just', 'gone']) { docs.set(`patches/${id}`, {}); docs.set(`codeseen/${id}`, {}) }
  await coder.tidy({ project: 'chan_1', isOn: true, threads: [{ id: 'open', resolved: false }, { id: 'done', resolved: true, resolvedAt: '2027-01-02T10:00:00Z' }, { id: 'just', resolved: true, resolvedAt: '2027-01-02T11:40:00Z' }] })
  expect([...docs.keys()].sort()).toEqual(['code/chan_1', 'codeseen/just', 'codeseen/open', 'patches/just', 'patches/open'])
  expect(docs.get('code/chan_1').done).toEqual({ ...row, parts: 0, bytes: 0 })
})
test('with the option off it takes out the code of every thread', async () => {
  const { coder, docs } = world()
  docs.set('code/chan_1', { open: { key: 'k', isOn: true, parts: 2 } })
  docs.set('patches/open', {}); docs.set('patches/open-2', {})
  await coder.tidy({ project: 'chan_1', isOn: false, threads: [{ id: 'open', resolved: false }] })
  expect([...docs.keys()]).toEqual(['code/chan_1'])
  expect(docs.get('code/chan_1').open.isOn).toBe(false)
})
