import { expect, it, vi } from 'vitest'
import { getAxeOptions } from '../../../scripts/portal-accessibility-report.mjs'

const mocks = vi.hoisted(() => ({
  writeFile: vi.fn<(path: string, data: string) => Promise<void>>(
    async () => {}
  ),
  goto: vi.fn<
    (url?: string) => Promise<{ ok(): boolean; status?(): number }>
  >(async () => ({ ok: () => true })),
  waitFor: vi.fn(async () => {}),
  waitForTimeout: vi.fn(async () => {}),
  addInitScript: vi.fn(async (script) => script()),
  emulateMedia: vi.fn(async () => {}),
  evaluate: vi.fn(async () => {}),
  locator: vi.fn((selector: string) => ({
    waitFor: mocks.waitFor,
    evaluateAll: async () => [],
  })),
  analyze: vi.fn<
    (
      rules?: string[]
    ) => Promise<{ violations: unknown[]; incomplete?: unknown[] }>
  >(async () => ({ violations: [], incomplete: [] })),
  options: vi.fn(),
}))

const scanArgs = [
  'node',
  'scan-portal-accessibility.mjs',
  '--base-url',
  'https://eufemia.dnb.no',
  '--sitemap',
  'sitemap.json',
  '--output',
  'report.json',
  '--issue-output',
  'issue.json',
]

vi.mock('node:fs/promises', () => ({
  default: {
    readFile: vi.fn(async () => JSON.stringify({ pages: ['/'] })),
    writeFile: mocks.writeFile,
  },
}))

vi.mock('@axe-core/playwright', () => ({
  default: class {
    rules?: string[]

    options(options: unknown) {
      mocks.options(options)
      return this
    }

    withRules(rules: string[]) {
      this.rules = rules
      return this
    }

    async analyze() {
      return mocks.analyze(this.rules)
    }
  },
}))

vi.mock('@playwright/test', () => ({
  chromium: {
    launch: async () => ({
      newContext: async () => ({
        addInitScript: mocks.addInitScript,
        newPage: async () => ({
          goto: mocks.goto,
          waitForTimeout: mocks.waitForTimeout,
          emulateMedia: mocks.emulateMedia,
          evaluate: mocks.evaluate,
          locator: mocks.locator,
        }),
        close: async () => {},
      }),
      close: async () => {},
    }),
  },
}))

it('disables page-view tracking before loading a scanned page', async () => {
  const originalArgs = process.argv
  const beaconDescriptor = Object.getOwnPropertyDescriptor(
    Navigator.prototype,
    'sendBeacon'
  )
  const beaconValues = []
  Object.defineProperty(Navigator.prototype, 'sendBeacon', {
    configurable: true,
    value: vi.fn(),
  })
  mocks.goto.mockImplementation(async () => {
    beaconValues.push(navigator.sendBeacon)
    return { ok: () => true }
  })
  process.argv = scanArgs
  const stdout = vi.spyOn(process.stdout, 'write').mockReturnValue(true)

  try {
    await import('../../../scripts/scan-portal-accessibility.mjs')
    await vi.waitFor(() =>
      expect(mocks.writeFile).toHaveBeenCalledTimes(2)
    )
    expect(beaconValues).toEqual([undefined])
  } finally {
    process.argv = originalArgs
    stdout.mockRestore()
    if (beaconDescriptor) {
      Object.defineProperty(
        Navigator.prototype,
        'sendBeacon',
        beaconDescriptor
      )
    } else {
      Reflect.deleteProperty(Navigator.prototype, 'sendBeacon')
    }
  }
})

it('retries a page that fails to load', async () => {
  const originalArgs = process.argv
  mocks.writeFile.mockClear()
  mocks.goto
    .mockReset()
    .mockResolvedValueOnce({ ok: () => false, status: () => 503 })
  mocks.waitFor.mockRejectedValueOnce(
    new Error('locator.waitFor: Timeout 10000ms exceeded.')
  )
  process.argv = scanArgs
  const stdout = vi.spyOn(process.stdout, 'write').mockReturnValue(true)

  try {
    vi.resetModules()
    await import('../../../scripts/scan-portal-accessibility.mjs')
    await vi.waitFor(() =>
      expect(mocks.writeFile).toHaveBeenCalledTimes(2)
    )
    expect(mocks.goto).toHaveBeenCalledTimes(3)
    expect(mocks.waitForTimeout).toHaveBeenCalledTimes(2)
    expect(stdout).toHaveBeenCalledWith(
      'Retrying https://eufemia.dnb.no/: Page returned HTTP 503\n'
    )
    expect(stdout).toHaveBeenCalledWith(
      expect.stringContaining(
        '0 axe findings, 0 axe findings that need review and 0 errors'
      )
    )
  } finally {
    process.argv = originalArgs
    stdout.mockRestore()
  }
})

it('scans a failed page again without counting its findings twice', async () => {
  const originalArgs = process.argv
  mocks.writeFile.mockClear()
  mocks.goto.mockReset().mockResolvedValue({ ok: () => true })
  mocks.waitFor.mockReset().mockResolvedValue(undefined)
  mocks.analyze.mockReset().mockImplementation(async (rules) => ({
    incomplete: [],
    violations: rules
      ? []
      : [
          {
            id: 'region',
            impact: 'moderate',
            help: 'All page content should be contained by landmarks',
            helpUrl: 'https://dequeuniversity.com/rules/axe/region',
            nodes: [{ target: ['#portal'], failureSummary: 'Fix it' }],
          },
        ],
  }))
  const darkModeWaitFor = vi
    .fn()
    .mockRejectedValueOnce(
      new Error('locator.waitFor: Timeout 10000ms exceeded.')
    )
    .mockResolvedValue(undefined)
  mocks.locator.mockImplementation((selector: string) => ({
    waitFor: selector.startsWith('body.')
      ? darkModeWaitFor
      : mocks.waitFor,
    evaluateAll: async () => [],
  }))
  process.argv = [...scanArgs, '--color-schemes', 'light,dark']
  const stdout = vi.spyOn(process.stdout, 'write').mockReturnValue(true)

  try {
    vi.resetModules()
    await import('../../../scripts/scan-portal-accessibility.mjs')
    await vi.waitFor(() =>
      expect(mocks.writeFile).toHaveBeenCalledTimes(2)
    )
    expect(mocks.goto).toHaveBeenCalledTimes(2)
    expect(stdout).toHaveBeenCalledWith(
      'Scanning / (dark) again later: locator.waitFor: Timeout 10000ms exceeded.\n'
    )
    expect(stdout).toHaveBeenCalledWith(
      expect.stringContaining(
        '1 axe findings, 0 axe findings that need review and 0 errors'
      )
    )

    const report = JSON.parse(mocks.writeFile.mock.calls[0][1])
    expect(report.findings).toEqual([
      expect.objectContaining({ page: '/', id: 'region' }),
    ])
  } finally {
    process.argv = originalArgs
    stdout.mockRestore()
    mocks.analyze
      .mockReset()
      .mockResolvedValue({ violations: [], incomplete: [] })
    mocks.locator.mockImplementation(() => ({
      waitFor: mocks.waitFor,
      evaluateAll: async () => [],
    }))
  }
})

it('checks dark mode on the loaded page without loading it again', async () => {
  const originalArgs = process.argv
  mocks.writeFile.mockClear()
  mocks.goto.mockClear()
  mocks.emulateMedia.mockClear()
  mocks.locator.mockClear()
  mocks.options.mockClear()
  mocks.analyze.mockClear().mockImplementation(async (rules) => ({
    incomplete: [],
    violations: rules
      ? [
          {
            id: 'color-contrast',
            impact: 'serious',
            help: 'Elements must meet minimum color contrast ratio thresholds',
            helpUrl:
              'https://dequeuniversity.com/rules/axe/color-contrast',
            nodes: [{ target: ['.dark-only'], failureSummary: 'Fix it' }],
          },
        ]
      : [],
  }))
  process.argv = [...scanArgs, '--color-schemes', 'light,dark']
  const stdout = vi.spyOn(process.stdout, 'write').mockReturnValue(true)

  try {
    vi.resetModules()
    await import('../../../scripts/scan-portal-accessibility.mjs')
    await vi.waitFor(() =>
      expect(mocks.writeFile).toHaveBeenCalledTimes(2)
    )
    expect(mocks.goto).toHaveBeenCalledTimes(1)
    expect(mocks.emulateMedia.mock.calls).toEqual([
      [{ colorScheme: 'light' }],
      [{ colorScheme: 'dark' }],
    ])
    expect(mocks.locator).toHaveBeenCalledWith(
      'body.eufemia-theme__color-scheme--dark'
    )
    expect(mocks.analyze.mock.calls).toEqual([
      [undefined],
      [['color-contrast', 'link-in-text-block']],
    ])
    expect(mocks.options.mock.calls).toEqual([
      [getAxeOptions()],
      [getAxeOptions()],
    ])
    expect(mocks.options.mock.calls[0][0]).not.toBe(
      mocks.options.mock.calls[1][0]
    )

    const report = JSON.parse(mocks.writeFile.mock.calls[0][1])
    expect(report.findings).toEqual([
      expect.objectContaining({
        page: '/',
        colorScheme: 'dark',
        id: 'color-contrast',
      }),
    ])
  } finally {
    process.argv = originalArgs
    stdout.mockRestore()
    mocks.analyze.mockReset()
  }
})

it('reports aria-prohibited-attr results that need review, and no other incomplete results', async () => {
  const originalArgs = process.argv
  mocks.writeFile.mockClear()
  mocks.goto.mockReset().mockResolvedValue({ ok: () => true })
  mocks.waitFor.mockReset().mockResolvedValue(undefined)
  mocks.analyze.mockReset().mockImplementation(async () => ({
    violations: [],
    incomplete: [
      {
        id: 'aria-prohibited-attr',
        impact: 'serious',
        help: 'Elements must only use permitted ARIA attributes',
        helpUrl:
          'https://dequeuniversity.com/rules/axe/aria-prohibited-attr',
        nodes: [
          {
            target: ['.dnb-stat__text'],
            failureSummary:
              'aria-label attribute is not well supported on a span',
          },
        ],
      },
      {
        id: 'color-contrast',
        impact: 'serious',
        help: 'Elements must meet minimum color contrast ratio thresholds',
        helpUrl: 'https://dequeuniversity.com/rules/axe/color-contrast',
        nodes: [
          { target: ['.pseudo-content'], failureSummary: 'Check it' },
        ],
      },
    ],
  }))
  process.argv = scanArgs
  const stdout = vi.spyOn(process.stdout, 'write').mockReturnValue(true)

  try {
    vi.resetModules()
    await import('../../../scripts/scan-portal-accessibility.mjs')
    await vi.waitFor(() =>
      expect(mocks.writeFile).toHaveBeenCalledTimes(2)
    )
    expect(stdout).toHaveBeenCalledWith(
      expect.stringContaining(
        '0 axe findings, 1 axe findings that need review and 0 errors'
      )
    )

    const report = JSON.parse(mocks.writeFile.mock.calls[0][1])
    expect(report.summary).toEqual(
      expect.objectContaining({ axeGroups: 0, axeReviewGroups: 1 })
    )
    expect(report.findings).toEqual([
      expect.objectContaining({
        check: 'axe-review',
        page: '/',
        id: 'aria-prohibited-attr',
        occurrences: 1,
      }),
    ])
  } finally {
    process.argv = originalArgs
    stdout.mockRestore()
    mocks.analyze
      .mockReset()
      .mockResolvedValue({ violations: [], incomplete: [] })
  }
})

it('checks only the colors of the other brands, in each color scheme', async () => {
  const originalArgs = process.argv
  mocks.writeFile.mockClear()
  mocks.goto.mockClear()
  mocks.emulateMedia.mockClear()
  mocks.locator.mockClear()
  mocks.evaluate.mockClear()
  mocks.analyze.mockClear().mockImplementation(async (rules) => ({
    incomplete: [],
    violations: rules
      ? [
          {
            id: 'color-contrast',
            impact: 'serious',
            help: 'Elements must meet minimum color contrast ratio thresholds',
            helpUrl:
              'https://dequeuniversity.com/rules/axe/color-contrast',
            nodes: [{ target: ['.link'], failureSummary: 'Fix it' }],
          },
        ]
      : [],
  }))
  process.argv = [
    ...scanArgs,
    '--color-schemes',
    'light,dark',
    '--brands',
    'ui,eiendom',
  ]
  const stdout = vi.spyOn(process.stdout, 'write').mockReturnValue(true)

  try {
    vi.resetModules()
    await import('../../../scripts/scan-portal-accessibility.mjs')
    await vi.waitFor(() =>
      expect(mocks.writeFile).toHaveBeenCalledTimes(2)
    )
    expect(mocks.goto.mock.calls.map(([url]) => url)).toEqual([
      'https://eufemia.dnb.no/',
      'https://eufemia.dnb.no/?eufemia-theme=eiendom',
    ])
    expect(mocks.locator).toHaveBeenCalledWith(
      'body.eufemia-theme__eiendom'
    )
    expect(mocks.emulateMedia.mock.calls).toEqual([
      [{ colorScheme: 'light' }],
      [{ colorScheme: 'dark' }],
      [{ colorScheme: 'light' }],
      [{ colorScheme: 'dark' }],
    ])
    expect(mocks.analyze.mock.calls).toEqual([
      [undefined],
      [['color-contrast', 'link-in-text-block']],
      [['color-contrast', 'link-in-text-block']],
      [['color-contrast', 'link-in-text-block']],
    ])

    const report = JSON.parse(mocks.writeFile.mock.calls[0][1])
    // Fading tooltips would else be measured halfway, so finish the
    // animations after each page load, before axe runs
    for (const [
      index,
      gotoOrder,
    ] of mocks.goto.mock.invocationCallOrder.entries()) {
      const nextAnalyze = mocks.analyze.mock.invocationCallOrder[index * 2]
      expect(
        mocks.evaluate.mock.invocationCallOrder.some(
          (order) => order > gotoOrder && order < nextAnalyze
        )
      ).toBe(true)
    }

    expect(report.summary.brands).toEqual(['ui', 'eiendom'])
    expect(
      report.findings.map(({ brand, colorScheme }) => ({
        brand,
        colorScheme,
      }))
    ).toEqual([
      { brand: undefined, colorScheme: 'dark' },
      { brand: 'eiendom', colorScheme: undefined },
      { brand: 'eiendom', colorScheme: 'dark' },
    ])
  } finally {
    process.argv = originalArgs
    stdout.mockRestore()
    mocks.analyze.mockReset()
  }
})
