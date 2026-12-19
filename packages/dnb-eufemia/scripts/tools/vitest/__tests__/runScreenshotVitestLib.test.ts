import { describe, expect, it } from 'vitest'

import {
  buildThemeTestNamePattern,
  extractTestNamePatterns,
  extractThemeArg,
  prepareScreenshotVitestRun,
  resolveScreenshotVitestRun,
} from '../runScreenshotVitestLib'

describe('runScreenshotVitestLib', () => {
  it('separates vitest args from screenshot filters', () => {
    const matches = [
      {
        filter: 'phone',
        snapshotDirs: [],
        testFiles: [
          'src/components/phone/__tests__/Phone.screenshot.test.tsx',
        ],
      },
    ]

    expect(
      prepareScreenshotVitestRun(['--update=true', 'phone'], matches)
    ).toEqual({
      filters: ['phone'],
      vitestArgs: ['--update=true'],
      testFiles: [
        'src/components/phone/__tests__/Phone.screenshot.test.tsx',
      ],
      missingFilters: [],
      screenshotInclude:
        'src/components/phone/__tests__/Phone.screenshot.test.tsx',
    })
  })

  it('reports unmatched filters while preserving matched files', () => {
    const matches = [
      {
        filter: 'phone',
        snapshotDirs: [],
        testFiles: [
          'src/components/phone/__tests__/Phone.screenshot.test.tsx',
        ],
      },
      {
        filter: 'radixxx',
        snapshotDirs: [],
        testFiles: [],
      },
    ]

    expect(
      prepareScreenshotVitestRun(['phone', 'radixxx'], matches)
    ).toEqual({
      filters: ['phone', 'radixxx'],
      vitestArgs: [],
      testFiles: [
        'src/components/phone/__tests__/Phone.screenshot.test.tsx',
      ],
      missingFilters: ['radixxx'],
      screenshotInclude:
        'src/components/phone/__tests__/Phone.screenshot.test.tsx',
    })
  })

  it('does not set screenshot include when no filters are provided', () => {
    expect(prepareScreenshotVitestRun(['--update=true'], [])).toEqual({
      filters: [],
      vitestArgs: ['--update=true'],
      testFiles: [],
      missingFilters: [],
      screenshotInclude: undefined,
    })
  })
})

describe('extractThemeArg', () => {
  it('pulls a theme=<name> token out of the args', () => {
    expect(
      extractThemeArg(['anchor', 'theme=sbanken', '--update=true'])
    ).toEqual({
      themes: ['sbanken'],
      exclude: false,
      rest: ['anchor', '--update=true'],
    })
  })

  it('returns an undefined theme when none is provided', () => {
    expect(extractThemeArg(['anchor', '--update=true'])).toEqual({
      themes: [],
      exclude: false,
      rest: ['anchor', '--update=true'],
    })
  })

  it('pulls a theme=-<name> token out of the args as an exclusion', () => {
    expect(extractThemeArg(['theme=-coconut'])).toEqual({
      themes: ['coconut'],
      exclude: true,
      rest: [],
    })
  })

  it('pulls a comma separated list of themes out of the args', () => {
    expect(extractThemeArg(['theme=sbanken,ui'])).toEqual({
      themes: ['sbanken', 'ui'],
      exclude: false,
      rest: [],
    })
  })

  it('pulls a comma separated list of excluded themes out of the args', () => {
    expect(extractThemeArg(['theme=-coconut,-sbanken'])).toEqual({
      themes: ['coconut', 'sbanken'],
      exclude: true,
      rest: [],
    })
  })

  it('throws when included and excluded themes are mixed', () => {
    expect(() => extractThemeArg(['theme=-coconut,sbanken'])).toThrow(
      'Cannot mix included and excluded themes'
    )
  })
})

describe('buildThemeTestNamePattern', () => {
  it('matches the theme at the end of the test name', () => {
    const pattern = new RegExp(buildThemeTestNamePattern(['sbanken']))

    expect(pattern.test('Anchor for sbanken')).toBe(true)
  })

  it('matches the theme followed by more words', () => {
    const pattern = new RegExp(buildThemeTestNamePattern(['sbanken']))

    expect(pattern.test('FocusOutline for sbanken in dark mode')).toBe(
      true
    )
  })

  it('does not match a longer theme name sharing the same prefix', () => {
    const pattern = new RegExp(buildThemeTestNamePattern(['sbanken']))

    expect(pattern.test('Anchor for sbanken-new')).toBe(false)
  })

  it('excludes tests for the given theme when exclude is true', () => {
    const pattern = new RegExp(
      buildThemeTestNamePattern(['coconut'], true)
    )

    expect(pattern.test('Anchor for coconut')).toBe(false)
    expect(pattern.test('Anchor for sbanken')).toBe(true)
  })

  it('does not exclude a theme sharing the same prefix', () => {
    const pattern = new RegExp(
      buildThemeTestNamePattern(['coconut'], true)
    )

    expect(pattern.test('Anchor for coconut-new')).toBe(true)
  })

  it('matches any of several themes', () => {
    const pattern = new RegExp(
      buildThemeTestNamePattern(['sbanken', 'ui'])
    )

    expect(pattern.test('Anchor for sbanken')).toBe(true)
    expect(pattern.test('Anchor for ui')).toBe(true)
    expect(pattern.test('Anchor for coconut')).toBe(false)
  })

  it('excludes all of several themes when exclude is true', () => {
    const pattern = new RegExp(
      buildThemeTestNamePattern(['coconut', 'sbanken'], true)
    )

    expect(pattern.test('Anchor for coconut')).toBe(false)
    expect(pattern.test('Anchor for sbanken dark')).toBe(false)
    expect(pattern.test('Anchor for ui')).toBe(true)
  })
})

describe('extractTestNamePatterns', () => {
  it('takes the -t and --testNamePattern values out of the args', () => {
    expect(
      extractTestNamePatterns([
        '--update=true',
        '-t',
        'countdown',
        '--testNamePattern=linear',
      ])
    ).toEqual({
      patterns: ['countdown', 'linear'],
      rest: ['--update=true'],
    })
  })
})

describe('resolveScreenshotVitestRun', () => {
  const namePatternOf = (args: string[]) => {
    const { vitestArgs } = resolveScreenshotVitestRun(args)
    const index = vitestArgs.indexOf('--testNamePattern')
    expect(vitestArgs.lastIndexOf('--testNamePattern')).toBe(index)
    expect(vitestArgs).not.toContain('-t')
    return new RegExp(vitestArgs[index + 1])
  }

  it('keeps both the test name and the theme filter', () => {
    const pattern = namePatternOf(['theme=sbanken', '-t', 'countdown'])

    expect(pattern.test('ProgressIndicator for sbanken > countdown')).toBe(
      true
    )
    expect(pattern.test('ProgressIndicator for ui > countdown')).toBe(
      false
    )
    expect(pattern.test('ProgressIndicator for sbanken > linear')).toBe(
      false
    )
  })

  it('keeps both filters when themes are excluded', () => {
    const pattern = namePatternOf(['theme=-coconut', '-t', 'countdown'])

    expect(pattern.test('ProgressIndicator for ui > countdown')).toBe(true)
    expect(pattern.test('ProgressIndicator for coconut > countdown')).toBe(
      false
    )
    expect(pattern.test('ProgressIndicator for ui > linear')).toBe(false)
  })

  it('uses only the theme pattern without a test name', () => {
    expect(
      resolveScreenshotVitestRun(['theme=sbanken']).vitestArgs
    ).toEqual([
      '--testNamePattern',
      buildThemeTestNamePattern(['sbanken']),
    ])
  })
})
