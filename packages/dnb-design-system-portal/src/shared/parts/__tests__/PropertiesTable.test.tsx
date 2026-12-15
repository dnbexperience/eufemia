import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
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

  it('shows the default value in the description when there is no default column', () => {
    const { container } = render(
      <MemoryRouter>
        <PropertiesTable
          showDefaultValue={false}
          props={{
            placement: {
              doc: 'Where the popover is placed.',
              type: ['"top"', '"bottom"'],
              defaultValue: '"bottom"',
              status: 'optional',
            },
            size: {
              doc: 'The size. Defaults to `medium`.',
              type: 'string',
              defaultValue: '"medium"',
              status: 'optional',
            },
          }}
        />
      </MemoryRouter>
    )

    const [placement, size] = Array.from(
      container.querySelectorAll('td.description')
    )

    expect(placement.textContent).toBe(
      '(optional) Where the popover is placed. Defaults to "bottom".'
    )
    expect(size.textContent).toBe(
      '(optional) The size. Defaults to medium.'
    )
  })

  it('shows the default value in its own column when enabled', () => {
    const { container } = render(
      <MemoryRouter>
        <PropertiesTable
          showDefaultValue
          props={{
            placement: {
              doc: 'Where the popover is placed.',
              type: 'string',
              defaultValue: '"bottom"',
              status: 'optional',
            },
          }}
        />
      </MemoryRouter>
    )

    expect(container.querySelector('td.description').textContent).toBe(
      'Where the popover is placed.'
    )
  })
})
