import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const workflow = fs.readFileSync(
  path.resolve(
    import.meta.dirname,
    '../../../.github/workflows/assets.yml'
  ),
  'utf8'
)

function stepScript(name: string) {
  const step = workflow.slice(workflow.indexOf(`- name: ${name}\n`))
  const start = step.indexOf('run: |\n') + 'run: |\n'.length
  const end = step.indexOf('\n\n', start)
  return step.slice(start, end).replace(/^ {10}/gm, '')
}

function run(
  script: string,
  cwd: string,
  env: Record<string, string> = {}
) {
  return spawnSync('bash', ['-e', '-c', script], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, ...env },
  }).status
}

describe('Require a version tag', () => {
  const script = stepScript('Require a version tag')

  it.each(['v11.19.1', 'v11.0.0-beta.3'])('accepts %s', (version) => {
    expect(run(script, os.tmpdir(), { ASSET_VERSION: version })).toBe(0)
  })

  it.each(['11.19.1', 'v11.19', 'v11.19.1/x', 'main', ''])(
    'rejects %j',
    (version) => {
      expect(run(script, os.tmpdir(), { ASSET_VERSION: version })).toBe(1)
    }
  )
})

describe('Require a tag on a release branch', () => {
  const script = stepScript('Require a tag on a release branch')
  let repo: string

  const git = (...args: string[]) =>
    spawnSync('git', args, { cwd: repo, encoding: 'utf8' }).stdout.trim()

  // Puts HEAD on a new commit that only the given remote branches contain
  function checkoutCommitOn(...branches: string[]) {
    git('commit', '--allow-empty', '-q', '-m', 'commit')
    const sha = git('rev-parse', 'HEAD')
    for (const branch of branches) {
      git('update-ref', `refs/remotes/origin/${branch}`, sha)
    }
  }

  beforeEach(() => {
    repo = fs.mkdtempSync(path.join(os.tmpdir(), 'release-tag-'))
    git('init', '-q')
    git('config', 'user.email', 'test@example.com')
    git('config', 'user.name', 'test')
  })

  afterEach(() => {
    fs.rmSync(repo, { recursive: true, force: true })
  })

  it.each([
    'release',
    'next',
    'beta',
    'alpha',
    '10.x',
    '10.5.x',
    '10.x.x',
  ])('accepts a commit on %s', (branch) => {
    checkoutCommitOn(branch)
    expect(run(script, repo)).toBe(0)
  })

  it('accepts a commit on main that is also on release', () => {
    checkoutCommitOn('main', 'release')
    expect(run(script, repo)).toBe(0)
  })

  it.each([
    'main',
    'v11.19.1',
    'release-x',
    'feature/release',
    '10.5',
    '10.x.y',
    'x.x',
  ])('rejects a commit only on %s', (branch) => {
    checkoutCommitOn(branch)
    expect(run(script, repo)).toBe(1)
  })
})
