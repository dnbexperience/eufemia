/**
 * Lists unit tests that only passed after a retry.
 *
 * CI retries failing unit tests, and the default reporter shows such tests
 * as plain passes. Listing them makes flaky tests visible, so they can be
 * fixed before they start to fail.
 */

import type { Reporter, TestCase } from 'vitest/node'

export default class RetriedTestsReporter implements Reporter {
  private retried: string[] = []

  onTestRunStart() {
    this.retried = []
  }

  onTestCaseResult(testCase: TestCase) {
    const { state, errors } = testCase.result()
    const retryCount = testCase.diagnostic()?.retryCount ?? 0

    if (state !== 'passed' || retryCount === 0) {
      return // stop here
    }

    const name = `${testCase.module.relativeModuleId} > ${testCase.fullName} (retry #${retryCount})`
    const firstError = errors?.find(({ message }) => message)?.message

    if (process.env.GITHUB_ACTIONS === 'true') {
      process.stdout.write(`::warning title=Passed after retry::${name}\n`)
    }

    this.retried.push(
      firstError
        ? `  ${name}\n    Previous attempt: ${firstError.split('\n')[0]}`
        : `  ${name}`
    )
  }

  onTestRunEnd() {
    if (this.retried.length === 0) {
      return // stop here
    }

    process.stdout.write(
      `\nPassed after retry (${this.retried.length}):\n${this.retried.join('\n')}\n`
    )
  }
}
