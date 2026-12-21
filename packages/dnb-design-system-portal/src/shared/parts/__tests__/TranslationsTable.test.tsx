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

  it('shows only the requested keys of a nested translation', () => {
    const { container } = render(
      <MemoryRouter>
        <TranslationsTable
          localeKey={[
            'DatePicker.month',
            'DatePicker.placeholderCharacters.month',
          ]}
        />
      </MemoryRouter>
    )

    const keys = Array.from(
      container.querySelectorAll('tbody tr td:first-child')
    ).map((td) => td.textContent)

    expect(keys).toEqual([
      'DatePicker.month',
      'DatePicker.placeholderCharacters.month',
    ])
  })

  it('shows all keys of a requested nested translation', () => {
    const { container } = render(
      <MemoryRouter>
        <TranslationsTable
          localeKey={['DatePicker.placeholderCharacters']}
        />
      </MemoryRouter>
    )

    const keys = Array.from(
      container.querySelectorAll('tbody tr td:first-child')
    ).map((td) => td.textContent)

    expect(keys).toEqual([
      'DatePicker.placeholderCharacters.day',
      'DatePicker.placeholderCharacters.month',
      'DatePicker.placeholderCharacters.year',
    ])
  })
})
