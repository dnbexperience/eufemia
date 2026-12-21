import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import TranslationsTable from '../TranslationsTable'

afterEach(cleanup)

describe('TranslationsTable', () => {
  it('shows only base component translations when sources is components', () => {
    const getKeys = (container: HTMLElement) =>
      Array.from(
        container.querySelectorAll('tbody tr td:first-child')
      ).map((td) => td.textContent)

    const { container: all } = render(
      <MemoryRouter>
        <TranslationsTable localeKey="Upload" />
      </MemoryRouter>
    )
    expect(getKeys(all)).toContain('Upload.errorRequired')
    cleanup()

    const { container } = render(
      <MemoryRouter>
        <TranslationsTable localeKey="Upload" sources={['components']} />
      </MemoryRouter>
    )
    const keys = getKeys(container)

    expect(keys).toContain('Upload.title')
    expect(keys).not.toContain('Upload.errorRequired')
    expect(keys).not.toContain('Upload.errorInvalidFiles')
    expect(keys).not.toContain('Upload.errorUploadFailed')
    expect(
      Array.from(container.querySelectorAll('thead th')).map(
        (th) => th.textContent
      )
    ).toEqual(['Key', 'nb-NO', 'en-GB', 'sv-SE', 'da-DK'])
  })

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
