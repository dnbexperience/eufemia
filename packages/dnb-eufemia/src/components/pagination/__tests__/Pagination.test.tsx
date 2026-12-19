/**
 * Pagination Test
 *
 */

import { StrictMode, useEffect, useReducer, useState } from 'react'
import { vi } from 'vitest'
import { axeComponent, loadScss } from '../../../core/test-utils/testSetup'
import {
  act,
  createEvent,
  fireEvent,
  render,
  waitFor,
} from '@testing-library/react'
import type { PaginationProps } from '../Pagination'
import Pagination, { createPagination, Bar } from '../Pagination'
import Anchor from '../../anchor/Anchor'
import nbNO from '../../../shared/locales/nb-NO'
import enGB from '../../../shared/locales/en-GB'
import Provider from '../../../shared/Provider'

const nb = nbNO['nb-NO'].Pagination
const en = enGB['en-GB'].Pagination

describe('Pagination bar', () => {
  const props: PaginationProps = {
    pageCount: 30,
    currentPage: 15,
  }

  it('has correct state at startup', () => {
    render(<Pagination {...props} />)
    const innerElem = document.querySelector('.dnb-pagination__bar__inner')

    expect(
      innerElem.querySelectorAll('button.dnb-pagination__button').length
    ).toBe(9)
    expect(
      innerElem.querySelectorAll('button.dnb-button--secondary').length
    ).toBe(8)
    expect(
      innerElem.querySelectorAll('button.dnb-button--primary').length
    ).toBe(1)
  })

  it.each([{}, { currentPage: 1 }])(
    'renders page 1 on the first content request with %j',
    (initialProps) => {
      const renderPage = vi.fn(({ pageNumber }) => (
        <p>Page {pageNumber}</p>
      ))
      render(
        <Pagination pageCount={5} {...initialProps}>
          {renderPage}
        </Pagination>
      )

      expect(
        renderPage.mock.calls.map(([{ pageNumber }]) => pageNumber)
      ).toEqual([1])
      expect(
        document.querySelector('.dnb-pagination__content')
      ).toHaveTextContent('Page 1')
      expect(
        document.querySelector('[aria-current="page"]')
      ).toHaveTextContent('1')
    }
  )

  it('starts the bar on page 1 without a content callback', () => {
    const { getByRole } = render(<Pagination pageCount={5} />)

    expect(
      document.querySelector('[aria-current="page"]')
    ).toHaveTextContent('1')
    expect(getByRole('button', { name: nb.prevTitle })).toBeDisabled()
    expect(getByRole('button', { name: nb.nextTitle })).toBeEnabled()
  })

  it('uses the last remaining page when the page count shrinks', () => {
    const onChange = vi.fn()
    const renderPage = vi.fn(({ pageNumber }) => <p>Page {pageNumber}</p>)
    const pagination = (pageCount: number) => (
      <Pagination
        pageCount={pageCount}
        startupPage={1}
        onChange={onChange}
      >
        {renderPage}
      </Pagination>
    )
    const { getByRole, rerender } = render(pagination(5))
    const next = getByRole('button', { name: nb.nextTitle })

    fireEvent.click(
      getByRole('button', { name: nb.buttonTitle.replace('%s', '5') })
    )
    expect(next).toBeDisabled()
    expect(
      document.querySelector('.dnb-pagination__content')
    ).toHaveTextContent('Page 5')

    rerender(pagination(2))
    fireEvent.click(next)

    expect(
      onChange.mock.calls.map(([{ pageNumber }]) => pageNumber)
    ).toEqual([5])
    expect(
      renderPage.mock.calls.map(([{ pageNumber }]) => pageNumber)
    ).toEqual([1, 5, 2])
    expect(
      document.querySelector('.dnb-pagination__content')
    ).toHaveTextContent('Page 2')
    expect(
      document.querySelector('[aria-current="page"]')
    ).toHaveTextContent('2')
    expect(next).toBeDisabled()
  })

  it('does not restore a removed page when its content arrives late', () => {
    let finishRequest: () => void
    const { rerender } = render(
      <Pagination pageCount={5} startupPage={5}>
        {({ pageNumber, setContent }) => {
          finishRequest = () =>
            setContent(pageNumber, <p>Old page {pageNumber}</p>)
        }}
      </Pagination>
    )
    const renderPage = vi.fn(({ pageNumber }) => (
      <p>New page {pageNumber}</p>
    ))
    rerender(
      <Pagination pageCount={2} startupPage={5}>
        {renderPage}
      </Pagination>
    )

    act(finishRequest)

    expect(
      renderPage.mock.calls.map(([{ pageNumber }]) => pageNumber)
    ).toEqual([2])
    expect(
      document.querySelector('.dnb-pagination__content')
    ).toHaveTextContent('New page 2')
    expect(
      document.querySelector('[aria-current="page"]')
    ).toHaveTextContent('2')
  })

  it.each([
    { name: 'a newer selection', filter: false },
    { name: 'a filter and a newer selection', filter: true },
  ])(
    'keeps the selection when a late page arrives after $name',
    ({ filter }) => {
      const requests: Record<number, () => void> = {}
      const pagination = (pageCount: number) => (
        <Pagination pageCount={pageCount}>
          {({ pageNumber, setContent }) => {
            requests[pageNumber] = () =>
              setContent(pageNumber, <p>Page {pageNumber}</p>)
          }}
        </Pagination>
      )
      const { getByRole, rerender } = render(pagination(5))
      const pageButton = (page: number) =>
        getByRole('button', {
          name: nb.buttonTitle.replace('%s', String(page)),
        })

      fireEvent.click(pageButton(4))
      if (filter) {
        rerender(pagination(2))
      }
      fireEvent.click(pageButton(1))
      act(requests[1])
      if (filter) {
        rerender(pagination(5))
      }
      act(requests[4])

      expect(
        document.querySelector('.dnb-pagination__content')
      ).toHaveTextContent('Page 1')
      expect(
        document.querySelector('[aria-current="page"]')
      ).toHaveTextContent('1')

      fireEvent.click(pageButton(4))

      expect(
        document.querySelector('.dnb-pagination__content')
      ).toHaveTextContent('Page 4')
    }
  )

  it('requests the content of a page that the bar selects after the page count changes', () => {
    const requests: Record<number, () => void> = {}
    const onChange = vi.fn(({ pageNumber, setContent }) => {
      requests[pageNumber] = () =>
        setContent(pageNumber, <p>Page {pageNumber}</p>)
    })
    const pagination = (pageCount: number) => (
      <Pagination pageCount={pageCount} onChange={onChange} />
    )
    const { getByRole, rerender } = render(pagination(5))
    const content = () =>
      document.querySelector('.dnb-pagination__content')

    fireEvent.click(
      getByRole('button', { name: nb.buttonTitle.replace('%s', '3') })
    )
    rerender(pagination(2))
    act(requests[3])

    expect(
      onChange.mock.calls.map(([{ pageNumber }]) => pageNumber)
    ).toEqual([3, 2])
    expect(document.body).not.toHaveTextContent('Page 3')

    act(requests[2])

    expect(content()).toHaveTextContent('Page 2')
    expect(
      document.querySelector('[aria-current="page"]')
    ).toHaveTextContent('2')

    rerender(pagination(5))

    expect(
      onChange.mock.calls.map(([{ pageNumber }]) => pageNumber)
    ).toEqual([3, 2, 3])

    act(requests[3])

    expect(content()).toHaveTextContent('Page 3')
    expect(
      document.querySelector('[aria-current="page"]')
    ).toHaveTextContent('3')
  })

  it('does not call onChange when the currentPage prop changes', () => {
    const onChange = vi.fn()
    const pagination = (currentPage: number) => (
      <Pagination
        pageCount={5}
        currentPage={currentPage}
        onChange={onChange}
      >
        {({ pageNumber }) => <p>Page {pageNumber}</p>}
      </Pagination>
    )
    const { rerender } = render(pagination(2))

    rerender(pagination(4))

    expect(
      document.querySelector('.dnb-pagination__content')
    ).toHaveTextContent('Page 4')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('does not call onChange or onLoad for events from the page content', () => {
    const onChange = vi.fn()
    const onLoad = vi.fn()
    render(
      <Pagination pageCount={5} onChange={onChange} onLoad={onLoad}>
        {() => (
          <>
            <input type="checkbox" aria-label="Select" />
            <img alt="" />
          </>
        )}
      </Pagination>
    )

    fireEvent.click(document.querySelector('.dnb-pagination input'))
    fireEvent.load(document.querySelector('.dnb-pagination img'))

    expect(onChange).not.toHaveBeenCalled()
    expect(onLoad).not.toHaveBeenCalled()
  })

  it('keeps the selection when a late page arrives through onChange', () => {
    const requests: Record<number, () => void> = {}
    const { getByRole } = render(
      <Pagination
        pageCount={5}
        onChange={({ pageNumber, setContent }) => {
          requests[pageNumber] = () =>
            setContent(pageNumber, <p>Page {pageNumber}</p>)
        }}
      />
    )
    const pageButton = (page: number) =>
      getByRole('button', {
        name: nb.buttonTitle.replace('%s', String(page)),
      })

    fireEvent.click(pageButton(4))
    fireEvent.click(pageButton(1))
    act(requests[1])
    act(requests[4])

    expect(
      document.querySelector('.dnb-pagination__content')
    ).toHaveTextContent('Page 1')
    expect(
      document.querySelector('[aria-current="page"]')
    ).toHaveTextContent('1')

    fireEvent.click(pageButton(4))

    expect(
      document.querySelector('.dnb-pagination__content')
    ).toHaveTextContent('Page 4')
  })

  it('ignores an older reply for a page that was requested again', () => {
    const requests: Array<() => void> = []
    const { getByRole } = render(
      <Pagination
        pageCount={5}
        onChange={({ pageNumber, setContent }) => {
          const request = requests.length + 1
          requests.push(() =>
            setContent(
              pageNumber,
              <p>
                Page {pageNumber} request {request}
              </p>
            )
          )
        }}
      />
    )
    const pageButton = (page: number) =>
      getByRole('button', {
        name: nb.buttonTitle.replace('%s', String(page)),
      })

    fireEvent.click(pageButton(3))
    fireEvent.click(pageButton(4))
    fireEvent.click(pageButton(3))
    expect(requests).toHaveLength(3)

    act(requests[2])
    act(requests[0])

    expect(
      document.querySelector('.dnb-pagination__content')
    ).toHaveTextContent('Page 3 request 3')
    expect(
      document.querySelector('[aria-current="page"]')
    ).toHaveTextContent('3')

    act(requests[1])
    fireEvent.click(pageButton(4))

    expect(
      document.querySelector('.dnb-pagination__content')
    ).toHaveTextContent('Page 4 request 2')
  })

  it('shows an older reply when the newer request for its page gets no reply', () => {
    const loading: Record<number, () => void> = {}
    const { getByRole } = render(
      <Pagination
        pageCount={5}
        onChange={({ pageNumber, setContent }) => {
          if (loading[pageNumber]) {
            return // stop here
          }
          loading[pageNumber] = () =>
            setContent(pageNumber, <p>Page {pageNumber} loaded</p>)
        }}
      />
    )
    const pageButton = (page: number) =>
      getByRole('button', {
        name: nb.buttonTitle.replace('%s', String(page)),
      })

    fireEvent.click(pageButton(3))
    fireEvent.click(pageButton(4))
    fireEvent.click(pageButton(3))

    act(loading[4])
    act(loading[3])

    expect(
      document.querySelector('.dnb-pagination__content')
    ).toHaveTextContent('Page 3 loaded')
    expect(
      document.querySelector('.dnb-pagination__indicator')
    ).not.toBeInTheDocument()
  })

  it('shows the reply of a loading page when a re-render requests it again', () => {
    const loading: Record<number, () => void> = {}
    let rerender: () => void
    const App = () => {
      const [, setCount] = useState(0)
      rerender = () => setCount((count) => count + 1)

      return (
        <Pagination pageCount={5}>
          {({ pageNumber, setContent }) => {
            if (loading[pageNumber]) {
              return // stop here
            }
            loading[pageNumber] = () =>
              setContent(pageNumber, <p>Page {pageNumber} loaded</p>)
          }}
        </Pagination>
      )
    }
    const { getByRole } = render(<App />)

    act(loading[1])
    fireEvent.click(
      getByRole('button', {
        name: nb.buttonTitle.replace('%s', '3'),
      })
    )
    act(() => rerender())
    act(loading[3])

    expect(
      document.querySelector('.dnb-pagination__content')
    ).toHaveTextContent('Page 3 loaded')
    expect(
      document.querySelector('.dnb-pagination__indicator')
    ).not.toBeInTheDocument()
  })

  it('shows the startup page in StrictMode when its second request is skipped', () => {
    const loading: Record<number, () => void> = {}
    render(
      <StrictMode>
        <Pagination pageCount={5}>
          {({ pageNumber, setContent }) => {
            if (loading[pageNumber]) {
              return // stop here
            }
            loading[pageNumber] = () =>
              setContent(pageNumber, <p>Page {pageNumber} loaded</p>)
          }}
        </Pagination>
      </StrictMode>
    )

    act(loading[1])

    expect(
      document.querySelector('.dnb-pagination__content')
    ).toHaveTextContent('Page 1 loaded')
  })

  it('keeps the selected page content when a late page arrives in the same update', () => {
    const requests: Record<number, () => void> = {}
    const { getByRole } = render(
      <Pagination pageCount={5}>
        {({ pageNumber, setContent }) => {
          requests[pageNumber] = () =>
            setContent(pageNumber, <p>Page {pageNumber}</p>)
        }}
      </Pagination>
    )
    const pageButton = (page: number) =>
      getByRole('button', {
        name: nb.buttonTitle.replace('%s', String(page)),
      })

    fireEvent.click(pageButton(4))
    fireEvent.click(pageButton(2))
    act(() => {
      requests[2]()
      requests[4]()
    })

    expect(
      document.querySelector('.dnb-pagination__content')
    ).toHaveTextContent('Page 2')
    expect(
      document.querySelector('[aria-current="page"]')
    ).toHaveTextContent('2')
  })

  it('updates the controlled page without a known count', () => {
    const renderPage = vi.fn(({ pageNumber }) => <p>Page {pageNumber}</p>)
    const { rerender } = render(
      <Pagination currentPage={3}>{renderPage}</Pagination>
    )

    rerender(<Pagination currentPage={4}>{renderPage}</Pagination>)
    rerender(
      <Pagination currentPage={1} pageCount={2}>
        {renderPage}
      </Pagination>
    )

    expect(
      renderPage.mock.calls.map(([{ pageNumber }]) => pageNumber)
    ).toEqual([3, 4, 1])
    expect(
      document.querySelector('.dnb-pagination__content')
    ).toHaveTextContent('Page 1')
  })

  it('uses startupPage first and restores currentPage when the count grows', () => {
    const renderPage = vi.fn(({ pageNumber }) => <p>Page {pageNumber}</p>)
    const pagination = (pageCount: number) => (
      <Pagination startupPage={4} currentPage={5} pageCount={pageCount}>
        {renderPage}
      </Pagination>
    )
    const { rerender } = render(pagination(5))
    expect(
      document.querySelector('[aria-current="page"]')
    ).toHaveTextContent('4')

    rerender(pagination(2))
    rerender(pagination(5))

    expect(
      renderPage.mock.calls.map(([{ pageNumber }]) => pageNumber)
    ).toEqual([4, 2, 5])
    expect(
      document.querySelector('[aria-current="page"]')
    ).toHaveTextContent('5')
  })

  it.each([0, 1])(
    'restores startupPage after an initial count of %i',
    (count) => {
      const renderPage = vi.fn(({ pageNumber }) => (
        <p>Page {pageNumber}</p>
      ))
      const pagination = (pageCount: number) => (
        <Pagination startupPage={3} pageCount={pageCount}>
          {renderPage}
        </Pagination>
      )
      const { rerender } = render(pagination(count))
      rerender(pagination(10))

      expect(
        renderPage.mock.calls.map(([{ pageNumber }]) => pageNumber)
      ).toEqual([1, 3])
      expect(
        document.querySelector('[aria-current="page"]')
      ).toHaveTextContent('3')
    }
  )

  it.each([
    { currentPage: 1, count: 10, selected: 3, requests: [1, 2, 3] },
    { currentPage: 5, count: 2, selected: 1, requests: [2, 1] },
  ])(
    'keeps a user selection when the count grows from $count',
    ({ currentPage, count, selected, requests }) => {
      const renderPage = vi.fn(({ pageNumber }) => (
        <p>Page {pageNumber}</p>
      ))
      const pagination = (pageCount: number) => (
        <Pagination currentPage={currentPage} pageCount={pageCount}>
          {renderPage}
        </Pagination>
      )
      const { getByRole, rerender } = render(pagination(count))
      if (selected === 3) {
        const next = getByRole('button', { name: nb.nextTitle })
        fireEvent.click(next)
        fireEvent.click(next)
      } else {
        fireEvent.click(getByRole('button', { name: nb.prevTitle }))
      }
      rerender(pagination(20))

      expect(
        renderPage.mock.calls.map(([{ pageNumber }]) => pageNumber)
      ).toEqual(requests)
      expect(
        document.querySelector('[aria-current="page"]')
      ).toHaveTextContent(String(selected))
    }
  )

  it('reacts to prop changes with valid button attributes', () => {
    const { rerender } = render(
      <Pagination {...props}>
        <div id="page-content">content</div>
      </Pagination>
    )

    expect(document.querySelector('div#page-content')).toBeInTheDocument()

    rerender(
      <Pagination {...props} currentPage={1}>
        <div id="page-content">content</div>
      </Pagination>
    )

    expect(document.querySelector('div#page-content')).toBeInTheDocument()

    const buttonElements = document
      .querySelector('.dnb-pagination__bar__inner')
      .querySelectorAll('button.dnb-pagination__button')

    const firstButton = buttonElements[0]
    expect(firstButton.classList).toContain('dnb-button--primary')
    expect(firstButton.getAttribute('aria-current')).toBe('page')

    const secondButton = buttonElements[1]
    expect(secondButton.classList).toContain('dnb-button--secondary')
    expect(secondButton).not.toHaveAttribute('aria-current')

    const prevNavButton = document.querySelectorAll('.dnb-button')[0]
    expect(prevNavButton).toHaveAttribute('disabled')
    expect(
      prevNavButton
        .querySelector('span.dnb-icon')

        .getAttribute('data-testid')
    ).toBe('chevron left icon')
  })

  it('reacts to prop changes and calls the render prop fn', () => {
    // Set our test reference
    let currentPage = 15

    const { rerender } = render(
      <Pagination {...props}>
        {({ pageNumber }) => {
          // Update our test reference
          currentPage = pageNumber

          return <div id="page-no">{pageNumber}</div>
        }}
      </Pagination>
    )

    expect(document.querySelector('div#page-no').textContent).toBe('15')

    const buttonElements = document
      .querySelector('.dnb-pagination__bar__inner')
      .querySelectorAll('button.dnb-pagination__button')

    fireEvent.click(buttonElements[2])
    expect(currentPage).toBe(13)
    expect(document.querySelector('div#page-no').textContent).toBe('13')

    fireEvent.click(buttonElements[3])
    expect(currentPage).toBe(14)
    expect(document.querySelector('div#page-no').textContent).toBe('14')

    rerender(
      <Pagination {...props} currentPage={5}>
        {({ pageNumber }) => {
          // Update our test reference
          currentPage = pageNumber

          return <div id="page-no">{pageNumber}</div>
        }}
      </Pagination>
    )
    expect(currentPage).toBe(5)
    expect(document.querySelector('div#page-no').textContent).toBe('5')

    rerender(
      <Pagination {...props} currentPage={3}>
        {({ pageNumber }) => {
          // Update our test reference
          currentPage = pageNumber

          return <div id="page-no">{pageNumber}</div>
        }}
      </Pagination>
    )
    expect(currentPage).toBe(3)
    expect(document.querySelector('div#page-no').textContent).toBe('3')
  })

  it('accepts element in the function return', () => {
    render(
      <Pagination pageCount={3} startupPage={2}>
        {({ pageNumber }) => <div>{pageNumber}</div>}
      </Pagination>
    )
    expect(
      document.querySelector('.dnb-pagination__content').textContent
    ).toBe('2')
  })

  it('keeps the content class when a className is given', () => {
    render(<Pagination.Content className="custom-class" />)

    const element = document.querySelector('.dnb-pagination__content')

    expect(element).toHaveClass('dnb-no-focus')
    expect(element).toHaveClass('custom-class')
  })

  it('sets content with setContent', () => {
    render(
      <Pagination pageCount={3} startupPage={2}>
        {({ pageNumber, setContent }) => {
          setContent(pageNumber, <div>{pageNumber}</div>)
        }}
      </Pagination>
    )
    expect(
      document.querySelector('.dnb-pagination__content').textContent
    ).toBe('2')

    const nextButton = document
      .querySelector('div.dnb-pagination__bar')
      .querySelector('.dnb-pagination__bar__skip')
      .querySelectorAll('.dnb-button')[1]

    expect(nextButton.getAttribute('title')).toBe('Neste side')

    fireEvent.click(nextButton)

    expect(
      document.querySelector('.dnb-pagination__content').textContent
    ).toBe('3')
  })

  it('should set correct class when paginationBarLayout is set to "horizontal"', () => {
    render(
      <Pagination
        pageCount={3}
        startupPage={2}
        paginationBarLayout="horizontal"
      >
        {({ pageNumber, setContent }) => {
          setContent(pageNumber, <div>{pageNumber}</div>)
        }}
      </Pagination>
    )
    expect(
      document.querySelector('.dnb-pagination__content').textContent
    ).toBe('2')

    expect(document.querySelector('.dnb-pagination')).toHaveClass(
      'dnb-pagination--layout-horizontal'
    )
  })

  it('rerenders properly', () => {
    const Rerender = () => {
      const [count, incrementBy] = useReducer((state, count) => {
        return state + count
      }, 1)
      const onClickHandler = () => incrementBy(1)
      return (
        <>
          <button id="button" onClick={onClickHandler}>
            {count}
          </button>
          <Pagination pageCount={3} startupPage={2}>
            {({ pageNumber, setContent }) => {
              setContent(
                pageNumber,
                <code>{JSON.stringify({ pageNumber, count })}</code>
              )
            }}
          </Pagination>
        </>
      )
    }
    render(<Rerender />)

    expect(document.querySelector('#button').textContent).toBe('1')
    expect(
      document.querySelector('.dnb-pagination__content').textContent
    ).toBe('{"pageNumber":2,"count":1}')

    fireEvent.click(document.querySelector('#button'))

    expect(document.querySelector('#button').textContent).toBe('2')
    expect(
      document.querySelector('.dnb-pagination__content').textContent
    ).toBe('{"pageNumber":2,"count":2}')

    const nextButton = document
      .querySelector('div.dnb-pagination__bar')
      .querySelector('.dnb-pagination__bar__skip')
      .querySelectorAll('.dnb-button')[1]

    fireEvent.click(nextButton)
    expect(
      document.querySelector('.dnb-pagination__content').textContent
    ).toBe('{"pageNumber":3,"count":2}')

    fireEvent.click(document.querySelector('#button'))
    expect(
      document.querySelector('.dnb-pagination__content').textContent
    ).toBe('{"pageNumber":3,"count":3}')
  })

  it('has valid onChange callback', () => {
    const onChange = vi.fn()

    render(<Pagination {...props} onChange={onChange} />)

    const nextButton = document
      .querySelector('div.dnb-pagination__bar')
      .querySelector('.dnb-pagination__bar__skip')
      .querySelectorAll('.dnb-button')[1]

    fireEvent.click(nextButton)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0].pageNumber).toBe(16)

    fireEvent.click(nextButton)
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange.mock.calls[1][0].pageNumber).toBe(17)
  })
})

describe('Infinity scroller', () => {
  beforeEach(() => {
    window.IntersectionObserver = vi.fn().mockImplementation(function () {
      return {
        observe: vi.fn(),
        disconnect: vi.fn(),
      }
    })
  })

  const props: PaginationProps = {
    pageCount: 5,
    currentPage: 3,
    minWaitTime: 0,
  }

  const PageItem = ({ children }) => (
    <div className="page-item">{children}</div>
  )

  const getPageItems = () => document.querySelectorAll('div.page-item')

  it('should show custom loading text', async () => {
    render(
      <Pagination
        mode="infinity"
        {...props}
        isLoadingText="Loading more items"
      />
    )

    const indicator = await waitFor(() => {
      const element = document.querySelector(
        '.dnb-pagination__indicator__inner'
      )

      expect(element).toBeInTheDocument()

      return element
    })

    expect(indicator).toHaveTextContent('Loading more items')
  })

  it('should derive startupPage from currentPage set after mount', async () => {
    const onStartup = vi.fn()

    const MyComponent = () => {
      const [currentPage, setCurrentPage] = useState(null)

      useEffect(() => {
        setCurrentPage(3)
      }, [])

      return (
        <Pagination
          mode="infinity"
          currentPage={currentPage}
          minWaitTime={0}
          onStartup={({ pageNumber, setContent }) => {
            setContent(pageNumber, <PageItem>{pageNumber}</PageItem>)
            onStartup({ pageNumber })
          }}
        />
      )
    }

    render(<MyComponent />)

    await waitFor(() => {
      expect(onStartup).toHaveBeenCalledTimes(1)
    })
    expect(onStartup).toHaveBeenCalledWith(
      expect.objectContaining({ pageNumber: 3 })
    )
  })

  it('should load pages with intersection observer (after)', async () => {
    const action = ({ pageNumber, setContent }) => {
      setContent(pageNumber, <PageItem>{pageNumber}</PageItem>)
    }

    const onEnd = vi.fn()
    const onStartup = vi.fn(action)
    const onChange = vi.fn(action)
    const onLoad = vi.fn()
    const observe = vi.fn()
    const disconnect = vi.fn()

    let callObserver
    window.IntersectionObserver = vi
      .fn()
      .mockImplementation(function (cb) {
        callObserver = cb
        return {
          observe,
          disconnect,
        }
      })

    const intersect = async () => {
      // Wait for the next marker to observe
      await waitFor(() => {
        expect(callObserver).toBeDefined()
      })

      const callback = callObserver
      callObserver = undefined

      act(() => {
        callback([{ isIntersecting: true }])
      })
    }

    render(
      <Pagination
        mode="infinity"
        {...props}
        onStartup={onStartup}
        onChange={onChange}
        onLoad={onLoad}
        onEnd={onEnd}
      />
    )

    await waitFor(() => {
      expect(getPageItems()).toHaveLength(1)
    })

    await intersect()

    await waitFor(() => {
      expect(observe).toHaveBeenCalledTimes(2)
      expect(getPageItems()).toHaveLength(2)
    })

    expect(document.querySelectorAll('div.page-item').length).toBe(2)
    expect(document.querySelectorAll('div.page-item')[0].textContent).toBe(
      '3'
    )
    expect(document.querySelectorAll('div.page-item')[1].textContent).toBe(
      '4'
    )

    await intersect()

    await waitFor(() => {
      expect(observe).toHaveBeenCalledTimes(3)
      expect(getPageItems()).toHaveLength(3)
    })

    expect(document.querySelectorAll('div.page-item').length).toBe(3)
    expect(document.querySelectorAll('div.page-item')[0].textContent).toBe(
      '3'
    )
    expect(document.querySelectorAll('div.page-item')[1].textContent).toBe(
      '4'
    )
    expect(document.querySelectorAll('div.page-item')[2].textContent).toBe(
      '5'
    )

    expect(disconnect).toHaveBeenCalledTimes(2)

    await intersect()

    await waitFor(() => {
      expect(onEnd).toHaveBeenCalledTimes(1)
    })

    expect(onStartup).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onLoad).toHaveBeenCalledTimes(3)
    expect(onEnd).toHaveBeenCalledTimes(1)
  })

  it('should handle startupCount properly', async () => {
    let resetInfinityHandler

    const onStartup = vi.fn()
    const onChange = vi.fn()

    let callObserver
    window.IntersectionObserver = vi
      .fn()
      .mockImplementation(function (cb) {
        callObserver = cb
        return {
          observe: vi.fn(),
          disconnect: vi.fn(),
        }
      })

    const intersect = async () => {
      // Wait for the next marker to observe
      await waitFor(() => {
        expect(callObserver).toBeDefined()
      })

      const callback = callObserver
      callObserver = undefined

      act(() => {
        callback([{ isIntersecting: true }])
      })
    }

    const startupPage = 2
    const perPageCount = 10

    const tableItems = []
    for (let i = 1; i <= 60; i++) {
      tableItems.push({
        ssn: i,
        content: <PageItem key={i}>page-{i}</PageItem>,
      })
    }

    const localStack = { current: {} }

    const MyComponent = () => {
      const [{ InfinityMarker, endInfinity, resetInfinity }] =
        useState(createPagination)
      const [currentPage, setCurrentPage] = useState(startupPage)

      resetInfinityHandler = resetInfinity

      tableItems
        .filter((cur, idx) => {
          const floor = (currentPage - 1) * perPageCount
          const ceil = floor + perPageCount
          return idx >= floor && idx < ceil
        })
        .forEach((item) => {
          localStack.current[item.ssn] = item.content
        })
      const items = Object.values(localStack.current)

      const action = ({ pageNumber }) => {
        setCurrentPage(pageNumber)

        if (pageNumber === 1) {
          endInfinity()
        }
      }

      return (
        <InfinityMarker
          minWaitTime={0}
          currentPage={currentPage}
          startupCount={2}
          onStartup={(e) => {
            action(e)
            onStartup(e)
          }}
          onChange={(e) => {
            action(e)
            onChange(e)
          }}
        >
          {items}
        </InfinityMarker>
      )
    }

    render(<MyComponent />)

    await waitFor(() => {
      expect(getPageItems()).toHaveLength(20)
    })

    expect(document.querySelectorAll('div.page-item').length).toBe(20)
    expect(document.querySelectorAll('div.page-item')[0].textContent).toBe(
      'page-11'
    )
    expect(
      document.querySelectorAll('div.page-item')[
        document.querySelectorAll('div.page-item').length - 1
      ].textContent
    ).toBe('page-30')

    await intersect()

    await waitFor(() => {
      expect(getPageItems()).toHaveLength(30)
    })

    expect(document.querySelectorAll('div.page-item').length).toBe(30)
    expect(document.querySelectorAll('div.page-item')[0].textContent).toBe(
      'page-11'
    )
    expect(
      document.querySelectorAll('div.page-item')[
        document.querySelectorAll('div.page-item').length - 1
      ].textContent
    ).toBe('page-40')

    await intersect()

    await waitFor(() => {
      expect(getPageItems()).toHaveLength(40)
    })

    expect(document.querySelectorAll('div.page-item').length).toBe(40)
    expect(document.querySelectorAll('div.page-item')[0].textContent).toBe(
      'page-11'
    )
    expect(
      document.querySelectorAll('div.page-item')[
        document.querySelectorAll('div.page-item').length - 1
      ].textContent
    ).toBe('page-50')

    localStack.current = {}
    act(() => {
      resetInfinityHandler()
    })

    await waitFor(() => {
      expect(getPageItems()).toHaveLength(10)
    })

    expect(document.querySelectorAll('div.page-item').length).toBe(10)
    expect(document.querySelectorAll('div.page-item')[0].textContent).toBe(
      'page-21'
    )
    expect(
      document.querySelectorAll('div.page-item')[
        document.querySelectorAll('div.page-item').length - 1
      ].textContent
    ).toBe('page-30')
  })

  it('should handle re-render with decreasing currentPage and not show the loadbar', async () => {
    const perPageCount = 10

    const tableItems = []
    for (let i = 1; i <= 60; i++) {
      tableItems.push({
        ssn: i,
        content: <PageItem key={i}>page-{i}</PageItem>,
      })
    }

    const localStack = { current: {} }

    const MyComponent = () => {
      const [{ InfinityMarker }] = useState(createPagination)

      // 1. Start with 2
      const [currentPage, setCurrentPage] = useState(2)

      tableItems
        .filter((cur, idx) => {
          const floor = (currentPage - 1) * perPageCount
          const ceil = floor + perPageCount
          return idx >= floor && idx < ceil
        })
        .forEach((item) => {
          localStack.current[item.ssn] = item.content
        })
      const items = Object.values(localStack.current)

      // 2. And set it back to 1
      useEffect(() => {
        setCurrentPage(1)
      }, [])

      return (
        <InfinityMarker minWaitTime={0} currentPage={currentPage}>
          {items}
        </InfinityMarker>
      )
    }

    render(<MyComponent />)

    await waitFor(() => {
      expect(getPageItems()).toHaveLength(20)
    })

    expect(document.querySelectorAll('div.page-item').length).toBe(20)
    expect(document.querySelectorAll('div.page-item')[0].textContent).toBe(
      'page-1'
    )
    expect(
      document.querySelectorAll('div.page-item')[
        document.querySelectorAll('div.page-item').length - 1
      ].textContent
    ).toBe('page-20')
    expect(
      document.querySelector('div.dnb-pagination__loadbar')
    ).not.toBeInTheDocument()
  })

  it('should load pages with load more button (before)', async () => {
    const action = ({ pageNumber, setContent }) => {
      setContent(pageNumber, <PageItem>{pageNumber}</PageItem>)
    }

    const onStartup = vi.fn(action)
    const onChange = vi.fn(action)
    const onLoad = vi.fn()

    const clickOnLoadMore = async (expectedPageCount: number) => {
      fireEvent.click(
        document.querySelector('div.dnb-pagination__loadbar button')
      )

      await waitFor(() => {
        expect(getPageItems()).toHaveLength(expectedPageCount)
      })
    }

    render(
      <Pagination
        mode="infinity"
        {...props}
        onStartup={onStartup}
        onChange={onChange}
        onLoad={onLoad}
      />
    )

    await waitFor(() => {
      expect(getPageItems()).toHaveLength(1)
      expect(
        document.querySelector('div.dnb-pagination__loadbar button')
      ).toBeInTheDocument()
    })

    expect(document.querySelectorAll('div.page-item').length).toBe(1)

    await clickOnLoadMore(2)

    expect(document.querySelectorAll('div.page-item').length).toBe(2)
    expect(document.querySelectorAll('div.page-item')[0].textContent).toBe(
      '2'
    )

    await clickOnLoadMore(3)

    expect(document.querySelectorAll('div.page-item').length).toBe(3)
    expect(document.querySelectorAll('div.page-item')[0].textContent).toBe(
      '1'
    )
    expect(
      document.querySelector('div.dnb-pagination__loadbar')
    ).not.toBeInTheDocument()

    expect(onStartup).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onLoad).toHaveBeenCalledTimes(3)
  })

  it('will pass children', () => {
    render(
      <Pagination mode="infinity" {...props}>
        <div id="page-content">content</div>
      </Pagination>
    )

    expect(document.querySelector('div#page-content')).toBeInTheDocument()
  })

  it('should support locale from provider', () => {
    const { rerender } = render(
      <Provider>
        <Pagination {...props} />
      </Provider>
    )

    const element = document.querySelector(
      '.dnb-pagination__bar__skip button'
    )

    expect(element.textContent).toContain(nb.prevTitle)

    rerender(
      <Provider locale="en-GB">
        <Pagination {...props} />
      </Provider>
    )

    expect(element.textContent).toContain(en.prevTitle)

    rerender(
      <Provider locale="nb-NO">
        <Pagination {...props} />
      </Provider>
    )

    expect(element.textContent).toContain(nb.prevTitle)
  })

  it('should support spacing props', () => {
    render(<Pagination top="2rem" {...props} />)

    const element = document.querySelector('.dnb-pagination')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual(['class'])
    expect(element).toHaveClass(
      'dnb-pagination',
      'dnb-space__top--large',
      'dnb-pagination--left'
    )
  })

  it('should support pagination bar space prop', () => {
    render(<Pagination barSpace="2rem" {...props} />)

    const element = document.querySelector('.dnb-pagination__bar')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual(['class'])
    expect(element).toHaveClass(
      'dnb-pagination__bar',
      'dnb-space__top--large'
    )
  })

  it('does not forward the internal createPagination props to the DOM', () => {
    const { Pagination } = createPagination()

    render(<Pagination pageCount={3} />)

    const element = document.querySelector('.dnb-pagination')
    expect(element).not.toHaveAttribute('store')
    expect(element).not.toHaveAttribute('rerender')
  })

  it('should support setContent from createPagination', async () => {
    const { Pagination, setContent } = createPagination()

    const PageItem = ({ children }) => (
      <div className="page-item">{children}</div>
    )

    render(
      <Pagination pageCount={3} currentPage={1}>
        {({ pageNumber, setContent: internalSetContent }) => {
          internalSetContent(
            pageNumber,
            <PageItem>page-{pageNumber}</PageItem>
          )
        }}
      </Pagination>
    )

    await waitFor(() => {
      expect(document.querySelector('.page-item')?.textContent).toBe(
        'page-1'
      )
    })

    // External setContent via createPagination should also work
    act(() => {
      setContent(2, <PageItem>page-2-external</PageItem>)
    })

    await waitFor(() => {
      const items = document.querySelectorAll('.page-item')
      const texts = Array.from(items).map((el) => el.textContent)
      expect(texts).toContain('page-2-external')
    })
  })

  it('should support InfinityMarker from createPagination', async () => {
    let resetInfinityHandler

    const onStartup = vi.fn()
    const onChange = vi.fn()
    const onLoad = vi.fn()
    const onEnd = vi.fn()

    const MyComponent = () => {
      const startupPage = 3
      const [{ InfinityMarker, endInfinity, resetInfinity }] =
        useState(createPagination)
      const [currentPage, setCurrentPage] = useState(startupPage)

      resetInfinityHandler = resetInfinity

      const action = ({ pageNumber }) => {
        setCurrentPage(pageNumber)

        if (pageNumber === 1) {
          endInfinity()
        }
      }

      return (
        <InfinityMarker
          minWaitTime={0}
          currentPage={currentPage}
          onStartup={(e) => {
            action(e)
            onStartup(e)
          }}
          onChange={(e) => {
            action(e)
            onChange(e)
          }}
          onLoad={onLoad}
          onEnd={onEnd}
        >
          <div id="page-content">page-{currentPage}</div>
        </InfinityMarker>
      )
    }

    render(<MyComponent />)

    const getPageContent = () =>
      document.querySelector('div#page-content').textContent

    const clickOnLoadMore = async (expectedPageContent: string) => {
      fireEvent.click(
        document.querySelector('div.dnb-pagination__loadbar button')
      )

      await waitFor(() => {
        expect(getPageContent()).toBe(expectedPageContent)
      })
    }

    await waitFor(() => {
      expect(onStartup).toHaveBeenCalledTimes(1)
      expect(
        document.querySelector('div.dnb-pagination__loadbar button')
      ).toBeInTheDocument()
    })

    expect(document.querySelector('div#page-content').textContent).toBe(
      'page-3'
    )

    await clickOnLoadMore('page-2')

    expect(document.querySelector('div#page-content').textContent).toBe(
      'page-2'
    )

    await clickOnLoadMore('page-1')

    expect(document.querySelector('div#page-content').textContent).toBe(
      'page-1'
    )

    await waitFor(() => {
      expect(onEnd).toHaveBeenCalledTimes(1)
    })

    expect(onStartup).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onLoad).toHaveBeenCalledTimes(3)
    expect(onEnd).toHaveBeenCalledTimes(1)

    act(() => {
      resetInfinityHandler()
    })

    await waitFor(() => {
      expect(getPageContent()).toBe('page-3')
      expect(onStartup).toHaveBeenCalledTimes(2)
    })

    expect(document.querySelector('div#page-content').textContent).toBe(
      'page-3'
    )

    expect(onStartup).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onLoad).toHaveBeenCalledTimes(4)
    expect(onEnd).toHaveBeenCalledTimes(1)
  })

  it('should show pagination bar using Bar component', () => {
    render(<Bar skeleton={false} />)

    expect(
      document.querySelector('.dnb-pagination__bar')
    ).toBeInTheDocument()
    expect(
      document.querySelector('.dnb-pagination__indicator')
    ).not.toBeInTheDocument()
  })

  it('should forward load button props', async () => {
    const action = ({ pageNumber, setContent }) => {
      setContent(pageNumber, <PageItem>{pageNumber}</PageItem>)
    }

    const onStartup = vi.fn(action)

    render(
      <Pagination
        mode="infinity"
        {...props}
        onStartup={onStartup}
        useLoadButton
        loadButton={{ text: 'Load please', iconPosition: 'right' }}
      />
    )

    await waitFor(() => {
      expect(getPageItems()).toHaveLength(1)
    })

    const loadButton = await waitFor(() => {
      const element = document.querySelector('.dnb-button--secondary')

      expect(element).toBeInTheDocument()

      return element as HTMLButtonElement
    })

    expect(loadButton).toHaveTextContent('Load please')
    expect(loadButton).toHaveClass('dnb-button--icon-position-right')
  })

  it('should accept custom component as value for loadButton', async () => {
    const action = ({ pageNumber, setContent }) => {
      setContent(pageNumber, <PageItem>{pageNumber}</PageItem>)
    }

    const onStartup = vi.fn(action)

    render(
      <Pagination
        mode="infinity"
        {...props}
        onStartup={onStartup}
        useLoadButton
        loadButton={() => (
          <button className="my-cool-button">The best load button</button>
        )}
      />
    )

    await waitFor(() => {
      expect(getPageItems()).toHaveLength(1)
      expect(document.querySelector('.my-cool-button')).toBeInTheDocument()
    })

    const loadButton = document.querySelector(
      '.my-cool-button'
    ) as HTMLButtonElement

    expect(loadButton).toHaveTextContent('The best load button')
    expect(loadButton.tagName).toBe('BUTTON')
  })
})

describe('Pagination ARIA', () => {
  it('should validate with ARIA rules for pagination bar', async () => {
    const snapshotProps: PaginationProps = {
      pageCount: 4,
      currentPage: 2,
    }

    const result = render(<Pagination {...snapshotProps} />)
    expect(await axeComponent(result)).toHaveNoViolations()
  })

  it('should validate with ARIA rules for Infinity Scroller', async () => {
    const result = render(
      <Pagination
        mode="infinity"
        pageCount={5}
        currentPage={3}
        minWaitTime={0}
      />
    )

    await waitFor(() => {
      expect(
        document.querySelector('.dnb-pagination__indicator')
      ).toBeInTheDocument()
    })

    expect(await axeComponent(result)).toHaveNoViolations()
  })
})

// React's deprecated .defaultProps would convert undefined values to the
// declared default. After migrating away from .defaultProps we replicate
// that behavior with removeUndefinedProps so that context overrides still
// work when a consumer passes an explicit `undefined`.
describe('undefined props should fall through to defaults', () => {
  it('should render with default pageCount when prop is explicitly undefined', () => {
    render(
      <Pagination pageCount={undefined} currentPage={1}>
        <div id="page-content">content</div>
      </Pagination>
    )

    // Should render without errors even when pageCount is undefined
    expect(document.querySelector('#page-content')).toBeInTheDocument()
  })
})

describe('Pagination transformNavigationItem', () => {
  const transformNavigationItem = (page: number, navigationItemProps) => (
    <Anchor href={`/page/${page}`} {...navigationItemProps} />
  )

  it('renders navigation buttons as anchor elements when transformNavigationItem is provided', () => {
    render(
      <Pagination
        pageCount={5}
        currentPage={1}
        transformNavigationItem={transformNavigationItem}
      />
    )

    const anchors = document.querySelectorAll(
      '.dnb-pagination__bar__inner a.dnb-pagination__button'
    )

    expect(anchors.length).toBeGreaterThan(0)
    anchors.forEach((anchor) => {
      expect(anchor.tagName).toBe('A')
    })
  })

  it('sets correct href on navigation buttons', () => {
    render(
      <Pagination
        pageCount={5}
        currentPage={1}
        transformNavigationItem={transformNavigationItem}
      />
    )

    const anchors = document.querySelectorAll(
      '.dnb-pagination__bar__inner a.dnb-pagination__button:not(.dnb-pagination__button--prev):not(.dnb-pagination__button--next)'
    )

    anchors.forEach((anchor) => {
      const pageNumber = anchor.textContent
      expect(anchor.getAttribute('href')).toBe(`/page/${pageNumber}`)
    })
  })

  it('renders prev/next as anchors inside the inner row', () => {
    render(
      <Pagination
        pageCount={5}
        currentPage={3}
        transformNavigationItem={transformNavigationItem}
      />
    )

    const prevButton = document.querySelector(
      '.dnb-pagination__bar__inner .dnb-pagination__button--prev'
    )
    const nextButton = document.querySelector(
      '.dnb-pagination__bar__inner .dnb-pagination__button--next'
    )

    expect(prevButton.tagName).toBe('A')
    expect(prevButton.getAttribute('href')).toBe('/page/2')

    expect(nextButton.tagName).toBe('A')
    expect(nextButton.getAttribute('href')).toBe('/page/4')
  })

  it('does not render prev button on first page', () => {
    render(
      <Pagination
        pageCount={5}
        currentPage={1}
        transformNavigationItem={transformNavigationItem}
      />
    )

    const prevButton = document.querySelector(
      '.dnb-pagination__bar__inner .dnb-pagination__button--prev'
    )

    expect(prevButton).toBeNull()
  })

  it('does not render next button on last page', () => {
    render(
      <Pagination
        pageCount={5}
        currentPage={5}
        transformNavigationItem={transformNavigationItem}
      />
    )

    const nextButton = document.querySelector(
      '.dnb-pagination__bar__inner .dnb-pagination__button--next'
    )

    expect(nextButton).toBeNull()
  })

  it('renders as buttons when transformNavigationItem is not provided', () => {
    render(<Pagination pageCount={5} currentPage={1} />)

    const buttons = document.querySelectorAll(
      '.dnb-pagination__bar__inner .dnb-pagination__button'
    )

    buttons.forEach((button) => {
      expect(button.tagName).toBe('BUTTON')
    })
  })

  it('does not render skip bar when transformNavigationItem is provided', () => {
    render(
      <Pagination
        pageCount={5}
        currentPage={3}
        transformNavigationItem={transformNavigationItem}
      />
    )

    const skipBar = document.querySelector('.dnb-pagination__bar__skip')

    expect(skipBar).toBeNull()
  })

  it('still calls onChange when clicking an anchor navigation button', () => {
    const onChange = vi.fn()

    render(
      <Pagination
        pageCount={5}
        currentPage={1}
        transformNavigationItem={transformNavigationItem}
        onChange={onChange}
      />
    )

    const secondPage = document.querySelector(
      '.dnb-pagination__bar__inner a.dnb-pagination__button:nth-child(2)'
    )
    fireEvent.click(secondPage)

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ pageNumber: 2 })
    )
  })

  it('does not call onChange on modified clicks when using anchor navigation items', () => {
    const onChange = vi.fn()

    render(
      <Pagination
        pageCount={5}
        currentPage={1}
        transformNavigationItem={transformNavigationItem}
        onChange={onChange}
      />
    )

    const secondPage = document.querySelector(
      '.dnb-pagination__bar__inner a.dnb-pagination__button:nth-child(2)'
    )

    // Use createEvent + preventDefault so jsdom does not attempt
    // navigation (which emits "Not implemented" warnings).
    const event = createEvent.click(secondPage, { metaKey: true })
    event.preventDefault()
    fireEvent(secondPage, event)

    expect(onChange).not.toHaveBeenCalled()
  })

  it('does not call onChange on modified prev/next clicks when using anchor navigation items', () => {
    const onChange = vi.fn()

    render(
      <Pagination
        pageCount={5}
        currentPage={3}
        transformNavigationItem={transformNavigationItem}
        onChange={onChange}
      />
    )

    const nextButton = document.querySelector(
      '.dnb-pagination__bar__inner a.dnb-pagination__button--next'
    )

    // Use createEvent + preventDefault so jsdom does not attempt
    // navigation (which emits "Not implemented" warnings).
    const event = createEvent.click(nextButton, { ctrlKey: true })
    event.preventDefault()
    fireEvent(nextButton, event)

    expect(onChange).not.toHaveBeenCalled()
  })

  it('calls preventDefault on normal anchor clicks to avoid double navigation', () => {
    render(
      <Pagination
        pageCount={5}
        currentPage={1}
        transformNavigationItem={transformNavigationItem}
      />
    )

    const anchor = document.querySelector(
      '.dnb-pagination__bar__inner a.dnb-pagination__button:nth-child(2)'
    )
    const event = createEvent.click(anchor)
    fireEvent(anchor, event)

    expect(event.defaultPrevented).toBe(true)
  })

  it('renders current page as a non-interactive span', () => {
    render(
      <Pagination
        pageCount={5}
        currentPage={3}
        transformNavigationItem={transformNavigationItem}
      />
    )

    const currentPage = document.querySelector(
      '.dnb-pagination__button--current'
    )

    expect(currentPage.tagName).toBe('SPAN')
    expect(currentPage.getAttribute('aria-current')).toBe('page')
    expect(currentPage.querySelector('[aria-hidden]').textContent).toBe(
      '3'
    )
    expect(currentPage.getAttribute('href')).toBeNull()
  })

  it('names the current page with screen reader text, not an aria-label on the span', () => {
    render(
      <Pagination
        pageCount={5}
        currentPage={3}
        transformNavigationItem={transformNavigationItem}
      />
    )

    const currentPage = document.querySelector(
      '.dnb-pagination__button--current'
    )

    // A span has no role, so screen readers can ignore an aria-label on it
    expect(currentPage).not.toHaveAttribute('aria-label')
    expect(currentPage.querySelector('.dnb-sr-only').textContent).toBe(
      'Side 3'
    )
  })
})

describe('Pagination scss', () => {
  it('has to match style dependencies css', () => {
    const css = loadScss(require.resolve('../style/deps.scss'))
    expect(css).toMatchSnapshot()
  })

  it('shows the current page in forced colors mode', () => {
    const css = loadScss(require.resolve('../style/dnb-pagination.scss'))

    expect(css).toMatch(
      /@media \(forced-colors: active\) \{\s*\.dnb-pagination__button\.dnb-button\[aria-current=page\] \{\s*background-color: Highlight;\s*color: HighlightText;\s*outline-color: Highlight;/
    )
    expect(css).toMatch(
      /\.dnb-pagination__button\.dnb-button\[aria-current=page\] \.dnb-button__text \{\s*forced-color-adjust: none;/
    )
    expect(css).toMatch(
      /\.dnb-pagination__button\.dnb-button\[aria-current=page\]:focus-visible:not\(\[disabled\]\) \{\s*outline-color: CanvasText;/
    )
  })

  it('sets the page button radius with a selector that wins over the Button styles in any load order', () => {
    const css = loadScss(require.resolve('../style/dnb-pagination.scss'))

    expect(css).toMatch(
      /\.dnb-pagination__button\.dnb-button \{\s*--button-border-radius: var\(--token-radius-xl\);/
    )
  })
})

describe('Pagination skeleton', () => {
  it('lets skeleton={false} override a skeleton Provider', () => {
    render(
      <Provider skeleton>
        <Pagination skeleton={false} pageCount={20} currentPage={10} />
      </Provider>
    )

    expect(document.querySelector('.dnb-skeleton')).toBeNull()
  })

  it('inherits the skeleton from the Provider', () => {
    render(
      <Provider skeleton>
        <Pagination pageCount={20} currentPage={10} />
      </Provider>
    )

    expect(document.querySelector('.dnb-pagination__dots')).toHaveClass(
      'dnb-skeleton'
    )
  })
})

describe('Pagination with a scoped Provider skeleton', () => {
  it('lets a scoped Provider skeleton={false} override the Provider skeleton', () => {
    render(
      <Provider skeleton Pagination={{ skeleton: false }}>
        <Pagination pageCount={5} />
      </Provider>
    )

    expect(document.querySelectorAll('.dnb-skeleton')).toHaveLength(0)
  })
})
