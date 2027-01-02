// Checks a release for mistakes, and raises the version everywhere. It uses only what comes with Node.
//   node scripts/release.mjs check
//   node scripts/release.mjs list, after a change to limitations.json or guide.json
//   node scripts/release.mjs bump <page version> <plugin version> ["what is new"]
import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createContext, runInContext, Script } from 'node:vm'

const MANIFEST = 'plugin/.claude-plugin/plugin.json'
const MARKET = '.claude-plugin/marketplace.json'
const CHANGELOG = 'CHANGELOG.md'
const NAMES = { name: 'control-center-sync', displayName: 'Control Center Dashboard' }
const LONGEST = 500
const NO_CHANGES = `${CHANGELOG}: the newest section has no "- " line saying what changed`

/** Every place that holds the current version, except the changelog. Each pattern captures what comes before it, then the version. */
export const PLACES = [
  { file: MANIFEST, kind: 'plugin', count: 1, pattern: /("version": ")(\d+\.\d+\.\d+)(?=")/ },
  { file: 'plugin/hooks/register.ts', kind: 'plugin', count: 1, pattern: /^(const VERSION = ')(\d+\.\d+\.\d+)(?=')/ },
  { file: 'plugin/page/index.html', kind: 'plugin', count: 1, pattern: /(\bLATEST=")(\d+\.\d+\.\d+)(?=")/ },
  { file: 'plugin/tests/report.test.ts', kind: 'plugin', count: 2, pattern: /(\.toBe\(')(\d+\.\d+\.\d+)(?='\))/ },
  { file: 'plugin/README.md', kind: 'plugin', count: 1, pattern: /^(Version )(\d+\.\d+\.\d+)(?=\. )/ },
  { file: 'plugin/README.md', kind: 'plugin', count: 1, pattern: /^(As of plugin )(\d+\.\d+\.\d+)(?=,)/ },
  { file: 'README.md', kind: 'plugin', count: 1, pattern: /^(Current version: [\d.]+ \(plugin )(\d+\.\d+\.\d+)(?=\))/ },
  { file: 'README.md', kind: 'page', count: 1, pattern: /^(Current version: )(\d+\.\d+(?:\.\d+)?)(?= )/ },
  { file: 'plugin/page/index.html', kind: 'page', count: 1, pattern: /(>Version )(\d+\.\d+(?:\.\d+)?)(?=<)/ },
]
const everywhere = pattern => new RegExp(pattern.source, 'gm')

const PRIVATE = {
  'Claude id': /(?<![0-9A-Za-z])(?:chan|cmsg|cse|session|user|org|env|file|trig|toolu|msg)_[0-9A-Za-z]{18,}/,
  'UUID': /\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/i,
  'artifact link': /claude\.ai\/(?:code\/|public\/)?artifacts?\/[0-9A-Za-z-]{20,}/,
  'email address': /[\w.%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,
  'folder path': /\b[a-z]:[\\/]+users[\\/]+\w|(?<![\w.])(?:\/mnt)?(?:\/[a-z])?\/(?:users|home)\/\w/i,
}

/** The files git has or would add, or all of them outside a repository. */
function filesIn(root) {
  if (!existsSync(join(root, '.git'))) return readdirSync(root, { recursive: true, withFileTypes: true }).filter(f => !f.isDirectory()).map(f => relative(root, join(f.parentPath, f.name)).replaceAll('\\', '/'))
  const listed = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\0')
  return listed.filter(f => f && lstatSync(join(root, f), { throwIfNoEntry: false }))
}

/** A file's text, a link's target, or nothing for a binary file. Windows PowerShell writes UTF-16. */
function textOf(path) {
  const status = lstatSync(path)
  if (status.isSymbolicLink()) return readlinkSync(path)
  if (!status.isFile()) return ''
  const bytes = readFileSync(path)
  const text = new TextDecoder(bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' : bytes[0] === 0xfe && bytes[1] === 0xff ? 'utf-16be' : 'utf-8').decode(bytes)
  return text.includes('\0') ? '' : text
}

function privateDetails(root) {
  const kinds = text => Object.entries(PRIVATE).filter(([, pattern]) => pattern.test(text)).map(([what]) => what)
  return filesIn(root).flatMap(file => [
    ...kinds(file).map(what => `${dirname(file)}: a file name looks like a private ${what}`),
    ...textOf(join(root, file)).split('\n').flatMap((line, i) => kinds(line).map(what => `${kinds(file).length ? dirname(file) : file}:${i + 1}: looks like a private ${what}`)),
  ])
}

const reader = root => file => readFileSync(join(root, file), 'utf8').replaceAll('\r\n', '\n')

const LIST = 'limitations.json'
const READABLE = 'LIMITATIONS.md'
const PAGE = 'plugin/page/index.html'
const LEVELS = {
  critical: "You lose data, private details get out, or the page can't be used.",
  high: 'You could miss something that needs you, or Claude could do something you did not want.',
  medium: 'Something is wrong or missing, but you can see it or work around it.',
  low: 'Small, rare or cosmetic.',
}
const GROUPS = { 'no-tokens': ['Without tokens, at a usage limit', 'What does not work, or misleads, while the 5-hour or weekly limit is used up. Everything else on the page works then too.'] }
const CAUSES = { ours: 'Control Center', Claude: 'Claude or the browser', choice: 'Made this way on purpose' }
const INLINE = /(<script type="application\/json" id="limlist">)[^]*?(?=<\/script>)/
const GUIDE = 'guide.json'
const GUIDE_INLINE = /(<script type="application\/json" id="guidelist">)[^]*?(?=<\/script>)/
const SUMMARIES = ['In short', 'What it does to your token use']
const isLate = problem => [LIST, GUIDE].some(file => problem.startsWith(`${file}: checked for`)) || /^README\.md: "[^"]+" was checked for /.test(problem)

/** The list as the page holds it: one item on each line, and nothing in it can end the script element. */
function inline({ checked, items, fixed }) {
  const rows = all => all.map(x => JSON.stringify(x)).join(',\n')
  return `{"checked":${JSON.stringify(checked)},"items":[\n${rows(items)}\n],"fixed":[${rows(fixed)}]}`.replaceAll('<', '\\u003c')
}

/** The list for people to read on GitHub. */
function readable({ checked, items }) {
  const safe = text => text.replace(/[<>&*_`[\]$\\]/g, c => (c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '&' ? '&amp;' : `\\${c}`))
  const cap = text => text[0].toUpperCase() + text.slice(1)
  const one = (x, extra = []) => [`### ${safe(x.title)}`, '', safe(x.what), '', ...extra,
    ...(x.around ? [`- **What you can do:** ${safe(x.around)}`] : []), ...(x.fix ? [`- **Possible fix:** ${safe(x.fix)}`] : []),
    `- **Who can fix it:** ${CAUSES[x.cause]}`, `- **Area:** ${safe(x.area)}`, '']
  const levels = Object.keys(LEVELS)
  const count = level => items.filter(x => x.severity === level).length
  const out = ['# Known limitations', '', "What Control Center can't do, or gets wrong, and what you can do about it. The page lists them too: press Known limitations at the bottom.", '',
    `Checked for version ${checked}. ${items.length} in all: ${levels.map(l => `${count(l)} ${l}`).join(', ')}.`, '', `<!-- Made from ${LIST}. Change that file, then run: node scripts/release.mjs list -->`, '']
  for (const [level, means] of Object.entries(LEVELS)) {
    const own = items.filter(x => x.severity === level && !x.group)
    if (own.length) out.push(`## ${cap(level)}`, '', means, '', ...own.flatMap(x => one(x)))
  }
  for (const [group, [title, means]] of Object.entries(GROUPS)) {
    const own = levels.flatMap(l => items.filter(x => x.group === group && x.severity === l))
    if (own.length) out.push(`## ${title}`, '', means, '', ...own.flatMap(x => one(x, [`- **Severity:** ${x.severity}`])))
  }
  return out.join('\n')
}

/** Everything wrong with the list itself. */
function listMistakes(data) {
  const problems = []
  const say = (id, what) => problems.push(`${LIST}: ${id}: ${what}`)
  const need = (x, fields) => { for (const field of fields) if (typeof x[field] !== 'string' || !x[field].trim()) say(x.id, `no ${field}`) }
  const seen = new Set()
  for (const x of data.items) {
    need(x, ['id', 'severity', 'area', 'title', 'what', 'cause', 'found'])
    if (seen.has(x.id)) say(x.id, 'the id is used twice')
    seen.add(x.id)
    if (x.severity && !Object.hasOwn(LEVELS, x.severity)) say(x.id, `unknown severity ${x.severity}`)
    if (x.cause && !Object.hasOwn(CAUSES, x.cause)) say(x.id, `unknown cause ${x.cause}`)
    if (x.group !== undefined && !Object.hasOwn(GROUPS, x.group)) say(x.id, `unknown group ${x.group}`)
    if (x.found && !/^\d{4}-\d\d-\d\d$/.test(x.found)) say(x.id, 'found should be a date, such as 2026-12-31')
  }
  for (const x of data.fixed) {
    need(x, ['id', 'title', 'version'])
    if (seen.has(x.id)) say(x.id, 'is both open and fixed')
  }
  return problems
}

/** The guide as the page holds it: one topic on each line, and nothing in it can end the script element. */
function inlineGuide({ checked, chapters, topics }) {
  return `{"checked":${JSON.stringify(checked)},"chapters":${JSON.stringify(chapters)},"topics":[\n${topics.map(t => JSON.stringify(t)).join(',\n')}\n]}`.replaceAll('<', '\\u003c')
}

/** Everything wrong with the guide, also where the page no longer has what a topic talks about. */
function guideMistakes(guide, page) {
  const problems = []
  const say = (id, what) => problems.push(`${GUIDE}: ${id}: ${what}`)
  // Without the texts the page holds, or the guide would find its own words.
  const code = page.replace(/<script type="application\/json"[^]*?<\/script>/g, '').replace(/<style>[^]*?<\/style>/g, '')
  const names = (found, what) => {
    if (!found?.length) problems.push(`${GUIDE}: can't find the ${what} in the page, so nothing checks that each has a topic. Correct guideMistakes in scripts/release.mjs`)
    return found ?? []
  }
  const pairs = text => text && [...text.matchAll(/\["(\w+)","([^"]+)"/g)].map(([, id, name]) => ({ id, name }))
  const statuses = names(pairs(/const S=(\[\[.*?\]\])/.exec(code)?.[1]), 'statuses')
  const sections = names(pairs(/const SECTIONS=(\[\[.*?\]\])/.exec(code)?.[1]), 'sections of the options')
  const reports = names([...code.matchAll(/ data-report="([^"$]+)"/g)].map(m => ({ name: m[1] })), 'reports')

  const words = t => [t.title, t.why, ...(t.do ?? []), t.tip, t.cost, ...(t.list ?? []).flat()].filter(Boolean)
  const seen = new Set()
  for (const t of guide.topics) {
    for (const field of ['id', 'title', 'why', 'words']) if (typeof t[field] !== 'string' || !t[field].trim()) say(t.id, `no ${field}`)
    if (seen.has(t.id)) say(t.id, 'the id is used twice')
    seen.add(t.id)
    if (!guide.chapters.some(([id]) => id === t.in)) say(t.id, `unknown chapter ${t.in}`)
    if (!/^\d+\.\d+(\.\d+)?$/.test(t.since ?? '')) say(t.id, 'since should be a version, such as 2.31')
    if (!(t.do?.length >= 1 && t.do.length <= 3)) say(t.id, 'needs 1 to 3 steps')
    for (const text of words(t)) {
      if (text.split('**').length % 2 === 0) say(t.id, 'a name needs ** before and after it')
      for (const [, name] of text.matchAll(/\*\*(.+?)\*\*/g)) if (!code.includes(name)) say(t.id, `nothing on the page is called "${name}"`)
    }
    const [where, goals] = t.go ?? []
    if (!where || !goals) {
      say(t.id, '"Show me" needs a page and a control')
      continue
    }
    for (const [, kind, name] of goals.matchAll(/([#.])([\w-]+)/g)) {
      const there = kind === '.' ? new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(code)
        : code.includes(`id="${name}"`) || code.includes(`id:"${name}"`) || statuses.some(s => s.id === name) || sections.some(s => `op-${s.id}` === name)
      if (!there) say(t.id, `"Show me" points at ${kind}${name}, which is gone`)
    }
  }
  const told = guide.topics.flatMap(words).join(' ').replaceAll('**', '').toLowerCase()
  for (const [what, all] of [['status', statuses], ['report', reports], ['section of the options', sections]])
    for (const { name } of all) if (!told.includes(name.toLowerCase())) problems.push(`${GUIDE}: no topic names the ${what} "${name}"`)
  return problems
}

/** Writes the list of limitations into the page, and into a file to read on GitHub. Writes the guide into the page too. */
export function list(root) {
  const read = reader(root)
  const data = JSON.parse(read(LIST))
  const problems = listMistakes(data)
  if (problems.length) throw new Error(problems.join('\n'))
  const page = read(PAGE)
  if (!INLINE.test(page)) throw new Error(`${PAGE}: has no place for the limitations`)
  if (!GUIDE_INLINE.test(page)) throw new Error(`${PAGE}: has no place for the guide`)
  const guide = JSON.parse(read(GUIDE))
  writeFileSync(join(root, PAGE), page.replace(INLINE, (_, tag) => tag + inline(data)).replace(GUIDE_INLINE, (_, tag) => tag + inlineGuide(guide)))
  writeFileSync(join(root, READABLE), readable(data))
}

/** What is wrong with the install steps in both READMEs, compared with the plugin's own files. */
function installMistakes(read) {
  const { name, displayName, repository } = JSON.parse(read(MANIFEST))
  const place = repository.replace('https://github.com/', '')
  const wanted = [`enter \`${place}\``, `select **${displayName}**, then`, `\nclaude plugin install ${name} --marketplace ${place}\n`,
    `\`${name}@${JSON.parse(read(MARKET)).name}\``, '**Check for updates**', '**Remove**']
  return ['README.md', 'plugin/README.md'].flatMap(file => {
    const section = /^## Install\n([^]*?)(?=^## |$(?![^]))/m.exec(read(file))?.[1]
    if (!section) return [`${file}: has no "## Install" section`]
    return wanted.filter(text => !section.includes(text)).map(text => `${file}: the install steps should say ${text.trim()}`)
  })
}

/** The summaries in the README that nobody looked through for this version of the page. */
function summaryMistakes(read, page) {
  return SUMMARIES.flatMap(title => {
    const section = new RegExp(`^## ${title}\\n([^]*?)(?=^## |$(?![^]))`, 'm').exec(read('README.md'))?.[1]
    if (!section) return [`README.md: has no "## ${title}" section`]
    const checked = /^_Checked for version ([\d.]+)\._\n*$(?![^])/m.exec(section)?.[1]
    if (!checked) return [`README.md: "${title}" should end with "_Checked for version ${page}._"`]
    if (checked === page) return []
    return [`README.md: "${title}" was checked for ${checked}, expected ${page}. Compare it with what is new in ${CHANGELOG}, correct it, then change its version`]
  })
}

/** Everything wrong with the versions, changelog, descriptions and names. `read` gives a file's text. */
function mistakes(read) {
  const problems = []
  const manifest = JSON.parse(read(MANIFEST))
  const entry = JSON.parse(read(MARKET)).plugins[0]
  const changelog = read(CHANGELOG)
  const [, newest, section] = /^## (\S+)\n([^]*?)(?=^## |$(?![^]))/m.exec(changelog) ?? []
  const page = everywhere(PLACES.find(p => p.kind === 'page' && p.file.endsWith('.html')).pattern).exec(read('plugin/page/index.html'))?.[2]
  const wanted = { plugin: manifest.version, page }

  for (const { file, pattern, kind, count } of PLACES) {
    const found = [...read(file).matchAll(everywhere(pattern))].map(m => m[2])
    if (found.length !== count) problems.push(`${file}: the ${kind} version should appear ${count} time(s) as ${pattern.source}, found ${found.length}`)
    for (const version of found) if (wanted[kind] && version !== wanted[kind]) problems.push(`${file}: ${kind} version is ${version}, expected ${wanted[kind]}`)
  }

  if (newest !== page) problems.push(`${CHANGELOG}: the newest section is ${newest}, expected ${page}`)
  if (!/^- \S/m.test(section ?? '')) problems.push(NO_CHANGES)
  if (!section?.includes(`Plugin ${manifest.version} `)) problems.push(`${CHANGELOG}: the newest section does not name the plugin version, as "Plugin ${manifest.version} ..."`)

  const { description, version } = manifest
  if (entry.description !== description) problems.push(`${MARKET}: the description differs from the one in ${MANIFEST}`)
  if (description.length > LONGEST) problems.push(`${MANIFEST}: the description has ${description.length} characters, at most ${LONGEST} are allowed`)
  const minor = version.split('.').slice(0, 2).join('.')
  if (!description.includes(`New in ${minor}: `)) problems.push(`${MANIFEST}: the description should say "New in ${minor}: ..."`)

  for (const [file, data] of [[MANIFEST, manifest], [MARKET, entry]])
    for (const [key, value] of Object.entries(NAMES)) if (data[key] !== value) problems.push(`${file}: ${key} must stay "${value}"`)
  const limits = JSON.parse(read(LIST))
  const wrong = listMistakes(limits)
  problems.push(...wrong)
  if (limits.checked !== page) problems.push(`${LIST}: checked for ${limits.checked}, expected ${page}. Look through the list, then change it`)
  const differ = file => problems.push(`${file}: the limitations differ from ${LIST}. Run: node scripts/release.mjs list`)
  if (INLINE.exec(read(PAGE))?.[0].replace(/^[^>]*>/, '') !== inline(limits)) differ(PAGE)
  if (!wrong.length && read(READABLE) !== readable(limits)) differ(READABLE)
  problems.push(...installMistakes(read), ...summaryMistakes(read, page), ...guideProblems(read))
  if ('icon' in manifest) problems.push(`${MANIFEST}: remove the icon, claude.ai rejects it`)
  return problems
}

/** The guide compared with the page. The file goes missing in a merge more easily than it goes wrong. */
function guideProblems(read) {
  let guide
  try {
    guide = JSON.parse(read(GUIDE))
  } catch (error) {
    return [error.code === 'ENOENT' ? `${GUIDE}: is missing` : `${GUIDE}: ${error.message}`]
  }
  const html = read(PAGE)
  const page = PLACES.find(p => p.kind === 'page' && p.file === PAGE).pattern.exec(html)?.[2]
  const problems = guideMistakes(guide, html)
  if (guide.checked !== page) problems.push(`${GUIDE}: checked for ${guide.checked}, expected ${page}. Compare it with what is new in ${CHANGELOG}, then change it`)
  if (GUIDE_INLINE.exec(html)?.[0].replace(/^[^>]*>/, '') !== inlineGuide(guide)) problems.push(`${PAGE}: the guide differs from ${GUIDE}. Run: node scripts/release.mjs list`)
  return problems
}

const UPKEEP = 'UPKEEP.md'
/** Upkeep that nobody went through for this version of the page, or that the README sums up wrongly. */
function upkeepMistakes(root) {
  if (!existsSync(join(root, UPKEEP))) return [`${UPKEEP}: is missing`]
  const read = reader(root)
  const text = read(UPKEEP)
  const page = PLACES.find(p => p.kind === 'page' && p.file === PAGE).pattern.exec(read(PAGE))?.[2]
  const problems = []
  const checked = /^_Checked for version ([\d.]+)\._$/m.exec(text)?.[1]
  if (!checked) problems.push(`${UPKEEP}: should say "_Checked for version ${page}._"`)
  else if (checked !== page) problems.push(`${UPKEEP}: checked for ${checked}, expected ${page}. Go through its jobs, then change it`)

  const groups = text.split(/^## /m).slice(1).map(part => ({ title: part.split('\n')[0], rows: part.match(/^\| \*\*.*$/gm) })).filter(({ rows }) => rows)
  if (!groups.length) problems.push(`${UPKEEP}: lists no jobs`)
  const summary = /^## Upkeep\n([^]*?)(?=^## |$(?![^]))/m.exec(read('README.md'))?.[1]
  if (!summary) problems.push('README.md: has no "## Upkeep" section')
  for (const { title, rows } of groups) {
    let sum = 0
    for (const row of rows) {
      // The last cell, such as "4,000" or "25,000, measured".
      const tokens = /\| (\d[\d,]*)(?:, measured)? \|$/.exec(row)?.[1]
      if (tokens) sum += Number(tokens.replaceAll(',', ''))
      else problems.push(`${UPKEEP}: ${row.split('**')[1]}: has no number of tokens`)
    }
    const total = sum.toLocaleString('en-US')
    const line = `| ${title} | ${total} |`
    if (!text.includes(`\n${line}\n`)) problems.push(`${UPKEEP}: the token summary should say "${line}"`)
    const words = `**${title}** (${rows.length} jobs, about ${total} tokens)`
    if (summary && !summary.includes(words)) problems.push(`README.md: the upkeep summary should say "${words}", as in ${UPKEEP}. Correct what it says about them too`)
  }
  return problems
}

/** The statement in the page that starts at `from`. It ends at the first end of a line where it is complete. */
function statement(page, from) {
  for (let end = page.indexOf(';\n', from); end > 0; end = page.indexOf(';\n', end + 1)) {
    const code = page.slice(from, end)
    try { return new Script(code) && code } catch { /* It goes on after this line. */ }
  }
  throw new Error('has no end')
}

/** Robot animations, room celebrations and sounds that the page's library leaves out, names wrongly or no longer has. */
function animationMistakes(page) {
  const context = createContext({})
  const say = what => `${PAGE}: animation library: ${what}`
  const parts = {}
  for (const name of ['POSES', 'HOW', 'TUNES', 'SOUNDS', 'KIND', 'TOYS', 'PACKS', 'RIDES', 'AURAS', 'POWER', 'ROOMS', 'OPTS', 'HATS', 'PIECES', 'RARES', 'SHELVES']) {
    try {
      const code = statement(page, new RegExp(`^const ${name}=[[{]`, 'm').exec(page).index)
      parts[name] = runInContext(`${code};${name}`, context, { timeout: 1000 })
      // Some are added further down the page.
      if (name === 'POSES') for (const { index } of page.matchAll(/^POSES\.\w+=/gm)) runInContext(statement(page, index), context, { timeout: 1000 })
    } catch { return [say(`could not read ${name}. Did its name or form change?`)] }
  }
  const { POSES, HOW, TUNES, SOUNDS, KIND, TOYS, PACKS, RIDES, AURAS, POWER, ROOMS, OPTS, HATS, PIECES, RARES, SHELVES } = parts
  const counts = { trip: Object.keys(HOW).length, sound: Object.keys(TUNES).length, packed: 1 + PACKS.length, power: 2, aura: Object.keys(AURAS).length, effort: Object.keys(POWER).length, room: ROOMS.length, hat: Object.keys(HATS).length, piece: Object.keys(PIECES).length }
  for (const pose of Object.keys(POSES)) counts[pose] = POSES[pose].length
  // Of the rare celebrations only the small ones are in POSES.
  counts.rare = RARES.length
  // The first toy, way to pack and ride of each are drawn apart from these lists.
  for (const kind of Object.keys(KIND)) counts[`toy-${kind}`] = 1 + (TOYS[kind]?.length ?? 0)
  const problems = []
  if (POSES.getaway.length !== 1 + RIDES.length) problems.push(say(`has ${POSES.getaway.length} drivers in POSES.getaway, but ${1 + RIDES.length} rides`))
  const small = RARES.filter(rare => rare.size === 'small').length
  if (POSES.rare?.length !== small) problems.push(say(`has ${POSES.rare?.length ?? 0} animations in POSES.rare, but ${small} small ones in RARES`))
  const shows = /^const SHOWS=\{$[^]*?^\};?$/m.exec(page)?.[0] ?? ''
  for (const { key, size } of RARES) if (size === 'big' && key !== 'crew' && !shows.includes(`\n  ${key}:async(`)) problems.push(say(`has no "${key}" in SHOWS, which RARES names`))
  for (const [, title, , , pose, names] of SHELVES) {
    if (!Object.hasOwn(counts, pose)) problems.push(say(`"${title}" shows "${pose}", which the page does not have`))
    else if (names.length !== counts[pose]) problems.push(say(`"${title}" names ${names.length} animations, but the page has ${counts[pose]}`))
  }
  const shown = new Set([...SHELVES.map(shelf => shelf[4]), ...Object.values(HOW).map(how => how.pose)])
  for (const pose of Object.keys(counts)) if (!shown.has(pose)) problems.push(say(`has no shelf for the robot animations in "${pose}"`))
  // These have a name of their own, which Options shows too.
  for (const [pose, own] of [['sound', Object.keys(TUNES).map(tune => SOUNDS[tune])], ['room', ROOMS.map(room => room.name)]]) {
    const shelf = SHELVES.find(s => s[4] === pose)
    if (shelf?.[5].length === own.length && shelf[5].some((name, i) => name !== own[i])) problems.push(say(`"${shelf[1]}" should name ${own.map(name => `"${name}"`).join(', ')}, in this order`))
  }
  const switches = Object.keys(OPTS.fun.rooms)
  for (const { key } of ROOMS) if (!switches.includes(key)) problems.push(say(`room celebration "${key}" has no switch in OPTS.fun.rooms`))
  for (const key of switches) if (!ROOMS.some(room => room.key === key)) problems.push(say(`OPTS.fun.rooms has a switch "${key}" without a room celebration`))
  return problems.length ? [...problems, say(`see "Keeping the animation library up to date" in ${UPKEEP}`)] : []
}

/** Game features that the Game features switch would not turn off. It can't see one that nobody calls a game feature. */
function gameMistakes(page) {
  const say = what => `${PAGE}: game features: ${what}`
  let listed
  try {
    listed = runInContext(`${statement(page, /^const GAMES=\[/m.exec(page).index)};GAMES`, createContext({}), { timeout: 1000 })
  } catch { return [say('could not read GAMES. Did its name or form change?')] }
  // Without the lines that make the switch, comments, and the styles and texts the page holds.
  const code = page.replace(/<script type="application\/json"[^]*?<\/script>/g, '').replace(/<style>[^]*?<\/style>/g, '')
    .replace(/^(\/\/|const (GAMES|gameOn|game|clearGames|gameFeatures)=).*$/gm, '')
  const problems = []
  const used = new Set([...code.matchAll(/(?<![\w$.])game\("([^"]+)"/g)].map(([, key]) => key))
  for (const [key, name] of listed) if (!used.has(key)) problems.push(say(`"${name}" is in GAMES, but nothing calls game("${key}", …)`))
  for (const key of used) if (!listed.some(([k]) => k === key)) problems.push(say(`game("${key}", …) is called, but GAMES does not list "${key}"`))
  if (/(?<![\w$.])game\((?!")/.test(code)) problems.push(say('game() is called without its key written out'))
  if (/\bopts\.games\b/.test(code)) problems.push(say('only gameOn may read opts.games'))
  if (/\bdataset\.game\b|data-game\b/.test(code)) problems.push(say('only game() may set data-game'))
  return problems
}

function isNewer(a, b) {
  const [x, y] = [a, b].map(v => v.split('.').map(Number))
  const i = [0, 1, 2].find(n => (x[n] ?? 0) !== (y[n] ?? 0))
  return i !== undefined && (x[i] ?? 0) > (y[i] ?? 0)
}

/**
 * Raises both versions, puts `news` in both descriptions and starts the changelog section.
 * Without news, which only a patch may leave out, the changelog line is left to write.
 * Every new text is worked out and checked before any file is written.
 */
export function bump(root, page, plugin, news = '') {
  if (!/^\d+\.\d+(\.\d+)?$/.test(page ?? '')) throw new Error(`The page version needs two or three numbers, such as 2.8, not ${page}`)
  if (!/^\d+\.\d+\.\d+$/.test(plugin ?? '')) throw new Error(`The plugin version needs three numbers, such as 0.16.0, not ${plugin}`)
  const texts = new Map()
  const read = file => texts.get(file) ?? reader(root)(file)

  const old = JSON.parse(read(MANIFEST))
  const oldPage = /^## (\S+)$/m.exec(read(CHANGELOG))?.[1] ?? '0.0'
  if (!isNewer(plugin, old.version)) throw new Error(`Plugin ${plugin} is not newer than ${old.version}`)
  if (!isNewer(page, oldPage)) throw new Error(`Page ${page} is not newer than ${oldPage}`)
  const minor = version => version.split('.').slice(0, 2).join('.')
  const said = news.replace(/\s+/g, ' ').trim().replace(/\.$/, '')
  if (!said && minor(plugin) !== minor(old.version)) throw new Error(`Say what is new in ${minor(plugin)}, for the descriptions`)

  for (const { file, pattern, kind } of PLACES)
    texts.set(file, read(file).replace(everywhere(pattern), (_, before) => before + (kind === 'page' ? page : plugin)))
  if (said) {
    const description = old.description.replace(/New in \d+\.\d+: .*$/, () => `New in ${minor(plugin)}: ${said}.`)
    for (const file of [MANIFEST, MARKET]) texts.set(file, read(file).replace(JSON.stringify(old.description), () => JSON.stringify(description)))
  }
  const line = said && `- ${said[0].toUpperCase()}${said.slice(1)}.\n\n`
  texts.set(CHANGELOG, read(CHANGELOG).replace(/^## /m, () => `## ${page}\n\n${line}Plugin ${plugin} ships this page.\n\n## `))

  const problems = mistakes(read).filter(p => !isLate(p) && (said || p !== NO_CHANGES))
  if (problems.length) throw new Error(problems.join('\n'))
  for (const [file, text] of texts) writeFileSync(join(root, file), text)
}

/** One message for each problem, none when all is well. */
export function check(root) {
  return [...mistakes(reader(root)), ...upkeepMistakes(root), ...animationMistakes(reader(root)(PAGE)), ...gameMistakes(reader(root)(PAGE)), ...privateDetails(root)]
}

function main([command, ...args]) {
  const root = dirname(dirname(fileURLToPath(import.meta.url)))
  if (command === 'bump') {
    if (args.length > 3) throw new Error('Put what is new in quotes')
    bump(root, ...args)
    console.log(`Raised to page ${args[0]}, plugin ${args[1]}. Finish the changelog and both READMEs, look through ${LIST}, set its "checked" to ${args[0]}, do the same with ${GUIDE}, run list, look through the two summaries at the top of README.md, then run the check.`)
    return
  }
  if (command === 'list') return list(root)
  if (command !== 'check') throw new Error('Use: node scripts/release.mjs check, list, or bump <page version> <plugin version> ["what is new"]')
  const problems = check(root)
  if (problems.length) throw new Error(problems.join('\n'))
  console.log('No release mistakes found.')
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
