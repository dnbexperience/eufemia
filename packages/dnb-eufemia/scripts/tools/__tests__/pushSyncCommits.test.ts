/**
 * Runs the scripts of the bundle-sync-commits and push-sync-commits actions
 * the way the sync workflows run them: the build job bundles its commits,
 * and the push job checks them and pushes them to the branch.
 */

import { execFileSync, spawnSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { load } from 'js-yaml'

const actions = path.resolve(__dirname, '../../../../../.github/actions')
const workflows = path.resolve(
  __dirname,
  '../../../../../.github/workflows'
)

type Step = { id?: string; name?: string; run?: string }

function readScript(action: string, isStep: (step: Step) => boolean) {
  const { runs } = load(
    readFileSync(path.join(actions, action, 'action.yml'), 'utf8')
  ) as { runs: { steps: Step[] } }
  const script = runs.steps.find(isStep)?.run
  if (!script) {
    throw new Error(`No script found in ${action}`)
  }
  return script
}

const bundleScript = readScript(
  'bundle-sync-commits',
  (step) => step.name === 'Bundle the commits'
)
const pushScript = readScript(
  'push-sync-commits',
  (step) => step.id === 'push'
)

// The allowed paths that a workflow gives push-sync-commits
function readAllowedPaths(workflow: string) {
  const { jobs } = load(
    readFileSync(path.join(workflows, workflow), 'utf8')
  ) as {
    jobs: Record<
      string,
      { steps: { uses?: string; with?: Record<string, string> }[] }
    >
  }
  const allowedPaths = Object.values(jobs)
    .flatMap(({ steps }) => steps)
    .find(({ uses }) => uses === './.github/actions/push-sync-commits')
    ?.with?.['allowed-paths']
  if (!allowedPaths) {
    throw new Error(`No allowed paths found in ${workflow}`)
  }
  return allowedPaths
}

// The paths that the build job of the flag sync adds to its commit
function readFlagSyncPaths() {
  const { env: workflowEnv, jobs } = load(
    readFileSync(path.join(workflows, 'country-flags-sync.yml'), 'utf8')
  ) as {
    env: Record<string, string>
    jobs: Record<string, { steps: Step[] }>
  }
  const script = Object.values(jobs)
    .flatMap(({ steps }) => steps)
    .find(({ id }) => id === 'commit')?.run
  if (!script) {
    throw new Error('No commit step found in country-flags-sync.yml')
  }
  const syncPaths = workflowEnv.SYNC_PATHS.split(/\s+/).filter(Boolean)
  const globs = [...script.matchAll(/':\(glob\)([^']+)'/g)].map(
    ([, glob]) => glob
  )
  return { syncPaths, globs }
}

let root: string

// No user or system git config, no GIT_* variables from a git hook that runs
// the tests, and a `gh` that does nothing for `gh auth setup-git`
function env(extra: Record<string, string> = {}) {
  return {
    ...Object.fromEntries(
      Object.entries(process.env).filter(
        ([key]) => !key.startsWith('GIT_')
      )
    ),
    HOME: path.join(root, 'home'),
    GIT_CONFIG_NOSYSTEM: '1',
    PATH: `${path.join(root, 'bin')}${path.delimiter}${process.env.PATH}`,
    ...extra,
  }
}

function git(cwd: string, ...args: string[]) {
  return execFileSync('git', args, {
    cwd,
    env: env(),
    encoding: 'utf8',
    stdio: 'pipe',
  }).trim()
}

function commit(
  repo: string,
  file: string,
  content: string,
  message: string
) {
  mkdirSync(path.dirname(path.join(repo, file)), { recursive: true })
  writeFileSync(path.join(repo, file), content)
  git(repo, 'add', file)
  git(repo, 'commit', '-q', '-m', message)
}

// The remote has `main`, and the `sync` branch with a commit of its own.
// The build job has checked out `sync`.
function setUp() {
  const origin = path.join(root, 'origin.git')
  const seed = path.join(root, 'seed')
  const build = path.join(root, 'build')
  git(root, 'init', '-q', '--bare', origin)
  git(root, 'init', '-q', seed)
  commit(seed, 'allowed/a.txt', 'a', 'Add an allowed file')
  commit(seed, 'other/b.txt', 'b', 'Add another file')
  git(seed, 'push', '-q', origin, 'HEAD:refs/heads/main')
  git(seed, 'switch', '-q', '-c', 'sync')
  commit(seed, 'allowed/s.txt', 's', 'Start the sync branch')
  git(seed, 'push', '-q', origin, 'sync')
  git(seed, 'switch', '-q', 'main')
  git(root, 'clone', '-q', '--branch', 'sync', origin, build)
  return { origin, seed, build, base: git(build, 'rev-parse', 'HEAD') }
}

// Another branch on the remote, with a change outside the allowed paths
function addFeatureBranch({
  origin,
  seed,
  build,
}: ReturnType<typeof setUp>) {
  git(seed, 'switch', '-q', '-c', 'feature')
  commit(seed, 'other/b.txt', 'feature', 'Change another file')
  git(seed, 'push', '-q', origin, 'feature')
  git(seed, 'switch', '-q', 'main')
  git(build, 'fetch', '-q', 'origin')
  return git(build, 'rev-parse', 'origin/feature')
}

type PushOptions = {
  // The commit the build job's own commits start on
  base?: string
  branch?: string
  // The branch tip the build job read
  remoteSha?: string
  // The commit the workflow run started from
  githubSha?: string
  allowedPaths?: string
}

function bundleAndPush(
  { origin, build, base: branchTip }: ReturnType<typeof setUp>,
  {
    base = branchTip,
    branch = 'sync',
    remoteSha = branchTip,
    githubSha = '',
    allowedPaths = 'allowed',
  }: PushOptions = {}
) {
  const buildTemp = path.join(root, 'build-temp')
  const pushTemp = path.join(root, 'push-temp')
  const push = path.join(root, 'push')
  mkdirSync(buildTemp)
  mkdirSync(pushTemp)

  execFileSync(
    'bash',
    ['--noprofile', '--norc', '-eo', 'pipefail', '-c', bundleScript],
    {
      cwd: build,
      env: env({ RUNNER_TEMP: buildTemp, BASE: base, FILES: '' }),
      stdio: 'pipe',
    }
  )

  // The artifact upload and download
  cpSync(
    path.join(buildTemp, 'sync-commits'),
    path.join(pushTemp, 'sync-commits'),
    { recursive: true }
  )

  git(root, 'clone', '-q', origin, push)
  return spawnSync(
    'bash',
    ['--noprofile', '--norc', '-eo', 'pipefail', '-c', pushScript],
    {
      cwd: push,
      env: env({
        RUNNER_TEMP: pushTemp,
        GITHUB_OUTPUT: path.join(root, 'github-output'),
        GITHUB_SHA: githubSha,
        GH_TOKEN: 'token',
        BRANCH: branch,
        REMOTE_SHA: remoteSha,
        ALLOWED_PATHS: allowedPaths,
        VERIFY: '',
        GIT_NAME: '',
        GIT_EMAIL: '',
      }),
      encoding: 'utf8',
    }
  )
}

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), 'push-sync-commits-'))
  mkdirSync(path.join(root, 'home'))
  mkdirSync(path.join(root, 'bin'))
  writeFileSync(
    path.join(root, 'home', '.gitconfig'),
    '[user]\n\tname = Tests\n\temail = tests@example.com\n[init]\n\tdefaultBranch = main\n'
  )
  writeFileSync(path.join(root, 'bin', 'gh'), '#!/bin/sh\nexit 0\n', {
    mode: 0o755,
  })
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

describe('push-sync-commits', () => {
  it('pushes commits that change only the allowed paths', () => {
    const repo = setUp()
    commit(
      repo.build,
      'allowed/a.txt',
      'updated',
      'Update the allowed file'
    )

    const result = bundleAndPush(repo)

    expect(result.stdout).not.toContain('::error::')
    expect(result.status).toBe(0)
    expect(git(repo.origin, 'show', 'sync:allowed/a.txt')).toBe('updated')
  }, 30_000)

  it('rejects commits that change a file outside the allowed paths', () => {
    const repo = setUp()
    commit(repo.build, 'other/b.txt', 'changed', 'Change another file')

    const result = bundleAndPush(repo)

    expect(result.stdout).toContain(
      '::error::The commits change files outside the allowed paths:'
    )
    expect(result.status).toBe(1)
    expect(git(repo.origin, 'rev-parse', 'sync')).toBe(repo.base)
  }, 30_000)

  // A later step must not be able to load a rejected change, such as a local
  // action
  it('leaves a rejected change out of the working tree', () => {
    const repo = setUp()
    commit(
      repo.build,
      '.github/actions/x/action.yml',
      'changed',
      'Change an action'
    )

    const result = bundleAndPush(repo)

    expect(result.stdout).toContain(
      '::error::The commits change files outside the allowed paths:'
    )
    expect(result.status).toBe(1)
    expect(
      existsSync(path.join(root, 'push', '.github/actions/x/action.yml'))
    ).toBe(false)
  }, 30_000)

  // Test files next to the screenshots would run in CI
  it.each([
    ['tokens-sync.yml', 'packages/dnb-eufemia/src/components/x'],
    [
      'country-flags-sync.yml',
      'packages/dnb-eufemia/src/components/country-flag',
    ],
  ])(
    'allows only screenshots in __image_snapshots__ in %s',
    (workflow, component) => {
      const repo = setUp()
      const snapshots = `${component}/__tests__/__image_snapshots__`
      commit(repo.build, `${snapshots}/x.png`, 'png', 'Add a screenshot')
      commit(repo.build, `${snapshots}/x.test.ts`, 'test', 'Add a test')

      const result = bundleAndPush(repo, {
        allowedPaths: readAllowedPaths(workflow),
      })

      expect(result.stdout).toContain(
        `::error::The commits change files outside the allowed paths:\n${snapshots}/x.test.ts\n`
      )
      expect(result.status).toBe(1)
    },
    30_000
  )

  // The build job and the push job each list the files of a flag sync
  it('allows every path that the flag sync commits', () => {
    const { syncPaths, globs } = readFlagSyncPaths()
    const allowedPaths = readAllowedPaths('country-flags-sync.yml')
    expect(globs.length).toBeGreaterThan(0)
    expect(allowedPaths.split('\n').filter(Boolean)).toEqual(
      expect.arrayContaining([...syncPaths, ...globs])
    )

    const repo = setUp()
    for (const glob of globs) {
      const file = glob.replace(/\*+/g, 'x')
      commit(repo.build, file, 'png', `Add ${file}`)
    }

    const result = bundleAndPush(repo, { allowedPaths })

    expect(result.stdout).not.toContain('::error::')
    expect(result.status).toBe(0)
  }, 30_000)

  // git log lists no files for a merge commit, so without this rule a merge
  // could change any file
  it('rejects a merge commit', () => {
    const repo = setUp()
    git(repo.build, 'switch', '-q', '-c', 'side')
    commit(repo.build, 'allowed/c.txt', 'c', 'Add a file on a side branch')
    git(repo.build, 'switch', '-q', 'sync')
    commit(
      repo.build,
      'allowed/a.txt',
      'updated',
      'Update the allowed file'
    )
    git(repo.build, 'merge', '-q', '--no-ff', '--no-commit', 'side')
    writeFileSync(
      path.join(repo.build, 'other/b.txt'),
      'changed in the merge'
    )
    git(repo.build, 'add', 'other/b.txt')
    git(repo.build, 'commit', '-q', '-m', 'Merge the side branch')

    const result = bundleAndPush(repo)

    expect(result.stdout).toContain(
      '::error::The commits include a merge commit'
    )
    expect(result.status).toBe(1)
    expect(git(repo.origin, 'rev-parse', 'sync')).toBe(repo.base)
  }, 30_000)

  it('rejects commits that start on another branch', () => {
    const repo = setUp()
    const base = addFeatureBranch(repo)
    git(repo.build, 'switch', '-q', '--detach', base)
    commit(
      repo.build,
      'allowed/a.txt',
      'updated',
      'Update the allowed file'
    )

    const result = bundleAndPush(repo, { base })

    expect(result.stdout).toContain('::error::The commits start on')
    expect(result.status).toBe(1)
    expect(git(repo.origin, 'rev-parse', 'sync')).toBe(repo.base)
  }, 30_000)

  // The build job rebases the existing branch when main has moved
  it('pushes commits on the existing branch rebased onto main', () => {
    const repo = setUp()
    commit(repo.seed, 'other/b.txt', 'main moved', 'Change main')
    git(repo.seed, 'push', '-q', repo.origin, 'main')
    git(repo.build, 'fetch', '-q', 'origin')
    git(repo.build, 'rebase', '-q', 'origin/main')
    const base = git(repo.build, 'rev-parse', 'HEAD')
    commit(
      repo.build,
      'allowed/a.txt',
      'updated',
      'Update the allowed file'
    )

    const result = bundleAndPush(repo, { base })

    expect(result.stdout).not.toContain('::error::')
    expect(result.status).toBe(0)
    expect(git(repo.origin, 'show', 'sync:allowed/a.txt')).toBe('updated')
    expect(git(repo.origin, 'show', 'sync:allowed/s.txt')).toBe('s')
    expect(git(repo.origin, 'show', 'sync:other/b.txt')).toBe('main moved')
    expect(git(repo.origin, 'rev-list', '--count', 'main..sync')).toBe('2')
  }, 30_000)

  // Only the files of the build job's rebase are checked, so the push job
  // pushes its own rebase of the branch
  it('pushes its own rebase of the existing branch', () => {
    const repo = setUp()
    commit(repo.seed, 'other/b.txt', 'main moved', 'Change main')
    git(repo.seed, 'push', '-q', repo.origin, 'main')
    git(repo.build, 'fetch', '-q', 'origin')
    git(repo.build, 'rebase', '-q', 'origin/main')
    git(repo.build, 'commit', '-q', '--amend', '-m', 'Another message')
    const base = git(repo.build, 'rev-parse', 'HEAD')
    commit(
      repo.build,
      'allowed/a.txt',
      'updated',
      'Update the allowed file'
    )

    const result = bundleAndPush(repo, { base })

    expect(result.stdout).not.toContain('::error::')
    expect(result.status).toBe(0)
    expect(git(repo.origin, 'log', '--format=%s', 'main..sync')).toBe(
      'Update the allowed file\nStart the sync branch'
    )
  }, 30_000)

  it('rejects a branch that moved since the build job read it', () => {
    const repo = setUp()
    git(repo.seed, 'switch', '-q', 'sync')
    commit(repo.seed, 'allowed/h.txt', 'h', 'Add a commit by hand')
    git(repo.seed, 'push', '-q', repo.origin, 'sync')
    const human = git(repo.seed, 'rev-parse', 'HEAD')
    git(repo.seed, 'switch', '-q', 'main')
    commit(
      repo.build,
      'allowed/a.txt',
      'updated',
      'Update the allowed file'
    )

    const result = bundleAndPush(repo)

    expect(result.stderr).toContain('stale info')
    expect(result.status).not.toBe(0)
    expect(git(repo.origin, 'rev-parse', 'sync')).toBe(human)
  }, 30_000)

  it('pushes a new branch that starts on main', () => {
    const repo = setUp()
    git(repo.build, 'switch', '-q', '-c', 'new-sync', 'origin/main')
    const base = git(repo.build, 'rev-parse', 'HEAD')
    commit(
      repo.build,
      'allowed/a.txt',
      'updated',
      'Update the allowed file'
    )

    const result = bundleAndPush(repo, {
      base,
      branch: 'new-sync',
      remoteSha: '',
    })

    expect(result.stdout).not.toContain('::error::')
    expect(result.status).toBe(0)
    expect(git(repo.origin, 'show', 'new-sync:allowed/a.txt')).toBe(
      'updated'
    )
  }, 30_000)

  // The design tokens, run from another branch into a new output branch
  it('pushes a new branch that starts on the commit the run started from', () => {
    const repo = setUp()
    const base = addFeatureBranch(repo)
    git(repo.build, 'switch', '-q', '--detach', base)
    commit(
      repo.build,
      'allowed/a.txt',
      'updated',
      'Update the allowed file'
    )

    const result = bundleAndPush(repo, {
      base,
      branch: 'new-sync',
      remoteSha: '',
      githubSha: base,
    })

    expect(result.stdout).not.toContain('::error::')
    expect(result.status).toBe(0)
    expect(git(repo.origin, 'show', 'new-sync:allowed/a.txt')).toBe(
      'updated'
    )
  }, 30_000)
})
