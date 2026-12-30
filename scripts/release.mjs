// Checks a release for mistakes, and raises the version everywhere. It uses only what comes with Node.
//   node scripts/release.mjs check
//   node scripts/release.mjs bump <page version> <plugin version> ["what is new"]
import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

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
function list(root) {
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
  return list(root).flatMap(file => [
    ...kinds(file).map(what => `${dirname(file)}: a file name looks like a private ${what}`),
    ...textOf(join(root, file)).split('\n').flatMap((line, i) => kinds(line).map(what => `${kinds(file).length ? dirname(file) : file}:${i + 1}: looks like a private ${what}`)),
  ])
}

const reader = root => file => readFileSync(join(root, file), 'utf8').replaceAll('\r\n', '\n')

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
  if ('icon' in manifest) problems.push(`${MANIFEST}: remove the icon, claude.ai rejects it`)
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

  const problems = mistakes(read).filter(p => said || p !== NO_CHANGES)
  if (problems.length) throw new Error(problems.join('\n'))
  for (const [file, text] of texts) writeFileSync(join(root, file), text)
}

/** One message for each problem, none when all is well. */
export function check(root) {
  return [...mistakes(reader(root)), ...privateDetails(root)]
}

function main([command, ...args]) {
  const root = dirname(dirname(fileURLToPath(import.meta.url)))
  if (command === 'bump') {
    if (args.length > 3) throw new Error('Put what is new in quotes')
    bump(root, ...args)
    console.log(`Raised to page ${args[0]}, plugin ${args[1]}. Finish the changelog and both READMEs, then run the check.`)
    return
  }
  if (command !== 'check') throw new Error('Use: node scripts/release.mjs check, or bump <page version> <plugin version> ["what is new"]')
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
