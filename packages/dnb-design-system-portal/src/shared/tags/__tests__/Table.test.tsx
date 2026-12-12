import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import Table from '../Table'
import tags from '../index'

afterEach(cleanup)

const Code = tags.code

describe('Table', () => {
  it('lets long paths wrap at slashes and copies them unchanged', () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })

    render(
      <Table>
        <table>
          <tbody>
            <tr>
              <td>
                <Code>@dnb/eufemia/components/input/InputPassword</Code>
              </td>
              <td>
                <Code>short/path</Code>
              </td>
            </tr>
          </tbody>
        </table>
      </Table>
    )

    const [longCode, shortCode] = Array.from(
      document.querySelectorAll('td code')
    )

    expect(longCode.querySelectorAll('wbr')).toHaveLength(4)
    expect(longCode.textContent).toBe(
      '@dnb/eufemia/components/input/InputPassword'
    )
    expect(shortCode.querySelectorAll('wbr')).toHaveLength(0)

    fireEvent.click(longCode.querySelector('.dnb-copy-on-click'))

    expect(writeText).toHaveBeenCalledWith(
      '@dnb/eufemia/components/input/InputPassword'
    )
  })

  it('keeps hyphenated tokens on one line in wide tables, and lets prose and long names wrap', () => {
    render(
      <Table>
        <table>
          <tbody>
            <tr>
              <td>
                <Code>--token-color-text-action</Code>
              </td>
              <td>Use it for well-known actions</td>
              <td>
                <Code>
                  Module &apos;@dnb/eufemia/components/input&apos; not
                  found
                </Code>
              </td>
              <td>
                <Code>useNumberFormatWithParts</Code>
              </td>
              <td>
                <Code>isSmall</Code>
              </td>
            </tr>
          </tbody>
        </table>
      </Table>
    )

    const [tokenCell, proseCell, sentenceCell, identifierCell, shortCell] =
      Array.from(document.querySelectorAll('td'))

    expect(
      tokenCell.querySelector<HTMLElement>('code span[style]').style
        .whiteSpace
    ).toBe('nowrap')
    expect(tokenCell.textContent).toBe('--token-color-text-action')
    expect(proseCell.querySelector('span[style]')).toBeNull()
    expect(sentenceCell.querySelectorAll('wbr')).toHaveLength(3)
    expect(identifierCell.querySelectorAll('wbr')).toHaveLength(4)
    expect(identifierCell.textContent).toBe('useNumberFormatWithParts')
    expect(shortCell.querySelectorAll('wbr')).toHaveLength(0)
    expect(sentenceCell.querySelector('span[style]')).toBeNull()
    expect(sentenceCell.textContent).toBe(
      "Module '@dnb/eufemia/components/input' not found"
    )
  })

  it('hides the line break hints on larger screens', () => {
    render(
      <Table>
        <table>
          <tbody>
            <tr>
              <td>
                <Code>@dnb/eufemia/components/input/InputPassword</Code>
              </td>
            </tr>
          </tbody>
        </table>
      </Table>
    )

    const css = Array.from(document.querySelectorAll('style'))
      .map((style) => style.textContent)
      .join('')
      .replace(/\s+/g, '')

    expect(css).toMatch(
      /@mediascreenand\(min-width:40\.00625em\)\{[^}]*tdwbr\{display:none;\}/
    )
  })

  it('gives cells a minimum width on small screens only in tables with up to 4 columns', () => {
    const renderRow = (count: number) => (
      <Table>
        <table>
          <tbody>
            <tr>
              {Array.from({ length: count }, (_, i) => (
                <td key={i}>Cell</td>
              ))}
            </tr>
          </tbody>
        </table>
      </Table>
    )

    const { container: narrow } = render(renderRow(4))
    const { container: wide } = render(renderRow(5))

    const css = Array.from(document.querySelectorAll('style'))
      .map((style) => style.textContent)
      .join('')
      .replace(/\s+/g, '')

    const hasMinWidth = (table: HTMLTableElement) =>
      Array.from(table.classList).some((className) =>
        new RegExp(`\\.${className}td\\{[^}]*min-width:6rem`).test(css)
      )

    expect(hasMinWidth(narrow.querySelector('table'))).toBe(true)
    expect(hasMinWidth(wide.querySelector('table'))).toBe(false)
  })

  it('lets hyphenated tokens wrap in narrow tables', () => {
    render(
      <Table>
        <table>
          <tbody>
            <tr>
              <td>
                <Code>--token-color-stroke-action-focus</Code>
              </td>
              <td>Focus ring</td>
            </tr>
          </tbody>
        </table>
      </Table>
    )

    expect(document.querySelector('td code span[style]')).toBeNull()
  })
})
