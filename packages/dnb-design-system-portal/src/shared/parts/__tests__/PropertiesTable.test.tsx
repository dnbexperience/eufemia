import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import createCache from '@emotion/cache'
import { CacheProvider } from '@emotion/react'
import PropertiesTable from '../PropertiesTable'

afterEach(cleanup)

describe('PropertiesTable', () => {
  it('does not render the react-markdown node as an attribute', () => {
    const { container } = render(
      <MemoryRouter>
        <PropertiesTable
          showDefaultValue={false}
          props={{
            myProp: {
              doc: 'Use `false` to hide it. See [the docs](/uilib/).',
              type: ['string', 'false'],
              status: 'optional',
            },
          }}
        />
      </MemoryRouter>
    )

    expect(
      container.querySelectorAll('td.description code, td.description a')
    ).toHaveLength(2)
    expect(container.querySelectorAll('[node]')).toHaveLength(0)
  })

  it('sizes the property column by the longest visible property name', () => {
    const { container } = render(
      <MemoryRouter>
        <PropertiesTable
          showDefaultValue={false}
          props={{
            id: { doc: 'The ID.', type: 'string', status: 'optional' },
            '[SpaceProperties](/uilib/layout/space/properties)': {
              doc: 'Spacing properties.',
              type: 'Various',
              status: 'optional',
            },
          }}
        />
      </MemoryRouter>
    )

    const table = container.querySelector('table')
    expect(table.style.getPropertyValue('--property-chars')).toBe('15')
  })

  it('keeps the property column wide enough for its header', () => {
    const { container } = render(
      <MemoryRouter>
        <PropertiesTable
          showDefaultValue={false}
          props={{
            id: { doc: 'The ID.', type: 'string', status: 'optional' },
          }}
        />
      </MemoryRouter>
    )

    const table = container.querySelector('table')
    expect(table.style.getPropertyValue('--property-chars')).toBe('7')
  })

  it('uses selectors that Emotion considers safe for server-side rendering', () => {
    const consoleError = vi.spyOn(console, 'error')

    // A new cache inserts the styles again, so Emotion checks them in this test
    render(
      <CacheProvider value={createCache({ key: 'ssr-check' })}>
        <MemoryRouter>
          <PropertiesTable
            showDefaultValue
            props={{
              id: { doc: 'The ID.', type: 'string', status: 'optional' },
            }}
          />
        </MemoryRouter>
      </CacheProvider>
    )

    expect(
      document.querySelector('style[data-emotion^="ssr-check"]')
    ).not.toBeNull()
    expect(
      consoleError.mock.calls.filter(([message]) =>
        String(message).includes('potentially unsafe')
      )
    ).toEqual([])

    consoleError.mockRestore()
  })
})
