import fs from 'node:fs'
import path from 'node:path'
import type { TestModule } from 'vitest/node'
import { toSnapshotBaseName } from './snapshotNames.ts'

const SCREENSHOT_TEST_FILE = /\.screenshot\.test\.[jt]sx?$/
const SNAPSHOT_FILE = /^(.+)-\d+\.png$/

/**
 * Lists the snapshots in `__image_snapshots__` that no registered test
 * produces. Skipped and filtered tests still count as registered, and a
 * directory is only checked when every screenshot test file next to it
 * was collected without errors, so partial runs never flag snapshots.
 */
export function findObsoleteSnapshots(
  modules: ReadonlyArray<TestModule>
): string[] {
  const baseNamesByDir = new Map<string, Set<string>>()
  const collectedFiles = new Set<string>()
  const incompleteDirs = new Set<string>()

  for (const mod of modules) {
    if (!mod.moduleId) {
      continue
    }

    const dir = path.dirname(mod.moduleId)
    const tests = Array.from(mod.children.allTests())

    if (mod.errors().length > 0 || tests.length === 0) {
      incompleteDirs.add(dir)
      continue
    }

    collectedFiles.add(mod.moduleId)

    const baseNames = baseNamesByDir.get(dir) ?? new Set<string>()
    for (const test of tests) {
      baseNames.add(toSnapshotBaseName(test.fullName.split(' > ')))
    }
    baseNamesByDir.set(dir, baseNames)
  }

  const obsolete: string[] = []

  for (const [dir, baseNames] of baseNamesByDir) {
    if (incompleteDirs.has(dir)) {
      continue
    }

    const allCollected = fs
      .readdirSync(dir)
      .filter((file) => SCREENSHOT_TEST_FILE.test(file))
      .every((file) => collectedFiles.has(path.join(dir, file)))

    const imageDir = path.join(dir, '__image_snapshots__')

    if (!allCollected || !fs.existsSync(imageDir)) {
      continue
    }

    for (const entry of fs.readdirSync(imageDir, {
      withFileTypes: true,
    })) {
      if (!entry.isFile() || !entry.name.endsWith('.png')) {
        continue
      }

      const baseName = entry.name.match(SNAPSHOT_FILE)?.[1]

      if (!baseName || !baseNames.has(baseName)) {
        obsolete.push(path.join(imageDir, entry.name))
      }
    }
  }

  return obsolete.sort()
}
