import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { bump, check, list, PLACES } from './release.mjs'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const SCRIPT = join(ROOT, 'scripts/release.mjs')
const MANIFEST = 'plugin/.claude-plugin/plugin.json'
const MARKET = '.claude-plugin/marketplace.json'
const FILES = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean)
const temp = mkdtempSync(join(tmpdir(), 'release-'))
after(() => rmSync(temp, { recursive: true }))

let copies = 0
function copy() {
  const root = join(temp, String(copies++))
  for (const file of FILES) cpSync(join(ROOT, file), join(root, file))
  return root
}
const read = (root, file) => readFileSync(join(root, file), 'utf8')
function edit(root, file, from, to) {
  const old = read(root, file)
  const text = old.replace(from, to)
  assert.notEqual(text, old, `the test changed nothing in ${file}`)
  writeFileSync(join(root, file), text)
}
const manifest = JSON.parse(read(ROOT, MANIFEST))
/** The one problem found names the file and says what is wrong. */
function finds(root, file, words) {
  const problems = check(root)
  assert.ok(problems.some(p => p.startsWith(file) && words.test(p)), `${file} ${words} not in ${JSON.stringify(problems)}`)
}

test('this repository passes', () => {
  assert.deepEqual(check(ROOT), [])
  assert.deepEqual(check(copy()), [])
})

for (const { file, pattern, kind } of PLACES) {
  test(`finds a different ${kind} version in ${file} at ${pattern.source}`, () => {
    const root = copy()
    edit(root, file, new RegExp(pattern.source, 'm'), (_, before) => `${before}9.9.9`)
    // plugin.json and the page's footer are what the others are compared with, so it is the others that differ.
    const compared = file === MANIFEST ? 'plugin/hooks/register.ts' : kind === 'page' && file.endsWith('.html') ? 'README.md' : file
    finds(root, compared, /9\.9\.9/)
  })
  test(`finds a missing ${kind} version in ${file} at ${pattern.source}`, () => {
    const root = copy()
    edit(root, file, new RegExp(pattern.source, 'gm'), '$1x')
    finds(root, file, /found 0/)
  })
}

test('finds a changelog without an entry for the version', () => {
  const root = copy()
  edit(root, 'CHANGELOG.md', /^## .+$/m, '## 1.0')
  finds(root, 'CHANGELOG.md', /newest section is 1\.0/)
})
test('finds a changelog entry that says nothing', () => {
  const root = copy()
  edit(root, 'CHANGELOG.md', /^(## .+\n)[^]*?(?=^## )/m, `$1\nPlugin ${manifest.version} ships this page.\n\n`)
  finds(root, 'CHANGELOG.md', /what changed/)
})
test('finds a changelog entry without the plugin version', () => {
  const root = copy()
  edit(root, 'CHANGELOG.md', `Plugin ${manifest.version}`, 'The plugin')
  finds(root, 'CHANGELOG.md', /plugin version/)
})

/** Puts the same description in both files. */
function describe(root, description) {
  for (const file of [MANIFEST, MARKET]) edit(root, file, JSON.stringify(manifest.description), () => JSON.stringify(description))
}
test('finds descriptions that differ', () => {
  const root = copy()
  edit(root, MARKET, JSON.stringify(manifest.description), JSON.stringify(`${manifest.description} More.`))
  finds(root, MARKET, /description differs/)
})
test('finds a description over 500 characters, and allows 500', () => {
  const long = copy()
  describe(long, manifest.description.padEnd(501, '.'))
  finds(long, MANIFEST, /501 characters/)
  const fits = copy()
  describe(fits, manifest.description.padEnd(500, '.'))
  assert.deepEqual(check(fits), [])
})
test('finds a description about an older version', () => {
  const root = copy()
  describe(root, manifest.description.replace(/New in [\d.]+/, 'New in 0.1'))
  finds(root, MANIFEST, /New in/)
})

for (const file of [MANIFEST, MARKET]) {
  test(`finds changed names in ${file}`, () => {
    const root = copy()
    edit(root, file, '"control-center-sync"', '"control-centre-sync"')
    finds(root, file, /name must stay/)
    const shown = copy()
    edit(shown, file, '"displayName": "Control Center Dashboard"', '"displayName": "Other"')
    finds(shown, file, /displayName must stay/)
  })
}
test('finds an icon, which claude.ai rejects', () => {
  const root = copy()
  edit(root, MANIFEST, '{', '{ "icon": "a.png",')
  finds(root, MANIFEST, /icon/)
})

// Joined from pieces, so this file passes the check itself.
const id = 'Ab1'.repeat(8)
for (const [what, sample] of Object.entries({
  'project id': ['chan', id].join('_'),
  'thread id': ['cmsg', id].join('_'),
  'session id': ['session', id].join('_'),
  'user id': ['user', id].join('_'),
  UUID: ['12345678', '1234', '4abc', '8abc', '1234567890ab'].join('-'),
  'artifact link': ['https://claude.ai', 'artifact', id].join('/'),
  'email address': ['someone', 'mail.net'].join('@'),
  'Windows folder': ['C:', 'Users', 'Someone'].join('\\'),
  'Mac folder': ['', 'Users', 'someone'].join('/'),
  'Linux folder': ['', 'home', 'someone'].join('/'),
  'lower-case Windows folder': ['c:', 'users', 'someone'].join('\\'),
  'Git Bash folder': ['', 'c', 'Users', 'someone'].join('/'),
  'WSL folder': ['', 'mnt', 'c', 'Users', 'someone'].join('/'),
  'id inside a name': ['thread', 'cmsg', id].join('_'),
})) {
  test(`finds a private ${what}, without repeating it`, () => {
    const root = copy()
    writeFileSync(join(root, 'notes.md'), `first line\nsee ${sample} here\n`)
    finds(root, 'notes.md:2', /private/)
    assert.ok(!check(root).join().includes(sample))
  })
}
test('reads UTF-16 files, which Windows PowerShell writes', () => {
  const root = copy()
  writeFileSync(join(root, 'log.txt'), `\uFEFFfirst\n${['a', 'mail.net'].join('@')}`, 'utf16le')
  finds(root, 'log.txt:2', /private/)
})
test('finds a private detail in a file name', () => {
  const root = copy()
  writeFileSync(join(root, `${['cmsg', id].join('_')}.md`), 'fine')
  assert.match(check(root).join(), /a file name looks like a private Claude id/)
})
test('finds a link to a private folder', () => {
  const root = copy()
  symlinkSync(['', 'home', 'someone', 'x'].join('/'), join(root, 'link'))
  finds(root, 'link', /private folder path/)
})
test('accepts Windows line endings', () => {
  const root = copy()
  for (const file of FILES.filter(f => /\.(md|json|ts|html)$/.test(f))) writeFileSync(join(root, file), read(root, file).replaceAll('\n', '\r\n'))
  assert.deepEqual(check(root), [])
})
const LIST = 'limitations.json'
const UPKEEP = 'UPKEEP.md'
/** Changes the list of limitations, and its copies too unless told not to. */
function change(root, make, copies = true) {
  const data = JSON.parse(read(root, LIST))
  make(data)
  writeFileSync(join(root, LIST), JSON.stringify(data))
  if (copies) list(root)
}
test('finds limitations that were not looked at for this version', () => {
  const root = copy()
  change(root, d => { d.checked = '1.0' })
  finds(root, LIST, /checked for 1\.0, expected .*Look through the list/)
})
for (const [what, make, words] of [
  ['a limitation without a title', d => { delete d.items[0].title }, /: no title$/],
  ['a limitation with an empty text', d => { d.items[0].what = ' ' }, /: no what$/],
  ['an unknown severity', d => { d.items[0].severity = 'huge' }, /: unknown severity huge$/],
  ['an unknown cause', d => { d.items[0].cause = 'moon' }, /: unknown cause moon$/],
  ['an unknown group', d => { d.items[0].group = 'odd' }, /: unknown group odd$/],
  ['a date that is none', d => { d.items[0].found = 'today' }, /: found should be a date/],
  ['an id used twice', d => { d.items[1].id = d.items[0].id }, /: the id is used twice$/],
  ['one that is both open and fixed', d => { d.fixed.push({ id: d.items[0].id, title: 'x', version: '1.0' }) }, /: is both open and fixed$/],
]) {
  test(`finds ${what} in the limitations`, () => {
    const root = copy()
    change(root, make, false)
    finds(root, LIST, words)
  })
}
for (const file of ['plugin/page/index.html', 'LIMITATIONS.md']) {
  test(`finds limitations in ${file} that differ from the list, and list brings them over`, () => {
    const root = copy()
    change(root, d => { d.items[0].title = 'Said </script> $& & <b>' }, false)
    finds(root, file, /differ from limitations\.json\. Run: node scripts\/release\.mjs list/)
    list(root)
    assert.deepEqual(check(root), [])
    assert.doesNotMatch(read(root, 'plugin/page/index.html'), /Said <\/script>/)
  })
}
const GUIDE = 'guide.json'
/** Changes the guide, and its copy in the page too unless told not to. */
function teach(root, make, copies = true) {
  const data = JSON.parse(read(root, GUIDE))
  make(data)
  writeFileSync(join(root, GUIDE), JSON.stringify(data))
  if (copies) list(root)
}
/** Changes the page outside the texts it holds, as a change of its code would. */
function rebuild(root, from, to) {
  const page = 'plugin/page/index.html'
  const old = read(root, page)
  const text = old.split(/(<script type="application\/json"[^]*?<\/script>)/).map((part, i) => (i % 2 ? part : part.replaceAll(from, to))).join('')
  assert.notEqual(text, old, 'the test changed nothing in the page')
  writeFileSync(join(root, page), text)
}
for (const [what, from, to, words] of [
  ['a button that has another name', 'Build a batch', 'Make a batch', /batch: nothing on the page is called "Build a batch"/],
  ['a control that is gone', 'id="jot"', 'id="jotter"', /save: "Show me" points at #jot, which is gone/],
  ['a new report without a topic', '<main id="library-view"', '<main data-report="Streaks" data-at="streaks" hidden></main><main id="library-view"', /no topic names the report "Streaks"/],
  ['a new status without a topic', 'const S=[[', 'const S=[["paused","Paused by you","wait","Paused"],[', /no topic names the status "Paused by you"/],
  ['a new section of the options without a topic', 'const SECTIONS=[[', 'const SECTIONS=[["fireworks","Fireworks",look],[', /no topic names the section of the options "Fireworks"/],
  ['a page whose statuses can no longer be read', 'const S=[[', 'const STATUSES=[[', /can't find the statuses in the page/],
]) {
  test(`finds ${what} in the guide`, () => {
    const root = copy()
    rebuild(root, from, to)
    finds(root, GUIDE, words)
  })
}
test('finds a guide that was not compared with this version', () => {
  const root = copy()
  teach(root, d => { d.checked = '1.0' })
  finds(root, GUIDE, /checked for 1\.0, expected .*Compare it with what is new in CHANGELOG\.md/)
})
for (const [what, make, words] of [
  ['a topic without steps', d => { d.topics[0].do = [] }, /: needs 1 to 3 steps$/],
  ['a topic with four steps', d => { d.topics[0].do = ['a', 'b', 'c', 'd'] }, /: needs 1 to 3 steps$/],
  ['a topic without a title', d => { delete d.topics[0].title }, /: no title$/],
  ['a topic without the version it came with', d => { d.topics[0].since = 'now' }, /: since should be a version/],
  ['an unknown chapter', d => { d.topics[0].in = 'moon' }, /: unknown chapter moon$/],
  ['an id used twice', d => { d.topics[1].id = d.topics[0].id }, /: the id is used twice$/],
  ['a button name that is not closed', d => { d.topics[0].tip = 'Press **Start' }, /: a name needs \*\* before and after it$/],
  ['a topic that leads nowhere', d => { delete d.topics[0].go }, /: "Show me" needs a page and a control$/],
]) {
  test(`finds ${what}`, () => {
    const root = copy()
    teach(root, make, false)
    finds(root, GUIDE, words)
  })
}
test('finds a guide in the page that differs, and list brings it over', () => {
  const root = copy()
  teach(root, d => { d.topics[0].title = 'Said </script> $& $& <b>' }, false)
  finds(root, 'plugin/page/index.html', /the guide differs from guide\.json\. Run: node scripts\/release\.mjs list/)
  list(root)
  assert.deepEqual(check(root), [])
  assert.doesNotMatch(read(root, 'plugin/page/index.html'), /Said <\/script>/)
})
test('finds a missing guide', () => {
  const root = copy()
  rmSync(join(root, GUIDE))
  finds(root, GUIDE, /is missing/)
})

test('the list command updates the copies', () => {
  const root = copy()
  change(root, d => { d.items.pop() }, false)
  execFileSync(process.execPath, [join(root, 'scripts/release.mjs'), 'list'], { encoding: 'utf8' })
  assert.deepEqual(check(root), [])
})

test('skips binary files', () => {
  const root = copy()
  writeFileSync(join(root, 'x.bin'), `\0${['a', 'mail.net'].join('@')}`)
  assert.deepEqual(check(root), [])
})

test('the check command exits 1 on a problem and 0 without', () => {
  const root = copy()
  const run = () => spawnSync(process.execPath, [join(root, 'scripts/release.mjs'), 'check'], { encoding: 'utf8' })
  cpSync(SCRIPT, join(root, 'scripts/release.mjs'))
  assert.equal(run().status, 0)
  edit(root, 'plugin/README.md', /^Version [\d.]+/m, 'Version 0.0.1')
  const failed = run()
  assert.equal(failed.status, 1)
  assert.match(failed.stderr, /plugin\/README\.md/)
})

const [major, minor] = manifest.version.split('.').map(Number)
/** Says that both summaries in the README were looked through for a version. */
function looked(root, version) {
  const text = read(root, 'README.md')
  const parts = text.match(/^_Checked for version .+\._$/gm)
  assert.equal(parts?.length, 2)
  writeFileSync(join(root, 'README.md'), text.replaceAll(parts[0], `_Checked for version ${version}._`))
}
for (const title of ['In short', 'What it does to your token use']) {
  const section = new RegExp(`(## ${title}\\n[^]*?)_Checked for version .+\\._`)
  test(`finds "${title}" in the README that was not looked at for this version`, () => {
    const root = copy()
    edit(root, 'README.md', section, '$1_Checked for version 1.0._')
    finds(root, 'README.md', new RegExp(`"${title}" was checked for 1\\.0, expected .*CHANGELOG\\.md`))
    assert.equal(check(root).length, 1)
  })
  test(`finds "${title}" in the README without the version it was checked for`, () => {
    const root = copy()
    edit(root, 'README.md', section, '$1')
    finds(root, 'README.md', new RegExp(`"${title}" should end with`))
  })
  test(`finds a README without "${title}"`, () => {
    const root = copy()
    edit(root, 'README.md', `## ${title}\n`, '## Something else\n')
    finds(root, 'README.md', new RegExp(`has no "## ${title}" section`))
  })
}

const NEXT = { page: '98.1', plugin: `${major}.${minor + 1}.0` }
const snapshot = root => FILES.map(file => readFileSync(join(root, file), 'latin1'))

test('bump updates every place and passes the check', () => {
  const root = copy()
  kept(root, NEXT.page)
  bump(root, NEXT.page, NEXT.plugin, 'each robot costs $& less.')
  finds(root, LIST, new RegExp(`expected ${NEXT.page}\\.`))
  finds(root, 'README.md', new RegExp(`"In short" was checked for .*, expected ${NEXT.page}\\.`))
  change(root, d => { d.checked = NEXT.page })
  teach(root, d => { d.checked = NEXT.page })
  looked(root, NEXT.page)
  assert.deepEqual(check(root), [])
  for (const { file, pattern, kind, count } of PLACES) {
    const found = [...read(root, file).matchAll(new RegExp(pattern.source, 'gm'))].map(m => m[2])
    assert.deepEqual(found, Array(count).fill(NEXT[kind]), file)
  }
  for (const text of [JSON.parse(read(root, MANIFEST)).description, JSON.parse(read(root, MARKET)).plugins[0].description])
    assert.ok(text.endsWith(` New in ${major}.${minor + 1}: each robot costs $& less.`), text)
  assert.ok(read(root, 'CHANGELOG.md').includes(`\n\n## 98.1\n\n- Each robot costs $& less.\n\nPlugin ${NEXT.plugin} ships this page.\n\n## `))
})
for (const file of ['README.md', 'plugin/README.md']) {
  for (const [what, from, to] of [
    ['the install section', '## Install\n', '## Something else\n'],
    ['the repository to enter', /enter `[^`]+`/, 'enter `Someone/Else`'],
    ['the plugin to add', /select \*\*[^*]+\*\*, then/, 'select **Another Name**, then'],
    ['the install command', /^claude plugin install \S+/m, 'claude plugin install another-name'],
    ['how to update', '**Check for updates**', 'nothing'],
    ['how to remove', '**Remove**', 'nothing'],
  ]) {
    test(`finds install steps in ${file} that are wrong about ${what}`, () => {
      const root = copy()
      edit(root, file, from, to)
      finds(root, file, /install/i)
    })
  }
}
/** Says that the upkeep was gone through for a version. */
function kept(root, version) { edit(root, UPKEEP, /^_Checked for version .+\._$/m, `_Checked for version ${version}._`) }
test('finds upkeep that was not gone through for this version', () => {
  const root = copy()
  kept(root, '1.0')
  finds(root, UPKEEP, /checked for 1\.0, expected .*Go through/)
  assert.equal(check(root).length, 1)
})
test('finds upkeep without the version it was checked for', () => {
  const root = copy()
  edit(root, UPKEEP, /^_Checked for version .+\._$/m, '')
  finds(root, UPKEEP, /should say "_Checked for version/)
})
test('finds a missing upkeep file', () => {
  const root = copy()
  rmSync(join(root, UPKEEP))
  finds(root, UPKEEP, /is missing/)
})
test('finds an upkeep file without jobs', () => {
  const root = copy()
  edit(root, UPKEEP, /^\| \*\*.*\n/gm, '')
  finds(root, UPKEEP, /lists no jobs/)
})
test('finds a README without the upkeep summary', () => {
  const root = copy()
  edit(root, 'README.md', '## Upkeep\n', '## Something else\n')
  finds(root, 'README.md', /has no "## Upkeep" section/)
})
/** The first group of jobs: its title, its rows, how many there are and the tokens they take. */
function firstGroup(root) {
  const [, title, jobs] = /^## (.+)\n[^]*?((?:^\| \*\*.*\n)+)/m.exec(read(root, UPKEEP))
  const rows = jobs.trim().split('\n')
  return { title, jobs, count: rows.length, tokens: rows.reduce((sum, row) => sum + Number(/\| ([\d,]+)[^|]*\|$/.exec(row)[1].replaceAll(',', '')), 0) }
}
test('finds upkeep totals and a README summary that miss a new job', () => {
  const root = copy()
  const { title, jobs, count, tokens } = firstGroup(root)
  edit(root, UPKEEP, jobs, () => `${jobs}| **Another job** | x | x | 1,000 |\n`)
  const total = (tokens + 1000).toLocaleString('en-US')
  finds(root, UPKEEP, new RegExp(`the token summary should say "\\| ${title} \\| ${total} \\|"`))
  finds(root, 'README.md', new RegExp(`the upkeep summary should say "\\*\\*${title}\\*\\* \\(${count + 1} jobs, about ${total} tokens\\)"`))
  assert.equal(check(root).length, 2)
})
test('finds an upkeep job without its token use', () => {
  const root = copy()
  const { jobs } = firstGroup(root)
  edit(root, UPKEEP, jobs, () => `${jobs}| **Another job** | x | x | some |\n`)
  finds(root, UPKEEP, /Another job: has no number of tokens/)
})
test('finds install steps left behind when the repository moves', () => {
  const root = copy()
  edit(root, MANIFEST, /("repository": "https:\/\/github.com\/)[^"]+/, '$1Someone/Moved')
  finds(root, 'README.md', /Someone\/Moved/)
  finds(root, 'plugin/README.md', /Someone\/Moved/)
})
test('bump leaves history alone', () => {
  const root = copy()
  const old = read(root, 'CHANGELOG.md')
  const mentions = text => text.match(/\(0\.\d+\.\d+\)/g)
  const before = mentions(read(root, 'plugin/page/index.html'))
  bump(root, NEXT.page, NEXT.plugin, 'a test')
  assert.ok(read(root, 'CHANGELOG.md').endsWith(old.slice(old.indexOf('\n## '))))
  assert.ok(before.length)
  assert.deepEqual(mentions(read(root, 'plugin/page/index.html')), before)
})
test('a patch without news keeps the description and leaves the changelog line to write', () => {
  const root = copy()
  kept(root, '98.1.2')
  const patch = `${major}.${minor}.${Number(manifest.version.split('.')[2]) + 1}`
  bump(root, '98.1.2', patch)
  assert.equal(JSON.parse(read(root, MANIFEST)).description, manifest.description)
  change(root, d => { d.checked = '98.1.2' })
  teach(root, d => { d.checked = '98.1.2' })
  looked(root, '98.1.2')
  assert.deepEqual(check(root), ['CHANGELOG.md: the newest section has no "- " line saying what changed'])
})
for (const [why, words, ...args] of [
  ['a new minor version without news', /what is new/, NEXT.page, NEXT.plugin],
  ['a plugin version that is not newer', /not newer/, NEXT.page, manifest.version, 'a test'],
  ['a page version that is not newer', /not newer/, '1.0', NEXT.plugin, 'a test'],
  ['a malformed plugin version', /three numbers/, NEXT.page, '99.0', 'a test'],
  ['a malformed page version', /two or three numbers/, 'v98', NEXT.plugin, 'a test'],
  ['a description that gets too long', /at most 500/, NEXT.page, NEXT.plugin, 'x'.repeat(500)],
]) {
  test(`bump refuses ${why} and changes nothing`, () => {
    const root = copy()
    const before = snapshot(root)
    assert.throws(() => bump(root, ...args), words)
    assert.deepEqual(snapshot(root), before)
  })
}
test('bump refuses when a place is missing and changes nothing', () => {
  const root = copy()
  edit(root, 'plugin/README.md', 'As of plugin', 'With plugin')
  const before = snapshot(root)
  assert.throws(() => bump(root, NEXT.page, NEXT.plugin, 'a test'), /plugin\/README\.md.*found 0/)
  assert.deepEqual(snapshot(root), before)
})
test('the bump command updates the files', () => {
  const root = copy()
  cpSync(SCRIPT, join(root, 'scripts/release.mjs'))
  const run = spawnSync(process.execPath, [join(root, 'scripts/release.mjs'), 'bump', NEXT.page, NEXT.plugin, 'a test'], { encoding: 'utf8' })
  assert.equal(run.status, 0, run.stderr)
  assert.equal(JSON.parse(read(root, MANIFEST)).version, NEXT.plugin)
})
test('the bump command refuses news without quotes and changes nothing', () => {
  const root = copy()
  cpSync(SCRIPT, join(root, 'scripts/release.mjs'))
  const before = snapshot(root)
  const run = spawnSync(process.execPath, [join(root, 'scripts/release.mjs'), 'bump', NEXT.page, NEXT.plugin, 'a', 'test'], { encoding: 'utf8' })
  assert.equal(run.status, 1)
  assert.match(run.stderr, /quotes/)
  assert.deepEqual(snapshot(root), before)
})

/** Changes the page, and gives what the check says about its animation library. */
function library(from, to) {
  const root = copy()
  edit(root, PAGE, from, to)
  return check(root).filter(p => p.startsWith(`${PAGE}: animation library`)).join('\n')
}
const PAGE = 'plugin/page/index.html'
test('finds a robot animation without a name in the library', () => {
  assert.match(library(/^  idle:\[$/m, '  idle:[\n    ({bot})=>bot({}),'), /"Idle" names 3 animations, but the page has 4/)
})
test('finds a name without a robot animation', () => {
  assert.match(library('"Counting sheep"]', '"Counting sheep","Snoring"]'), /"Snoozed" names 4 animations, but the page has 3/)
})
test('finds a group of robot animations that has no shelf', () => {
  assert.match(library(/^  idle:\[$/m, '  paused:[({bot})=>bot({})],\n  idle:['), /has no shelf for the robot animations in "paused"/)
})
test('finds robot animations that are added further down the page', () => {
  assert.match(library(/^POSES\.getaway=/m, 'POSES.later=[({bot})=>{const a=1;\n  bot({x:a})}];\n$&'), /has no shelf for the robot animations in "later"/)
})
test('finds a shelf for robot animations that are gone', () => {
  assert.match(library('"snoozed",["In bed"', '"napping",["In bed"'), /"Snoozed" shows "napping", which the page does not have/)
})
test('finds a trip between statuses without a name', () => {
  assert.match(library(/^const HOW=\{$/m, 'const HOW={\n  run:{pose:"walk",ms:1},'), /"Trips between statuses" names 11 animations, but the page has 12/)
})
test('finds an aura of a model or an effort without a name', () => {
  assert.match(library(/^const AURAS=\{$/m, 'const AURAS={\n  ode:{ink:[],draw(){}},'), /"Auras by model" names 5 animations, but the page has 6/)
  assert.match(library(/^const POWER=\{$/m, 'const POWER={\n  huge:{size:5},'), /"Aura strength by effort" names 3 animations, but the page has 4/)
})
test('finds an alert sound that the library calls something else', () => {
  assert.match(library('chime:"Chime"', 'chime:"Bell"'), /"Alert sounds" should name "Robot chatter", "Bell", "Alarm", "Power up", "Coin", in this order/)
})
test('finds a category of sparks without its robot', () => {
  assert.match(library('const KIND={', 'const KIND={chore:"Chore",'), /has no shelf for the robot animations in "toy-chore"/)
})
test('finds a toy or a way to pack without a name', () => {
  assert.match(library(/^const TOYS=\{\n feature:\[/m, '$&["Kite",()=>{}],'), /"Feature sparks" names 3 animations, but the page has 4/)
  assert.match(library(/^const PACKS=\[/m, 'const PACKS=[["Trunk",()=>{}],'), /"Starting a spark" names 3 animations, but the page has 4/)
})
test('finds a getaway driver without a ride', () => {
  assert.match(library(/^POSES\.getaway=\[/m, 'POSES.getaway=[({bot})=>bot({}),'), /has 4 drivers in POSES\.getaway, but 3 rides/)
})
test('compares the room celebrations with their shelf and their switches', () => {
  assert.match(library(/^const ROOMS=\[$/m, '$&\n  {key:"lamps",name:"Lamps",draw(){}},'), /"Room celebrations" names 4 animations, but the page has 5/)
  assert.match(library('{key:"flags",name:"Flag line"', '{key:"flags",name:"Flags"'), /"Room celebrations" should name "Flags", "No gravity", "Cake", "Airship", in this order/)
  assert.match(library('{key:"flags",name', '{key:"flag",name'), /room celebration "flag" has no switch in OPTS\.fun\.rooms/)
})

test('finds a hat, a room piece or a rare celebration without a name', () => {
  assert.match(library(/^const HATS=\{$/m, 'const HATS={\n  cone:()=>{},'), /"Hats" names (\d+) animations, but the page has (?!\1)\d+/)
  assert.match(library(/^const PIECES=\{$/m, 'const PIECES={\n  sofa:[.2,()=>{}],'), /"In the robots' room" names (\d+) animations, but the page has (?!\1)\d+/)
  assert.match(library(/^const RARES=\[$/m, 'const RARES=[\n  {key:"crew",size:"big"},'), /"Rare celebrations" names (\d+) animations, but the page has (?!\1)\d+/)
})
test('finds a rare celebration that nothing plays', () => {
  assert.match(library(/^POSES\.rare=\[/m, 'POSES.rare=[({bot})=>bot({}),'), /has \d+ animations in POSES\.rare, but \d+ small ones in RARES/)
  assert.match(library('{key:"whale",size:"big"', '{key:"shark",size:"big"'), /has no "shark" in SHOWS, which RARES names/)
})

test('finds an animation library that it cannot read', () => {
  assert.match(library('const SHELVES=[', 'const SHELFS=['), /could not read SHELVES/)
})

/** Changes the page, and gives what the check says about its game features. */
function games(...edits) {
  const root = copy()
  for (const [from, to] of edits) edit(root, PAGE, from, to)
  return check(root).filter(p => p.startsWith(`${PAGE}: game features`)).join('\n')
}
const ONE = ['const GAMES=[', 'const GAMES=[["daily","Play of the day"],']
const SHOWN = ['const draw=()=>{', 'const draw=()=>{game("daily",()=>1);']
test('the page as it is passes', () => assert.equal(games(), ''))
test('a game feature that goes through the switch passes', () => assert.equal(games(ONE, SHOWN), ''))
test('finds a game feature that is listed but does not go through the switch', () => {
  assert.match(games(ONE), /"Play of the day" is in GAMES, but nothing calls game\("daily", …\)/)
})
test('finds a game feature that is not listed', () => {
  assert.match(games(SHOWN), /game\("daily", …\) is called, but GAMES does not list "daily"/)
})
test('finds a game feature whose key is not written out', () => {
  assert.match(games(ONE, SHOWN, ['const draw=()=>{', 'const draw=()=>{game(key,()=>1);']), /game\(\) is called without its key written out/)
})
test('finds something that reads the switch by itself', () => {
  assert.match(games(['const draw=()=>{', 'const draw=()=>{if(opts.games)later();']), /only gameOn may read opts\.games/)
})
test('finds something that is marked as a game without the switch', () => {
  assert.match(games(['const draw=()=>{', 'const draw=()=>{later.dataset.game="daily";']), /only game\(\) may set data-game/)
  assert.match(games(['</header>', '<b data-game="daily"></b></header>']), /only game\(\) may set data-game/)
})
test('finds a list of game features that it cannot read', () => {
  assert.match(games(['const GAMES=[', 'const GAMEZ=[']), /could not read GAMES/)
})
