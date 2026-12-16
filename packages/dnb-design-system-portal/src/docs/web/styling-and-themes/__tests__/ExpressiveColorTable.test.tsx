import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ExpressiveColorTable from '../ExpressiveColorTable'

describe('Sbanken Expressive palette', () => {
  it('lists copyable CSS variables alongside their color values', () => {
    render(<ExpressiveColorTable />)

    const table = document.querySelector('table')
    expect(table.caption.textContent).toBe('Sbanken Expressive palette')
    expect(
      Array.from(
        table.querySelectorAll('thead th'),
        (th) => th.textContent
      )
    ).toEqual(['CSS variable', 'Value'])

    const rows = Array.from(table.querySelectorAll('tbody tr'), (row) =>
      Array.from(row.querySelectorAll('code'), (code) => code.textContent)
    )

    expect(rows).toContainEqual([
      '--expressive-sbanken-daylight',
      '#aeddff',
    ])
    expect(rows).toContainEqual([
      '--expressive-sbanken-deep-sea',
      '#223440',
    ])
  })
})
