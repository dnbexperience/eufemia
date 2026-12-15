// @vitest-environment node

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { findObsoleteSnapshots } from '../obsoleteSnapshots'

const makeModule = (
  moduleId: string,
  fullNames: string[],
  errors: unknown[] = []
) =>
  ({
    moduleId,
    errors: () => errors,
    children: {
      allTests: () => fullNames.map((fullName) => ({ fullName })),
    },
  }) as never

describe('findObsoleteSnapshots', () => {
  let dir: string
  let imageDir: string

  const writeFiles = (directory: string, files: string[]) =>
    files.forEach((file) =>
      fs.writeFileSync(path.join(directory, file), '')
    )

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'obsolete-snapshots-'))
    imageDir = path.join(dir, '__image_snapshots__')
    fs.mkdirSync(imageDir)
  })

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true })
  })

  it('lists snapshots that no registered test produces', () => {
    writeFiles(dir, ['Button.screenshot.test.ts'])
    writeFiles(imageDir, [
      'Button-for-ui-matches-default-1.png',
      'Button-for-ui-matches-default-2.png',
      'Button-for-sbanken-matches-hover-1.png',
      'Button-for-ui-removed-test-1.png',
    ])

    // Skipped tests are registered too, so their snapshots are kept
    const modules = [
      makeModule(path.join(dir, 'Button.screenshot.test.ts'), [
        'Button for ui > matches default',
        'Button for sbanken > matches hover',
      ]),
    ]

    expect(findObsoleteSnapshots(modules)).toEqual([
      path.join(imageDir, 'Button-for-ui-removed-test-1.png'),
    ])
  })

  it('skips directories where a screenshot test file was not collected', () => {
    writeFiles(dir, [
      'Table.screenshot.test.ts',
      'TableAccordion.screenshot.test.ts',
    ])
    writeFiles(imageDir, ['Table-accordion-matches-open-1.png'])

    const modules = [
      makeModule(path.join(dir, 'Table.screenshot.test.ts'), [
        'Table > matches default',
      ]),
    ]

    expect(findObsoleteSnapshots(modules)).toEqual([])
  })

  it('skips directories with a test file that failed to collect', () => {
    writeFiles(dir, ['Card.screenshot.test.ts'])
    writeFiles(imageDir, ['Card-matches-default-1.png'])

    const modules = [
      makeModule(
        path.join(dir, 'Card.screenshot.test.ts'),
        [],
        [new Error('Syntax error')]
      ),
    ]

    expect(findObsoleteSnapshots(modules)).toEqual([])
  })
})
