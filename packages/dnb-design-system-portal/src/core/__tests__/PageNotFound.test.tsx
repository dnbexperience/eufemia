import { render, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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

  it('shows the requested path in English', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/does-not-exist/']}>
        <PageNotFound />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(
        container.querySelector('.dnb-global-error').textContent
      ).toContain("There's no page at the address: /does-not-exist/")
    })
    expect(container.querySelector('h1').textContent).toBe(
      "We can't find the page you're looking for …"
    )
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
