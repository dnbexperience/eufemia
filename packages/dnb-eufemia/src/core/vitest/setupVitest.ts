/**
 * Vitest setup.
 *
 * Provides:
 * - @testing-library/jest-dom matchers
 * - Custom matchers (toNeverResolve)
 * - jest-axe setup
 * - Fails tests that log act() warnings or unexpected Eufemia warnings
 */

import { expect, beforeEach, afterEach } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { waitFor } from '@testing-library/react'
import { setupWarningGate } from './setupWarningGate'

setupWarningGate()

// Clean up the DOM between tests
beforeEach(() => {
  if (typeof document !== 'undefined') {
    document.body.innerHTML = ''
  }
})

expect.extend({
  async toNeverResolve(
    callable: () => void | Promise<void>,
    options?: { timeout?: number; interval?: number }
  ) {
    // This matcher asserts that a condition never becomes true, so
    // waitFor always polls for the full duration. The default waitFor
    // timeout (1000ms) made every assertion needlessly slow; a short
    // window is enough to confirm the negative. Callers can opt into a
    // longer window via options when a slower condition must be ruled out.
    const { timeout = 100, interval = 20 } = options ?? {}

    try {
      await waitFor(callable, { timeout, interval })
      return {
        pass: false,
        message: () => 'Expected the function to reject, but it resolved.',
      }
    } catch (error) {
      return {
        pass: true,
        message: () =>
          'Expected the function to resolve, but it correctly rejected.',
      }
    }
  },
})

if (typeof window !== 'undefined') {
  // Vitest's populateGlobal creates accessor (get/set) properties on
  // globalThis that delegate to dom.window. Since jsdom doesn't implement
  // matchMedia, the accessor returns undefined. But the accessor's
  // existence prevents mock-match-media/polyfill from installing itself
  // (it checks `'matchMedia' in window`). And vi.spyOn/restoreAllMocks
  // can't handle accessor→data→accessor transitions.
  // Fix: remove the empty accessor so mock-match-media can polyfill it,
  // and so vi.spyOn gets a plain data property to work with.
  const matchMediaDesc = Object.getOwnPropertyDescriptor(
    window,
    'matchMedia'
  )
  if (matchMediaDesc && !window.matchMedia) {
    delete (window as unknown as Record<string, unknown>).matchMedia
  }

  // jsdom does not implement the Window scroll methods and logs a noisy
  // "Not implemented: Window's scrollTo() method" error through its virtual
  // console whenever a component calls them during a test. Provide no-op
  // stubs so the methods behave like a real browser (a silent no-op) while
  // remaining plain data properties that individual tests can still spy on
  // or override.
  window.scrollTo = () => undefined
  window.scroll = () => undefined
  window.scrollBy = () => undefined
}

// In jsdom, HeightAnimation (Accordion, Table rows, Form sections and more)
// skips its animation only when content toggles within 100 ms of the first
// render (`bypassTime`). On a busy machine more time passes, so a test can
// assert while content is still opening or closing, or the animation timer
// can update state outside act(). Let height animations finish at once in
// every test. A file or test can still set its own value.
beforeEach(() => {
  globalThis.animationDuration = -1
})

afterEach(() => {
  globalThis.animationDuration = undefined
})
