import { Profiler, StrictMode, useContext, useRef, useState } from 'react'
import { renderToString } from 'react-dom/server'
import { act, fireEvent, render, screen } from '@testing-library/react'
import Table from '../Table'
import { TableContext } from '../TableContext'
import type { TableTrProps } from '../TableTr'
import TableTr from '../TableTr'

describe('TableTr', () => {
  it('renders with props as an object', () => {
    const props: TableTrProps = { children: <td>content</td> }

    render(
      <table>
        <tbody>
          <TableTr {...props} />
        </tbody>
      </table>
    )
    expect(document.querySelector('tr')).toBeInTheDocument()
  })

  it('should work without internal context', () => {
    render(
      <table>
        <tbody>
          <TableTr>
            <td>content</td>
          </TableTr>
        </tbody>
      </table>
    )

    const element = document.querySelector('tr')

    expect(element.textContent).toBe('content')
  })

  it('should contain children content', () => {
    render(
      <Table>
        <tbody>
          <TableTr>
            <td>content</td>
          </TableTr>
        </tbody>
      </Table>
    )

    const element = document.querySelector('tr')

    expect(element.textContent).toBe('content')
  })

  it('should set the noWrap class', () => {
    render(
      <table>
        <tbody>
          <TableTr noWrap>
            <td>content</td>
          </TableTr>
        </tbody>
      </table>
    )

    const element = document.querySelector('tr')

    expect(Array.from(element.classList)).toContain('dnb-table--no-wrap')
  })

  it('should set the verticalAlign class', () => {
    render(
      <table>
        <tbody>
          <TableTr verticalAlign="middle">
            <td>content</td>
          </TableTr>
        </tbody>
      </table>
    )

    const element = document.querySelector('tr')

    expect(Array.from(element.classList)).toContain(
      'dnb-table__tr--vertical-align-middle'
    )
  })

  it('should include custom attributes', () => {
    render(
      <Table>
        <tbody>
          <TableTr aria-label="custom-label">
            <td>content</td>
          </TableTr>
        </tbody>
      </Table>
    )

    const element = document.querySelector('tr')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual(['role', 'class', 'aria-label'])
  })

  it('should have role with row as value', () => {
    render(
      <Table>
        <tbody>
          <TableTr>
            <td>content</td>
          </TableTr>
        </tbody>
      </Table>
    )

    const element = document.querySelector('tr')

    expect(element.getAttribute('role')).toBe('row')
  })

  it('should include custom classes', () => {
    render(
      <Table>
        <tbody>
          <TableTr className="custom-class">
            <td>content</td>
          </TableTr>
        </tbody>
      </Table>
    )

    const element = document.querySelector('tr')
    expect(Array.from(element.classList)).toContain('custom-class')
  })

  it('should have "--odd" modifier by default', () => {
    render(
      <Table>
        <tbody>
          <TableTr className="custom-class">
            <td>content</td>
          </TableTr>
        </tbody>
      </Table>
    )

    const element = document.querySelector('tr')
    expect(Array.from(element.classList)).toContain('dnb-table__tr')
    expect(Array.from(element.classList)).toContain('dnb-table__tr--odd')
  })

  it('should have "--even" modifier by default', () => {
    render(
      <Table>
        <tbody>
          <TableTr variant="even">
            <td>content</td>
          </TableTr>
        </tbody>
      </Table>
    )

    const element = document.querySelector('tr')
    expect(Array.from(element.classList)).toContain('dnb-table__tr--even')
  })

  it('should set odd/even', () => {
    render(
      <Table>
        <tbody>
          <TableTr>
            <td>content</td>
          </TableTr>
          <TableTr>
            <td>content</td>
          </TableTr>
          <TableTr>
            <td>content</td>
          </TableTr>
          <TableTr>
            <td>content</td>
          </TableTr>
        </tbody>
      </Table>
    )

    const elements = document.querySelectorAll('tbody tr')
    expect(Array.from(elements[0].classList)).toContain(
      'dnb-table__tr--odd'
    )
    expect(Array.from(elements[1].classList)).toContain(
      'dnb-table__tr--even'
    )
    expect(Array.from(elements[2].classList)).toContain(
      'dnb-table__tr--odd'
    )
    expect(Array.from(elements[3].classList)).toContain(
      'dnb-table__tr--even'
    )
  })

  it('should continue when variant was defined', () => {
    render(
      <Table>
        <tbody>
          <TableTr>
            <td>content</td>
          </TableTr>
          <TableTr variant="odd">
            <td>content</td>
          </TableTr>
          <TableTr>
            <td>content</td>
          </TableTr>
          <TableTr>
            <td>content</td>
          </TableTr>
        </tbody>
      </Table>
    )

    const elements = document.querySelectorAll('tbody tr')
    expect(Array.from(elements[0].classList)).toContain(
      'dnb-table__tr--odd'
    )
    expect(Array.from(elements[1].classList)).toContain(
      'dnb-table__tr--odd'
    )
    expect(Array.from(elements[2].classList)).toContain(
      'dnb-table__tr--even'
    )
    expect(Array.from(elements[3].classList)).toContain(
      'dnb-table__tr--odd'
    )
  })

  describe('re-render', () => {
    const MockComponent = () => {
      const [list, setlist] = useState([
        'content cab',
        'content abc',
        'content bac',
      ])

      return (
        <Table>
          <thead>
            <TableTr>
              <th>
                <button onClick={handleReorder}>re-order</button>
              </th>
            </TableTr>
          </thead>
          <tbody>
            {list.map((value) => (
              <TableTr key={value}>
                <td>{value}</td>
              </TableTr>
            ))}
          </tbody>
        </Table>
      )

      function sortByName(a, b) {
        return a.localeCompare(b)
      }

      function handleReorder() {
        setlist([...list].sort(sortByName))
      }
    }

    it('should re-render tr when tr gets removed', () => {
      const { rerender } = render(
        <Table>
          <tbody>
            <TableTr>
              <td>content</td>
            </TableTr>
            <TableTr variant="odd">
              <td>content</td>
            </TableTr>
            <TableTr>
              <td>content</td>
            </TableTr>
            <TableTr>
              <td>content</td>
            </TableTr>
          </tbody>
        </Table>
      )

      let elements = document.querySelectorAll('tbody tr')
      expect(elements).toHaveLength(4)
      expect(Array.from(elements[0].classList)).toContain(
        'dnb-table__tr--odd'
      )
      expect(Array.from(elements[1].classList)).toContain(
        'dnb-table__tr--odd'
      )
      expect(Array.from(elements[2].classList)).toContain(
        'dnb-table__tr--even'
      )
      expect(Array.from(elements[3].classList)).toContain(
        'dnb-table__tr--odd'
      )

      rerender(
        <Table>
          <tbody>
            <TableTr>
              <td>content</td>
            </TableTr>
            <TableTr>
              <td>content</td>
            </TableTr>
            <TableTr>
              <td>content</td>
            </TableTr>
          </tbody>
        </Table>
      )

      elements = document.querySelectorAll('tbody tr')
      expect(elements).toHaveLength(3)
      expect(Array.from(elements[0].classList)).toContain(
        'dnb-table__tr--odd'
      )
      expect(Array.from(elements[1].classList)).toContain(
        'dnb-table__tr--even'
      )
      expect(Array.from(elements[2].classList)).toContain(
        'dnb-table__tr--odd'
      )

      rerender(
        <Table>
          <tbody>
            <TableTr>
              <td>content</td>
            </TableTr>
            <TableTr>
              <td>content</td>
            </TableTr>
            <TableTr variant="even">
              <td>content</td>
            </TableTr>
            <TableTr>
              <td>content</td>
            </TableTr>
          </tbody>
        </Table>
      )

      elements = document.querySelectorAll('tbody tr')
      expect(elements).toHaveLength(4)
      expect(Array.from(elements[0].classList)).toContain(
        'dnb-table__tr--odd'
      )
      expect(Array.from(elements[1].classList)).toContain(
        'dnb-table__tr--even'
      )
      expect(Array.from(elements[2].classList)).toContain(
        'dnb-table__tr--even'
      )
      expect(Array.from(elements[3].classList)).toContain(
        'dnb-table__tr--odd'
      )
    })

    it('should re-render table when children changes', () => {
      render(<MockComponent />)

      let elements = document.querySelectorAll('tbody tr')
      expect(elements).toHaveLength(3)
      expect(elements[0].textContent).toBe('content cab')
      expect(Array.from(elements[0].classList)).toContain(
        'dnb-table__tr--even'
      )
      expect(elements[1].textContent).toBe('content abc')
      expect(Array.from(elements[1].classList)).toContain(
        'dnb-table__tr--odd'
      )
      expect(elements[2].textContent).toBe('content bac')
      expect(Array.from(elements[2].classList)).toContain(
        'dnb-table__tr--even'
      )

      fireEvent.click(screen.queryByText('re-order'))

      elements = document.querySelectorAll('tbody tr')
      expect(elements).toHaveLength(3)
      expect(elements[0].textContent).toBe('content abc')
      expect(Array.from(elements[0].classList)).toContain(
        'dnb-table__tr--even'
      )
      expect(elements[1].textContent).toBe('content bac')
      expect(Array.from(elements[1].classList)).toContain(
        'dnb-table__tr--odd'
      )
      expect(elements[2].textContent).toBe('content cab')
      expect(Array.from(elements[2].classList)).toContain(
        'dnb-table__tr--even'
      )
    })

    it('should set correct odd/even in StrictMode', () => {
      render(
        <StrictMode>
          <MockComponent />
        </StrictMode>
      )

      let elements = document.querySelectorAll('tbody tr')
      expect(elements).toHaveLength(3)
      expect(elements[0].textContent).toBe('content cab')
      expect(Array.from(elements[0].classList)).toContain(
        'dnb-table__tr--even'
      )
      expect(elements[1].textContent).toBe('content abc')
      expect(Array.from(elements[1].classList)).toContain(
        'dnb-table__tr--odd'
      )
      expect(elements[2].textContent).toBe('content bac')
      expect(Array.from(elements[2].classList)).toContain(
        'dnb-table__tr--even'
      )

      fireEvent.click(screen.queryByText('re-order'))

      elements = document.querySelectorAll('tbody tr')
      expect(elements).toHaveLength(3)
      expect(elements[0].textContent).toBe('content abc')
      expect(Array.from(elements[0].classList)).toContain(
        'dnb-table__tr--even'
      )
      expect(elements[1].textContent).toBe('content bac')
      expect(Array.from(elements[1].classList)).toContain(
        'dnb-table__tr--odd'
      )
      expect(elements[2].textContent).toBe('content cab')
      expect(Array.from(elements[2].classList)).toContain(
        'dnb-table__tr--even'
      )
    })
  })

  describe('recount', () => {
    const MockTable = ({
      values,
      mode,
    }: {
      values: Array<string>
      mode?: 'accordion'
    }) => {
      const [, setRenderCount] = useState(0)

      return (
        <>
          <button
            id="rerender"
            onClick={() => setRenderCount((count) => count + 1)}
          >
            re-render
          </button>
          <Table mode={mode}>
            <tbody>
              {values.map((value) => (
                <TableTr key={value}>
                  <td>{value}</td>
                  {mode === 'accordion' && (
                    <TableTr.AccordionContent>
                      <td>{value} content</td>
                    </TableTr.AccordionContent>
                  )}
                </TableTr>
              ))}
            </tbody>
          </Table>
        </>
      )
    }

    const getRows = () =>
      Array.from(
        document.querySelectorAll(
          'tbody tr:not(.dnb-table__tr__accordion-content)'
        )
      )

    const getVariants = () =>
      getRows().map((row) =>
        row.classList.contains('dnb-table__tr--odd') ? 'odd' : 'even'
      )

    const getLast = () =>
      getRows().map((row) => row.classList.contains('dnb-table__tr--last'))

    const observeRowClassChanges = () => {
      const observer = new MutationObserver(() => null)
      observer.observe(document.querySelector('tbody'), {
        attributes: true,
        attributeFilter: ['class'],
        subtree: true,
      })

      return () => {
        const rows = getRows()
        const records = observer.takeRecords()
        observer.disconnect()

        return records.filter(({ target }) =>
          rows.includes(target as Element)
        )
      }
    }

    it('should render only once when the parent re-renders with the same rows', () => {
      const onRender = vi.fn()

      render(
        <Profiler id="table" onRender={onRender}>
          <MockTable values={['a', 'b', 'c']} />
        </Profiler>
      )

      onRender.mockClear()
      fireEvent.click(document.querySelector('#rerender'))

      expect(onRender).toHaveBeenCalledTimes(1)
    })

    it('should keep the row classes when the parent re-renders with the same rows', () => {
      render(<MockTable values={['a', 'b', 'c']} />)

      const getClassChanges = observeRowClassChanges()
      fireEvent.click(document.querySelector('#rerender'))

      expect(getClassChanges()).toHaveLength(0)
      expect(getVariants()).toEqual(['odd', 'even', 'odd'])
      expect(getLast()).toEqual([false, false, true])
    })

    it('should keep the row classes in accordion mode when the parent re-renders with the same rows', () => {
      render(<MockTable mode="accordion" values={['a', 'b', 'c']} />)

      const getClassChanges = observeRowClassChanges()
      fireEvent.click(document.querySelector('#rerender'))

      expect(getClassChanges()).toHaveLength(0)
      expect(getVariants()).toEqual(['odd', 'even', 'odd'])
      expect(getLast()).toEqual([false, false, true])
    })

    it('should keep the row classes in StrictMode when the parent re-renders with the same rows', () => {
      render(
        <StrictMode>
          <MockTable values={['a', 'b', 'c']} />
        </StrictMode>
      )

      const getClassChanges = observeRowClassChanges()
      fireEvent.click(document.querySelector('#rerender'))

      expect(getClassChanges()).toHaveLength(0)
      expect(getVariants()).toEqual(['odd', 'even', 'odd'])
      expect(getLast()).toEqual([false, false, true])
    })

    it('should recount when a row is added between other rows', () => {
      const { rerender } = render(<MockTable values={['a', 'c']} />)

      expect(getVariants()).toEqual(['odd', 'even'])

      rerender(<MockTable values={['a', 'b', 'c']} />)

      expect(getVariants()).toEqual(['odd', 'even', 'odd'])
      expect(getLast()).toEqual([false, false, true])
    })

    it.each([false, true])(
      'should recount when rows move between arrays (StrictMode: %s)',
      (strictMode) => {
        const GroupedTable = ({ pinned }: { pinned: boolean }) => {
          const table = (
            <Table>
              <tbody>
                {(pinned ? ['a'] : []).map((value) => (
                  <TableTr key={value}>
                    <td>{value}</td>
                  </TableTr>
                ))}
                {(pinned ? ['b', 'c'] : ['a', 'b', 'c']).map((value) => (
                  <TableTr key={value}>
                    <td>{value}</td>
                  </TableTr>
                ))}
              </tbody>
            </Table>
          )

          return strictMode ? <StrictMode>{table}</StrictMode> : table
        }

        const { rerender } = render(<GroupedTable pinned />)
        const firstRow = getRows()[0]

        rerender(<GroupedTable pinned={false} />)

        expect(getRows()[0]).not.toBe(firstRow)
        expect(getVariants()).toEqual(['odd', 'even', 'odd'])
        expect(getLast()).toEqual([false, false, true])

        rerender(<GroupedTable pinned />)

        expect(getVariants()).toEqual(['odd', 'even', 'odd'])
        expect(getLast()).toEqual([false, false, true])
      }
    )

    it('should distinguish row keys containing fingerprint separators', () => {
      const { rerender } = render(<MockTable values={['a:undefined|b']} />)

      rerender(<MockTable values={['a', 'b']} />)

      expect(getVariants()).toEqual(['odd', 'even'])
      expect(getLast()).toEqual([false, true])
    })

    it('should render only once when nested row arrays stay the same', () => {
      const onRender = vi.fn()
      const NestedTable = () => (
        <Profiler id="table" onRender={onRender}>
          <Table>
            <tbody>
              {['a', 'b'].map((value) => (
                <TableTr key={value}>
                  <td>{value}</td>
                </TableTr>
              ))}
              {['c'].map((value) => (
                <TableTr key={value}>
                  <td>{value}</td>
                </TableTr>
              ))}
            </tbody>
          </Table>
        </Profiler>
      )
      const { rerender } = render(<NestedTable />)

      onRender.mockClear()
      rerender(<NestedTable />)

      expect(onRender).toHaveBeenCalledTimes(1)
      expect(getVariants()).toEqual(['odd', 'even', 'odd'])
      expect(getLast()).toEqual([false, false, true])
    })

    it('should move the last row class when the last row is removed', () => {
      const { rerender } = render(<MockTable values={['a', 'b', 'c']} />)

      rerender(<MockTable values={['a', 'b']} />)

      expect(getVariants()).toEqual(['odd', 'even'])
      expect(getLast()).toEqual([false, true])
    })

    it('should keep the last row class while the rows are recounted', () => {
      const { rerender } = render(<MockTable values={['a', 'b', 'c']} />)

      const lastRow = getRows()[2]
      const observer = new MutationObserver(() => null)
      observer.observe(lastRow, {
        attributes: true,
        attributeFilter: ['class'],
        attributeOldValue: true,
      })

      rerender(<MockTable values={['b', 'c']} />)

      const classNames = [
        ...observer.takeRecords().map(({ oldValue }) => oldValue),
        lastRow.className,
      ]
      observer.disconnect()

      expect(
        classNames.filter(
          (className) => !className.includes('dnb-table__tr--last')
        )
      ).toEqual([])
      expect(getVariants()).toEqual(['odd', 'even'])
    })

    it('should recount accordion rows when a row is removed', () => {
      const { rerender } = render(
        <MockTable mode="accordion" values={['a', 'b', 'c']} />
      )

      rerender(<MockTable mode="accordion" values={['b', 'c']} />)

      expect(getVariants()).toEqual(['odd', 'even'])
      expect(getLast()).toEqual([false, true])
    })

    it('should recount in StrictMode when a row is removed', () => {
      const { rerender } = render(
        <StrictMode>
          <MockTable values={['a', 'b', 'c']} />
        </StrictMode>
      )

      rerender(
        <StrictMode>
          <MockTable values={['b', 'c']} />
        </StrictMode>
      )

      expect(getVariants()).toEqual(['odd', 'even'])
      expect(getLast()).toEqual([false, true])
    })

    it('should recount rows that a custom component renders', () => {
      const Rows = ({ values }: { values: Array<string> }) => (
        <>
          {values.map((value) => (
            <TableTr key={value}>
              <td>{value}</td>
            </TableTr>
          ))}
        </>
      )

      const { rerender } = render(
        <Table>
          <tbody>
            <Rows values={['a', 'c']} />
          </tbody>
        </Table>
      )

      rerender(
        <Table>
          <tbody>
            <Rows values={['a', 'b', 'c']} />
          </tbody>
        </Table>
      )

      expect(getVariants()).toEqual(['odd', 'even', 'odd'])
      expect(getLast()).toEqual([false, false, true])
    })

    it('should recount when a row moves into a nested array', () => {
      const { rerender } = render(
        <Table>
          <tbody>
            {[
              [
                <TableTr key="a">
                  <td>a</td>
                </TableTr>,
              ],
              <TableTr key="b">
                <td>b</td>
              </TableTr>,
            ]}
          </tbody>
        </Table>
      )

      rerender(
        <Table>
          <tbody>
            {[
              [
                <TableTr key="a">
                  <td>a</td>
                </TableTr>,
              ],
              [
                <TableTr key="b">
                  <td>b</td>
                </TableTr>,
              ],
            ]}
          </tbody>
        </Table>
      )

      expect(getVariants()).toEqual(['odd', 'even'])
      expect(getLast()).toEqual([false, true])
    })
  })

  describe('isLast', () => {
    it('should only set --last on the last Tr', () => {
      render(
        <Table>
          <tbody>
            <TableTr>
              <td>row 1</td>
            </TableTr>
            <TableTr>
              <td>row 2</td>
            </TableTr>
            <TableTr>
              <td>row 3</td>
            </TableTr>
          </tbody>
        </Table>
      )

      const rows = document.querySelectorAll('tbody tr')
      expect(rows[0].classList.contains('dnb-table__tr--last')).toBe(false)
      expect(rows[1].classList.contains('dnb-table__tr--last')).toBe(false)
      expect(rows[2].classList.contains('dnb-table__tr--last')).toBe(true)
    })

    // Before the rows are counted, as in the server markup, each row would count as the last one
    it('should only set --last on the last Tr in the server markup', () => {
      document.body.innerHTML = renderToString(
        <Table>
          <tbody>
            <TableTr>
              <td>row 1</td>
            </TableTr>
            <TableTr>
              <td>row 2</td>
            </TableTr>
            <TableTr>
              <td>row 3</td>
            </TableTr>
          </tbody>
        </Table>
      )

      const rows = document.querySelectorAll('tbody tr')
      expect(rows[0].classList.contains('dnb-table__tr--last')).toBe(false)
      expect(rows[1].classList.contains('dnb-table__tr--last')).toBe(false)
      expect(rows[2].classList.contains('dnb-table__tr--last')).toBe(true)
    })

    it('should not set --last on other rows in the server markup when a component renders the rows', () => {
      const Row = ({ children }) => <TableTr>{children}</TableTr>

      document.body.innerHTML = renderToString(
        <Table>
          <tbody>
            <Row>
              <td>row 1</td>
            </Row>
            <Row>
              <td>row 2</td>
            </Row>
            <Row>
              <td>row 3</td>
            </Row>
          </tbody>
        </Table>
      )

      const rows = document.querySelectorAll('tbody tr')
      expect(rows[0].classList.contains('dnb-table__tr--last')).toBe(false)
      expect(rows[1].classList.contains('dnb-table__tr--last')).toBe(false)
    })

    // The last row that is not hidden draws the line under the table
    it('should set --last on the last Tr that is not hidden', () => {
      const MockTable = ({ hiddenRows }: { hiddenRows: number[] }) => (
        <Table>
          <tbody>
            {[1, 2, 3, 4].map((row) => (
              <TableTr key={row} hidden={hiddenRows.includes(row)}>
                <td>row {row}</td>
              </TableTr>
            ))}
          </tbody>
        </Table>
      )
      const getLast = () =>
        Array.from(document.querySelectorAll('tbody tr')).map((row) =>
          row.classList.contains('dnb-table__tr--last')
        )

      const { rerender } = render(<MockTable hiddenRows={[3, 4]} />)
      expect(getLast()).toEqual([false, true, false, false])

      rerender(<MockTable hiddenRows={[4]} />)
      expect(getLast()).toEqual([false, false, true, false])

      rerender(<MockTable hiddenRows={[]} />)
      expect(getLast()).toEqual([false, false, false, true])

      rerender(<MockTable hiddenRows={[1, 2, 3, 4]} />)
      expect(getLast()).toEqual([false, false, false, false])
    })

    it('should set --last on the last Tr that is not hidden in each tbody', () => {
      render(
        <Table>
          <tbody>
            <TableTr>
              <td>row 1</td>
            </TableTr>
            <TableTr hidden>
              <td>row 2</td>
            </TableTr>
          </tbody>
          <tbody>
            <TableTr>
              <td>row 3</td>
            </TableTr>
            <TableTr>
              <td>row 4</td>
            </TableTr>
          </tbody>
        </Table>
      )

      expect(
        Array.from(document.querySelectorAll('tbody tr')).map((row) =>
          row.classList.contains('dnb-table__tr--last')
        )
      ).toEqual([true, false, false, true])
    })

    // Rows with an explicit variant can share the odd/even count, like in the Upload file type table
    it('should only set --last on the last Tr when the rows have the same variant', () => {
      render(
        <Table>
          <tbody>
            <TableTr variant="odd">
              <td>row 1</td>
            </TableTr>
            <TableTr variant="odd">
              <td>row 2</td>
            </TableTr>
            <TableTr variant="odd">
              <td>row 3</td>
            </TableTr>
          </tbody>
        </Table>
      )

      expect(
        Array.from(document.querySelectorAll('tbody tr')).map((row) =>
          row.classList.contains('dnb-table__tr--last')
        )
      ).toEqual([false, false, true])
    })

    it('should set --last on the last Tr that is not hidden in the server markup', () => {
      document.body.innerHTML = renderToString(
        <Table>
          <tbody>
            <TableTr>
              <td>row 1</td>
            </TableTr>
            <TableTr>
              <td>row 2</td>
            </TableTr>
            <TableTr hidden>
              <td>row 3</td>
            </TableTr>
          </tbody>
        </Table>
      )

      const rows = document.querySelectorAll('tbody tr')
      expect(rows[0].classList.contains('dnb-table__tr--last')).toBe(false)
      expect(rows[1].classList.contains('dnb-table__tr--last')).toBe(true)
      expect(rows[2].classList.contains('dnb-table__tr--last')).toBe(false)
    })

    it('should set --last on the last Tr that is not hidden when a component renders the rows', () => {
      const Row = ({ children, hidden = false }) => (
        <TableTr hidden={hidden}>{children}</TableTr>
      )
      const MockTable = ({ hiddenRows }: { hiddenRows: number[] }) => (
        <Table>
          <tbody>
            {[1, 2, 3].map((row) => (
              <Row key={row} hidden={hiddenRows.includes(row)}>
                <td>row {row}</td>
              </Row>
            ))}
          </tbody>
        </Table>
      )
      const getLast = () =>
        Array.from(document.querySelectorAll('tbody tr')).map((row) =>
          row.classList.contains('dnb-table__tr--last')
        )

      const { rerender } = render(<MockTable hiddenRows={[3]} />)
      expect(getLast()).toEqual([false, true, false])

      rerender(<MockTable hiddenRows={[]} />)
      expect(getLast()).toEqual([false, false, true])
    })

    it('should set --last on the last Tr that is not hidden when a row component hides itself', () => {
      let setRowHidden: (hidden: boolean) => void
      const Row = ({ children }) => <TableTr>{children}</TableTr>
      const HidingRow = ({ children }) => {
        const [hidden, setHidden] = useState(false)
        setRowHidden = setHidden
        return <TableTr hidden={hidden}>{children}</TableTr>
      }
      const getLast = () =>
        Array.from(document.querySelectorAll('tbody tr')).map((row) =>
          row.classList.contains('dnb-table__tr--last')
        )

      render(
        <Table>
          <tbody>
            <Row>
              <td>row 1</td>
            </Row>
            <Row>
              <td>row 2</td>
            </Row>
            <HidingRow>
              <td>row 3</td>
            </HidingRow>
          </tbody>
        </Table>
      )
      expect(getLast()).toEqual([false, false, true])

      act(() => setRowHidden(true))
      expect(getLast()).toEqual([false, true, false])

      act(() => setRowHidden(false))
      expect(getLast()).toEqual([false, false, true])
    })

    it.each([undefined, 'accordion'] as const)(
      'should set --last on the last Tr that is not hidden in each tbody when a component renders the rows (mode: %s)',
      (mode) => {
        const Row = ({ children, hidden = false }) => (
          <TableTr hidden={hidden}>
            {children}
            {mode === 'accordion' && (
              <TableTr.AccordionContent>content</TableTr.AccordionContent>
            )}
          </TableTr>
        )

        render(
          <Table mode={mode}>
            <tbody>
              <Row>
                <td>row 1</td>
              </Row>
              <Row>
                <td>row 2</td>
              </Row>
              <Row hidden>
                <td>row 3</td>
              </Row>
            </tbody>
            <tbody>
              <Row>
                <td>row 4</td>
              </Row>
              <Row hidden>
                <td>row 5</td>
              </Row>
            </tbody>
          </Table>
        )

        expect(
          Array.from(
            document.querySelectorAll(
              'tbody > tr:not(.dnb-table__tr__accordion-content)'
            )
          ).map((row) => row.classList.contains('dnb-table__tr--last'))
        ).toEqual([false, true, false, true, false])
      }
    )
  })

  describe('re-render loop', () => {
    it(
      'should not cause "Maximum update depth exceeded" when the Table content re-renders and remounts rows on its own',
      { timeout: 5000 },
      () => {
        const errorSpy = vi
          .spyOn(console, 'error')
          .mockImplementation(() => undefined)

        // Reproduces the infinity-scroll scenario: the content consumes the
        // TableContext, so it re-renders whenever the internal row count state
        // changes, and it remounts its Tr on every render (fresh key). This
        // mirrors an observer-driven Pagination that mounts/unmounts marker
        // rows and mutates the shared row count on each render.
        const InfinityContent = () => {
          useContext(TableContext)
          const renderCountRef = useRef(0)
          renderCountRef.current++

          return (
            <tbody>
              <TableTr key={renderCountRef.current}>
                <td>content</td>
              </TableTr>
            </tbody>
          )
        }

        render(
          <Table>
            <InfinityContent />
          </Table>
        )

        const maxDepthErrors = errorSpy.mock.calls.filter((call) =>
          String(call[0]).includes('Maximum update depth exceeded')
        )

        expect(maxDepthErrors).toHaveLength(0)
        expect(document.querySelector('tbody tr')).toBeInTheDocument()

        errorSpy.mockRestore()
      }
    )
  })
})
