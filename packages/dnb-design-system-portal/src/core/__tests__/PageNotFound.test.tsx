import { render, waitFor } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Provider } from '@dnb/eufemia/src/shared'
import { resetAllLevels } from '@dnb/eufemia/src/components/heading/HeadingHelpers'
import PageNotFound from '../../docs/404'

vi.mock('../../shared/parts/Layout', () => ({
  default: ({ children }) => children,
}))

describe('PageNotFound', () => {
  beforeEach(() => {
    document.head.innerHTML = '<title id="head-title">Eufemia</title>'
  })

  it('sets the page title', () => {
    render(
      <MemoryRouter initialEntries={['/does-not-exist/']}>
        <PageNotFound />
      </MemoryRouter>
    )

    expect(document.getElementById('head-title').textContent).toBe(
      'Page not found | Eufemia'
    )
  })

  it('shows the current path when rendered without a location prop', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/404/']}>
        <PageNotFound />
      </MemoryRouter>
    )

    expect(
      container.querySelector('.dnb-global-error').textContent
    ).toContain('/404/')
  })

  it('is in English when the demos use another locale', () => {
    const { container } = render(
      <Provider locale="nb-NO">
        <MemoryRouter initialEntries={['/does-not-exist/']}>
          <PageNotFound />
        </MemoryRouter>
      </Provider>
    )

    expect(
      container.querySelector('.dnb-global-error').textContent
    ).toContain("There's no page at the address: /does-not-exist/")
  })

  it('leaves the address out of the prerendered markup', () => {
    // The prerendered 404 page is served for every unknown address, so it
    // must not show the address it was prerendered at
    const html = renderToString(
      <MemoryRouter initialEntries={['/404/']}>
        <PageNotFound />
      </MemoryRouter>
    )

    // A server render never unmounts, so release its heading level
    resetAllLevels()

    expect(html).toContain('dnb-global-error')
    expect(html).not.toContain('/404/')
  })

  it('suggests pages for a mistyped path', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/uilib/components/buton/']}>
        <PageNotFound />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(
        container.querySelector(
          '.dnb-global-error a[href="/uilib/components/button/"]'
        )?.textContent
      ).toBe('Button')
    })
  })

  it('opens the page when only the letter case differs', async () => {
    render(
      <MemoryRouter initialEntries={['/uilib/components/Button/#demos']}>
        <Routes>
          <Route
            path="/uilib/components/button"
            caseSensitive
            element={<p>Button page</p>}
          />
          <Route path="*" element={<PageNotFound />} />
        </Routes>
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(document.querySelector('p')?.textContent).toBe('Button page')
    })
  })
})
