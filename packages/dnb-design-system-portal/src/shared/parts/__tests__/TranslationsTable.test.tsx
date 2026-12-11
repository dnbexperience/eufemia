import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import TranslationsTable from '../TranslationsTable'

afterEach(cleanup)

describe('TranslationsTable', () => {
  it('renders Chat translations from the default source', () => {
    const { container } = render(
      <MemoryRouter>
        <TranslationsTable localeKey={['Chat.canceled']} />
      </MemoryRouter>
    )

    const headers = Array.from(container.querySelectorAll('thead th')).map(
      (th) => th.textContent
    )
    const cells = Array.from(container.querySelectorAll('tbody td')).map(
      (td, i) => [headers[i], td.textContent]
    )

    expect(cells).toEqual([
      ['Key', 'Chat.canceled'],
      ['nb-NO', 'Avbrutt'],
      ['en-GB', 'Cancelled'],
      ['sv-SE', 'Avbruten'],
      ['da-DK', 'Annulleret'],
    ])
  })
})
