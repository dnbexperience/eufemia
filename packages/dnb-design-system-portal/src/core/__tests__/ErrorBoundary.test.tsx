import { render, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Provider } from '@dnb/eufemia/src/shared'
import ErrorBoundary from '../ErrorBoundary'

function Example({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Transient HMR error')
  }

  return <div>Recovered</div>
}

// React renders the fallback twice after a render error and commits it once.
// The discarded render keeps its heading level, so Heading warns, and the
// fallback heading becomes an h2 instead of an h1 (also in browsers). Remove
// this assertion once Heading resets the level of a discarded render.
function spyOnHeadingLevelWarning() {
  const originalLog = console.log
  return vi.spyOn(console, 'log').mockImplementation((...args) => {
    if (!String(args[0] ?? '').includes('Eufemia')) {
      originalLog(...args)
    }
  })
}

function expectHeadingLevelWarning(
  log: ReturnType<typeof spyOnHeadingLevelWarning>
) {
  const messages = log.mock.calls.map((args) => args.join(' '))
  expect(messages).toEqual(
    expect.arrayContaining([
      expect.stringContaining('heading level 1 several times'),
    ])
  )
}

describe('ErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('retries rendering when the reset key changes', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const log = spyOnHeadingLevelWarning()

    const { rerender } = render(
      <ErrorBoundary resetKey={0}>
        <Example shouldThrow />
      </ErrorBoundary>
    )

    expect(document.body.textContent).toContain('Transient HMR error')

    rerender(
      <ErrorBoundary resetKey={1}>
        <Example shouldThrow={false} />
      </ErrorBoundary>
    )

    expect(document.body.textContent).toContain('Recovered')
    expectHeadingLevelWarning(log)
  })

  it('uses English component texts, also with the Norwegian component locale', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const log = spyOnHeadingLevelWarning()
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    })

    render(
      <Provider locale="nb-NO">
        <ErrorBoundary>
          <Example shouldThrow />
        </ErrorBoundary>
      </Provider>
    )

    expect(
      document.querySelector('.dnb-global-error').getAttribute('lang')
    ).toBe('en-GB')

    window.getSelection()?.removeAllRanges()
    await userEvent.click(document.querySelector('.dnb-copy-on-click'))

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-tooltip__content').textContent
      ).toBe('Copied')
    })
    expectHeadingLevelWarning(log)
  })
})
