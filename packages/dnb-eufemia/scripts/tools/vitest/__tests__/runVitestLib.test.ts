import { describe, expect, it } from 'vitest'
import { parseCLI } from 'vitest/node'

import {
  buildVitestCliArgs,
  prepareVitestRun,
  splitVitestArgs,
} from '../runVitestLib'

describe('runVitestLib', () => {
  it('separates Vitest args from positional file filters', () => {
    expect(
      splitVitestArgs(['--update=true', 'phone', '--runInBand'])
    ).toEqual({
      filters: ['phone'],
      vitestArgs: ['--update=true', '--runInBand'],
    })
  })

  it('reports unmatched filters while preserving matched files', () => {
    const matchingFilesByFilter = new Map([
      ['phone', ['src/components/phone/__tests__/Phone.test.tsx']],
      ['radixxx', []],
    ])

    expect(
      prepareVitestRun(
        ['--update=true', 'phone', 'radixxx'],
        matchingFilesByFilter
      )
    ).toEqual({
      filters: ['phone', 'radixxx'],
      vitestArgs: ['--update=true'],
      testFiles: ['src/components/phone/__tests__/Phone.test.tsx'],
      missingFilters: ['radixxx'],
    })
  })

  it('deduplicates overlapping matched files', () => {
    const matchingFilesByFilter = new Map([
      ['phone', ['src/components/phone/__tests__/Phone.test.tsx']],
      ['pho', ['src/components/phone/__tests__/Phone.test.tsx']],
    ])

    expect(
      prepareVitestRun(['phone', 'pho'], matchingFilesByFilter)
    ).toEqual({
      filters: ['phone', 'pho'],
      vitestArgs: [],
      testFiles: ['src/components/phone/__tests__/Phone.test.tsx'],
      missingFilters: [],
    })
  })
})

describe('buildVitestCliArgs', () => {
  const testFile = 'src/components/button/__tests__/Button.test.tsx'

  // These options take an optional value, so Vitest reads a test file
  // that follows them as their value instead of as a file filter.
  it.each(['--silent', '--changed', '--inspect', '--api'])(
    'keeps the test file as a filter with %s',
    (flag) => {
      const { filter } = parseCLI([
        'vitest',
        'run',
        ...buildVitestCliArgs([testFile], ['--reporter', 'verbose', flag]),
      ])

      expect(filter).toEqual([testFile])
    }
  )
})
