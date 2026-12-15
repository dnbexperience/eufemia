/**
 * Component Test
 *
 */

import {
  act,
  Component,
  createRef,
  lazy,
  StrictMode,
  Suspense,
  useEffect,
  useLayoutEffect,
  useState,
} from 'react'
import type { ReactElement, ReactNode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import {
  axeComponent,
  loadScss,
  spyOnEufemiaWarn,
} from '../../../core/test-utils/testSetup'
import { render } from '@testing-library/react'
import Typography from '../../../elements/typography/Typography'
import { Theme } from '../../../shared'
import Provider from '../../../shared/Provider'
import type { HeadingProps, HeadingLevel } from '../Heading'
import Heading, {
  resetAllLevels,
  resetLevels,
  setNextLevel,
} from '../Heading'
import { windupHeadings, teardownHeadings } from '../HeadingHelpers'
import H3 from '../../../elements/H3'

const warn = vi.fn()

function expectEufemiaWarning(
  log: ReturnType<typeof spyOnEufemiaWarn>,
  message: string
) {
  expect(log.mock.calls).toContainEqual(
    expect.arrayContaining([expect.stringContaining(message)])
  )
}

describe('Heading component', () => {
  it('renders with empty props', () => {
    const props: HeadingProps = {}
    render(<Heading {...props} />)

    expect(document.querySelector('.dnb-heading')).toBeInTheDocument()
  })

  it('should expose Flex heading metadata on the rendered root', () => {
    render(<Heading>Heading</Heading>)

    expect(document.querySelector('.dnb-heading')).toHaveAttribute(
      'data-flex-item-type',
      'heading'
    )
  })

  describe('surface', () => {
    it('does not apply dark surface class by default', () => {
      render(<Heading>Heading</Heading>)

      const element = document.querySelector('.dnb-heading')

      expect(element.classList.contains('dnb-t--surface-dark')).toBe(false)
    })

    it('applies dark surface class from Theme.Context', () => {
      render(
        <Theme.Context surface="dark">
          <Heading>Heading</Heading>
        </Theme.Context>
      )

      const element = document.querySelector('.dnb-heading')

      expect(element.classList.contains('dnb-t--surface-dark')).toBe(true)
    })
  })

  it('should support inline styling', () => {
    render(<Heading text="text" style={{ color: 'red' }} />)

    expect(
      document.querySelector('.dnb-heading').getAttribute('style')
    ).toBe('color: red;')
  })

  it('should forward its HTML element ref', () => {
    const ref = createRef<HTMLElement>()

    render(<Heading ref={ref}>Heading</Heading>)

    expect(ref.current).toBe(document.querySelector('.dnb-heading'))
  })

  it('should handle falsy text values', () => {
    render(
      <>
        <Heading text={0}>Zero fallback</Heading>
        <Heading text="" increase>
          Empty fallback
        </Heading>
        <Heading text={false}>False fallback</Heading>
      </>
    )

    const elements = document.querySelectorAll('.dnb-heading')

    expect(elements[0]).toHaveTextContent('0')
    expect(elements[1]).toHaveTextContent('Empty fallback')
    expect(elements[2]).toHaveTextContent('False fallback')
  })

  it('should match level correction', () => {
    render(
      <StrictMode>
        <Heading level={2} debug={warn}>
          Heading #1
        </Heading>
        <Heading.Level reset={1} debug={warn}>
          <Heading level={2}>Heading #2</Heading>
          <Heading level={3}>Heading #3</Heading>
          <Heading level={4}>Heading #4</Heading>
          <Heading level={4}>Heading #5</Heading>
          <Heading level={2}>Heading #6</Heading>
          <Heading level={1}>Heading #7</Heading>
        </Heading.Level>
        <Heading.Level debug={warn}>
          <Heading>Heading #8</Heading>
        </Heading.Level>
        <Heading.Level increase debug={warn}>
          <Heading>Heading #9</Heading>
        </Heading.Level>
        <Heading.Level inherit debug={warn}>
          <Heading>Heading #10</Heading>
        </Heading.Level>
        <Heading debug inherit>
          Heading #11
        </Heading>
        <Heading debug inherit decrease>
          Heading #12
        </Heading>
      </StrictMode>
    )

    let i = -1
    const elem = document.querySelectorAll('.dnb-heading')
    expect(elem[++i].textContent).toBe('[h1] Heading #1')
    expect(elem[++i].textContent).toBe('[h1] Heading #2')
    expect(elem[++i].textContent).toBe('[h2] Heading #3')
    expect(elem[++i].textContent).toBe('[h3] Heading #4')
    expect(elem[++i].textContent).toBe('[h4] Heading #5')
    expect(elem[++i].textContent).toBe('[h2] Heading #6')
    expect(elem[++i].textContent).toBe('[h2] Heading #7')
    expect(elem[++i].textContent).toBe('[h2] Heading #8')
    expect(elem[++i].textContent).toBe('[h3] Heading #9')
    expect(elem[++i].textContent).toBe('[h3] Heading #10')
    expect(elem[++i].textContent).toBe('[h3] Heading #11')
    expect(elem[i + 1].textContent).toBe('[h2] Heading #12')
  })

  it.each([2, '2'] as const)(
    'should correct Heading level %s at the document root',
    (level) => {
      const log = spyOnEufemiaWarn()

      render(<Heading level={level}>Heading</Heading>)

      expect(document.querySelector('.dnb-heading')?.tagName).toBe('H1')
      expectEufemiaWarning(
        log,
        'Heading levels can only be changed by factor one!'
      )

      log.mockRestore()
    }
  )

  it('should settle repeated string levels', () => {
    const log = spyOnEufemiaWarn()

    render(
      <Heading.Level reset={1}>
        <Heading level="1">Heading #1</Heading>
        <Heading level="1">Heading #2</Heading>
      </Heading.Level>
    )

    const headings = document.querySelectorAll('.dnb-heading')
    expect(headings[0].tagName).toBe('H1')
    expect(headings[1].tagName).toBe('H2')
    expectEufemiaWarning(
      log,
      'Cannot set ([set]) heading level 1 several times!'
    )

    log.mockRestore()
  })

  it.each([3, '3'] as const)(
    'should correct Heading.Level level %s at the document root',
    (level) => {
      const log = spyOnEufemiaWarn()

      render(
        <Heading.Level level={level}>
          <Heading>Heading</Heading>
        </Heading.Level>
      )

      expect(document.querySelector('.dnb-heading')?.tagName).toBe('H1')
      expectEufemiaWarning(
        log,
        'Heading levels can only be changed by factor one!'
      )

      log.mockRestore()
    }
  )

  it.each([3, '3'] as const)(
    'should correct Heading.Level level %s after a heading',
    (level) => {
      const log = spyOnEufemiaWarn()

      render(
        <>
          <Heading>Heading #1</Heading>
          <Heading.Level level={level}>
            <Heading>Heading #2</Heading>
          </Heading.Level>
        </>
      )

      const headings = document.querySelectorAll('.dnb-heading')
      expect(headings[0].tagName).toBe('H1')
      expect(headings[1].tagName).toBe('H2')
      expectEufemiaWarning(
        log,
        'Heading levels can only be changed by factor one!'
      )

      log.mockRestore()
    }
  )

  it('should match global reset', () => {
    render(
      <StrictMode>
        <Heading.Level debug={warn} reset={1}>
          <Heading>Heading #1</Heading>
        </Heading.Level>

        <Heading.Level debug={warn} reset={1}>
          <Heading>Heading #2</Heading>
        </Heading.Level>

        <Heading debug>Heading #3</Heading>
        <Heading debug reset>
          Heading #4
        </Heading>
      </StrictMode>
    )

    let i = -1
    const elem = document.querySelectorAll('.dnb-heading')
    expect(elem[++i].textContent).toBe('[h1] Heading #1')
    expect(elem[++i].textContent).toBe('[h1] Heading #2')
    expect(elem[++i].textContent).toBe('[h2] Heading #3')
    expect(elem[i + 1].textContent).toBe('[h2] Heading #4')
  })

  it('should not reuse a torn-down counter when remounting an element', () => {
    const log = spyOnEufemiaWarn()
    const reusedHeading = <Heading>reused heading</Heading>
    const firstRender = render(reusedHeading)

    firstRender.unmount()

    render(
      <>
        {reusedHeading}
        <Heading>fresh heading</Heading>
      </>
    )

    const headings = document.querySelectorAll('.dnb-heading')
    expect(headings[0].tagName).toBe('H1')
    expect(headings[1].tagName).toBe('H2')
    expectEufemiaWarning(
      log,
      'Cannot set ([set]) heading level 1 several times!'
    )

    log.mockRestore()
  })

  it('should not share counters between reused element instances', () => {
    const log = spyOnEufemiaWarn()
    const reusedHeading = <Heading>reused heading</Heading>

    render(
      <>
        {reusedHeading}
        {reusedHeading}
        <Heading>fresh heading</Heading>
      </>
    )

    const headings = document.querySelectorAll('.dnb-heading')
    expect(headings[0].tagName).toBe('H1')
    expect(headings[1].tagName).toBe('H2')
    expect(headings[2].tagName).toBe('H2')
    expectEufemiaWarning(
      log,
      'Cannot set ([set]) heading level 1 several times!'
    )

    log.mockRestore()
  })

  it('should match context reset', () => {
    render(
      <StrictMode>
        <Heading.Level debug={warn} reset={1}>
          <Heading>Heading #1</Heading>
          <Heading>Heading #2</Heading>
          <Heading increase>Heading #3</Heading>
          <Heading.Level reset>
            <Heading>Heading #4</Heading>
          </Heading.Level>
          <Heading reset>Heading #5</Heading>
        </Heading.Level>
      </StrictMode>
    )

    let i = -1
    const elem = document.querySelectorAll('.dnb-heading')
    expect(elem[++i].textContent).toBe('[h1] Heading #1')
    expect(elem[++i].textContent).toBe('[h2] Heading #2')
    expect(elem[++i].textContent).toBe('[h3] Heading #3')
    expect(elem[++i].textContent).toBe('[h2] Heading #4')
    expect(elem[i + 1].textContent).toBe('[h2] Heading #5')
  })

  it('should reset context levels with Heading.Reset', () => {
    render(
      <Heading.Level reset={1}>
        <Heading>Heading #1</Heading>
        <Heading increase>Heading #2</Heading>
        <Heading increase>Heading #3</Heading>
        <Heading.Reset>
          <Heading>Heading #4</Heading>
        </Heading.Reset>
      </Heading.Level>
    )

    const headings = document.querySelectorAll('.dnb-heading')
    expect(headings[0].tagName).toBe('H1')
    expect(headings[1].tagName).toBe('H2')
    expect(headings[2].tagName).toBe('H3')
    expect(headings[3].tagName).toBe('H2')
  })

  it('should propagate updated Heading.Level props', () => {
    const App = ({ debug = false }) => (
      <Heading.Level reset={1} debug={debug}>
        <Heading>Heading</Heading>
      </Heading.Level>
    )
    const { rerender } = render(<App />)

    rerender(<App debug />)

    expect(document.querySelector('.dnb-heading')).toHaveTextContent(
      '[h1] Heading'
    )
  })

  it('should update mounted headings when Heading.Level changes', () => {
    const App = ({ level }: { level: HeadingLevel }) => (
      <Heading.Level level={level} skipCorrection>
        <Heading>Heading</Heading>
      </Heading.Level>
    )
    const { rerender } = render(<App level={2} />)

    expect(document.querySelector('.dnb-heading')?.tagName).toBe('H2')

    rerender(<App level={3} />)

    expect(document.querySelector('.dnb-heading')?.tagName).toBe('H3')
  })

  it.each([
    [
      'heading',
      <Heading key="middle" level={2}>
        Middle
      </Heading>,
    ],
    [
      'level provider',
      <Heading.Level key="middle" reset={2}>
        <Heading level={2}>Middle</Heading>
      </Heading.Level>,
    ],
  ])(
    'should recalculate after a preceding %s is removed',
    (_name, middle) => {
      const log = spyOnEufemiaWarn()
      const App = ({ showMiddle = true }) => (
        <Heading.Level reset={1}>
          <Heading key="first" level={1}>
            First
          </Heading>
          {showMiddle && middle}
          <Heading key="last" level={3}>
            Last
          </Heading>
        </Heading.Level>
      )
      const { rerender } = render(<App />)

      let headings = document.querySelectorAll('.dnb-heading')
      expect(Array.from(headings, ({ tagName }) => tagName)).toEqual([
        'H1',
        'H2',
        'H3',
      ])

      rerender(<App showMiddle={false} />)

      headings = document.querySelectorAll('.dnb-heading')
      expect(Array.from(headings, ({ tagName }) => tagName)).toEqual([
        'H1',
        'H2',
      ])
      expectEufemiaWarning(
        log,
        'Heading levels can only be changed by factor one!'
      )

      log.mockRestore()
    }
  )

  it('should match level correction with manual heading', () => {
    render(
      <StrictMode>
        <Heading.Level debug={warn} reset={1}>
          <Heading>Heading #1</Heading>
          <Heading>Heading #2</Heading>
          <H3 level="use">Heading #3</H3>
          <Heading>Heading #4</Heading>
        </Heading.Level>
      </StrictMode>
    )

    const first = document.querySelectorAll('h3.dnb-h--medium')
    expect(first[0].textContent).toBe('Heading #3')

    let i = -1
    const elem = document.querySelectorAll('.dnb-heading')
    expect(elem[++i].textContent).toBe('[h1] Heading #1')
    expect(elem[++i].textContent).toBe('[h2] Heading #2')
    expect(elem[i + 1].textContent).toBe('[h3] Heading #4')
  })

  it('should match after level state update', () => {
    const warn = vi.fn()

    const RenderComp = (props) => (
      <StrictMode>
        <Heading debug={warn} {...props}>
          Heading #1
        </Heading>
      </StrictMode>
    )
    const { rerender } = render(<RenderComp />)

    expect(document.querySelector('.dnb-heading').textContent).toBe(
      '[h1] Heading #1'
    )

    rerender(<RenderComp level={3} />)

    // We got a level correction here!
    expect(document.querySelector('.dnb-heading').textContent).toBe(
      '[h2] Heading #1'
    )

    // expect(warn). toHaveBeenCalledTimes(2) // 2 because of StrictMode
    expect(warn).toHaveBeenCalledWith(
      'Heading levels can only be changed by factor one! Got:',
      3,
      'and had before',
      1,
      '- The new level is',
      2,
      '\nNB: This warning was triggered by:',
      '',
      'Heading #1'
    )

    rerender(<RenderComp level={4} skipCorrection={true} />)

    expect(document.querySelector('.dnb-heading').textContent).toBe(
      '[h4] Heading #1'
    )
    // still one time, same as we had earlier
    expect(warn).toHaveBeenCalledTimes(1) // 2 because of StrictMode
  })

  it('should expose an updated level in the same commit', () => {
    const log = spyOnEufemiaWarn()
    const observedTags: Array<string> = []
    const App = ({ level = 1 }: { level?: HeadingLevel }) => {
      useLayoutEffect(() => {
        observedTags.push(document.querySelector('.dnb-heading')?.tagName)
      }, [level])

      return <Heading level={level}>Heading</Heading>
    }

    const { rerender } = render(<App />)

    rerender(<App level={3} />)

    expect(observedTags).toEqual(['H1', 'H2'])
    expect(document.querySelector('.dnb-heading')?.tagName).toBe('H2')
    expectEufemiaWarning(
      log,
      'Heading levels can only be changed by factor one!'
    )

    log.mockRestore()
  })

  it('should have correct leveling after using setNextLevel', async () => {
    const { rerender: rerenderH1, container: h1 } = render(
      <Heading debug={warn}>h1</Heading>
    )

    Heading.setNextLevel(2)

    const { rerender: rerenderH2, container: h2 } = render(
      <Heading debug={warn}>h2</Heading>
    )

    setNextLevel(3)

    const { rerender: rerenderH3, container: h3 } = render(
      <Heading.Level debug={warn}>
        <Heading>h3</Heading>
      </Heading.Level>
    )

    expect(h1.querySelector('.dnb-heading').textContent).toBe('[h1] h1')
    expect(h2.querySelector('.dnb-heading').textContent).toBe('[h2] h2')
    expect(h3.querySelector('.dnb-heading').textContent).toBe('[h3] h3')

    Heading.setNextLevel(4)

    rerenderH2(
      <Heading debug={warn} level={3}>
        h2
      </Heading>
    )
    expect(h2.querySelector('.dnb-heading').textContent).toBe('[h4] h2')

    setNextLevel(1)

    rerenderH2(
      <Heading debug={warn} level={5}>
        h2
      </Heading>
    )
    expect(h2.querySelector('.dnb-heading').textContent).toBe('[h1] h2')

    rerenderH2(
      <Heading debug={warn} level={2}>
        h2
      </Heading>
    )
    expect(h2.querySelector('.dnb-heading').textContent).toBe('[h2] h2')

    setNextLevel(2)

    rerenderH1(
      <Heading debug={warn} level={3}>
        h1
      </Heading>
    )
    expect(h1.querySelector('.dnb-heading').textContent).toBe('[h2] h1')

    rerenderH3(
      <Heading debug={warn} level={3}>
        h1
      </Heading>
    )
    expect(h3.querySelector('.dnb-heading').textContent).toBe('[h3] h1')
  })

  it('should not let stale globalNextLevel override an explicit reset prop', () => {
    setNextLevel(3)

    render(
      <Heading.Level debug={warn} reset={1}>
        <Heading>h1</Heading>
        <Heading>h2</Heading>
      </Heading.Level>
    )

    const headings = document.querySelectorAll('.dnb-heading')
    expect(headings[0].tagName).toBe('H1')
    expect(headings[0].textContent).toBe('[h1] h1')
    expect(headings[1].tagName).toBe('H2')
    expect(headings[1].textContent).toBe('[h2] h2')
  })

  it('should produce correct heading levels during hydration', async () => {
    const App = () => (
      <Heading.Level debug={warn} reset={1}>
        <Heading>h1</Heading>
        <Heading>h2</Heading>
      </Heading.Level>
    )

    // SSR pass — runs the component tree synchronously but
    // never fires effects (windupHeadings/teardownHeadings).
    const html = renderToString(<App />)
    expect(html).toContain('<h1')
    expect(html).toContain('<h2')

    const container = document.createElement('div')
    container.innerHTML = html
    document.body.appendChild(container)
    let root

    await act(async () => {
      root = hydrateRoot(container, <App />)
    })

    const headings = container.querySelectorAll('.dnb-heading')
    expect(headings[0].tagName).toBe('H1')
    expect(headings[1].tagName).toBe('H2')

    act(() => root.unmount())
    container.remove()
  })

  it('should isolate server renders with Heading.Level', () => {
    const App = () => (
      <Heading.Level reset={1}>
        <Heading>h1</Heading>
        <Heading increase>h2</Heading>
      </Heading.Level>
    )

    const firstRequest = renderToString(<App />)
    const secondRequest = renderToString(<App />)

    windupHeadings()
    teardownHeadings()

    expect(firstRequest).toContain('<h1')
    expect(firstRequest).toContain('<h2')
    expect(secondRequest).toContain('<h1')
    expect(secondRequest).toContain('<h2')
  })

  describe('when React discards a render', () => {
    function Throws(): ReactElement {
      throw new Error('Something went wrong')
    }

    class Boundary extends Component<{ children: ReactNode }> {
      override state = { hasError: false }

      static getDerivedStateFromError() {
        return { hasError: true }
      }

      override render() {
        return this.state.hasError ? (
          <Heading>Fallback</Heading>
        ) : (
          this.props.children
        )
      }
    }

    function createLazy() {
      let resolve: (module: { default: () => ReactElement }) => void
      const Lazy = lazy(
        () =>
          new Promise<{ default: () => ReactElement }>((done) => {
            resolve = done
          })
      )

      return {
        Lazy,
        load: () => resolve({ default: () => <p>Loaded</p> }),
      }
    }

    it('should render an error boundary fallback heading as h1', () => {
      const log = spyOnEufemiaWarn()
      const error = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined)

      render(
        <Boundary>
          <Throws />
        </Boundary>
      )

      expect(document.querySelector('.dnb-heading').tagName).toBe('H1')
      expect(log).not.toHaveBeenCalled()

      error.mockRestore()
      log.mockRestore()
    })

    it('should keep levels when a lazy sibling suspends', async () => {
      const log = spyOnEufemiaWarn()
      const { Lazy, load } = createLazy()

      render(
        <Suspense fallback="Loading">
          <Heading level={1}>Page title</Heading>
          <Heading level={2}>Section</Heading>
          <Lazy />
        </Suspense>
      )

      await act(async () => {
        load()
      })

      const headings = document.querySelectorAll('.dnb-heading')
      expect(headings[0].tagName).toBe('H1')
      expect(headings[1].tagName).toBe('H2')
      expect(log).not.toHaveBeenCalled()

      log.mockRestore()
    })

    it('should keep levels when a lazy sibling suspends after a committed heading', async () => {
      const log = spyOnEufemiaWarn()
      const { Lazy, load } = createLazy()

      render(
        <>
          <Heading level={1}>Page title</Heading>
          <Suspense fallback="Loading">
            <Heading level={2}>Section</Heading>
            <Lazy />
          </Suspense>
        </>
      )

      await act(async () => {
        load()
      })

      const headings = document.querySelectorAll('.dnb-heading')
      expect(headings[0].tagName).toBe('H1')
      expect(headings[1].tagName).toBe('H2')
      expect(log).not.toHaveBeenCalled()

      log.mockRestore()
    })

    it('should not warn when a lazy sibling suspends inside Heading.Level', async () => {
      const log = spyOnEufemiaWarn()
      const { Lazy, load } = createLazy()

      render(
        <Heading.Level reset={1}>
          <Suspense fallback="Loading">
            <Heading>Page title</Heading>
            <Lazy />
          </Suspense>
        </Heading.Level>
      )

      await act(async () => {
        load()
      })

      expect(document.querySelector('.dnb-heading').tagName).toBe('H1')
      expect(log).not.toHaveBeenCalled()

      log.mockRestore()
    })

    it('should still warn about a second level 1 heading', async () => {
      const log = spyOnEufemiaWarn()
      const { Lazy, load } = createLazy()

      render(
        <Suspense fallback="Loading">
          <Heading level={1}>Page title</Heading>
          <Heading level={1}>Another title</Heading>
          <Lazy />
        </Suspense>
      )

      await act(async () => {
        load()
      })

      const headings = document.querySelectorAll('.dnb-heading')
      expect(headings[0].tagName).toBe('H1')
      expect(headings[1].tagName).toBe('H2')
      expectEufemiaWarning(log, 'heading level 1 several times')

      log.mockRestore()
    })

    it('should continue from the last heading for headings that mount later', async () => {
      const { Lazy, load } = createLazy()
      let show: () => void

      function App() {
        const [isShown, setIsShown] = useState(false)
        show = () => setIsShown(true)

        return (
          <>
            <Heading level={1}>Title</Heading>
            <Suspense fallback="Loading">
              <Heading level={2}>Section</Heading>
              <Heading level={3}>Sub</Heading>
              <Lazy />
            </Suspense>
            {isShown && <Heading increase>Later</Heading>}
          </>
        )
      }

      render(<App />)

      await act(async () => {
        load()
      })
      await act(async () => {
        show()
      })

      const headings = document.querySelectorAll('.dnb-heading')
      expect(Array.from(headings, ({ tagName }) => tagName)).toEqual([
        'H1',
        'H2',
        'H3',
        'H4',
      ])
    })

    it('should keep levels in Strict Mode when a lazy sibling suspends after a committed heading', async () => {
      const log = spyOnEufemiaWarn()
      const { Lazy, load } = createLazy()

      render(
        <StrictMode>
          <Heading level={1}>Title</Heading>
          <Suspense fallback="Loading">
            <Heading level={2}>Section</Heading>
            <Lazy />
          </Suspense>
        </StrictMode>
      )

      await act(async () => {
        load()
      })

      const headings = document.querySelectorAll('.dnb-heading')
      expect(headings[0].tagName).toBe('H1')
      expect(headings[1].tagName).toBe('H2')

      log.mockRestore()
    })

    it('should not take an identical heading from another context for its own attempt', async () => {
      const log = spyOnEufemiaWarn()
      const { Lazy, load } = createLazy()

      render(
        <>
          <Heading level={1}>Title</Heading>
          <Heading.Level>
            <Suspense fallback="Loading">
              <Heading>Details</Heading>
              <Heading.Increase>
                <Heading>Details</Heading>
              </Heading.Increase>
              <Lazy />
            </Suspense>
          </Heading.Level>
          <Heading>Details</Heading>
        </>
      )

      await act(async () => {
        load()
      })

      const headings = document.querySelectorAll('.dnb-heading')
      expect(headings[3].tagName).toBe('H2')

      log.mockRestore()
    })

    it('should keep the level from setNextLevel when a lazy sibling suspends', async () => {
      const { Lazy, load } = createLazy()

      setNextLevel(3)

      render(
        <Suspense fallback="Loading">
          <Heading>A</Heading>
          <Heading>B</Heading>
          <Lazy />
        </Suspense>
      )

      await act(async () => {
        load()
      })

      const headings = document.querySelectorAll('.dnb-heading')
      expect(headings[0].tagName).toBe('H3')
      expect(headings[1].tagName).toBe('H3')
    })

    it('should not use a heading that renders later as the previous one', async () => {
      let show: () => void

      function App() {
        const [isShown, setIsShown] = useState(false)
        show = () => setIsShown(true)

        return (
          <>
            <Heading level={1}>A</Heading>
            {isShown && <Heading>New</Heading>}
            <Heading level={isShown ? 3 : 2}>C</Heading>
          </>
        )
      }

      render(<App />)

      await act(async () => {
        show()
      })

      const headings = document.querySelectorAll('.dnb-heading')
      expect(headings[0].tagName).toBe('H1')
      expect(headings[1].tagName).toBe('H2')
      expect(headings[2].tagName).toBe('H3')
    })
  })

  it('should have correct leveling after using resetLevels', () => {
    const { rerender, container: h2 } = render(
      <Heading debug={warn}>h2</Heading>
    )
    expect(h2.querySelector('.dnb-heading').textContent).toBe('[h1] h2')

    rerender(
      <Heading debug={warn} level={3}>
        h2
      </Heading>
    )
    expect(h2.querySelector('.dnb-heading').textContent).toBe('[h2] h2')

    resetLevels(1)

    rerender(
      <Heading debug={warn} level={4}>
        h2
      </Heading>
    )
    expect(h2.querySelector('.dnb-heading').textContent).toBe('[h1] h2')

    rerender(
      <Heading debug={warn} level={2}>
        h2
      </Heading>
    )
    expect(h2.querySelector('.dnb-heading').textContent).toBe('[h2] h2')
  })

  it('should have aria role and level if set as span element', () => {
    render(
      <Heading element="span" debug={warn} reset={1}>
        Heading #1
      </Heading>
    )

    const elem = document.querySelectorAll('span.dnb-heading')
    expect(elem[0].textContent).toBe('[h1] Heading #1')
    expect(elem[0].getAttribute('role')).toBe('heading')
    expect(elem[0].getAttribute('aria-level')).toBe('1')
    expect(elem[0].classList).toContain('dnb-h--xx-large')
    expect(elem[0].classList).not.toContain('dnb-h--undefined')
  })

  it('should refuse to set level below 1', () => {
    render(
      <Heading debug={warn} level={0 as HeadingLevel}>
        Heading #1
      </Heading>
    )

    expect(document.querySelectorAll('.dnb-heading')[0].textContent).toBe(
      '[h1] Heading #1'
    )
  })

  it('should not warn when setting h2 by increasing Header', () => {
    const debugWarning = vi.fn()
    render(
      <>
        <Heading debug={debugWarning}>Heading #1</Heading>
        <Heading debug={debugWarning} increase>
          Heading #2
        </Heading>
      </>
    )

    expect(document.querySelectorAll('.dnb-heading')[0].textContent).toBe(
      '[h1] Heading #1'
    )
    expect(document.querySelectorAll('.dnb-heading')[1].textContent).toBe(
      '[h2] Heading #2'
    )
    expect(debugWarning).not.toHaveBeenCalled()
  })

  it('should have correct size class', () => {
    render(
      <Heading debug={warn} size="x-large" reset={1}>
        Heading #1
      </Heading>
    )

    const elem = document.querySelectorAll('.dnb-heading')
    expect(elem[0].textContent).toBe('[h1] Heading #1')
    expect(elem[0].classList).toContain('dnb-h--x-large')
    expect(elem[0].getAttribute('class')).toBe(
      'dnb-heading dnb-h--x-large'
    )
  })

  it('should apply proseMaxWidth from Typography.Context', () => {
    render(
      <Typography.Context proseMaxWidth={40}>
        <Heading>Heading #1</Heading>
      </Typography.Context>
    )

    const element = document.querySelector('.dnb-heading') as HTMLElement

    expect(element.style.maxWidth).toBe('40ch')
  })

  it('should override proseMaxWidth prop with style maxWidth', () => {
    render(
      <Heading proseMaxWidth={80} style={{ maxWidth: '30ch' }}>
        Heading #1
      </Heading>
    )

    const element = document.querySelector('.dnb-heading') as HTMLElement

    expect(element.style.maxWidth).toBe('30ch')
  })

  it('should override proseMaxWidth from Typography.Context with style maxWidth', () => {
    render(
      <Typography.Context proseMaxWidth={80}>
        <Heading style={{ maxWidth: '30ch' }}>Heading #1</Heading>
      </Typography.Context>
    )

    const element = document.querySelector('.dnb-heading') as HTMLElement

    expect(element.style.maxWidth).toBe('30ch')
  })

  it('should set level if skipCorrection is true', () => {
    render(
      <StrictMode>
        <Heading.Level debug={warn} skipCorrection reset={1}>
          <Heading level={4}>Heading #1</Heading>
          <Heading increase>Heading #2</Heading>
        </Heading.Level>
      </StrictMode>
    )

    const elem = document.querySelectorAll('.dnb-heading')
    expect(elem[0].textContent).toBe('[h4] Heading #1')
    expect(elem[1].textContent).toBe('[h5] Heading #2')
  })

  it('should not increase level above 6', () => {
    const debug = vi.fn()

    render(
      <StrictMode>
        <Heading.Level debug={debug}>
          <Heading>Heading #1</Heading>
          <Heading.Increase skipCorrection level={6}>
            <Heading>Heading #2</Heading>
            <Heading increase>Heading #3</Heading>
          </Heading.Increase>
        </Heading.Level>
      </StrictMode>
    )

    const elem = document.querySelectorAll('.dnb-heading')
    expect(elem[0].textContent).toBe('[h1] Heading #1')
    expect(elem[1].textContent).toBe('[h6] Heading #2')
    expect(elem[2].textContent).toBe('[h6] Heading #3')
    expect(debug).not.toHaveBeenCalled()
  })

  it('should recalculate relative levels after state updates', () => {
    const { rerender } = render(<StateChanges />)

    let i = -1
    let elem = document.querySelectorAll('.dnb-heading')
    expect(elem[++i].textContent).toBe('[h1] h1')
    expect(elem[++i].textContent).toBe('[h2] h2')
    expect(elem[++i].textContent).toBe('[h3] h3')
    expect(elem[++i].textContent).toBe('[h3] h3 before')
    expect(elem[++i].textContent).toBe('[h3] Following')
    expect(elem[i + 1].textContent).toBe('[h2] h2')

    rerender(<StateChanges showHeading3={true} />)

    i = -1
    elem = document.querySelectorAll('.dnb-heading')
    expect(elem[++i].textContent).toBe('[h1] h1')
    expect(elem[++i].textContent).toBe('[h2] h2')
    expect(elem[++i].textContent).toBe('[h3] h3')
    expect(elem[++i].textContent).toBe('[h3] h3 before')
    expect(elem[++i].textContent).toBe('[h4] h4 1')
    expect(elem[++i].textContent).toBe('[h4] h4 2')
    expect(elem[++i].textContent).toBe('[h5] h5 1')
    expect(elem[++i].textContent).toBe('[h5] Following')
    expect(elem[i + 1].textContent).toBe('[h2] h2')

    rerender(<StateChanges showHeading4={true} />)

    i = -1
    elem = document.querySelectorAll('.dnb-heading')
    expect(elem[++i].textContent).toBe('[h1] h1')
    expect(elem[++i].textContent).toBe('[h2] h2')
    expect(elem[++i].textContent).toBe('[h3] h3')
    expect(elem[++i].textContent).toBe('[h3] h3 before')
    expect(elem[++i].textContent).toBe('[h4] h4 1')
    expect(elem[++i].textContent).toBe('[h4] h4 2')
    expect(elem[++i].textContent).toBe('[h5] h5 1')
    expect(elem[++i].textContent).toBe('[h5] Following')
    expect(elem[++i].textContent).toBe('[h6] h4 1')
    expect(elem[++i].textContent).toBe('[h6] h4 2')
    expect(elem[++i].textContent).toBe('[h6] h5 1')
    expect(elem[i + 1].textContent).toBe('[h2] h2')

    rerender(<StateChanges showHeading4={false} />)

    // also test to reset the context, as this should be truthy
    setNextLevel(1)

    rerender(<StateChanges showHeading4={true} />)

    i = -1
    elem = document.querySelectorAll('.dnb-heading')
    expect(elem[++i].textContent).toBe('[h1] h1')
    expect(elem[++i].textContent).toBe('[h2] h2')
    expect(elem[++i].textContent).toBe('[h3] h3')
    expect(elem[++i].textContent).toBe('[h3] h3 before')
    expect(elem[++i].textContent).toBe('[h4] h4 1')
    expect(elem[++i].textContent).toBe('[h4] h4 2')
    expect(elem[++i].textContent).toBe('[h5] h5 1')
    expect(elem[++i].textContent).toBe('[h5] Following')
    expect(elem[++i].textContent).toBe('[h6] h4 1')
    expect(elem[++i].textContent).toBe('[h6] h4 2')
    expect(elem[++i].textContent).toBe('[h6] h5 1')
    expect(elem[i + 1].textContent).toBe('[h2] h2')
  })

  it('should match default leveling', () => {
    render(
      <StrictMode>
        <Heading.Level debug={warn} reset={1}>
          <Heading>Heading #1</Heading>
          <Heading>Heading #2</Heading>

          <Heading.Increase>
            <Heading>Heading #3</Heading>
            <Heading up>Heading #4</Heading>
            <Heading down>Heading #5</Heading>
            <Heading decrease>Heading #6</Heading>
          </Heading.Increase>

          <Heading.Increase>
            <Heading>Heading #7</Heading>
            <Heading.Increase decrease>
              <Heading>Heading #8</Heading>
              <Heading decrease>Heading #9</Heading>
            </Heading.Increase>
          </Heading.Increase>
        </Heading.Level>
      </StrictMode>
    )

    let i = -1
    const elem = document.querySelectorAll('.dnb-heading')
    expect(elem[++i].textContent).toBe('[h1] Heading #1')
    expect(elem[++i].textContent).toBe('[h2] Heading #2')
    expect(elem[++i].textContent).toBe('[h3] Heading #3')
    expect(elem[++i].textContent).toBe('[h4] Heading #4')
    expect(elem[++i].textContent).toBe('[h3] Heading #5')
    expect(elem[++i].textContent).toBe('[h2] Heading #6')
    expect(elem[++i].textContent).toBe('[h3] Heading #7')
    expect(elem[++i].textContent).toBe('[h2] Heading #8')
    expect(elem[i + 1].textContent).toBe('[h2] Heading #9')
  })

  it('should validate with ARIA rules', async () => {
    const Comp = render(
      <StrictMode>
        <Heading.Level debug={warn} reset={1}>
          <Heading>Heading #1</Heading>
          <Heading>Heading #2</Heading>

          <Heading.Increase>
            <Heading>Heading #3</Heading>
            <Heading up>Heading #4</Heading>
            <Heading down>Heading #5</Heading>
            <Heading decrease>Heading #6</Heading>
          </Heading.Increase>

          <Heading.Increase>
            <Heading>Heading #7</Heading>
            <Heading.Increase decrease>
              <Heading>Heading #8</Heading>
              <Heading decrease>Heading #9</Heading>
            </Heading.Increase>
          </Heading.Increase>
        </Heading.Level>
      </StrictMode>
    )
    expect(await axeComponent(Comp, {})).toHaveNoViolations()
  })

  it('has to match style dependencies css', () => {
    const css = loadScss(require.resolve('../style/deps.scss'))
    expect(css).toMatchSnapshot()
  })

  it('should reset bookkeeping with resetAllLevels', () => {
    const firstRender = render(<Heading>first heading</Heading>)

    resetAllLevels()
    firstRender.unmount()

    const secondRender = render(
      <>
        <Heading>h1</Heading>
        <Heading increase>h2</Heading>
      </>
    )
    secondRender.unmount()

    render(
      <>
        <Heading>h1</Heading>
        <Heading increase>h2</Heading>
      </>
    )

    const headings = document.querySelectorAll('.dnb-heading')
    expect(headings[0].tagName).toBe('H1')
    expect(headings[1].tagName).toBe('H2')
  })
})

describe('Heading theming', () => {
  it.each(['sbanken', 'coconut'] as const)(
    'uses %s heading sizes when the brand is set via Provider',
    (brand) => {
      const ui = render(
        <Heading.Level reset={1}>
          <Heading>One</Heading>
          <Heading increase>Two</Heading>
        </Heading.Level>
      )
      // DNB (ui) maps a level-2 heading to "large"
      expect(
        ui.container
          .querySelectorAll('.dnb-heading')[1]
          .getAttribute('class')
      ).toContain('dnb-h--large')

      const themed = render(
        <Provider theme={{ brand }}>
          <Heading.Level reset={1}>
            <Heading>One</Heading>
            <Heading increase>Two</Heading>
          </Heading.Level>
        </Provider>
      )
      // Both brands map a level-2 heading to "x-large"
      expect(
        themed.container
          .querySelectorAll('.dnb-heading')[1]
          .getAttribute('class')
      ).toContain('dnb-h--x-large')
    }
  )
})

function StateChanges({
  showHeading3 = false,
  showHeading4 = false,
} = {}) {
  const [state, setState] = useState({
    showHeading3,
    showHeading4,
  })

  useEffect(() => {
    setState({ showHeading3, showHeading4: state.showHeading4 })
  }, [showHeading3]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setState({ showHeading4, showHeading3: state.showHeading3 })
  }, [showHeading4]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Heading.Level group="A" debug={warn} reset={1}>
      <Heading>h1</Heading>
      <Heading>h2</Heading>
      <Heading increase>h3</Heading>

      <Heading.Level group="B">
        <Heading>h3 before</Heading>
        {state.showHeading3 && (
          <StrictMode>
            <Heading increase>h4 1</Heading>
            <Heading>h4 2</Heading>
            <Heading increase>h5 1</Heading>
          </StrictMode>
        )}
        <Heading>Following</Heading>

        <Heading.Increase group="C">
          {state.showHeading4 && (
            <StrictMode>
              <Heading>h4 1</Heading>
              <Heading>h4 2</Heading>
              <Heading increase>h5 1</Heading>
            </StrictMode>
          )}
        </Heading.Increase>
      </Heading.Level>

      <Heading.Decrease group="C">
        <Heading>h2</Heading>
      </Heading.Decrease>
    </Heading.Level>
  )
}

describe('Heading skeleton', () => {
  it('lets skeleton={false} override a skeleton Provider', () => {
    render(
      <Provider skeleton>
        <Heading skeleton={false}>Title</Heading>
      </Provider>
    )

    expect(document.querySelector('.dnb-skeleton')).toBeNull()
  })

  it('inherits the skeleton from the Provider', () => {
    render(
      <Provider skeleton>
        <Heading>Title</Heading>
      </Provider>
    )

    expect(document.querySelector('.dnb-heading')).toHaveClass(
      'dnb-skeleton'
    )
  })
})
