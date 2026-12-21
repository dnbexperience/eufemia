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

describe('ErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('retries rendering when the reset key changes', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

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
  })

  it('uses English component texts, also with the Norwegian component locale', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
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
  })
})
