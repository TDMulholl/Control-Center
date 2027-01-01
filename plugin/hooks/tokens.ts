// Counts the tokens in a thread's own record of its conversation. Only names and counts leave this file, never any text.
type Rec = Record<string, unknown>
// key: model, effort, skill, plugin, connector, agent. counts: input, cache write, cache read, output, written again after
// a break, read in a very long conversation, requests, and how much of the cache write was for five minutes only, if any.
// That costs less than the usual hour. Subagents do it.
export type Use = { at: number; key: string[]; counts: number[] }
export type Row = { n: number; c: unknown[][] }

// Claude keeps what it has read for an hour. After that, the next request writes it all again.
const BREAK_MS = 60 * 60_000
const LONG = 200_000
const SERVER = 4
const REQUESTS = 12
const NAME_LENGTH = 100
const obj = (v: unknown): Rec => (v !== null && typeof v === 'object' ? (v as Rec) : {})
const name = (v: unknown): string => (typeof v === 'string' ? v.slice(0, NAME_LENGTH) : '')
const count = (v: unknown): number => (typeof v === 'number' && v > 0 ? Math.round(v) : 0)

export class Tally {
  private uses = new Map<string, Use>()
  private rest = new Map<string, string>()
  private last = new Map<string, { at: number; size: number }>()

  // The next part of one file. Its last line may still be half written, so that waits for the next part.
  add(text: string, file: string): void {
    const lines = ((this.rest.get(file) ?? '') + text).split('\n')
    this.rest.set(file, lines.pop() ?? '')
    for (const line of lines) if (line.includes('"usage"') && line.includes('"assistant"')) this.read(line, file)
  }

  private read(line: string, file: string): void {
    let e: Rec
    try { e = obj(JSON.parse(line)) } catch { return }
    const message = obj(e.message), usage = obj(message.usage), id = name(e.requestId), at = Date.parse(name(e.timestamp))
    if (e.type !== 'assistant' || !id || !at || !name(message.model) || message.model === '<synthetic>') return
    const server = name(e.attributionMcpServer), known = this.uses.get(id)
    // A request has a line for each part of the answer. Only the part that calls a connector names it.
    if (known) { known.key[SERVER] ||= server; return }
    const input = count(usage.input_tokens), write = count(usage.cache_creation_input_tokens), read = count(usage.cache_read_input_tokens)
    const size = input + write + read, before = this.last.get(file)
    const cold = before && at - before.at > BREAK_MS && write > before.size / 2 ? write : 0
    this.last.set(file, { at, size })
    this.uses.set(id, {
      at,
      key: [name(message.model), name(e.effort), name(e.attributionSkill), name(e.attributionPlugin), server, name(e.attributionAgent)],
      counts: [input, write, read, count(usage.output_tokens), cold, size > LONG ? read : 0, 1, count(obj(usage.cache_creation).ephemeral_5m_input_tokens)],
    })
  }

  rows(): Map<string, Row> {
    const hours = new Map<string, Map<string, unknown[]>>()
    for (const { at, key, counts } of this.uses.values()) {
      const hour = new Date(at).toISOString().slice(0, 13).replace('T', ' ')
      const found = hours.get(hour) ?? new Map<string, unknown[]>()
      hours.set(hour, found)
      const k = JSON.stringify(key), old = found.get(k)
      found.set(k, [...key, ...counts.map((n, i) => n + (old ? Number(old[key.length + i]) : 0))])
    }
    return new Map([...hours].map(([hour, found]) => {
      const c = [...found.values()].map(x => (x.at(-1) ? x : x.slice(0, -1)))
      return [hour, { n: c.reduce((n, x) => n + Number(x[REQUESTS]), 0), c }]
    }))
  }

  // Input, cache write, cache read and output of everything counted.
  total(): number[] {
    const all = [0, 0, 0, 0]
    for (const { counts } of this.uses.values()) all.forEach((_, i) => { all[i]! += counts[i]! })
    return all
  }
}

// A thread on a new machine may have a shorter record, which must not replace a fuller one.
export const better = (old: Rec | undefined, fresh: Rec): boolean =>
  !old || Number(fresh.n) > Number(old.n) || (fresh.n === old.n && JSON.stringify(fresh.c) !== JSON.stringify(old.c))

// One read gives 4 MiB at most. A character cut at the edge takes a few bytes more, so a part is a little smaller.
const PART = 4 * 1024 * 1024 - 1024

// How to reach the files. The engine only lets its own interface be used where it was handed over.
export type Disk = { names: (folder: string) => Promise<string[]>; size: (file: string) => Promise<number>; read: (file: string, offset: number, length: number) => Promise<string> }

// Reads a thread's record and those of its subagents, each time only what was added.
export class Keeper {
  readonly tally = new Tally()
  private read = new Map<string, number>()
  private saved = new Map<string, string>()

  async look(disk: Disk, path: string): Promise<void> {
    const folder = `${path.replace(/\.jsonl$/, '')}/subagents`
    // The folder is there once the thread has used a subagent.
    const agents = await disk.names(folder).catch(() => [])
    for (const file of [path, ...agents.filter(a => /^agent-.*\.jsonl$/.test(a)).map(a => `${folder}/${a}`)]) {
      const size = await disk.size(file)
      let from = this.read.get(file) ?? 0
      if (size < from) from = 0
      while (from < size) {
        const length = Math.min(PART, size - from)
        this.tally.add(await disk.read(file, from, length), file)
        from += length
        this.read.set(file, from)
      }
    }
  }

  // The hours that changed since they were saved.
  changed(): [string, Row][] {
    return [...this.tally.rows()].filter(([hour, row]) => this.saved.get(hour) !== JSON.stringify(row.c))
  }

  done(hour: string, row: Row): void {
    this.saved.set(hour, JSON.stringify(row.c))
  }
}
