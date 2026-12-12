import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import TranslationsTable from '../TranslationsTable'

afterEach(cleanup)

function getInjectedCss() {
  return Array.from(document.querySelectorAll('style'))
    .map(
      (style) =>
        style.textContent ||
        Array.from(style.sheet?.cssRules || [])
          .map((rule) => rule.cssText)
          .join('')
    )
    .join('')
    .replace(/\s+/g, '')
}

describe('TranslationsTable', () => {
  it('renders Chat translations from the default source', () => {
    const { container } = render(
      <MemoryRouter>
        <TranslationsTable localeKey={['Chat.canceled']} />
      </MemoryRouter>
    )

    const cells = Array.from(container.querySelectorAll('tbody td')).map(
      (td) => [td.getAttribute('data-locale'), td.textContent]
    )

    expect(cells).toEqual([
      [null, 'Chat.canceled'],
      ['nb-NO', 'Avbrutt'],
      ['en-GB', 'Cancelled'],
      ['sv-SE', 'Avbruten'],
      ['da-DK', 'Annulleret'],
    ])
  })

  it('hides the stacked locale labels from screen readers, which read the column header', () => {
    render(
      <MemoryRouter>
        <TranslationsTable localeKey={['Chat.canceled']} />
      </MemoryRouter>
    )

    expect(getInjectedCss()).toContain("content:attr(data-locale)/'';")
  })
})
