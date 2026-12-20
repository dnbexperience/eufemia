/**
 * Fails a test that logs a React act() warning or an unexpected Eufemia
 * warning. Call it once from a Vitest setup file.
 */

import { format } from 'node:util'
import { expect, beforeEach, beforeAll, afterAll } from 'vitest'

// ANSI escape prefix used by Eufemia's warn() helper
const eufemiaAnsiPrefix =
  '\u001b[0m\u001b[1m\u001b[38;5;23m\u001b[48;5;152m'

const actWarningPattern =
  /not wrapped in act|not configured to support act|suspended inside an `act` scope/

export function setupWarningGate() {
  // Tell React 18+ that this environment supports act()
  globalThis.IS_REACT_ACT_ENVIRONMENT = true

  const originalError = console.error
  const originalLog = console.log

  const actWarnings: Array<string> = []
  const unexpectedEufemiaWarnings: Array<string> = []

  beforeAll(() => {
    console.error = (...args) => {
      const msg = String(args[0] ?? '')
      if (
        actWarningPattern.test(msg) &&
        expect.getState().currentTestName
      ) {
        actWarnings.push(format(...args))
        return // stop here
      }
      originalError.call(console, ...args)
    }

    console.log = (...args) => {
      const first = String(args[0] ?? '')
      if (
        first.startsWith(eufemiaAnsiPrefix) &&
        expect.getState().currentTestName
      ) {
        unexpectedEufemiaWarnings.push(format(...args.slice(1)))
        return // stop here
      }
      originalLog.call(console, ...args)
    }
  })

  // Runs after all afterEach hooks, so a failure does not skip cleanup
  beforeEach(({ onTestFinished }) => {
    onTestFinished(() => {
      const messages: Array<string> = []

      if (actWarnings.length > 0) {
        messages.push(
          'React act() warning. Wrap the code that updates state in act(), or wait for the update with waitFor or findBy queries:\n\n' +
            actWarnings.splice(0).join('\n\n')
        )
      }

      if (unexpectedEufemiaWarnings.length > 0) {
        messages.push(
          'Unexpected Eufemia warning. Fix the cause, or use spyOnEufemiaWarn() and assert the warning when the test expects it:\n\n' +
            unexpectedEufemiaWarnings.splice(0).join('\n')
        )
      }

      if (messages.length > 0) {
        throw new Error(messages.join('\n\n'))
      }
    })
  })

  afterAll(() => {
    console.error = originalError
    console.log = originalLog
  })
}
