import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, it } from 'vitest'

const digest = 'a'.repeat(64)
const live = {
  Key: 'v1/indexes/' + digest + '.json',
  LastModified: '2025-01-01',
  ETag: '"live"',
}
const indexes = Array.from({ length: 11 }, (_, i) => ({
  Key: 'v1/indexes/' + i.toString(16).padStart(64, '0') + '.json',
  LastModified: '2026-01-' + String(i + 1).padStart(2, '0'),
  ETag: '"index-' + i + '"',
}))

function prune({
  contents = [live, ...indexes],
  latest = digest,
  deployed = digest,
  failDelete = false,
} = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'search-prune-'))
  try {
    const mock = (name: string, script: string) => {
      writeFileSync(
        join(dir, name),
        '#!/usr/bin/env bash\nset -euo pipefail\n' + script,
        { mode: 0o755 }
      )
    }
    mock(
      'aws',
      `
      case "$1 $2" in
        'sts get-caller-identity') echo '012345678901' ;;
        's3api get-object') [[ "$6" == v1/latest ]]; printf '%s' "$LATEST" > "$7" ;;
        's3api list-objects-v2') [[ "$6" == v1/indexes/ ]]; echo "$CONTENTS" ;;
        's3api delete-object')
          [[ "$7" == --if-match ]]
          printf 'Delete %s %s\\n' "$6" "$8" >&2
          [[ "$FAIL_DELETE" == false ]]
          ;;
        *) exit 99 ;;
      esac
    `
    )
    mock(
      'curl',
      `
      while [[ "$1" != --output ]]; do shift; done
      printf '<meta name="portal-search-index" content="%s">' "$DEPLOYED" > "$2"
    `
    )
    mock('sleep', 'exit 0')
    return spawnSync(
      'bash',
      [resolve(import.meta.dirname, '../../prune-search-indexes.sh')],
      {
        encoding: 'utf8',
        timeout: 5000,
        env: {
          ...process.env,
          PATH: dir + ':' + process.env.PATH,
          DIGEST: digest,
          LATEST: latest,
          DEPLOYED: deployed,
          CONTENTS: JSON.stringify({ Contents: contents }),
          FAIL_DELETE: String(failDelete),
        },
      }
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

it('keeps the live index and nine newest production uploads regardless of listing order', () => {
  const result = prune({
    contents: [
      ...[...indexes].reverse(),
      { ...live, Key: 'v1/previews/preview-123-1-' + digest + '.json' },
      { ...live, Key: 'v1/indexes/other.json' },
      live,
    ],
  })
  expect(result.status).toBe(0)
  expect(result.stderr.match(/^Delete .+$/gm)).toEqual(
    indexes
      .slice(0, 2)
      .reverse()
      .map(({ Key, ETag }) => 'Delete ' + Key + ' ' + ETag)
  )
})

it('keeps every index if there are fewer than ten', () => {
  const result = prune({ contents: [live, ...indexes.slice(0, 8)] })
  expect(result.status).toBe(0)
  expect(result.stderr).toBe('')
})

it.each([
  ['pointer does not match', { latest: 'b'.repeat(64) }, 'does not match'],
  [
    'live HTML does not match',
    { deployed: 'b'.repeat(64) },
    'does not show',
  ],
  ['live index is missing', { contents: indexes }, 'index is missing'],
] as const)(
  'leaves all indexes intact when the %s',
  (_, options, diagnostic) => {
    const result = prune(options)
    expect(result.status).toBeGreaterThan(0)
    expect(result.stderr).not.toContain('Delete ')
    expect(result.stdout + result.stderr).toContain(diagnostic)
  }
)

it('reports a failed conditional delete and stops pruning', () => {
  const result = prune({ failDelete: true })
  expect(result.status).toBe(1)
  expect(result.stderr.match(/^Delete .+$/gm)).toHaveLength(1)
  expect(result.stdout).not.toContain('Pruned')
})
