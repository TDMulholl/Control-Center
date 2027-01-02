// Deletes the branches on GitHub whose work has been in main since before the newest two releases.
// Newer ones stay, because a fix after a release often goes on the branch it came from.
//   node scripts/branches.mjs
// .github/workflows/branches.yml runs it after each merge. It prints each branch with its last commit, which brings it back:
//   git push origin <commit>:refs/heads/<branch>
import { execFileSync, spawnSync } from 'node:child_process'

const KEPT_RELEASES = 2
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()

if (git('rev-parse', '--is-shallow-repository') === 'true') {
  console.error('Nothing deleted: this needs the whole history, or merged work looks unmerged and the other way round.')
  process.exit(1)
}
git('fetch', '--quiet', '--prune', 'origin', '+refs/heads/*:refs/remotes/origin/*')

const old = spawnSync('git', ['rev-parse', '--quiet', '--verify', `refs/remotes/origin/main~${KEPT_RELEASES}`], { encoding: 'utf8' }).stdout.trim()
const merged = old && git('for-each-ref', `--merged=${old}`, '--format=%(refname:lstrip=3) %(objectname)', 'refs/remotes/origin')
const branches = (merged || '').split('\n').filter(Boolean).map(line => line.split(' ')).filter(([name]) => name !== 'main' && name !== 'HEAD')

if (!branches.length) console.log('Nothing to delete.')
else {
  // The lease refuses a branch that someone pushed to since the fetch.
  const leases = branches.map(([name, commit]) => `--force-with-lease=refs/heads/${name}:${commit}`)
  // Printed first, because GitHub can refuse one branch and still delete the others.
  console.log(`Deleting ${branches.length} merged branches:`)
  for (const branch of branches) console.log(branch.join(' '))
  git('push', '--quiet', ...leases, 'origin', ...branches.map(([name]) => `:refs/heads/${name}`))
}
