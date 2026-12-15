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

  it('shows the default value when the doc only mentions a default in passing', () => {
    const { container } = render(
      <MemoryRouter>
        <PropertiesTable
          showDefaultValue={false}
          props={{
            horizontalOffset: {
              doc: 'Useful when the default placement needs adjustment.',
              type: 'number',
              defaultValue: '0',
              status: 'optional',
            },
          }}
        />
      </MemoryRouter>
    )

    expect(container.querySelector('td.description').textContent).toBe(
      '(optional) Useful when the default placement needs adjustment. Defaults to 0.'
    )
  })

  it('renders Markdown in a default value that explains conditions', () => {
    const { container } = render(
      <MemoryRouter>
        <PropertiesTable
          showDefaultValue={false}
          props={{
            mainSize: {
              doc: 'Font size of the main content.',
              type: 'string',
              defaultValue: 'large (`basis` when nested)',
              status: 'optional',
            },
          }}
        />
      </MemoryRouter>
    )

    const description = container.querySelector('td.description')

    expect(description.textContent).toBe(
      '(optional) Font size of the main content. Defaults to large (basis when nested).'
    )
    expect(description.querySelectorAll('code')).toHaveLength(1)
    expect(description.querySelector('code').textContent).toBe('basis')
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
