/**
 * Check that the npm versions a pull request adds to yarn.lock are at least as
 * old as the install age gate (`npmMinimalAgeGate` in .yarnrc.yml).
 *
 * Yarn applies the gate when it resolves a new version. This check applies the
 * same limit to every npm version that a change adds to yarn.lock, so a draft
 * pull request with a fresh version fails until the gate has cleared it.
 *
 * Usage: node ./scripts/tools/checkLockfileAge.mjs <base-ref>
 */

import { execFileSync } from 'node:child_process'
import { readFileSync, realpathSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const REPO_ROOT = path.resolve(import.meta.dirname, '../../../..')

const UNITS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
  w: 7 * 24 * 60 * 60 * 1000,
}

/**
 * "name@version" -> owner, reason and link. For versions that maintainers decided
 * to take before the gate cleared them. The check fails once an entry is older
 * than the gate or no longer in yarn.lock, so remove it then.
 */
export const acceptedEarlyVersions = {}

export function readAgeGate(yarnrc) {
  const match = /^npmMinimalAgeGate:\s*["']?([^"'\s#]+)["']?/m.exec(yarnrc)
  if (!match) {
    return { value: null, ms: 0 }
  }

  // A plain number is in minutes, like in Yarn
  const parts = /^(\d+)([smhdw])?$/.exec(match[1])
  if (!parts) {
    throw new Error(`Could not read npmMinimalAgeGate: ${match[1]}`)
  }
  return {
    value: match[1],
    ms: Number(parts[1]) * UNITS[parts[2] ?? 'm'],
  }
}

export function getLockedNpmVersions(lockfile) {
  const versions = new Set()
  for (const [, name, version] of lockfile.matchAll(
    /^ {2}resolution: "(@?[^@"]+)@npm:([^"]+)"$/gm
  )) {
    versions.add(`${name}@${version}`)
  }
  return versions
}

export function findAddedVersions({ baseLockfile, headLockfile }) {
  const base = getLockedNpmVersions(baseLockfile)
  return [...getLockedNpmVersions(headLockfile)].filter(
    (key) => !base.has(key)
  )
}

export function getRegistryUrl(name) {
  return `https://registry.npmjs.org/${name.replace(/\//g, '%2F')}`
}

async function fetchPublishTime(name, version) {
  const url = getRegistryUrl(name)
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`${url} responded with ${response.status}`)
  }
  const { time = {} } = await response.json()
  return time[version]
}

async function mapWithLimit(items, limit, callback) {
  const results = new Array(items.length)
  let next = 0
  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    async () => {
      while (next < items.length) {
        const index = next++
        results[index] = await callback(items[index])
      }
    }
  )
  await Promise.all(workers)
  return results
}

function splitKey(key) {
  const at = key.lastIndexOf('@')
  return [key.slice(0, at), key.slice(at + 1)]
}

export async function checkLockfileAge({
  baseLockfile,
  headLockfile,
  gateMs,
  now = Date.now(),
  accepted = acceptedEarlyVersions,
  getPublishTime = fetchPublishTime,
}) {
  const added = findAddedVersions({ baseLockfile, headLockfile })
  const locked = getLockedNpmVersions(headLockfile)
  const keys = [...new Set([...added, ...Object.keys(accepted)])].filter(
    (key) => locked.has(key)
  )

  const ages = new Map(
    await mapWithLimit(keys, 8, async (key) => {
      const publishedAt = await getPublishTime(...splitKey(key))
      const time = Date.parse(publishedAt)
      if (!publishedAt || Number.isNaN(time)) {
        throw new Error(`Could not find when ${key} was published.`)
      }
      return [key, { publishedAt, allowedFrom: time + gateMs }]
    })
  )
  const isTooNew = (key) => ages.get(key).allowedFrom > now

  return {
    checked: added.length,
    tooNew: added
      .filter((key) => isTooNew(key) && !accepted[key])
      .map((key) => ({
        key,
        publishedAt: ages.get(key).publishedAt,
        allowedFrom: new Date(ages.get(key).allowedFrom).toISOString(),
      })),
    stale: Object.keys(accepted).filter(
      (key) => !locked.has(key) || !isTooNew(key)
    ),
  }
}

async function main() {
  const baseRef = process.argv[2]
  if (!baseRef) {
    throw new Error(
      'Usage: node ./scripts/tools/checkLockfileAge.mjs <base-ref>'
    )
  }

  const baseLockfile = execFileSync(
    'git',
    ['show', `${baseRef}:yarn.lock`],
    {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    }
  )
  const headLockfile = readFileSync(
    path.join(REPO_ROOT, 'yarn.lock'),
    'utf8'
  )
  const gate = readAgeGate(
    readFileSync(path.join(REPO_ROOT, '.yarnrc.yml'), 'utf8')
  )
  const { checked, tooNew, stale } = await checkLockfileAge({
    baseLockfile,
    headLockfile,
    gateMs: gate.ms,
  })

  const acceptedKeys = Object.keys(acceptedEarlyVersions).filter(
    (key) => !stale.includes(key)
  )
  for (const key of acceptedKeys) {
    console.log(`accepted: ${key} ${acceptedEarlyVersions[key]}`)
  }

  if (stale.length > 0) {
    console.error(
      `\n${stale.join(', ')} is older than the install age gate or no longer in yarn.lock. Remove it from acceptedEarlyVersions.`
    )
  }

  if (tooNew.length > 0) {
    console.error(
      `\n${tooNew.length} npm version(s) added to yarn.lock are younger than the install age gate (${gate.value}):`
    )
    for (const { key, publishedAt, allowedFrom } of tooNew) {
      console.error(
        `  - ${key}, published ${publishedAt}, allowed from ${allowedFrom}`
      )
    }
    console.error(
      '\nWait until then, and run the check again. See docs/vulnerability-management.md.'
    )
  }

  if (stale.length > 0 || tooNew.length > 0) {
    process.exitCode = 1
    return
  }

  console.log(
    checked === 0
      ? 'No npm versions were added to yarn.lock.'
      : `All ${checked} npm version(s) added to yarn.lock are older than the install age gate (${gate.value ?? 'not set'})${acceptedKeys.length > 0 ? ', or accepted above' : ''}.`
  )
}

const invokedPath = process.argv[1]
if (
  invokedPath &&
  import.meta.url === pathToFileURL(realpathSync(invokedPath)).href
) {
  main().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
