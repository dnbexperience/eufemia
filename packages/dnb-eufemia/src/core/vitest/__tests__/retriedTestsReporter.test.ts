// @vitest-environment node

import { afterEach, expect, it, vi } from 'vitest'
import type { TestCase } from 'vitest/node'
import RetriedTestsReporter from '../retriedTestsReporter.mts'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

function createTestCase({
  state = 'passed',
  retryCount = 0,
  errors = [],
}: {
  state?: string
  retryCount?: number
  errors?: Array<{ message: string }>
}) {
  return {
    fullName: 'Button > handles clicks',
    module: { relativeModuleId: 'src/components/button/Button.test.tsx' },
    result: () => ({ state, errors }),
    diagnostic: () => ({ retryCount }),
  } as unknown as TestCase
}

function run(...testCases: TestCase[]) {
  const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true)
  const reporter = new RetriedTestsReporter()

  reporter.onTestRunStart()
  testCases.forEach((testCase) => reporter.onTestCaseResult(testCase))
  reporter.onTestRunEnd()

  return write.mock.calls.map(([text]) => String(text)).join('')
}

it('lists tests that only passed after a retry, with the first error', () => {
  vi.stubEnv('GITHUB_ACTIONS', '')

  const output = run(
    createTestCase({
      retryCount: 1,
      errors: [{ message: 'expected 1 to be 2\nsecond line' }],
    })
  )

  expect(output).toContain('Passed after retry (1):')
  expect(output).toContain(
    'src/components/button/Button.test.tsx > Button > handles clicks (retry #1)'
  )
  expect(output).toContain('Previous attempt: expected 1 to be 2')
  expect(output).not.toContain('second line')
  expect(output).not.toContain('::warning')
})

it('prints nothing when no test needed a retry', () => {
  const output = run(
    createTestCase({}),
    createTestCase({ state: 'failed', retryCount: 2 })
  )

  expect(output).toBe('')
})

it('adds a GitHub Actions annotation for each retried test', () => {
  vi.stubEnv('GITHUB_ACTIONS', 'true')

  const output = run(createTestCase({ retryCount: 2 }))

  expect(output).toContain(
    '::warning title=Passed after retry::src/components/button/Button.test.tsx > Button > handles clicks (retry #2)'
  )
})

it('keeps a test name with line breaks inside its annotation', () => {
  vi.stubEnv('GITHUB_ACTIONS', 'true')

  const output = run({
    ...createTestCase({ retryCount: 1 }),
    fullName: 'handles 100%\nof clicks',
  } as unknown as TestCase)

  expect(output).toContain(
    '::warning title=Passed after retry::src/components/button/Button.test.tsx > handles 100%25%0Aof clicks (retry #1)\n'
  )
  expect(output).toContain(
    '  src/components/button/Button.test.tsx > handles 100% of clicks (retry #1)'
  )
})

it('shows the first line of the error that has text', () => {
  vi.stubEnv('GITHUB_ACTIONS', '')

  const output = run(
    createTestCase({
      retryCount: 1,
      errors: [{ message: '\n  \nexpected 1 to be 2' }],
    })
  )

  expect(output).toContain('Previous attempt: expected 1 to be 2')
})
