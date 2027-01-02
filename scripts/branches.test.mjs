import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const SCRIPT = fileURLToPath(new URL('./branches.mjs', import.meta.url))
const temp = mkdtempSync(join(tmpdir(), 'branches-'))
after(() => rmSync(temp, { recursive: true }))

const ME = ['-c', 'user.name=Test', '-c', 'user.email=test', '-c', 'commit.gpgsign=false']
const git = (cwd, ...args) => execFileSync('git', [...ME, ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()

/** A GitHub stand-in and a clone of it. Each release merges the branches named for it into main, the way a batch does. */
let count = 0
function repository(...releases) {
  const hub = join(temp, `hub-${count}`)
  const clone = join(temp, `clone-${count++}`)
  git(temp, 'init', '-q', '--bare', '-b', 'main', hub)
  git(temp, 'clone', '-q', hub, clone)
  git(clone, 'checkout', '-q', '-B', 'main')
  commit(clone, 'start')
  git(clone, 'push', '-q', 'origin', 'main')
  for (const names of releases) {
    for (const name of names) branch(clone, name)
    const [batch, ...rest] = names
    git(clone, 'checkout', '-q', batch)
    for (const name of rest) git(clone, 'merge', '-q', '--no-ff', '-m', `Merge ${name}`, name)
    git(clone, 'push', '-q', 'origin', batch)
    git(clone, 'checkout', '-q', 'main')
    git(clone, 'merge', '-q', '--no-ff', '-m', `Merge pull request ${batch}`, batch)
    git(clone, 'push', '-q', 'origin', 'main')
  }
  return { hub, clone }
}
const commit = (clone, words) => git(clone, 'commit', '-q', '--allow-empty', '-m', words)
function branch(clone, name, from = 'main') {
  git(clone, 'checkout', '-q', '-b', name, from)
  commit(clone, `Work of ${name}`)
  git(clone, 'push', '-q', 'origin', name)
  git(clone, 'checkout', '-q', 'main')
}
const left = hub => git(hub, 'for-each-ref', '--format=%(refname:short)', 'refs/heads').split('\n')
const run = clone => spawnSync(process.execPath, [SCRIPT], { cwd: clone, encoding: 'utf8' })

test('deletes every branch of an older release, also those merged inside its batch', () => {
  const { hub, clone } = repository(['a', 'a1', 'a2'], ['b', 'b1'], ['c', 'c1'])
  const { status, stdout } = run(clone)
  assert.equal(status, 0)
  assert.deepEqual(left(hub), ['b', 'b1', 'c', 'c1', 'main'])
  assert.match(stdout, /Deleting 3 /)
  for (const name of ['a', 'a1', 'a2']) assert.match(stdout, new RegExp(`^${name} [0-9a-f]{40}$`, 'm'))
})

test('prints every commit, also when GitHub refuses one branch and deletes the others', () => {
  const { hub, clone } = repository(['a', 'a1', 'a2'], ['b'], ['c'])
  writeFileSync(join(hub, 'hooks', 'update'), '#!/bin/sh\n[ "$1" != refs/heads/a1 ]\n', { mode: 0o755 })
  const { status, stdout } = run(clone)
  assert.notEqual(status, 0)
  assert.deepEqual(left(hub), ['a1', 'b', 'c', 'main'])
  for (const name of ['a', 'a1', 'a2']) assert.match(stdout, new RegExp(`^${name} [0-9a-f]{40}$`, 'm'))
})

test('keeps work that is not in main, alone or on top of a branch that is deleted', () => {
  const { hub, clone } = repository(['a'], ['b'], ['c'])
  branch(clone, 'waiting')
  branch(clone, 'stacked', 'a')
  assert.equal(run(clone).status, 0)
  assert.deepEqual(left(hub), ['b', 'c', 'main', 'stacked', 'waiting'])
  assert.match(git(hub, 'log', '--format=%s', 'stacked'), /Work of stacked\nWork of a\n/)
})

test('keeps a branch that got a fix after its release', () => {
  const { hub, clone } = repository(['a'], ['b'], ['c'])
  git(clone, 'checkout', '-q', 'a')
  commit(clone, 'A fix')
  git(clone, 'push', '-q', 'origin', 'a')
  git(clone, 'checkout', '-q', 'main')
  assert.equal(run(clone).status, 0)
  assert.ok(left(hub).includes('a'))
})

test('goes by what GitHub has now, not by an old copy', () => {
  const { hub, clone } = repository(['a'], ['b'], ['c'])
  const other = join(temp, `other-${count}`)
  git(temp, 'clone', '-q', hub, other)
  git(other, 'checkout', '-q', 'a')
  commit(other, 'Pushed from elsewhere')
  git(other, 'push', '-q', 'origin', 'a')
  assert.equal(run(clone).status, 0)
  assert.ok(left(hub).includes('a'))
})

test('deletes nothing while there are only two releases, or nothing is old', () => {
  const young = repository(['a'])
  assert.equal(run(young.clone).status, 0)
  assert.deepEqual(left(young.hub), ['a', 'main'])
  const two = repository(['a'], ['b'])
  const { status, stdout } = run(two.clone)
  assert.equal(status, 0)
  assert.deepEqual(left(two.hub), ['a', 'b', 'main'])
  assert.match(stdout, /Nothing to delete/)
})

test('fails, and deletes nothing, without the whole history', () => {
  const { hub } = repository(['a'], ['b'], ['c'])
  const shallow = join(temp, `shallow-${count}`)
  git(temp, 'clone', '-q', '--depth', '1', `file://${hub}`, shallow)
  const { status, stderr } = run(shallow)
  assert.equal(status, 1)
  assert.match(stderr, /whole history/)
  assert.deepEqual(left(hub), ['a', 'b', 'c', 'main'])
})
