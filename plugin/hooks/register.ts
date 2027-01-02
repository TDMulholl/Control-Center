import type { EngineInterface, PromptComposeResult, Register } from 'claude-code'
import { Saver } from './backup'
import { better, Keeper } from './tokens'

// The Control Center page. Its db holds one document per project.
// Shown on the page. Keep it the same as plugin.json.
const VERSION = '0.48.0'
// The page is found by this title among the person's own artifacts, so no id is kept here.
const TITLE = 'Control Center'
const LOOK_AGAIN_MS = 10 * 60_000
let pageId = ''
let lookedAt = 0
let creating: Promise<string> | undefined
// The page's own version, as it shows in its footer.
const PAGE_VERSION = /id="ver"[^>]*>Version (\d+(?:\.\d+)*)</
let pageTries = 3
let isUpdating = false
// A thread's state settles a little after its turn starts or ends.
const DELAYS_MS = [2_000, 25_000]
// How often to look for a press of the page's Sync now button, and for how long after the last turn.
const POLL_MS = 15_000
const POLL_FOR_MS = 60 * 60_000
// After that it looks less often, so a card moved later still changes the thread in Claude.
const SLOW_POLL_MS = 5 * 60_000
const SLOW_POLL_FOR_MS = 12 * 60 * 60_000
let lastPollAt = 0
// While a usage limit holds work, Claude takes no turns, so an hour after the last one nothing would be left to pass on what
// the person presses. So it goes on listening until shortly after the reset. Listening uses no tokens.
const AFTER_RESET_MS = 15 * 60_000
let limitUntil = 0
const noteFull = (limits: Rec[]): void => {
  for (const l of limits) if (Number(l.used) >= 100) limitUntil = Math.max(limitUntil, Date.parse(str(l.resetsAt)) || 0)
}
export const listenUntil = (turnAt: number, resetAt: number): number =>
  Math.max(turnAt + POLL_FOR_MS, Math.min(resetAt && resetAt + AFTER_RESET_MS, turnAt + SLOW_POLL_FOR_MS))
// Catches changes that happen without a turn, such as a thread resolved by hand.
const REFRESH_MS = 5 * 60_000
const CHECKLIST_TOOL = 'mcp__hearthbot__update_progress_checklist'
// Most threads whose messages one report reads.
const MAX_READS = 12
// How soon the next report follows when one could not read them all.
const MORE_MS = 1_000
// Most threads whose machine one report asks about, newest first.
const MAX_LOOKS = 30
// Most threads asked for the main chat that started them.
const MAX_PARENTS = 10
// A start request older than this was left by a page that closed. A message to the main chat holds 1,700 characters.
const START_FOR_MS = 2 * 60_000
const MAX_START_TEXTS = 5
const MAX_START_TEXT = 1_700
// What a thread is told when its owner hands it off on the page. The page only names the thread, so nothing saved there can
// change the words. They open in a way that Claude is not likely to repeat, so that they are not taken for its reply. The
// page has the same opening, and the same text to paste.
const HANDOFF = 'Claude Handoff from Control Center:'
export const HANDOFF_TEXT = `${HANDOFF} the owner of this project handed this thread to you on their Control Center page, and its plugin passes that on. It means: take over this thread's work and finish it without them.
- Start from where the thread stands. If it was waiting for them to start or go on, this is the go-ahead for that.
- Don't stop to ask. Where a choice is open, or you would wait for a plan to be approved, take the option you recommend and note it.
- One exception: for a new or changed look they haven't approved, show mock-ups, ask with a decision card and stop, before you build it. Once they pick, finish the rest without them.
- This approves nothing that can't be undone or that reaches other people: merging, releasing, publishing, deleting, paying, or sending messages. Get those ready and leave the last step for the review.
- Check your work as you normally would.
- End with one reply that says it is ready for review: what you did, what you chose for them, and what is left for them to do.
If you truly can't go on, say exactly what you need.`
// The owner can add a note to a handoff. It is the only part of the message that comes from the page.
const NOTE_LENGTH = 300
const handoffText = (note: unknown): string => {
  const said = str(note).replace(/\s+/g, ' ').trim().slice(0, NOTE_LENGTH)
  return said ? `${HANDOFF_TEXT}\nThe owner's note on this item, which adds to the points above but approves nothing that they leave for the review: ${said}` : HANDOFF_TEXT
}
// What a new thread is told in a project whose owner switched "Hold finished work" on. The page only says where it is on, so
// nothing saved there can change the words. "Waiting for build" is what the page's status goes by. The page shows the same text.
export const HOLD_TEXT = `# Hold finished work
The owner of this project switched this on in Control Center. Finished work here waits, and goes out together in one release.
- Finish and test the work, and push its branch. Then stop, and start a line of your reply with "Waiting for build", with the branch name and what to test.
- Until then, don't change version numbers or the changelog, open a pull request, merge, release or publish.
- This does not apply when the owner asks you to build a batch or says "build this now", or to work that isn't released.`
// How long the first turn waits for the answer.
const HOLD_WAIT_MS = 8_000
let hold: Promise<boolean> | undefined

// Claude's limit on cloud machines that are on at the same time ("Too many tasks at once"). Claude gives no number, so it
// is learned: "refused" is how many were on when Claude refused one more, "worked" the most that were seen on together.
export type Limit = { worked: number; refused: number; at: string }
const LIMIT_CODE = 'init_container_limit'
// Claude's 5-hour or weekly usage limit. Claude goes on by itself after the reset, unless the person turned that off.
const USAGE_CODE = 'rate_limited'
// How long a report that a machine is on is believed, and how old a refusal can be to still tell the count.
const COUNT_FOR_MS = 15 * 60_000
const REFUSED_FOR_MS = 5 * 60_000
// Proof that more machines work together takes newer reports, because one that stopped since would count too.
const PROOF_FOR_MS = 7 * 60_000
// Waits before each try to start a stopped thread, in minutes: while it looks full, and while there seems to be room. The
// page has the same numbers. After 12 hours it is left to the person.
const FULL_GAPS = [5, 10, 20, 40, 60]
const ROOM_GAPS = [0, 2, 5, 10, 20, 30]
const GIVE_UP_MS = 12 * 60 * 60_000
// One thread of a project does the line's work, about once a minute. A project that did it lately counts as awake.
const LINE_MS = 55_000
const LINE_AWAKE_MS = 150_000
// Only a thread that has been resolved this long is archived to make room.
const RESTED_MS = 10 * 60_000
// A thread leaves a request to archive itself to another awake thread for this long.
const OTHERS_FIRST_MS = 25_000
export const NUDGE = "Control Center: there may be room again, so this thread can go on. Please answer the messages above that Claude's task limit stopped."
// What the last report saw, for the work that happens between reports.
let seen: { threads: Rec[]; sessions: Map<string, string>; archived: Set<string>; machines: Rec } = { threads: [], sessions: new Map(), archived: new Set(), machines: {} }
let lastReport: Rec[] = []
let lineAt = 0
const CHAT_READ = { limit: 15, cursor: 'newest_first:' }
let isJustStarted = false
// How long to wait for Claude here to take a handoff. One that is busy takes it after its turn.
const TAKE_MS = 5_000
let lastTurnAt = 0
let seenRequest: string | undefined
// Usage readings: at most one a minute, and one row per session for every 5 minutes.
const READING_MS = 60_000
const BUCKET_MS = 5 * 60_000
let lastReadingAt = 0
// How long this thread works and when its owner writes, for the time per project on the page. It goes along with the next
// reading, so it takes no request of its own. Both are kept by the second they began at.
let turnAt = 0
const work = new Map<number, number>()
const wrote = new Set<number>()
const savedWork = new Map<number, number>()
let isReadingLate = false
// A turn whose saved length is this close needs no reading of its own.
const CLOSE_S = 5
const seconds = (ms: number): number => Math.floor(ms / 1000)
// Token use: at most one save a minute.
const TOKENS_MS = 60_000
let lastTokensAt = 0
let isTokenSaveDue = false
const keeper = new Keeper()
let projectId = ''
// This session's own thread, the only one it can rename.
let ownThread = ''
let ownTitle = ''
let ownResolved = false
let ownActiveAt = 0
let turnStartedAt = 0

type Rec = Record<string, unknown>
const obj = (v: unknown): Rec => (v !== null && typeof v === 'object' ? (v as Rec) : {})
const str = (v: unknown): string => (typeof v === 'string' ? v : '')

// Tool results wrap their JSON in a notice: take the outermost object.
export function parseJson(text: string): Rec {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  try {
    return obj(JSON.parse(text.slice(start, end + 1)))
  } catch {
    return {}
  }
}

const clip = (text: string, max: number): string => (text.length > max ? `${text.slice(0, max)}…` : text)

// How many characters of a reply are kept, as chosen on the page under Options (prefs/reading, keep). A longer reply keeps
// its start and its end, because the end is where a question often is.
const KEEPS = [3_000, 6_000, 12_000]
const KEEP = 6_000
// What a long reply is shortened to when a project has too many, first the one, then the next.
const SHORT = [3_000, 1_000, 300]
// A project's document holds 256 KB at most. Its rows of messages may take this many bytes before replies are shortened.
const ROOM = 170_000
// Everything else in the document counts too, and the list of threads grows with each thread. This is what all of it may take.
const DOC_ROOM = 252_000
// A check-in is forgotten this long after its thread stopped listening.
const STALE_MS = 2 * 60 * 60_000
// The version in which what is kept of a reply last changed. Part of each row's key: a row with another key is read again.
// Threads on several versions report the same project, so raise it only for such a change, or they read each other's rows for ever.
// Up to 0.47.0 the key held the plugin's own version, so this is 0.47.0: its rows are the ones in the documents.
const READER = '0.47.0'
// A list this much newer than one's own comes from another thread. Further ahead, its machine's clock is wrong.
const AHEAD_MS = 120_000
const FENCE = '```'
const isInCode = (text: string): boolean => text.split(FENCE).length % 2 === 0
function ends(text: string, max: number): string {
  if (text.length <= max) return text
  const tail = Math.floor(max / 3)
  // Cut between words, unless there is no space near. A cut block of code is closed and opened again, so that the text
  // after it does not count as code. That and the gap take at most 12 characters.
  const start = text.slice(0, max - tail - 12).replace(/\s+\S{0,40}$/, '')
  const end = text.slice(-tail).replace(/^\S{0,40}\s+/, '')
  return `${start}…${isInCode(start) ? `\n${FENCE}` : ''}\n\n${isInCode(text.slice(0, -end.length)) ? `${FENCE}\n` : ''}…${end}`
}
// In bytes, with 3 for each character that isn't plain English.
function savedSize(value: unknown): number {
  const text = JSON.stringify(value)
  return text.length * 3 - text.replace(/[^\x00-\x7f]+/g, '').length * 2
}

// The bytes that the rows of messages may take, beside the rest of the document.
const roomBeside = (rest: Rec): number => Math.max(0, Math.min(ROOM, DOC_ROOM - savedSize({ ...rest, raw: [] })))

// Shortens the longest-quiet replies, which come last, until the rows fit. "short" marks them, to be read again when there is room.
function fit(rows: Rec[], room = ROOM): Rec[] {
  const out = [...rows]
  let size = savedSize(out)
  for (const max of SHORT) {
    for (let n = out.length - 1; n >= 0 && size > room; n--) {
      const row = obj(out[n])
      const reply = obj(row.reply)
      if (str(reply.text).length <= max) continue
      out[n] = { ...row, reply: { ...reply, text: ends(str(reply.text), max) }, short: true }
      size -= savedSize(row) - savedSize(out[n])
    }
  }
  return out
}

// Without room for all of it, a reply that was shortened stays as it was. Whole one time and shortened the next, it can change its thread's status.
function asBefore(row: Rec, old: Rec): Rec {
  const [now, last] = [obj(row.reply), obj(old.reply)]
  const isSame = now.at === last.at && SHORT.some(max => ends(str(now.text), max) === last.text)
  return isSame ? { ...row, reply: { ...now, text: last.text }, short: true } : row
}

// Plugin versions as numbers, to tell which is newer.
const isNewer = (a: string, b: string): boolean => {
  const [x, y] = [a, b].map(v => v.split('.').map(n => Number(n) || 0))
  for (let i = 0; i < 3; i++) if ((x![i] ?? 0) !== (y![i] ?? 0)) return (x![i] ?? 0) > (y![i] ?? 0)
  return false
}

// The check-ins of threads that stopped listening hours ago, as what removes them in a merge. Every thread leaves one, and
// they would fill the document. The last one with a plugin newer than any other stays: the page takes from it that this version is installed.
function forgotten(reporters: Rec, own: string, now: number): Rec {
  const rows = Object.entries(reporters).filter(([id]) => id !== own).map(([id, r]) => ({ id, v: str(obj(r).v), at: Date.parse(str(obj(r).at)) || 0, until: Date.parse(str(obj(r).until)) || 0 }))
  const old = rows.filter(r => Math.max(r.at, r.until) < now - STALE_MS)
  const top = [...rows.filter(r => !old.includes(r)).map(r => r.v), ...(own ? [VERSION] : [])].reduce((a, v) => (isNewer(v, a) ? v : a), '')
  const [keeper] = old.filter(r => isNewer(r.v, top)).sort((a, b) => (isNewer(a.v, b.v) ? -1 : isNewer(b.v, a.v) ? 1 : b.at - a.at))
  return Object.fromEntries(old.filter(r => r !== keeper).map(r => [r.id, REMOVED]))
}

// Threads that are asleep: their machine is off, and nothing was heard of them for a while. They are not in their project's
// document, which holds 256 KB, but in asleep/<project id>, and on in <project id>-2 and so on, so that a project can have any
// number of threads. As {thread id: {title, state, resolved?, lastActivity, resolvedAt, createdAt, off?, model?, effort?, full?, raw?}}:
// "off" is when the machine was seen off, and "raw" is the row with the newest messages, of a thread that is not resolved.
// Of a thread that is in both, what the project's document says is right.
const ASLEEP_ROOM = 200_000
// How long a session goes by what it read there. Another thread may have changed it since.
const ASLEEP_MS = 10 * 60_000
// A thread that is not resolved often goes on soon after it stopped.
const REST_MS = 60 * 60_000
// What is noted of a thread's machine, model and context, in bytes.
const NOTES_SIZE = 300
// One write holds 960 KB at most.
const WRITE_ROOM = 600_000
const ROW_KEYS = ['title', 'state', 'lastActivity', 'resolvedAt', 'createdAt']
const REMOVED = { __delete__: true }
const isSameThread = (row: unknown, t: Rec): boolean => ROW_KEYS.every(k => str(obj(row)[k]) === str(t[k])) && (obj(row).resolved === true) === (t.resolved === true)
const isOff = (note: Rec, t: Rec): boolean => note.is === 'disconnected' && note.active === t.lastActivity
// Which reply was read, and how. A row with another key is read again.
const readKey = (t: Rec, keep: number): string => `${READER} ${str(t.state)} ${str(t.lastActivity)} ${keep}`
let asleep = { project: '', at: 0, canUse: false, rows: new Map<string, Rec>() }
async function findAsleep($: EngineInterface, project: string, isNeeded: boolean): Promise<typeof asleep> {
  const now = await $.clock.now()
  if (!isNeeded && asleep.project === project && now - asleep.at < ASLEEP_MS) return asleep
  const parts = await readDay($, `asleep/${project}`)
  // An older page would not show them, so for that one they stay in the project's document, or go back there.
  const canUse = (await readDoc($, 'sync/page')).data.readsAsleep === true
  return (asleep = { project, at: now, canUse, rows: new Map(parts.flatMap(p => Object.entries(p.data)).filter(([key]) => key !== 'more').map(([key, row]) => [key, obj(row)])) })
}
// A thread with an older plugin, which doesn't look there, would read all of them again after each report of a newer one. So while
// one listens, those with messages stay in the project's document.
const listensOlder = (reporters: Rec, now: number): boolean => Object.entries(reporters).some(([id, r]) => id !== ownThread && obj(r).sleeps !== true && now < (Date.parse(str(obj(r).until)) || Date.parse(str(obj(r).at)) + POLL_FOR_MS))
// What makes a saved row the same as this one in a merge, which by itself leaves what the new one doesn't have.
const instead = (old: unknown, row: Rec): Rec => ({
  ...Object.fromEntries(Object.keys(obj(old)).filter(k => !(k in row)).map(k => [k, REMOVED])),
  ...Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v !== null && typeof v === 'object' && !Array.isArray(v) && !Array.isArray(obj(old)[k]) ? instead(obj(old)[k], obj(v)) : v])),
})

// A link to something to install or try: a file by its ending, a release file, or a file from a GitHub build.
const FILE = /\[([^\]]+)\]\((https:\/\/[^\s)]+?(?:\.(?:apk|aab|ipa|exe|msi|dmg|pkg|deb|appimage|jar|zip|plugin|vsix|whl)(?:\?[^\s)]*)?|\/actions\/runs\/\d+\/artifacts\/\d+))\)/i

// When a usage limit resets, and whether Claude goes on by itself then, or that it already did.
function usageStop(card: Rec): Rec {
  const at = new Date((Number(card.limit_resets_at) || NaN) * 1000)
  const resetsAt = isNaN(at.getTime()) ? '' : at.toISOString()
  if (card.resolved === true) return { resolved: true }
  return { resetsAt, goesOn: !!resetsAt && String(card.resumes_at_reset ?? card.follows_limit_auto_continue) === 'true' }
}

// The latest reset that a stopped thread waits for, or 0.
export const pausedUntil = (rows: Rec[], now: number): number =>
  Math.max(0, ...rows.map(r => obj(r.error)).filter(e => e.goesOn === true).map(e => Date.parse(str(e.resetsAt))).filter(at => at > now))

// The code that ends a message. Claude often leaves out the word "Spark", so a code that stands alone after a sentence
// counts too, if it has a digit or "Code:" before it: the code is kept for good, so a word such as "merged" must not pass.
function sparkCode(body: string): string {
  const code = /\bSpark ([0-9a-z]{6})\W*$/.exec(body) ?? /(?:\b[Cc]ode:\W*|(?:^|[.!?)\n])\W*(?=[a-z]*\d))([0-9a-z]{6})\W*$/.exec(body.slice(-60))
  return code ? `Spark ${code[1]}` : ''
}

// Finished work that waits to go out with other work. A later answer in the thread leaves these words out, and the page sees
// only the newest reply, so this is kept until new work starts, it went out, or the thread was resolved.
// The words are the same as SHIP and shipLine in the page.
const WAITS = /^[ \t>]*(?:#+ )?[*_]{0,3}(?:ready for (?:your )?review[.:,;]?\s+)?waiting for (?:the next )?(?:batch )?(?:build|release)(?=[*_]*(?:[.,:;!(]|\s*$|\s+(?:\(|and\b|on branch\b|in the next\b)))/im
const ownLine = (text: string): string => {
  const first = text.split(/\n\s*\n/)[0] ?? ''
  return first.replace(/([.!][*_]*)[ \t]+(?=[*_]*waiting for (?:the next )?(?:batch )?(?:build|release)\b)/gi, '$1\n') + text.slice(first.length)
}
const WENT_OUT = /(?:\b(?:is|are|was|were|been|I)|['’](?:s|ve))\s+(?:now |just |already )?(?:merged|released|live)\b(?! (?:page|data|copy|view))|^\W*(?:merged|released)\b/i
const NOT_YET = /\b(?:not|nothing|none|never|no|if|when|once|until|before|after)\b|n['’]t\b/i
const FOUND = /^[ \t>]*(?:#+ )?[*_]{0,3}analysis(?: ready)? to go through\b/im
// Bringing its own branch up to date is no release.
const CAUGHT_UP = /\bmerged\b(?: (?:in|with))?(?: the)?(?: (?:latest|newest|current|released|new))?(?: changes (?:from|of|on))? [`*'"]*(?:origin\/)?(?:main|master)\b|\bmerged\b[^.;]*\binto (?:the|this|its|my|that)(?: own| feature| work)? branch\b/i
const isOver = (text: string): boolean =>
  FOUND.test(text) || (text.split(/\n\s*\n/)[0] ?? '').split(/(?<=[.?!])\s+/).some(x => WENT_OUT.test(x.replace(CAUGHT_UP, '')) && !NOT_YET.test(x))
const OPEN_STEP = /^\s*[✱○]/m

// The newest message of each kind, as written (messages come newest first). The page works out
// what they mean, so a change to what it shows needs no new version of this plugin.
// "spark" is the code that the thread's first messages end with when it grew from a spark, by which the page finds it.
// Later replies and the cut would hide it, so it is kept once it was seen (began).
// "waits" is the reply that said the finished work waits, here or in an earlier report (waited), but not from before "after".
export function newest(messages: Rec[], began = '', keep = KEEP, waited: Rec = {}, after = ''): Rec {
  const out: Rec = began ? { spark: began } : {}
  let isDone = false
  const closed: string[] = []
  for (const m of messages) {
    const body = str(m.body)
    const at = str(m.created_at)
    if (m.author === 'user') {
      out.ask ??= { at, text: clip(body, 600) }
      continue
    }
    const card = body.startsWith('{') ? parseJson(body) : {}
    if (card.kind === 'status') {
      out.status ??= { at, text: clip(str(card.text), 3000) }
      if (OPEN_STEP.test(str(card.text))) isDone = true
    } else if (card.tool === 'decide') closed.push(str(card.decision_id))
    else if (card.tool === 'ask_decision') {
      if (!closed.includes(str(m.id))) out.card ??= { at, decision: card.decision ?? null }
    } else if (card.kind === 'activity') {
      if (card.tool !== 'update_memory' && str(card.text)) out.event ??= { at, text: clip(str(card.text), 300) }
    } else if (card.kind === 'error') {
      // Such as Claude's limit for tasks at the same time, which leaves the thread's state at working.
      out.error ??= { at, code: str(card.code), text: clip(str(card.text), 300), ...(card.code === USAGE_CODE ? usageStop(card) : {}) }
    } else if (card.kind === undefined && body.startsWith(NUDGE.slice(0, 40))) {
      // The plugin's own message to go on. Something happened, but Claude said nothing.
      out.event ??= { at, text: '' }
    } else if (card.kind === undefined && body && !body.startsWith(HANDOFF)) {
      out.reply ??= { at, text: ends(body, keep) }
      if (!isDone && !out.waits && at > after) {
        if (WAITS.test(ownLine(body))) out.waits = { at, text: clip(body, 300) }
        else if (isOver(body)) isDone = true
      }
      const code = began ? '' : sparkCode(body)
      if (code) out.spark = code
      const file = FILE.exec(body)
      if (file) out.file ??= { at, label: clip(file[1] ?? '', 80), url: file[2] }
    }
  }
  if (!isDone && !out.waits && str(waited.at) > after) out.waits = waited
  return out
}

const END_KEYS = ['subtype', 'is_error', 'api_error_status', 'terminal_reason', 'stop_reason', 'errors']

// How a thread's last turn ended, from its session's own events.
async function lastEnd($: EngineInterface, session: string): Promise<Rec | null> {
  const page = parseJson((await call($, 'claude-code-remote', 'list_events', { session_id: session, kinds: ['result'], limit: 100 })).join('\n'))
  const rows = obj(page.ccr).data
  const last = obj(Array.isArray(rows) ? obj(rows.at(-1)).result : undefined)
  const end = { ...last, ...obj(last.internal_anthropic_catchall) }
  if (Object.keys(end).length === 0) return null
  return { ...Object.fromEntries(END_KEYS.map(k => [k, end[k] ?? null])), result: clip(str(end.result), 400) }
}

async function call($: EngineInterface, server: string, tool: string, args: Rec): Promise<string[]> {
  const r = await $.mcp.call(server, tool, args)
  const texts = r.content.map(b => (b.type === 'text' ? (b.text ?? '') : ''))
  if (r.isError) throw new Error(`${tool}: ${texts.join(' ').slice(0, 300)}`)
  return texts
}

// First use: publishes the page this plugin ships, private to the person, with a database only they can read and room
// for the screenshots of their sparks.
async function createPage($: EngineInterface): Promise<string> {
  const content = await $.fs.read(`${$.plugin.root}/page/index.html`)
  const made = parseJson((await call($, 'claude-artifacts', 'publish_version', { title: TITLE, icon: 'dashboard', content })).join('\n'))
  const slug = str(made.slug)
  if (!slug) throw new Error('the page could not be created')
  for (let attempt = 0; ; attempt++) {
    try {
      const { version } = parseJson((await call($, 'claude-artifacts', 'read_declaration', { slug })).join('\n'))
      await call($, 'claude-artifacts', 'declare_capabilities', { slug, base_version: version, capabilities: { db: { rules: [{ path: '', read: 'owner', write: 'owner' }] }, assets: {} } })
      return slug
    } catch (error) {
      if (attempt >= 2) throw error
    }
  }
}

async function findPage($: EngineInterface, canCreate = false): Promise<string> {
  if (pageId) return pageId
  const now = await $.clock.now()
  if (now - lookedAt >= LOOK_AGAIN_MS) {
    const found = parseJson((await call($, 'claude-artifacts', 'list_artifacts', { query: TITLE })).join('\n')).artifacts
    if (pageId) return pageId
    if (!Array.isArray(found)) throw new Error('the list of artifacts could not be read')
    const mine = found.map(obj).filter(a => a.rel === 'mine' && a.title === TITLE)
    // Two sessions can create the page at once: every session then uses the same one.
    pageId = mine.filter(a => a.soft_deleted !== true).map(a => str(a.slug)).sort()[0] ?? ''
    // A page the person deleted stays deleted.
    // Reports can overlap: one creation serves them all.
    if (!pageId && mine.length === 0 && canCreate) {
      creating ??= createPage($).finally(() => { creating = undefined })
      pageId = await creating
    }
    // A look before the first report must not make that one wait before it creates the page.
    if (!pageId && canCreate) lookedAt = now
  }
  if (!pageId) throw new Error(`no artifact of yours is titled ${TITLE}`)
  return pageId
}

export const isOlder = (a: string, b: string): boolean => {
  const [x, y] = [a.split('.').map(Number), b.split('.').map(Number)]
  for (let n = 0; n < Math.max(x.length, y.length); n++) if ((x[n] ?? 0) !== (y[n] ?? 0)) return (x[n] ?? 0) < (y[n] ?? 0)
  return false
}

// Replaces the page with the one this plugin ships when that is newer. What the person set is in the
// database, which stays. A page that is shared, or that has no version this plugin knows, is left alone.
async function updatePage($: EngineInterface): Promise<void> {
  if (pageTries <= 0 || isUpdating) return
  isUpdating = true
  pageTries--
  await comparePage($).then(() => { pageTries = 0 }).finally(() => { isUpdating = false })
}

// A page from before screenshots has no permission to keep them. What it may do already stays as it is.
async function allowScreenshots($: EngineInterface, slug: string): Promise<void> {
  const { read, version, capabilities } = parseJson((await call($, 'claude-artifacts', 'read_declaration', { slug })).join('\n'))
  const has = obj(capabilities)
  if (read !== 'owner' || !has.db || has.assets) return
  await call($, 'claude-artifacts', 'declare_capabilities', { slug, base_version: version, capabilities: { ...has, assets: {} } })
}

async function comparePage($: EngineInterface): Promise<void> {
  const content = await $.fs.read(`${$.plugin.root}/page/index.html`)
  const shipped = PAGE_VERSION.exec(content)?.[1]
  if (shipped) {
    const slug = await findPage($)
    // Before the page is read, because this makes a new version of it.
    await allowScreenshots($, slug).catch(() => undefined)
    const noted = str((await readDoc($, 'sync/page')).data.version)
    if (!noted || isOlder(noted, shipped)) {
      await replacePage($, slug, content, text => {
        const live = PAGE_VERSION.exec(text)?.[1]
        return !!live && isOlder(live, shipped)
      }, shipped)
    }
  }
}

async function replacePage($: EngineInterface, slug: string, content: string, isWanted: (live: string) => boolean, label: string): Promise<boolean> {
  const { text, version } = await readPage($, slug)
  if (!isWanted(text)) return false
  const page = parseJson((await call($, 'claude-artifacts', 'get_artifact', { slug })).join('\n'))
  // The version makes this fail when another session has just updated the page.
  if (page.read !== 'owner' || page.version !== version) return false
  await call($, 'claude-artifacts', 'publish_version', { slug, base_version: page.version, content, label })
  return true
}

// The automatic backup, after a report. What became of it goes to sync/backup, for the page to show.
let saver: Saver | undefined
export async function backUp($: EngineInterface): Promise<void> {
  if (!projectId) return
  const now = async (): Promise<string> => new Date(await $.clock.now()).toISOString()
  saver ??= new Saver({
    call: (tool, args) => call($, 'claude-artifacts', tool, args),
    page: () => findPage($),
    file: async () => String(await $.fs.read(`${$.plugin.root}/page/backup.html`)),
    replace: (slug, content) => replacePage($, slug, content, () => true, 'backup'),
    now: () => $.clock.now(),
    wait: ms => new Promise<void>(resolve => { $.clock.after(ms, () => resolve()) }),
  })
  // Claude's own words are kept out of what the page shows, and in the plugin's store instead.
  const said = await saver.run().catch(async error => {
    await $.store.set('backup', `failed: ${String(error).slice(0, 400)}`).catch(() => undefined)
    return { error: 'failed' }
  })
  if (said) return merge($, 'sync/backup', async () => ({ ...said, triedAt: await now() }))
  const computer = await saver.computer()
  if (computer) await merge($, 'sync/backup', async () => computer)
}

// A long page comes in parts. Claude refuses to replace a page whose newest version was not read to its end.
async function readPage($: EngineInterface, slug: string): Promise<{ text: string; version: string }> {
  let text = ''
  let version = ''
  for (let offset = 1; offset > 0; ) {
    const texts = await call($, 'claude-artifacts', 'read_artifact', { slug, ...(offset > 1 ? { offset } : {}) })
    const head = parseJson(texts[0] ?? '')
    const read = str(head.version).replace(/#part$/, '')
    if (version && read !== version) throw new Error('the page changed while it was read')
    version = read
    text += texts.slice(1).join('\n')
    const next = Number(head.next_offset) || 0
    offset = next > offset ? next : 0
  }
  return { text, version }
}

async function readDoc($: EngineInterface, path: string): Promise<{ head: Rec; data: Rec }> {
  const texts = await call($, 'claude-artifacts', 'db_get', { slug: await findPage($), path })
  return { head: parseJson(texts[0] ?? ''), data: parseJson(texts[1] ?? '') }
}

// The page writes sync/request when the button is pressed. The first look only notes what is there.
async function checkRequest($: EngineInterface): Promise<void> {
  const now = await $.clock.now()
  const quiet = now - lastTurnAt
  if (quiet > SLOW_POLL_FOR_MS || (now > listenUntil(lastTurnAt, limitUntil) && now - lastPollAt < SLOW_POLL_MS)) return
  lastPollAt = now
  // First and by itself, so that a rename or a move that fails can't hold it up.
  await sendStarts($).catch(() => undefined)
  const { head, data } = await readDoc($, 'sync/request')
  await sendHandoffs($, str(head.updatedAt) || str(data.at), obj(data.handoffs)).catch(() => undefined)
  await sendReleases($, str(head.updatedAt) || str(data.at), obj(data.release)).catch(() => undefined)
  await workQueue($).catch(() => undefined)
  const at = str(data.at)
  const isNew = seenRequest !== undefined && at !== seenRequest
  seenRequest = at
  const isSet = await setRun($, obj(data.runs)).catch(() => false)
  await rename($, obj(data.names))
  const isMoved = await move($, obj(data.moves))
  if (isNew || isMoved || isSet) await report($)
  if (isNew) await backUp($).catch(() => undefined)
}

// Sparks the person started on the page: starts/<project id> holds the messages for the project's main chat, which
// starts the threads. Every awake thread of the project sees the request. The first to claim it sends it, and nothing
// is tried again after a claim, so nothing is sent twice. Claude in this thread takes no turn.
async function sendStarts($: EngineInterface): Promise<void> {
  if (!projectId || !ownThread) return
  const path = `starts/${projectId}`
  const { head, data } = await readDoc($, path)
  // The time Claude saved it, because the clock of the person's computer can be wrong.
  const age = (await $.clock.now()) - Date.parse(str(head.updatedAt) || str(data.at))
  if (data.state !== 'asked' || typeof head.version !== 'number' || !(age <= START_FOR_MS)) return
  const save = async (state: Rec, ifVersion: unknown): Promise<unknown> => call($, 'claude-artifacts', 'db_write', { slug: await findPage($), ops: [{ op: 'merge', path, data: state, ifVersion }] })
  // The page may have written since the claim, and a newer request is not this one's to answer.
  const finish = async (state: Rec): Promise<void> => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const now = await readDoc($, path)
      if (now.data.at !== data.at) return
      if (await save(state, now.head.version).then(() => true, () => false)) return
    }
  }
  const texts: unknown[] = Array.isArray(data.texts) ? data.texts : []
  if (!texts.length || texts.length > MAX_START_TEXTS || !texts.every(t => typeof t === 'string' && t.trim() && t.length <= MAX_START_TEXT)) {
    await save({ state: 'failed', sentTexts: 0 }, head.version)
    return
  }
  const isMine = await save({ state: 'claimed', by: ownThread }, head.version).then(() => true, () => false)
  if (!isMine) return
  let sentTexts = 0
  try {
    for (const text of texts) {
      await call($, 'hearthbot', 'message_coordinator', { text })
      sentTexts++
    }
  } catch (error) {
    // An answer from the tool is a refusal. Without one the message may have arrived all the same.
    await finish({ state: String(error).includes('message_coordinator: ') ? 'failed' : 'unsure', sentTexts })
    return
  }
  await finish({ state: 'sent' })
}

// Threads the person handed to Claude: {thread id: {at, project, note?}}. Any awake thread of the project can pass one
// on, which also wakes a thread whose machine is off. The first to claim it in sync/handed sends it, and nothing is tried
// again after a claim. The page makes that document before it asks, so a claim always has a version to check.
async function sendHandoffs($: EngineInterface, savedAt: string, handoffs: Rec): Promise<void> {
  const age = (await $.clock.now()) - Date.parse(savedAt)
  if (!projectId || !ownThread || !(age <= START_FOR_MS)) return
  let isFirst = true
  for (const [id, value] of Object.entries(handoffs)) {
    const want = obj(value)
    const at = str(want.at)
    if (!at || want.project !== projectId || !id.startsWith(projectId.replace(/^chan_/, 'cmsg_'))) continue
    // Passing one on takes a while, and the person can take the next one back meanwhile.
    if (!isFirst && str(obj(obj((await readDoc($, 'sync/request')).data.handoffs)[id]).at) !== at) continue
    isFirst = false
    if (!(await claim($, 'sync/handed', id, at))) continue
    const triedAt = new Date(await $.clock.now()).toISOString()
    const state = await handOver($, id, handoffText(want.note)).then(() => 'sent', error => (String(error).includes('message_thread: ') || id === ownThread ? 'failed' : 'unsure'))
    // After sending, so that the message itself does not count as something new in the thread.
    const sentAt = new Date(await $.clock.now()).toISOString()
    await merge($, 'sync/handed', async () => ({ [id]: { at, state, by: ownThread, triedAt, sentAt } })).catch(() => undefined)
  }
}

// Threads of every project share the document, so a refused write may only mean that another card was answered.
async function claim($: EngineInterface, path: string, id: string, at: string, more: Rec = {}): Promise<boolean> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { head, data } = await readDoc($, path)
    if (typeof head.version !== 'number' || head.exists !== true || obj(data[id]).at === at) return false
    const ops = [{ op: 'merge', path, data: { [id]: { at, state: 'claimed', by: ownThread, ...more } }, ifVersion: head.version }]
    if (await call($, 'claude-artifacts', 'db_write', { slug: await findPage($), ops }).then(() => true, () => false)) return true
  }
  return false
}

// Claude lets a thread message any thread but its own, so its own gets the text as a prompt from this plugin.
async function handOver($: EngineInterface, id: string, text: string): Promise<void> {
  if (id !== ownThread) await call($, 'hearthbot', 'message_thread', { thread_id: id, text })
  else await Promise.race([$.prompt.submit({ text }), new Promise<void>(resolve => { $.clock.after(TAKE_MS, () => resolve()) })])
}

// Threads the person released on the page, or brought back: {thread id: {at, project, to: "off" | "on", sure?, hand?}}. Releasing is
// archiving, which turns the machine off. The session comes from Claude's own list, never from the page.
export async function sendReleases($: EngineInterface, savedAt: string, wants: Rec): Promise<void> {
  const age = (await $.clock.now()) - Date.parse(savedAt)
  if (!projectId || !ownThread || !(age <= START_FOR_MS)) return
  for (const [id, value] of Object.entries(wants)) {
    const want = obj(value)
    const at = str(want.at)
    const session = seen.sessions.get(id)
    const to = want.to === 'on' ? 'on' : 'off'
    if (!at || want.project !== projectId || !session) continue
    const isOwn = id === ownThread && to === 'off'
    if (isOwn && age < OTHERS_FIRST_MS) continue
    if (!(await claim($, 'sync/released', id, at, { to }))) continue
    const answer = (state: string): Promise<void> => merge($, 'sync/released', async () => ({ [id]: { at, state, to, by: ownThread } })).catch(() => undefined)
    // Nothing runs here once its own machine is off, so that answer goes first.
    if (isOwn) await answer('done')
    const state = await (to === 'on' ? bringBack($, id, session) : putOff($, id, session, want.sure === true, want.hand === true)).catch(() => 'failed')
    if (!isOwn || state !== 'done') await answer(state)
  }
}

async function bringBack($: EngineInterface, id: string, session: string): Promise<string> {
  await call($, 'claude-code-remote', 'unarchive_session', { session_id: session })
  seen.archived.delete(id)
  return 'done'
}

async function putOff($: EngineInterface, id: string, session: string, isSure = false, isByHand = false): Promise<string> {
  const now = obj(parseJson((await call($, 'claude-code-remote', 'get_session', { session_id: session })).join('\n')).ccr)
  const isArchived = now.session_status === 'SESSION_STATUS_ARCHIVED'
  const isWorking = now.session_status === 'SESSION_STATUS_RUNNING' || now.status_bucket === 'SESSION_STATUS_BUCKET_WORKING' || now.foreground_active === true
  // By itself, only a clear "idle" will do: one that Claude says nothing clear about stays on. What the person pressed stops only at work.
  const mayStop = !isWorking && (isByHand || now.session_status === 'SESSION_STATUS_IDLE')
  if (!isArchived && !mayStop && !isSure) return 'busy'
  if (!isArchived) await call($, 'claude-code-remote', 'archive_session', { session_id: session })
  seen.archived.add(id)
  const off = { is: 'disconnected', at: new Date(await $.clock.now()).toISOString(), active: obj(seen.threads.find(t => t.id === id)).lastActivity ?? '' }
  seen.machines[id] = off
  // Every count of the machines leaves it out from now on.
  await merge($, `projects/${projectId}`, async () => ({ machines: { [id]: off } })).catch(() => undefined)
  return 'done'
}

// When Claude's limit stopped a thread that has done nothing since, or nothing.
export function stoppedAt(row: Rec): string {
  const at = str(obj(row.error).at)
  if (obj(row.error).code !== LIMIT_CODE) return ''
  return ['ask', 'reply', 'status', 'card', 'event'].some(k => Date.parse(str(obj(row[k]).at)) > Date.parse(at)) ? '' : at
}

export function learn(old: Limit, { kind, on, at }: { kind: 'worked' | 'refused'; on: number; at: string }): Limit {
  if (on < 1) return old
  if (kind === 'refused') return { worked: Math.min(old.worked, on), refused: on, at }
  // More than the limit worked, so the limit is not known after all.
  return { worked: Math.max(old.worked, on), refused: on > old.refused ? 0 : old.refused, at }
}

// The machines that are on in all projects, main chats included, by what each project last reported.
export async function countOn($: EngineInterface, forMs = COUNT_FOR_MS): Promise<number> {
  const now = await $.clock.now()
  const isOn = (at: unknown): boolean => now - Date.parse(str(at)) <= forMs
  let on = 0
  let cursor = ''
  for (let page = 0; page < 5; page++) {
    const texts = await call($, 'claude-artifacts', 'db_list', { slug: await findPage($), collection: 'projects', ...(cursor ? { cursor } : {}) })
    for (const line of texts.slice(1).join('\n').split('\n')) {
      const data = obj(line.trim().startsWith('{') ? parseJson(line).data : undefined)
      on += Object.values(obj(data.machines)).map(obj).filter(m => m.is === 'connected' && isOn(m.at)).length
      if (obj(data.chat).on === true && isOn(obj(data.chat).at)) on++
    }
    cursor = str(parseJson(texts[0] ?? '').nextCursor)
    if (!cursor) break
  }
  return on
}

const limitOf = (data: Rec): Limit => ({ worked: Number(data.worked) || 0, refused: Number(data.refused) || 0, at: str(data.at) })

// After each report: what a refusal or a start says about the limit, and which threads of this project wait in the line,
// sync/queue = {thread id: {since, tries, triedAt?, project}}. The project's main chat waits under the project's id.
export async function lookAtLimit($: EngineInterface): Promise<void> {
  if (!projectId) return
  const now = await $.clock.now()
  const at = new Date(now).toISOString()
  const live = new Set(seen.threads.filter(t => t.resolved !== true && !seen.archived.has(str(t.id))).map(t => str(t.id)))
  const stopped = new Map(lastReport.filter(r => live.has(str(r.id)) && stoppedAt(r)).map(r => [str(r.id), stoppedAt(r)]))
  const chat = await call($, 'hearthbot', 'read_project_chat', CHAT_READ).then(x => parseJson(x.join('\n')).messages, () => undefined)
  const main = Array.isArray(chat) ? newest(chat.map(obj)) : undefined
  if (main && stoppedAt(main)) stopped.set(projectId, stoppedAt(main))
  const last = [...stopped.values()].sort().at(-1) ?? ''
  const known = (await readDoc($, 'sync/limit')).data
  const isRefused = last > str(known.seen) && now - Date.parse(last) <= REFUSED_FOR_MS
  if (isRefused || isJustStarted) {
    const [on, proven] = [await countOn($), isJustStarted ? await countOn($, PROOF_FOR_MS) : 0]
    await merge($, 'sync/limit', async () => {
      let limit = limitOf((await readDoc($, 'sync/limit')).data)
      if (isJustStarted) limit = learn(limit, { kind: 'worked', on: proven, at })
      if (isRefused) limit = learn(limit, { kind: 'refused', on, at })
      return { ...limit, ...(isRefused ? { seen: last } : {}) }
    })
    isJustStarted = false
  }
  const line = (await readDoc($, 'sync/queue')).data
  const change: Rec = {}
  for (const [id, since] of stopped) {
    const old = obj(line[id])
    const from = Date.parse(str(old.since))
    const asked = str(obj((id === projectId ? main : lastReport.find(r => r.id === id))?.ask).at)
    // Sent again after the line gave up: it starts anew. Sent again before that: it keeps its place, and the waits start over.
    if (!(Date.parse(since) - from < GIVE_UP_MS)) {
      if (now - Date.parse(since) < GIVE_UP_MS) change[id] = { since, tries: 0, project: projectId, ...(old.triedAt ? { triedAt: { __delete__: true } } : {}) }
    } else if (Date.parse(asked) > Math.max(from, Date.parse(str(old.triedAt)) || 0)) change[id] = { tries: 0, triedAt: asked }
  }
  for (const [id, value] of Object.entries(line)) {
    // A thread that was just nudged shows the nudge before it shows whether it started.
    const isTrying = now - Date.parse(str(obj(value).triedAt)) < 2 * 60_000 && (live.has(id) || id === projectId)
    if (obj(value).project === projectId && !stopped.has(id) && !isTrying && (id !== projectId || main)) change[id] = { __delete__: true }
  }
  if (Object.keys(change).length) await merge($, 'sync/queue', async () => change)
}

// The line's work, about once a minute in one awake thread of each project: make room when it is full, or start the thread
// that waited longest. A nudge that Claude refuses again uses no tokens.
export async function workQueue($: EngineInterface): Promise<void> {
  const now = await $.clock.now()
  if (!projectId || !ownThread || now - lineAt < LINE_MS) return
  lineAt = now
  const { head, data } = await readDoc($, 'sync/queue')
  const awake = obj(data._awake)
  const waits = Object.entries(data).filter(([id]) => !id.startsWith('_')).map(([id, v]): [string, Rec] => [id, obj(v)])
    .filter(([, w]) => now - Date.parse(str(w.since)) < GIVE_UP_MS).sort((a, b) => str(a[1].since).localeCompare(str(b[1].since)))
  if (!waits.length || typeof head.version !== 'number' || now - Date.parse(str(awake[projectId])) < LINE_MS) return
  const at = new Date(now).toISOString()
  const save = async (change: Rec, ifVersion: unknown): Promise<boolean> => call($, 'claude-artifacts', 'db_write', { slug: await findPage($), ops: [{ op: 'merge', path: 'sync/queue', data: change, ifVersion }] }).then(() => true, () => false)
  if (!(await save({ _awake: { [projectId]: at } }, head.version))) return
  // A card moved into or out of Resolved on the page may not have changed in Claude yet.
  const moves = obj((await readDoc($, 'sync/request')).data.moves)
  if (waits.every(([id]) => obj(moves[id]).resolved === true)) return
  const { refused } = limitOf((await readDoc($, 'sync/limit')).data)
  const on = await countOn($)
  // The last report can be hours old, and a thread may have been reopened since.
  const latestList = await listThreads($)
  seen = { ...latestList, machines: seen.machines }
  const isFull = refused > 0 && on >= refused
  // One step a minute in the whole account: an archived thread or a nudge.
  let hasStep = false
  const step = async (change: Rec): Promise<boolean> => {
    const latest = await readDoc($, 'sync/queue')
    if (!hasStep && now - Date.parse(str(latest.data._last)) < LINE_MS || Object.keys(change).some(id => !latest.data[id])) return false
    hasStep = await save({ _last: at, ...change }, latest.head.version)
    return hasStep
  }
  const rested = isFull ? resting(now).filter(t => obj(moves[str(t.id)]).resolved !== false) : []
  if (rested.length && (await mayMakeRoom($))) {
    if (!(await step({})) || (await makeRoom($, rested, at))) return
  }
  const gaps = refused > 0 && !isFull ? ROOM_GAPS : FULL_GAPS
  const isDue = (w: Rec): boolean => {
    const tries = Number(w.tries) || 0
    return now - Date.parse(str(w.triedAt) || str(w.since)) >= (gaps[Math.min(tries, gaps.length - 1)] ?? 0) * 60_000
  }
  const first = waits.find(([id, w]) => id !== ownThread && obj(moves[id]).resolved !== true && isDue(w) && (w.project === projectId || now - Date.parse(str(awake[str(w.project)])) < LINE_AWAKE_MS))
  if (!first || first[1].project !== projectId) return
  const [id, wait] = first
  // It may have gone on by itself, or been resolved, since the last report.
  const isMain = id === projectId
  const read = await call($, 'hearthbot', isMain ? 'read_project_chat' : 'read_thread', isMain ? CHAT_READ : { thread_id: id, limit: 30 })
  const messages = parseJson(read.join('\n')).messages
  const thread = seen.threads.find(t => t.id === id)
  if (!isMain && (!thread || thread.resolved === true || seen.archived.has(id)) || !stoppedAt(newest(Array.isArray(messages) ? messages.map(obj) : []))) {
    await merge($, 'sync/queue', async () => ({ [id]: { __delete__: true } }))
    return
  }
  if (!(await step({ [id]: { triedAt: at, tries: (Number(wait.tries) || 0) + 1 } }))) return
  if (id === projectId) await call($, 'hearthbot', 'message_coordinator', { text: NUDGE })
  else await call($, 'hearthbot', 'message_thread', { thread_id: id, text: NUDGE })
}

// The threads of this project that may be archived to make room, the one resolved longest ago first.
const resting = (now: number): Rec[] => seen.threads.filter(t => t.resolved === true && t.state !== 'working' && t.id !== ownThread && !seen.archived.has(str(t.id)) && obj(seen.machines[str(t.id)]).is === 'connected' && now - Date.parse(str(t.resolvedAt)) >= RESTED_MS)
  .sort((a, b) => str(a.resolvedAt).localeCompare(str(b.resolvedAt)))

// The person can switch this off in the page's options. When that can't be read, nothing is archived this time.
const mayMakeRoom = ($: EngineInterface): Promise<boolean> => readDoc($, 'prefs/options').then(x => x.data.room !== false, () => false)

// Archives one of them. The page can bring it back.
async function makeRoom($: EngineInterface, rested: Rec[], at: string): Promise<boolean> {
  for (const t of rested) {
    const id = str(t.id)
    if ((await putOff($, id, seen.sessions.get(id) ?? '').catch(() => 'failed')) !== 'done') continue
    await merge($, 'sync/released', async () => ({ [id]: { at, state: 'done', to: 'off', by: 'line' } })).catch(() => undefined)
    return true
  }
  return false
}

// How large the project's main chat is and when it was last used, which decides what starting a thread costs.
// Nothing (undefined) when it can't be told now, so the last answer stays.
// A thread's parent is the main chat that started it. A main chat can be replaced, and older threads then name the old one.
async function mainChat($: EngineInterface, threads: Rec[], sessions: Map<string, string>, archived: Set<string>): Promise<Rec | null | undefined> {
  const ask = async (id: string): Promise<Rec> => obj(parseJson((await call($, 'claude-code-remote', 'get_session', id ? { session_id: id } : {})).join('\n')).ccr)
  const isGone = (chat: Rec): boolean => chat.session_status === 'SESSION_STATUS_ARCHIVED'
  let id = str(await $.store.get('chat')) || str((await ask('')).parent_session_id)
  let chat = id ? await ask(id) : {}
  if (!id || isGone(chat)) {
    const others = threads.filter(t => !archived.has(str(t.id)) && t.id !== ownThread).map(t => sessions.get(str(t.id)) ?? '').filter(Boolean).slice(0, MAX_PARENTS)
    const found = (await Promise.all(others.map(x => ask(x).catch(() => ({}) as Rec)))).filter(x => str(x.parent_session_id)).sort((a, b) => str(b.created_at).localeCompare(str(a.created_at)))
    id = str(found[0]?.parent_session_id)
    chat = id ? await ask(id) : {}
  }
  const meta = obj(chat.external_metadata)
  const size = obj(meta.context_usage).used_tokens
  // In milliseconds. A chat that is working now has none.
  const endedAt = obj(meta.turn).ended_at ?? (chat.session_status === 'SESSION_STATUS_RUNNING' ? await $.clock.now() : undefined)
  if (!id || isGone(chat)) return null
  if (typeof size !== 'number' || typeof endedAt !== 'number') return undefined
  await $.store.set('chat', id)
  const bare = (model: unknown): string => str(model).replace(/\[.*\]$/, '')
  const machine = str(chat.connection_status) ? { on: chat.connection_status === 'connected', at: new Date(await $.clock.now()).toISOString() } : {}
  const usage = obj(meta.usage)
  const use = Object.keys(usage).length ? { use: { id: id.slice(-8), model: bare(meta.last_served_model) || bare(obj(chat.session_context).model), effort: str(obj(chat.session_context).effort_level), end: totals(usage), at: await $.clock.now() } } : {}
  return { size, endedAt: new Date(endedAt).toISOString(), isSameModel: bare(obj(chat.session_context).model) === bare(meta.last_served_model), ...machine, ...use }
}

// The page keeps the names the person gave there: {thread id: {title, at}}. A thread can only rename itself,
// and Claude refuses when the person already named it in Claude. The answer goes to sync/named for the page to show.
export async function rename($: EngineInterface, names: Rec): Promise<void> {
  const want = obj(names[ownThread])
  const title = str(want.title).trim()
  const at = str(want.at)
  if (!ownThread || !title || !at || (await $.store.get('named')) === at) return
  let isRenamed = title === ownTitle
  if (!isRenamed) {
    try {
      await call($, 'hearthbot', 'rename_thread', { title })
      isRenamed = true
      ownTitle = title
    } catch (error) {
      if (!/cannot change/i.test(String(error))) throw error
    }
  }
  await merge($, 'sync/named', async () => ({ [ownThread]: { at, isRenamed } }))
  await $.store.set('named', at)
}

// The model and effort the person picked on the page for a thread that already runs: {thread id: {at, model?, effort?, sure?}}.
// A thread can only change itself. "opus", "sonnet" and "haiku" are the newest of their kind. Nothing else is taken, and
// Fable, which can bill usage credits, only with "sure": the page sets it once the person ticked the box for it.
const FABLE = 'claude-fable-5-2'
const MODELS = ['opus', 'sonnet', 'haiku', 'claude-opus-5-5', 'claude-opus-5', 'claude-sonnet-5-5']
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max']
const RUN_FOR_MS = 30 * 24 * 60 * 60_000 // a thread may sleep for days before it runs again
let isSettingRun = false // looks can overlap, and one that comes in between would say that the change was refused
export async function setRun($: EngineInterface, runs: Rec, own = ownThread): Promise<boolean> {
  if (isSettingRun) return false
  isSettingRun = true
  try {
    return await changeRun($, runs, own)
  } finally {
    isSettingRun = false
  }
}
async function changeRun($: EngineInterface, runs: Rec, own: string): Promise<boolean> {
  const want = obj(runs[own])
  const at = str(want.at)
  const model = want.model === FABLE && want.sure === true ? FABLE : MODELS.find(m => m === want.model)
  const effort = EFFORTS.find(e => e === want.effort)
  if (!own || (!model && !effort) || !((await $.clock.now()) - Date.parse(at) <= RUN_FOR_MS)) return false
  const last = obj(await $.store.get('ran'))
  const say = async (answer: Rec): Promise<void> => {
    await merge($, 'sync/ran', async () => ({ [own]: answer }))
    await $.store.set('ran', { answer, isSaid: true })
  }
  if (obj(last.answer).at === at) {
    if (!last.isSaid) await say(obj(last.answer)) // it was done, but the page didn't hear of it
    return false
  }
  // A new machine has an empty store. What was done before must not undo a later pick in Claude.
  const { data } = await readDoc($, 'sync/ran')
  if (obj(data[own]).at === at) {
    await $.store.set('ran', { answer: data[own], isSaid: true })
    return false
  }
  // Noted first, so that a change Claude refuses is not tried again and again.
  const no = [...(model ? ['model'] : []), ...(effort ? ['effort'] : [])]
  const all = no.length
  await $.store.set('ran', { answer: { at, isDone: false, no: [...no] } })
  const set = async (key: string, tool: string, value: Rec): Promise<void> => {
    try {
      await call($, 'hearthbot', tool, value)
      no.splice(no.indexOf(key), 1)
    } catch {} // stays in "no"
  }
  if (model) await set('model', 'switch_model', { model })
  if (effort) await set('effort', 'set_effort_level', { effort })
  const answer = { at, isDone: !no.length, no }
  await $.store.set('ran', { answer })
  await say(answer).catch(() => {}) // the next look tries again
  return no.length < all
}

// Cards dragged into or out of Resolved: {thread id: {resolved, at}}. A thread can only resolve or reopen itself.
// A move made before the thread's latest turn is out of date, because the thread has something new.
async function move($: EngineInterface, moves: Rec): Promise<boolean> {
  const want = obj(moves[ownThread])
  const at = str(want.at)
  if (!ownThread || !at || typeof want.resolved !== 'boolean' || (await $.store.get('moved')) === at) return false
  if ((turnStartedAt || ownActiveAt) > Date.parse(at) || want.resolved === ownResolved) return false
  const isDone = await call($, 'hearthbot', 'set_thread_resolved', { resolved: want.resolved }).then(() => true, () => false)
  if (isDone) ownResolved = want.resolved
  await $.store.set('moved', at)
  await merge($, 'sync/moved', async () => ({ [ownThread]: { at, isDone } }))
  return isDone
}

async function findOwn($: EngineInterface, sessions: Map<string, string>, threads: Rec[]): Promise<void> {
  if (!ownThread) {
    const id = str(obj(parseJson((await call($, 'claude-code-remote', 'get_session', {})).join('\n')).ccr).id)
    ownThread = [...sessions].find(([, session]) => session === id)?.[0] ?? ''
  }
  const own = obj(threads.find(t => t.id === ownThread))
  ownTitle = str(own.title)
  ownResolved = own.resolved === true
  ownActiveAt = Date.parse(str(own.lastActivity)) || 0
}

// How full a context is, in percent of the point where Claude shortens it by itself, or of its whole size when it doesn't.
function fullness(meta: Rec): { full?: number } {
  const { used_tokens: used, max_tokens: max } = obj(meta.context_usage)
  const { enabled, threshold } = obj(meta.autocompact_state)
  const limit = enabled !== false && Number(threshold) > 0 ? Number(threshold) : Number(max)
  return typeof used === 'number' && limit > 0 ? { full: Math.min(100, Math.round((used / limit) * 100)) } : {}
}

// The model and effort a thread is set to.
const runsOn = (context: Rec): Rec => ({ model: str(context.model) || null, effort: str(context.effort_level) || null })

// Whether each thread's cloud machine is connected, as Claude says it. Of those not known, the newest are asked
// about: a machine that was off stays off until its thread does something. The answers have a field of their own, because threads
// on an older plugin replace the whole list of threads. An archived thread has no machine, and needs no question.
// The same answer says how full the thread's context is. That can't change while the machine is off, so one reading is kept.
async function lookAtMachines($: EngineInterface, threads: Rec[], sessions: Map<string, string>, archived: Set<string>, before: Rec, read: Rec): Promise<{ doing: Map<string, string>; machines: Rec; contexts: Rec }> {
  const doing = new Map<string, string>()
  const machines: Rec = {}
  const contexts: Rec = {}
  const at = new Date(await $.clock.now()).toISOString()
  const isKnownOff = (t: Rec): boolean => isOff(obj(before[str(t.id)]), t)
  for (const t of threads) if (archived.has(str(t.id)) && !isKnownOff(t)) machines[str(t.id)] = { is: 'disconnected', at, active: t.lastActivity }
  // A reading from before 0.36 has no model.
  const unknown = threads.filter(t => !archived.has(str(t.id)) && sessions.get(str(t.id)) && (t.state === 'working' || !isKnownOff(t) || !('model' in obj(read[str(t.id)]))))
  await Promise.all(unknown.slice(0, MAX_LOOKS).map(async t => {
    const id = str(t.id)
    const session = sessions.get(id)
    const now = await call($, 'claude-code-remote', 'get_session', { session_id: session }).then(x => obj(parseJson(x.join('\n')).ccr), () => ({}) as Rec)
    if (str(now.connection_status)) machines[id] = { is: str(now.connection_status), at, active: t.lastActivity }
    if (now.id) contexts[id] = { at, full: null, ...fullness(obj(now.external_metadata)), ...runsOn(obj(now.session_context)) } // null clears an older value, because the write is a merge
    doing.set(id, clip(str(now.task_summary), 200))
  }))
  return { doing, machines, contexts }
}

async function projectName($: EngineInterface, id: string): Promise<string> {
  const rows = await $.session.messages()
  if (!Array.isArray(rows)) return ''
  for (const row of rows) {
    const m = new RegExp(`<project id="${id}" name="([^"]+)"`).exec(row.text)
    if (m?.[1]) return plain(m[1])
  }
  return ''
}

// Every thread of the project. Claude lists the one that did something last first. So once a part of the list ends before
// this session's last look, the rest is as it was then. What changes without the thread doing something, such as its name, shows
// when the whole list is read again.
const WHOLE_MS = 10 * 60_000
const LIST_PARTS = 100
// A machine's clock can be a little off.
const CLOCK_MS = 5 * 60_000
type Listed = { threads: Rec[]; sessions: Map<string, string>; archived: Set<string>; isWhole: boolean }
let lastList: (Listed & { at: number; wholeAt: number }) | undefined
async function listThreads($: EngineInterface): Promise<Listed> {
  const now = await $.clock.now()
  const last = lastList && now - lastList.wholeAt < WHOLE_MS ? lastList : undefined
  const threads: Rec[] = []
  const sessions = new Map<string, string>()
  const archived = new Set<string>()
  let cursor = ''
  let isWhole = false
  for (let part = 0; part < LIST_PARTS && !isWhole; part++) {
    const data = parseJson((await call($, 'hearthbot', 'list_threads', cursor ? { limit: 100, cursor } : { limit: 100 })).join('\n'))
    for (const row of Array.isArray(data.sessions) ? data.sessions.map(obj) : []) {
      sessions.set(str(row.thread_id), str(row.session_id).replace(/^cse_/, 'session_'))
      if (row.status === 'archived') archived.add(str(row.thread_id))
      threads.push({ id: str(row.thread_id), title: str(row.title) || 'Untitled', state: str(row.state), resolved: row.resolved === true, lastActivity: str(row.last_activity_at), resolvedAt: str(row.resolved_at), createdAt: str(row.created_at) })
    }
    cursor = str(data.next_cursor)
    isWhole = !cursor
    const end = obj(threads.at(-1))
    if (!isWhole && last && Math.max(Date.parse(str(end.lastActivity)), Date.parse(str(end.resolvedAt)) || 0) < last.at - CLOCK_MS) break
  }
  if (!isWhole && last) for (const t of last.threads) {
    const id = str(t.id)
    if (sessions.has(id)) continue
    threads.push(t)
    sessions.set(id, last.sessions.get(id) ?? '')
    if (last.archived.has(id)) archived.add(id)
  }
  lastList = { threads, sessions, archived, isWhole, at: now, wholeAt: last && !isWhole ? last.wholeAt : now }
  return lastList
}

export async function report($: EngineInterface): Promise<string> {
  const listedAt = new Date(await $.clock.now()).toISOString()
  const { threads, sessions, archived, isWhole } = await listThreads($)
  await findOwn($, sessions, threads).catch(() => undefined)
  // A thread id starts with its project's id: cmsg_<24 characters><message>.
  const key = /^cmsg_(\w{24})/.exec(str(threads[0]?.id))?.[1]
  if (!key) return 'not in a project'
  const id = `chan_${key}`
  await findPage($, true)
  const name = await projectName($, id)
  const path = `projects/${id}`
  // Read messages only where something can have changed, and keep the rest from the last report.
  const known = new Map<string, Rec>()
  const { head: found, data: stored } = await readDoc($, path)
  const inProject = new Set((Array.isArray(stored.threads) ? stored.threads.map(obj) : []).map(t => str(t.id)))
  // One that is not in the project's document is new, or another thread found it asleep.
  const put = await findAsleep($, id, found.exists !== true || threads.some(t => !inProject.has(str(t.id)) && !asleep.rows.has(str(t.id))))
  // When the setting can't be read, the last one still counts, so that no reply is read again for nothing.
  const wanted = await readDoc($, 'prefs/reading').then(x => x.data.keep ?? KEEP, () => stored.keep)
  const keep = KEEPS.find(n => n === wanted) ?? KEEP
  for (const [id, row] of put.rows) if (row.raw) known.set(id, obj(row.raw))
  for (const r of Array.isArray(stored.raw) ? stored.raw.map(obj) : []) known.set(str(r.id), r)
  // When a thread that is open now was resolved: what waited then is done with. Kept until the thread was read.
  const ended = new Map([...(Array.isArray(stored.ended) ? stored.ended.map(obj) : []).map(t => [str(t.id), str(t.at)] as const), ...(Array.isArray(stored.threads) ? stored.threads.map(obj) : []).filter(t => t.resolved === true).map(t => [str(t.id), str(t.resolvedAt)] as const)])
  for (const t of threads) if (t.resolved !== true && put.rows.get(str(t.id))?.resolved === true && !ended.has(str(t.id))) ended.set(str(t.id), str(put.rows.get(str(t.id))?.resolvedAt))
  const notes: Rec = { ...Object.fromEntries([...put.rows].filter(([, r]) => r.off).map(([id, r]) => [id, { is: 'disconnected', at: r.off, active: r.lastActivity }])), ...obj(stored.machines) }
  const runs: Rec = { ...Object.fromEntries([...put.rows].filter(([, r]) => r.model).map(([id, r]) => [id, { model: r.model, effort: r.effort, full: r.full }])), ...obj(stored.contexts) }
  const isRight = (t: Rec): boolean => isSameThread(put.rows.get(str(t.id)), t)
  const hasOlder = listensOlder(obj(stored.reporters), Date.parse(listedAt))
  // Too many for the project's document, even with every reply shortened, are kept apart also when that is not what an older page or plugin knows.
  const isTight = (!put.canUse || hasOlder) && savedSize({ ...stored, threads, machines: {}, contexts: {}, raw: fit([...known.values()], 0) }) + threads.length * NOTES_SIZE > DOC_ROOM
  const canSleep = (t: Rec): boolean => isTight || (put.canUse && (t.resolved === true || !hasOlder))
  const isAsleep = (t: Rec): boolean => canSleep(t) && isRight(t)
  const awake = threads.filter(t => !isAsleep(t))
  const { doing, machines, contexts } = await lookAtMachines($, awake, sessions, archived, notes, runs)
  const chat = await mainChat($, threads, sessions, archived).catch(() => undefined)
  const nowMs = await $.clock.now()
  const raw: Rec[] = []
  // What the document holds beside the rows of messages, as it will be saved.
  let stay = awake
  const beside = (saved: Rec): Rec => {
    const ids = new Set(stay.map(t => str(t.id)))
    const own = (rows: Rec): Rec => Object.fromEntries(Object.entries(rows).filter(([id]) => ids.has(id)))
    return { ...saved, threads: stay, machines: own({ ...obj(saved.machines), ...machines }), contexts: own({ ...obj(saved.contexts), ...contexts }), chat: chat ?? saved.chat }
  }
  // A character takes 3 bytes at most.
  let room = roomBeside(beside(stored)) - savedSize(awake.filter(t => t.resolved !== true).map(t => known.get(str(t.id)) ?? 0))
  let settled = 0
  let left = 0
  let reads = 0
  for (const t of threads) {
    if (t.resolved === true) continue
    const old = known.get(str(t.id))
    const isSettled = nowMs - Date.parse(str(t.lastActivity)) > 120_000
    const key = readKey(t, keep)
    const hasRoom = old?.short === true && room >= keep * 3
    const isRead = t.state !== 'working' && isSettled && old?.key === key && !hasRoom
    if (isRead && isAsleep(t)) continue
    if (reads >= MAX_READS || isRead) {
      if (!isRead && isSettled) left++
      if (old) raw.push(old)
      continue
    }
    if (hasRoom) room -= keep * 3
    reads++
    try {
      const data = parseJson((await call($, 'hearthbot', 'read_thread', { thread_id: t.id, limit: 30 })).join('\n'))
      // Until the thread settles, a later report reads it again.
      const after = [ended.get(str(t.id)) ?? '', str(old?.after)].sort().at(-1)
      const row: Rec = { id: t.id, key: isSettled ? key : '', ...(after ? { after } : {}), ...newest(Array.isArray(data.messages) ? data.messages.map(obj) : [], str(old?.spark), keep, obj(old?.waits), after) }
      const session = sessions.get(str(t.id))
      if (session && (t.state === 'failed' || t.state === 'stopped')) row.end = await lastEnd($, session).catch(() => null)
      if (t.state === 'working') row.doing = doing.get(str(t.id)) ?? ''
      raw.push(old?.short === true && !hasRoom ? asBefore(row, old) : row)
      ended.delete(str(t.id))
      if (isSettled) settled++
    } catch {
      // The status alone is still worth reporting.
      if (old) raw.push(old)
    }
  }
  const rows = new Map(raw.map(r => [str(r.id), r]))
  const all = [...raw, ...threads.filter(t => t.resolved !== true && isAsleep(t) && !rows.has(str(t.id))).map(t => obj(put.rows.get(str(t.id))?.raw))]
  limitUntil = Math.max(limitUntil, pausedUntil(all, nowMs))
  const unread = threads.filter(t => t.resolved !== true && ended.get(str(t.id))).map(t => ({ id: t.id, at: ended.get(str(t.id)) }))
  // When its tokens can't be saved, the last totals stay, so that the next report counts them.
  if (chat?.use) await keepChat($, obj(chat.use), obj(obj(stored.chat).use), id).catch(() => { chat.use = obj(stored.chat).use })
  // First they are saved there, then they leave the project's document, so that a thread is always in one of the two.
  await putAsleep($, id, threads.filter(t => canSleep(t) && (t.resolved === true ? !isRight(t) : rows.has(str(t.id)) && !ended.get(str(t.id)))), { notes: { ...notes, ...machines }, runs: { ...runs, ...contexts }, sessions, rows, keep })
  stay = awake.filter(t => !isAsleep(t))
  const staying = new Set(stay.map(t => str(t.id)))
  // The notes of threads that are asleep go too, also those that an older plugin wrote again. Those of one that is back come back.
  const noted = (rows: Rec, before: Rec, old: unknown): Rec => Object.fromEntries(threads.map(t => str(t.id)).flatMap((id): [string, unknown][] => {
    if (!staying.has(id)) return id in obj(old) ? [[id, REMOVED]] : []
    const row = rows[id] ?? (id in obj(old) ? undefined : before[id])
    return row ? [[id, row]] : []
  }))
  let isSaved = false
  await merge($, path, async (exists, now) => {
    const checkedAt = new Date(await $.clock.now()).toISOString()
    // Reading takes seconds. When another thread has saved a newer list meanwhile, this one would put threads back to what they were.
    const ahead = Date.parse(str(now.listedAt)) - Date.parse(listedAt)
    const isOlder = ahead > 0 && ahead < AHEAD_MS
    const gone = forgotten(obj(now.reporters), ownThread, Date.parse(checkedAt))
    isSaved = !isOlder
    const listening = Object.fromEntries(Object.entries(obj(now.reporters)).filter(([id]) => !(id in gone)))
    const data: Rec = isOlder ? {} : { threads: stay, raw: fit(raw.filter(r => staying.has(str(r.id))), roomBeside(beside({ ...now, reporters: listening }))), ended: unread, keep, machines: noted(machines, notes, now.machines), contexts: noted(contexts, runs, now.contexts), plugin: VERSION, listedAt, checkedAt, trouble: null }
    // Its tokens are counted by now, so the totals must be saved, unless the other thread did that.
    if (chat !== undefined && (!isOlder || (chat?.use && JSON.stringify(now.chat) === JSON.stringify(stored.chat)))) data.chat = chat
    if (ownThread) data.reporters = { ...gone, [ownThread]: { v: VERSION, at: checkedAt, until: new Date(listenUntil(lastTurnAt, limitUntil)).toISOString(), sleeps: true } }
    if (name) data.name = name
    else if (!exists) data.name = `Project ${key.slice(-4)}`
    return data
  })
  // What woke up is in the project's document by now. What Claude's whole list no longer has was deleted.
  const inList = new Map(threads.map(t => [str(t.id), t]))
  if (isSaved) await forget($, id, [...put.rows.keys()].filter(x => { const t = inList.get(x); return t ? !isRight(t) : isWhole })).catch(() => undefined)
  projectId = id
  seen = { threads, sessions, archived, machines: { ...notes, ...machines } }
  lastReport = all
  await lookAtLimit($).catch(() => undefined)
  await updatePage($).catch(() => undefined)
  // More threads than one report reads, such as after a new setting. Each round settles at least one, so this ends.
  if (left && settled) $.clock.after(MORE_MS, () => { report($).catch(() => undefined) })
  return `reported ${threads.length} threads`
}

// Saves the threads that are asleep now to the documents for those. One is when its machine is off, or there is none, or Claude said
// nothing of it for a day. One that is not resolved also has to be quiet for a while, with its messages read. What can't be saved stays where it is.
async function putAsleep($: EngineInterface, project: string, threads: Rec[], { notes, runs, sessions, rows, keep }: { notes: Rec; runs: Rec; sessions: Map<string, string>; rows: Map<string, Rec>; keep: number }): Promise<void> {
  const now = await $.clock.now()
  const found: [string, Rec][] = []
  for (const t of threads) {
    const id = str(t.id)
    const [note, run, raw] = [obj(notes[id]), obj(runs[id]), rows.get(id)]
    const quiet = now - Math.max(Date.parse(str(t.lastActivity)) || 0, Date.parse(str(t.resolvedAt)) || 0)
    const isOn = note.is === 'connected' && now - Date.parse(str(note.at)) < COUNT_FOR_MS
    if (!isOff(note, t) && sessions.get(id) && (isOn || quiet < 24 * 60 * 60_000)) continue
    if (t.resolved !== true && (t.state === 'working' || quiet < REST_MS || raw?.key !== readKey(t, keep) || raw.short === true)) continue
    const more: Rec = { resolved: t.resolved === true, off: isOff(note, t) && note.at, model: run.model, effort: run.effort, full: run.full, raw: t.resolved !== true && raw }
    found.push([id, { ...Object.fromEntries(ROW_KEYS.map(k => [k, str(t[k])])), ...Object.fromEntries(Object.entries(more).filter(([, v]) => v)) }])
  }
  while (found.length) {
    let size = 0
    const count = found.findIndex(([, row]) => (size += savedSize(row)) > WRITE_ROOM)
    const some = found.splice(0, count < 0 ? found.length : Math.max(1, count))
    // Another thread may have done it meanwhile.
    const isThere = (old: unknown, row: Rec): boolean => isSameThread(old, row) && !!obj(old).off === !!row.off && obj(obj(old).raw).key === obj(row.raw).key
    if (!(await putRows($, `asleep/${project}`, ASLEEP_ROOM, saved => Object.fromEntries(some.filter(([id, row]) => !isThere(saved[id], row)).map(([id, row]) => [id, instead(saved[id], row)]))).then(() => true, () => false))) return
    for (const [id, row] of some) asleep.rows.set(id, row)
  }
}

// Takes threads out of there that are not asleep any more.
async function forget($: EngineInterface, project: string, ids: string[]): Promise<void> {
  if (!ids.length) return
  // One that another thread has just found asleep again has a newer row.
  await putRows($, `asleep/${project}`, ASLEEP_ROOM, saved => Object.fromEntries(ids.filter(id => saved[id] && isSameThread(saved[id], obj(asleep.rows.get(id)))).map(id => [id, REMOVED])))
  for (const id of ids) asleep.rows.delete(id)
}

// Failed reports in a row, in this session.
let misses = 0

// Reports, and lets the page know when that keeps failing. One failure alone is often gone at the next try.
// The page gets only the kind of failure: the error itself can hold anything.
export async function tryReport($: EngineInterface): Promise<string> {
  try {
    const text = await report($)
    misses = 0
    return text
  } catch (error) {
    if (++misses > 1) await saveTrouble($, String(error)).catch(() => undefined)
    throw error
  }
}

async function saveTrouble($: EngineInterface, error: string): Promise<void> {
  // The list of threads may be what failed, so the project comes from the session's own messages.
  const rows = projectId ? [] : await $.session.messages()
  const id = projectId || (Array.isArray(rows) ? rows : []).map(row => /<project id="(chan_\w{24})"/.exec(row.text)?.[1]).find(Boolean)
  if (!id || (await readDoc($, `projects/${id}`)).head.exists !== true) return
  const why = error.includes('list_threads: ') ? 'threads' : error.includes('db_write: ') ? 'save' : 'other'
  const at = new Date(await $.clock.now()).toISOString()
  await merge($, `projects/${id}`, async () => ({ trouble: { at, why } }))
}

// Another thread may write at the same moment: read the version and try again.
async function merge($: EngineInterface, path: string, make: (exists: boolean, now: Rec) => Promise<Rec>): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    const { head: found, data: now } = await readDoc($, path)
    const version = typeof found.version === 'number' && found.exists === true ? { ifVersion: found.version } : {}
    try {
      const data = await make(found.exists === true, now)
      if (!Object.keys(data).length) return
      await call($, 'claude-artifacts', 'db_write', { slug: await findPage($), ops: [{ op: 'merge', path, data, ...version }] })
      return
    } catch (error) {
      if (attempt >= 2) throw error
    }
  }
}

// The account's limits as Claude last reported them, and the tokens this session has used so far.
// Rows go to usage/<UTC date>, and on in usage/<UTC date>-2 once that is nearly full, under keys no other session writes. The page works out pace and forecast.
export async function reading($: EngineInterface): Promise<string> {
  const now = await $.clock.now()
  if (now - lastReadingAt < READING_MS) return 'too soon'
  lastReadingAt = now
  const { rateLimits } = await $.session.usage()
  noteFull(rateLimits.map(l => ({ used: l.percentUsed, resetsAt: l.resetsAt })))
  const self = obj(parseJson((await call($, 'claude-code-remote', 'get_session', {})).join('\n')).ccr)
  const used = obj(obj(self.external_metadata).usage)
  const row: Rec = { at: new Date(now).toISOString(), project: projectId, limits: rateLimits.map(l => ({ kind: l.kind, used: l.percentUsed, resetsAt: l.resetsAt ?? '' })) }
  if (turnAt) work.set(seconds(turnAt), Math.round((now - turnAt) / 1000))
  // Also when empty: it says that the plugin counts turns, so the page need not guess.
  const [turns, messages] = [[...work], [...wrote]]
  row.work = Object.fromEntries(turns)
  if (messages.length) row.you = Object.fromEntries(messages.map(at => [at, 1]))
  row.tokens = Object.fromEntries(['input_tokens', 'output_tokens', 'cache_write_tokens', 'cache_read_tokens'].map(k => [k, Number(used[k]) || 0]))
  const key = `${Math.floor(now / BUCKET_MS)}_${str(self.id).slice(-8)}`
  await putRows($, `usage/${new Date(now).toISOString().slice(0, 10)}`, USAGE_ROOM, () => ({ [key]: row }))
  savedWork.clear()
  for (const [at, took] of turns) {
    savedWork.set(at, took)
    if (work.get(at) === took) work.delete(at)
  }
  for (const at of messages) wrote.delete(at)
  return `read ${rateLimits.length} limits`
}

// A turn of this thread has ended. The reading after it can come too soon after the last one, so one more follows if needed.
function endTurn($: EngineInterface, now: number): void {
  if (!turnAt) return
  const at = seconds(turnAt)
  const took = Math.round((now - turnAt) / 1000)
  turnAt = 0
  if (Math.abs(took - (savedWork.get(at) ?? -Infinity)) <= CLOSE_S) work.delete(at)
  else work.set(at, took)
  if (work.size) readLater($, READING_MS + 1_000)
}

// One more reading, for turns that none has saved yet. When another reading came first, or it fails, it tries again a few times.
function readLater($: EngineInterface, wait: number, left = 3): void {
  if (isReadingLate) return
  isReadingLate = true
  $.clock.after(wait, async () => {
    if (projectId && work.size) await read($)
    isReadingLate = false
    if (projectId && work.size && left) readLater($, Math.max(0, lastReadingAt + READING_MS - (await $.clock.now())) + 1_000, left - 1)
  })
}

// Whether a prompt is a message that the project's owner has just sent in the thread.
export function isFromPerson(prompt: string): boolean {
  return [...prompt.matchAll(/<message\b([^>]*)>/g)].some(([, attrs = '']) => / trigger="true"/.test(attrs) && / from="human"/.test(attrs) && / trust="principal"/.test(attrs))
}

// Token use, for the page's Token use view. Each hour of a thread is one row in tokens/<UTC date>, under the key
// <hour>_<end of the session's id>:
//   { p: project, t: thread, n: requests, c: [[model, effort, skill, plugin, connector, agent, ...counts], ...], side }
// "side" is what only the session's total knows, such as writing a title: input, cache write, cache read, output.
// A main chat has t "", and its totals so far in "end".
const totals = (usage: Rec): number[] => ['input_tokens', 'cache_write_tokens', 'cache_read_tokens', 'output_tokens'].map(k => Number(usage[k]) || 0)
// A document holds 256 KB. Past this size a day goes on in <date>-2, <date>-3 and so on, and "more" says so.
const TOKENS_ROOM = 120_000
const USAGE_ROOM = 200_000

// The documents of a day, such as "tokens/2027-01-31".
async function readDay($: EngineInterface, day: string): Promise<{ path: string; head: Rec; data: Rec }[]> {
  const parts: { path: string; head: Rec; data: Rec }[] = []
  do {
    const path = `${day}${parts.length ? `-${parts.length + 1}` : ''}`
    parts.push({ path, ...(await readDoc($, path)) })
  } while (parts.at(-1)?.data.more === true)
  return parts
}
// Another thread may write at the same moment: read the versions and try again.
async function putRows($: EngineInterface, day: string, room: number, make: (saved: Rec) => Rec): Promise<Rec> {
  for (let attempt = 0; ; attempt++) {
    const parts = await readDay($, day)
    const rows = make(Object.assign({}, ...parts.map(p => p.data)))
    if (!Object.keys(rows).length) return rows
    const changes = new Map<string, Rec>()
    const change = (path: string, data: Rec): void => { changes.set(path, { ...changes.get(path), ...data }) }
    // Into the first part with room: what is taken out of one leaves some.
    const sizes = parts.map(p => savedSize(p.data))
    const pathOf = (n: number): string => `${day}${n ? `-${n + 1}` : ''}`
    for (const [key, row] of Object.entries(rows)) {
      const home = parts.find(p => key in p.data)
      if (home) {
        change(home.path, { [key]: row })
        continue
      }
      let n = sizes.findIndex(size => size <= room)
      if (n < 0) {
        n = sizes.push(0) - 1
        change(pathOf(n - 1), { more: true })
      }
      sizes[n]! += savedSize({ [key]: row })
      change(pathOf(n), { [key]: row })
    }
    const ops = [...changes].map(([path, data]) => {
      const head = parts.find(p => p.path === path)?.head
      return { op: 'merge', path, data, ...(head?.exists === true && typeof head.version === 'number' ? { ifVersion: head.version } : {}) }
    })
    try {
      await call($, 'claude-artifacts', 'db_write', { slug: await findPage($), ops })
      return rows
    } catch (error) {
      if (attempt >= 2) throw error
    }
  }
}

export async function keepTokens($: EngineInterface, from: Keeper, { project, thread }: { project: string; thread: string }): Promise<string> {
  const path = str((await $.session.info()).transcriptPath)
  if (!path) return 'no record'
  await from.look({
    names: async folder => (await $.fs.list(folder)).map(f => f.name),
    size: async file => (await $.fs.stat(file)).size,
    read: async (file, offset, length) => String(await $.fs.read(file, { offset, length })),
  }, path)
  const changed = from.changed()
  if (!changed.length) return 'nothing new'
  const self = obj(parseJson((await call($, 'claude-code-remote', 'get_session', {})).join('\n')).ccr)
  const session = str(self.id)
  if (!session) return 'no session'
  const keyOf = (hour: string): string => `${hour.slice(11)}_${session.slice(-8)}`
  const newest = changed.map(([hour]) => hour).sort().at(-1) ?? ''
  // Only the growth of "side" counts, from the first save on. A new machine may not have the whole record.
  const told = from.tally.total()
  const over = totals(obj(obj(self.external_metadata).usage)).map((n, i) => Math.max(0, n - (told[i] ?? 0)))
  const old = obj(await $.store.get('side'))
  const list = (v: unknown): number[] => over.map((_, i) => Number((Array.isArray(v) ? v : [])[i]) || 0)
  const isKnown = old.session === session
  const isSameHour = isKnown && old.hour === newest
  const before = list(old.now)
  const base = !isKnown ? over : isSameHour ? list(old.base) : list(old.base).map((n, i) => n + (before[i] ?? 0))
  const side = over.map((n, i) => Math.max(isSameHour ? before[i] ?? 0 : 0, n - (base[i] ?? 0)))
  const isSideSaved = !isKnown || newest >= str(old.hour)
  let count = 0
  for (const date of new Set(changed.map(([hour]) => hour.slice(0, 10)))) {
    const day = changed.filter(([hour]) => hour.startsWith(date))
    const rows = await putRows($, `tokens/${date}`, TOKENS_ROOM, saved => Object.fromEntries(day.filter(([hour, row]) => better(saved[keyOf(hour)] as Rec | undefined, row))
      .map(([hour, row]) => [keyOf(hour), { p: project, t: thread, ...row, ...(hour === newest && isSideSaved && side.some(Boolean) ? { side } : {}) }])))
    for (const [hour, row] of day) from.done(hour, row)
    if (newest.startsWith(date) && isSideSaved && (keyOf(newest) in rows || !isKnown)) await $.store.set('side', { session, hour: newest, base, now: side })
    count += Object.keys(rows).length
  }
  return `saved ${count} hours`
}

// What a main chat used since its totals were last seen: by a thread today, or by the last report.
export function chatRow(saved: Rec, use: Rec, last: Rec | undefined, project: string, hour: number): Rec {
  const id = str(use.id), end = use.end as number[]
  const seenBy = Object.entries(saved).filter(([key]) => key.slice(3).startsWith(`${id}_`)).map(([, row]) => obj(row)).sort((a, b) => Number(a.at) - Number(b.at)).at(-1)
  const old = seenBy ?? (last?.id === id ? last : undefined)
  if (!old || !Array.isArray(old.end) || Number(use.at) <= Number(old.at)) return {}
  const grown = end.map((n, i) => n - Number((old.end as number[])[i]))
  if (!grown.some(Boolean)) return {}
  // Totals that fall mean that the chat counts from 0 again.
  const added = grown.some(n => n < 0) ? grown.map(() => 0) : grown
  const key = `${String(hour).padStart(2, '0')}_${id}_${str(use.model)}_${str(use.effort)}`
  const entry = obj(saved[key]).c as unknown[][] | undefined
  const counts = [...added, 0, 0, 0].map((n, i) => n + (Number(entry?.[0]?.[6 + i]) || 0))
  return { [key]: { p: project, t: '', n: 0, c: [[str(use.model), str(use.effort), '', '', '', '', ...counts]], end, at: use.at } }
}

async function keepChat($: EngineInterface, use: Rec, last: Rec, project: string): Promise<void> {
  const at = new Date(Number(use.at))
  if (Array.isArray(last.end) && JSON.stringify(last.end) === JSON.stringify(use.end) && last.id === use.id) return
  await putRows($, `tokens/${at.toISOString().slice(0, 10)}`, TOKENS_ROOM, saved => chatRow(saved, use, last, project, at.getUTCHours()))
}

// The last request of a turn often comes within a minute of the last save, so a save that is too soon waits.
export async function saveTokens($: EngineInterface): Promise<string> {
  if (!projectId || !ownThread) return 'not in a thread'
  const now = await $.clock.now()
  const wait = lastTokensAt + TOKENS_MS - now
  if (wait > 0) {
    if (isTokenSaveDue) return 'waiting'
    isTokenSaveDue = true
    $.clock.after(wait, () => { isTokenSaveDue = false; lastTokensAt = 0; keep($) })
    return 'waiting'
  }
  lastTokensAt = now
  return keepTokens($, keeper, { project: projectId, thread: ownThread })
}

function keep($: EngineInterface): void {
  saveTokens($)
    .then(text => $.store.set('tokens', text))
    .catch(error => $.store.set('tokens', `failed: ${String(error).slice(0, 400)}`))
    .catch(() => undefined)
}

// Sparks: things to work on later, kept on the page instead of in threads of their own. A message that starts with
// "Spark:" or "Add the following sparks:" is saved here and never reaches Claude, so it uses no tokens.
const SPARK = /^\s*(?:(?:please\s+)?add\s+(?:(?:the|these|this|a|an|my|new|following)\s+)*)?sparks?\s*:/i
const BULLET = /^(\s*)(?:[-*\u2022]|\d+[.)])\s+(.*)$/
const MAX_SPARK = 4000
const MAX_TITLE = 100
// The most documents one save takes.
const MAX_SPARKS = 50

const plain = (text: string): string => text.replace(/&#39;/g, "'").replace(/&#34;|&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

// The items of a list, each with the indented lines under it. Any other line is something else, so nothing is taken.
function listed(lines: string[]): string[] | null {
  const first = BULLET.exec(lines.find(l => l.trim()) ?? '')
  if (!first) return [lines.join('\n')]
  const indent = (first[1] ?? '').length
  const out: string[] = []
  for (const line of lines) {
    if (!line.trim()) continue
    const bullet = BULLET.exec(line)
    if (bullet && (bullet[1] ?? '').length <= indent) out.push(bullet[2] ?? '')
    else if (line.search(/\S/) <= indent) return null
    else out[out.length - 1] += `\n${line.trim()}`
  }
  return out
}

// The sparks in a prompt, or null when Claude should read it: it asks for something else too, holds a file, or is not
// a message the person sent in a project thread.
export function sparks(prompt: string): { message: string; thread: string; project: string; items: string[] } | null {
  const project = /<project id="(chan_\w+)"/.exec(prompt)?.[1]
  const thread = /<thread ts="(cmsg_\w+)"/.exec(prompt)?.[1]
  const sent = [...prompt.matchAll(/<message\b([^>]*)>([\s\S]*?)<\/message>/g)].filter(m => / trigger="true"/.test(m[1] ?? ''))
  const [attrs, body] = [sent[0]?.[1] ?? '', sent[0]?.[2] ?? '']
  const message = / id="(cmsg_\w+)"/.exec(attrs)?.[1]
  // What the person typed is escaped, so a tag in it is something Claude added, such as a file.
  if (!project || !thread || !message || sent.length !== 1 || !/ from="human"/.test(attrs) || !/ trust="principal"/.test(attrs) || body.includes('<')) return null
  const lines = plain(body).replace(/\r\n?/g, '\n').trim().split('\n')
  if (!SPARK.test(lines[0] ?? '')) return null
  const parts: string[][] = []
  for (const line of lines) {
    if (SPARK.test(line)) parts.push([line.replace(SPARK, '')])
    else parts.at(-1)?.push(line)
  }
  const items: string[] = []
  for (const [head = '', ...rest] of parts) {
    const found = head.trim() ? [[head, ...rest].join('\n')] : listed(rest)
    if (!found) return null
    items.push(...found.map(x => x.trim()))
  }
  return items.length <= MAX_SPARKS && items.every(x => x && x.length <= MAX_SPARK) ? { message, thread, project, items } : null
}

// One document for each spark, named after its message, so a message that arrives twice is saved once.
async function saveSparks($: EngineInterface, { message, thread, project, items }: NonNullable<ReturnType<typeof sparks>>): Promise<void> {
  const now = await $.clock.now()
  const slug = await findPage($)
  const ops = (await Promise.all(items.map(async (text, n) => {
    const path = `sparks/${message}-${n + 1}`
    if ((await readDoc($, path)).head.exists === true) return []
    const line = text.split('\n')[0] ?? ''
    const title = line.length > MAX_TITLE ? `${line.slice(0, MAX_TITLE - 1)}\u2026` : line
    return [{ op: 'set', path, data: { title, text, kind: 'other', project, from: { where: 'thread', thread, message }, at: new Date(now).toISOString(), order: now + n, state: 'waiting' } }]
  }))).flat()
  if (ops.length) await call($, 'claude-artifacts', 'db_write', { slug, ops })
}

function read($: EngineInterface): Promise<unknown> {
  keep($)
  return reading($)
    .then(text => $.store.set('usage', text))
    .catch(error => $.store.set('usage', `failed: ${String(error).slice(0, 400)}`))
    .catch(() => undefined)
}

// The newest reading that any thread saved: when the limits that it says are used up reset.
async function learnFull($: EngineInterface, now: number): Promise<void> {
  // Yesterday's too, because during a limit there may be no new one after midnight.
  const days = await Promise.all([now, now - 24 * 60 * 60_000].map(ms => readDay($, `usage/${new Date(ms).toISOString().slice(0, 10)}`)))
  const rows = days.flat().flatMap(({ data }) => Object.values(data).map(obj)).sort((a, b) => Date.parse(str(a.at)) - Date.parse(str(b.at)))
  // The newest of each kind: a thread that has just started saves a reading without limits.
  const newest = new Map(rows.flatMap(row => (Array.isArray(row.limits) ? row.limits.map(obj) : [])).map(l => [str(l.kind), l]))
  noteFull([...newest.values()])
}

export async function refresh($: EngineInterface): Promise<void> {
  const now = await $.clock.now()
  const end = listenUntil(lastTurnAt, limitUntil)
  if (now > end) return
  // Work in another project can use up the limit, so what the other threads read counts too. A look near the end is enough.
  if (end - now <= 2 * REFRESH_MS) await learnFull($, now).catch(() => undefined)
  await tryReport($)
}

// Every report writes the project's document, and the page draws again for each. So one report runs at a time, and all
// that is asked for meanwhile is one more after it.
let reportNow: Promise<string> | undefined
let reportNext: Promise<string> | undefined
let reportSince = 0
// A report takes seconds. One that has not ended after this long never will, such as when a call got no answer: later ones no longer wait for it.
const REPORT_MAX_MS = 90_000
async function reportOnce($: EngineInterface): Promise<string> {
  const now = await $.clock.now()
  if (reportNow && now - reportSince > REPORT_MAX_MS) reportNow = reportNext = undefined
  if (!reportNow) {
    reportSince = now
    const mine: Promise<string> = tryReport($).finally(() => { if (reportNow === mine) reportNow = undefined })
    return (reportNow = mine)
  }
  const next: Promise<string> = (reportNext ??= reportNow.then(() => undefined, () => undefined).then(() => { if (reportNext === next) reportNext = undefined; return reportOnce($) }))
  return next
}

// How many times a second look was planned. A later one makes the earlier one needless: it comes after it and sees more.
let looks = 0
function schedule($: EngineInterface, delays: number[] = DELAYS_MS): void {
  $.clock.now().then(now => { lastTurnAt = now }).catch(() => undefined)
  const mine = delays.length > 1 ? ++looks : 0
  for (const ms of delays) {
    $.clock.after(ms, () => {
      if (mine && ms === delays.at(-1) && mine !== looks) return
      reportOnce($)
        .then(text => $.store.set('last', text))
        .catch(error => $.store.set('last', `failed: ${String(error).slice(0, 400)}`))
        .catch(() => undefined)
        .then(() => { if (projectId) read($) })
        .then(() => checkRequest($))
        .catch(() => undefined)
        .then(() => backUp($))
        .catch(() => undefined)
    })
  }
}

// Whether this project's finished work is to wait. The project is known from any of its threads: cmsg_<24 characters><message>.
export async function findHold($: EngineInterface): Promise<boolean> {
  const [{ data }, listed] = await Promise.all([readDoc($, 'prefs/hold'), call($, 'hearthbot', 'list_threads', { limit: 1 })])
  const threads = parseJson(listed.join('\n')).sessions
  const key = /^cmsg_(\w{24})/.exec(str(obj(Array.isArray(threads) ? threads[0] : undefined).thread_id))?.[1]
  return key !== undefined && obj(data.projects)[`chan_${key}`] === true
}

export const withHold = (made: PromptComposeResult, isOn: boolean): PromptComposeResult =>
  isOn ? { ...made, sections: [...made.sections, { id: 'control-center-sync:hold', scope: 'session', text: HOLD_TEXT }] } : made

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    isJustStarted = true
    schedule($)
    // Only where the project tools exist: elsewhere there is nothing to report.
    if (await $.fs.exists('/mnt/project-files')) {
      hold = findHold($)
      hold.catch(() => undefined)
      $.clock.every(POLL_MS, () => { checkRequest($).catch(() => undefined) })
      $.clock.every(REFRESH_MS, () => { refresh($).then(() => backUp($)).catch(() => undefined) })
    }
    return result
  })
  // One answer for the whole session, because a thread keeps the instructions it started with. Without one there is no rule.
  on('prompt.compose', async ($, e, next) => {
    const made = await next(e)
    if (!hold) return made
    // The tools can come after the session has started, so a look that failed is made once more.
    hold = hold.catch(() => findHold($)).catch(() => false)
    // What comes too late for the first turn doesn't count later either.
    hold = Promise.race([hold, $.clock.sleep(HOLD_WAIT_MS).then(() => false)])
    return withHold(made, await hold)
  })
  on('prompt.submit', async ($, e, next) => {
    if (isFromPerson(e.text)) wrote.add(seconds(await $.clock.now()))
    const found = e.attachments?.length ? null : sparks(e.text)
    // When saving fails, Claude gets the message, so nothing is lost.
    if (!found || !(await saveSparks($, found).then(() => true, () => false))) return next(e)
    await call($, 'hearthbot', 'react', { message_id: found.message, emoji: '\u2728' }).catch(() => undefined)
    return { drop: 'Saved to Sparks on Control Center' }
  })
  on('turn.start', async ($, e, next) => {
    turnStartedAt = await $.clock.now()
    if (e.agentId === undefined) turnAt = turnStartedAt
    const result = await next(e)
    schedule($)
    return result
  })
  // Progress moves during a turn, each time the thread ticks a step.
  on('tool.call', { tool: CHECKLIST_TOOL }, async ($, e, next) => {
    const result = await next(e)
    schedule($, [1_500])
    return result
  })
  // The engine measures after each turn and whenever a limit moves a whole point.
  on('session.measure', async ($, e, next) => {
    const result = await next(e)
    if (projectId && (e.changed.includes('rateLimits') || e.changed.includes('cost'))) read($)
    return result
  })
  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    if (e.agentId === undefined) {
      endTurn($, await $.clock.now())
      schedule($)
    }
    return result
  })
}
