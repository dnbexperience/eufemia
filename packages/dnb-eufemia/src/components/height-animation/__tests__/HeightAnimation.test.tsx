import { useRef } from 'react'
import type {
  CSSProperties,
  DetailedHTMLProps,
  HTMLAttributes,
  RefObject,
} from 'react'
import { act, render, waitFor } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import HeightAnimation from '../HeightAnimation'
import HeightAnimationInstance from '../HeightAnimationInstance'
import {
  getElement,
  initializeTestSetup,
  mockHeight,
  nextAnimationFrame,
  runAnimation,
  simulateAnimationEnd,
} from './HeightAnimationUtils'
import { axeComponent } from '../../../core/test-utils/testSetup'
import type { ComponentMarkers } from '../../../shared/helpers/withComponentMarkers'

describe('HeightAnimation', () => {
  initializeTestSetup()

  it('should be open by default', () => {
    render(<HeightAnimation>visible content</HeightAnimation>)

    expect(getElement()).toHaveTextContent('visible content')
    expect(getElement()).toHaveClass('dnb-height-animation--is-visible')
    expect(getElement()).not.toHaveAttribute('style')
  })

  it('should have element in DOM when open property get true', () => {
    const { rerender } = render(<HeightAnimation open={false} />)

    expect(
      document.querySelector('.dnb-height-animation')
    ).not.toBeInTheDocument()

    rerender(<HeightAnimation open />)

    expect(
      document.querySelector('.dnb-height-animation--is-visible')
    ).toBeInTheDocument()
  })

  it('should set duration', () => {
    render(<HeightAnimation duration={1000} />)

    expect(
      document.querySelector('.dnb-height-animation')
    ).toHaveAttribute('style', '--duration: 1000ms;')
  })

  it('should set delay', () => {
    render(<HeightAnimation delay={1000} />)

    expect(
      document.querySelector('.dnb-height-animation')
    ).toHaveAttribute('style', '--delay: 1000ms;')
  })

  it('should adjust height when content changes', async () => {
    globalThis.readjustTime = 1

    const { rerender } = render(
      <HeightAnimation open={false}>123</HeightAnimation>
    )

    expect(
      document.querySelector('.dnb-height-animation')
    ).not.toBeInTheDocument()

    rerender(<HeightAnimation open>123</HeightAnimation>)

    runAnimation()

    expect(getElement()).toBeInTheDocument()
    expect(getElement()).toHaveAttribute('style', 'height: auto;')

    mockHeight(100)
    mockHeight(200)

    rerender(<HeightAnimation open>456</HeightAnimation>)

    // Wait for the useLayoutEffect to run and the animation to start
    // The shouldAdjust() check needs at least 1ms (readjustTime = 1) to pass
    await waitFor(() => {
      expect(getElement()).toHaveClass('dnb-height-animation--animating')
    })

    nextAnimationFrame()
    expect(getElement()).toHaveAttribute('style', 'height: 100px;')

    nextAnimationFrame()
    expect(getElement()).toHaveAttribute('style', 'height: 200px;')

    simulateAnimationEnd()
    expect(getElement()).toHaveAttribute('style', 'height: auto;')
  })

  it('does not adjust from an unmeasured height when the delay expires during a render', () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(1000)
    const adjust = vi.spyOn(HeightAnimationInstance.prototype, 'adjustTo')
    try {
      const { rerender } = render(
        <HeightAnimation>Initial content</HeightAnimation>
      )
      mockHeight(100)
      now.mockReturnValueOnce(1005).mockReturnValue(1020)
      rerender(<HeightAnimation>Updated content</HeightAnimation>)
      expect(adjust).not.toHaveBeenCalled()
      expect(getElement()).not.toHaveClass(
        'dnb-height-animation--animating'
      )
      expect(getElement()).not.toHaveStyle({ height: '0px' })
    } finally {
      now.mockRestore()
      adjust.mockRestore()
    }
  })

  it('should call onOpen', () => {
    const onOpen = vi.fn()
    const { rerender } = render(
      <HeightAnimation open={false} onOpen={onOpen} />
    )

    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(onOpen).toHaveBeenLastCalledWith(false)

    rerender(<HeightAnimation open onOpen={onOpen} />)

    simulateAnimationEnd()

    expect(onOpen).toHaveBeenCalledTimes(2)
    expect(onOpen).toHaveBeenLastCalledWith(true)

    rerender(<HeightAnimation open={false} onOpen={onOpen} />)

    simulateAnimationEnd()

    expect(onOpen).toHaveBeenCalledTimes(3)
    expect(onOpen).toHaveBeenLastCalledWith(false)
  })

  it('should call onAnimationEnd', () => {
    const onAnimationEnd = vi.fn()
    const { rerender } = render(
      <HeightAnimation open={false} onAnimationEnd={onAnimationEnd} />
    )

    expect(onAnimationEnd).toHaveBeenCalledTimes(0)

    rerender(
      <HeightAnimation open={true} onAnimationEnd={onAnimationEnd} />
    )

    simulateAnimationEnd()

    expect(onAnimationEnd).toHaveBeenCalledTimes(1)
    expect(onAnimationEnd).toHaveBeenLastCalledWith('opened')

    rerender(
      <HeightAnimation open={false} onAnimationEnd={onAnimationEnd} />
    )

    simulateAnimationEnd()

    expect(onAnimationEnd).toHaveBeenCalledTimes(2)
    expect(onAnimationEnd).toHaveBeenLastCalledWith('closed')
  })

  it('should call onInit', () => {
    const onInit = vi.fn()
    const { rerender } = render(
      <HeightAnimation onInit={onInit} open={false} />
    )

    expect(onInit).toHaveBeenCalledTimes(1)
    expect(onInit).toHaveBeenCalledWith(
      expect.any(HeightAnimationInstance)
    )

    rerender(<HeightAnimation onInit={onInit} open={true} />)

    expect(onInit).toHaveBeenCalledTimes(1)
  })

  it('should set height style to auto', () => {
    const { rerender } = render(<HeightAnimation open={false} />)

    rerender(<HeightAnimation open />)

    expect(getElement()).toHaveAttribute('style', 'height: 0px;')

    runAnimation()

    expect(getElement()).toHaveAttribute('style', 'height: auto;')
  })

  it('should keep the first paint style when a style is given', () => {
    const receivedStyles: Array<CSSProperties> = []
    const Element = ({
      style,
      children,
    }: DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement>) => {
      receivedStyles.push(style)
      return <div style={style}>{children}</div>
    }

    const { rerender } = render(
      <HeightAnimation
        open={false}
        element={Element}
        style={{ color: 'red' }}
      >
        content
      </HeightAnimation>
    )
    rerender(
      <HeightAnimation open element={Element} style={{ color: 'red' }}>
        content
      </HeightAnimation>
    )

    expect(receivedStyles).toContainEqual(
      expect.objectContaining({ visibility: 'hidden', color: 'red' })
    )
  })

  describe('compensateForGap', () => {
    it('should add wrapper element with compensateForGap class', () => {
      render(
        <HeightAnimation compensateForGap="auto">
          <span className="content">content</span>
        </HeightAnimation>
      )

      const inner = document.querySelector(
        '.dnb-height-animation > .dnb-height-animation__compensate-for-gap'
      )
      expect(inner).toBeInTheDocument()
    })

    it('should set marginTop when compensateForGap is given', () => {
      render(
        <div style={{ rowGap: '2rem' }}>
          <HeightAnimation compensateForGap="auto">
            <span className="content">content</span>
          </HeightAnimation>
        </div>
      )

      const main = document.querySelector('.dnb-height-animation')
      expect(main).toHaveStyle('margin-top: -32px;')

      const inner = main.querySelector(
        '.dnb-height-animation__compensate-for-gap'
      )
      expect(inner).toHaveStyle('margin-top: 32px;')
    })
  })

  describe('keepInDOM', () => {
    it('should have content in DOM when keepInDOM is true', () => {
      const { rerender } = render(
        <HeightAnimation keepInDOM>
          <span className="content">content</span>
        </HeightAnimation>
      )

      expect(document.querySelector('.content')).toBeInTheDocument()
      expect(getElement()).toHaveClass('dnb-height-animation--is-visible')

      rerender(
        <HeightAnimation keepInDOM open={false}>
          <span className="content">content</span>
        </HeightAnimation>
      )

      expect(document.querySelector('.content')).toBeInTheDocument()

      rerender(
        <HeightAnimation keepInDOM open>
          <span className="content">content</span>
        </HeightAnimation>
      )

      expect(document.querySelector('.content')).toBeInTheDocument()
      expect(getElement()).toHaveClass('dnb-height-animation--animating')

      simulateAnimationEnd()

      expect(getElement()).not.toHaveClass(
        'dnb-height-animation--animating'
      )
      expect(getElement()).toHaveClass('dnb-height-animation--is-in-dom')
      expect(getElement()).toHaveClass('dnb-height-animation--is-visible')
    })

    it('should set aria-hidden when closed and keepInDOM is true', () => {
      const { rerender } = render(
        <HeightAnimation open={false} keepInDOM />
      )

      expect(getElement()).toHaveAttribute('aria-hidden', 'true')

      rerender(<HeightAnimation keepInDOM open />)

      simulateAnimationEnd()

      expect(getElement()).toHaveAttribute('aria-hidden', 'false')

      rerender(<HeightAnimation keepInDOM open={false} />)

      simulateAnimationEnd()

      expect(getElement()).toHaveAttribute('aria-hidden', 'true')

      rerender(<HeightAnimation keepInDOM={false} open />)

      simulateAnimationEnd()

      expect(getElement()).not.toHaveAttribute('aria-hidden')
    })

    it('should make the content inert while it closes', () => {
      const { rerender } = render(
        <HeightAnimation keepInDOM open>
          <button>Button</button>
        </HeightAnimation>
      )

      expect(getElement()).not.toHaveAttribute('inert')

      rerender(
        <HeightAnimation keepInDOM open={false}>
          <button>Button</button>
        </HeightAnimation>
      )

      expect(getElement()).toHaveClass('dnb-height-animation--animating')
      expect(getElement()).toHaveAttribute('inert')

      simulateAnimationEnd()

      expect(getElement()).toHaveClass('dnb-height-animation--hidden')
      expect(getElement()).not.toHaveAttribute('inert')

      rerender(
        <HeightAnimation keepInDOM open>
          <button>Button</button>
        </HeightAnimation>
      )

      expect(getElement()).toHaveClass('dnb-height-animation--animating')
      expect(getElement()).not.toHaveAttribute('inert')
    })

    it('should set className "hidden" when closed and keepInDOM is true', () => {
      const { rerender } = render(
        <HeightAnimation open={false} keepInDOM />
      )

      expect(getElement()).toHaveClass('dnb-height-animation--hidden')

      rerender(<HeightAnimation open={true} keepInDOM />)

      simulateAnimationEnd()

      expect(getElement()).toHaveClass('dnb-height-animation--is-in-dom')
      expect(getElement()).toHaveClass('dnb-height-animation--is-visible')

      rerender(<HeightAnimation open={false} keepInDOM />)

      simulateAnimationEnd()

      expect(getElement()).toHaveClass('dnb-height-animation--hidden')
    })
  })

  describe('openOnFind', () => {
    function simulateOpenOnFindUnsupported() {
      const restores: Array<() => void> = []
      let target: object | null = document.documentElement

      while (target) {
        const owner = target
        const descriptor = Object.getOwnPropertyDescriptor(
          owner,
          'onbeforematch'
        )
        if (descriptor) {
          delete (owner as Record<string, unknown>).onbeforematch
          restores.push(() =>
            Object.defineProperty(owner, 'onbeforematch', descriptor)
          )
        }
        target = Object.getPrototypeOf(target)
      }

      return () => restores.forEach((restore) => restore())
    }

    it('should preserve a regular hidden attribute', () => {
      const { rerender } = render(
        <HeightAnimation hidden>content</HeightAnimation>
      )

      expect(getElement()).toHaveAttribute('hidden')

      rerender(<HeightAnimation hidden={false}>content</HeightAnimation>)

      expect(getElement()).not.toHaveAttribute('hidden')
    })

    it('should keep initially closed content findable', () => {
      render(
        <HeightAnimation open={false} openOnFind>
          <span className="content">content</span>
        </HeightAnimation>
      )

      expect(document.querySelector('.content')).toBeInTheDocument()
      expect(getElement()).toHaveAttribute('hidden', 'until-found')
    })

    it('should remove hidden before opening', () => {
      const { rerender } = render(
        <HeightAnimation open={false} openOnFind>
          content
        </HeightAnimation>
      )

      rerender(
        <HeightAnimation open openOnFind>
          content
        </HeightAnimation>
      )

      expect(getElement()).not.toHaveAttribute('hidden')
      expect(getElement()).toHaveClass('dnb-height-animation--animating')
    })

    it('should keep content findable after closing without animation', () => {
      const { rerender } = render(
        <HeightAnimation animate={false} openOnFind>
          content
        </HeightAnimation>
      )

      rerender(
        <HeightAnimation open={false} animate={false} openOnFind>
          content
        </HeightAnimation>
      )

      expect(getElement()).toHaveClass('dnb-height-animation--hidden')
      expect(getElement()).toHaveAttribute('hidden', 'until-found')
    })

    it('should hide content only after the closing animation', () => {
      const { rerender } = render(
        <HeightAnimation openOnFind>content</HeightAnimation>
      )

      mockHeight(100)
      rerender(
        <HeightAnimation open={false} openOnFind>
          content
        </HeightAnimation>
      )

      expect(getElement()).not.toHaveAttribute('hidden')
      expect(getElement()).toHaveClass('dnb-height-animation--animating')

      simulateAnimationEnd()

      expect(getElement()).toHaveAttribute('hidden', 'until-found')
      expect(getElement()).not.toHaveStyle('visibility: hidden')
    })

    it('should reveal matched content without onBeforeMatch', () => {
      render(
        <HeightAnimation open={false} openOnFind>
          content
        </HeightAnimation>
      )

      act(() => {
        getElement().dispatchEvent(new Event('beforematch'))
      })

      expect(getElement()).not.toHaveAttribute('hidden')
      expect(getElement()).not.toHaveClass('dnb-height-animation--hidden')
      expect(getElement()).toHaveAttribute('aria-hidden', 'false')
    })

    it('should call onBeforeMatch when matched content is revealed', () => {
      const onBeforeMatch = vi.fn()
      render(
        <HeightAnimation
          open={false}
          openOnFind
          onBeforeMatch={onBeforeMatch}
        >
          content
        </HeightAnimation>
      )

      act(() => {
        getElement().dispatchEvent(new Event('beforematch'))
      })

      expect(onBeforeMatch).toHaveBeenCalledTimes(1)
      expect(getElement()).not.toHaveAttribute('hidden')
    })

    it('should support the deprecated untilFound prop', () => {
      render(
        <HeightAnimation open={false} untilFound>
          content
        </HeightAnimation>
      )

      expect(getElement()).toHaveAttribute('hidden', 'until-found')
    })

    it('should prioritize openOnFind over untilFound', () => {
      render(
        <HeightAnimation open={false} openOnFind={false} untilFound>
          content
        </HeightAnimation>
      )

      expect(getElement()).not.toBeInTheDocument()
    })

    it('should fall back to regular keepInDOM hiding when unsupported', () => {
      const restore = simulateOpenOnFindUnsupported()

      try {
        render(
          <HeightAnimation open={false} openOnFind>
            content
          </HeightAnimation>
        )

        expect(getElement()).not.toHaveAttribute('hidden')
        expect(getElement()).toHaveClass('dnb-height-animation--hidden')
        expect(getElement()).toHaveAttribute('aria-hidden', 'true')

        getElement().dispatchEvent(new Event('beforematch'))
        expect(getElement()).toHaveClass('dnb-height-animation--hidden')
      } finally {
        restore()
      }
    })
  })

  it('should set custom style', () => {
    render(<HeightAnimation style={{ color: 'red' }} />)

    expect(getElement()).toHaveAttribute('style', 'color: red;')
  })

  it('should act with different states through the animation transition', () => {
    const { rerender } = render(<HeightAnimation keepInDOM />)

    expect(getElement()).toHaveClass('dnb-height-animation--is-visible')
    expect(getElement()).not.toHaveClass('dnb-height-animation--animating')
    expect(getElement()).toHaveClass('dnb-height-animation--parallax')
    expect(getElement()).not.toHaveClass('dnb-height-animation--hidden')

    runAnimation() // even there should be not animation

    expect(getElement()).toHaveClass('dnb-height-animation--is-visible')
    expect(getElement()).not.toHaveClass('dnb-height-animation--animating')
    expect(getElement()).toHaveClass('dnb-height-animation--parallax')
    expect(getElement()).not.toHaveClass('dnb-height-animation--hidden')

    mockHeight(100)
    rerender(<HeightAnimation open={false} keepInDOM />)

    expect(getElement()).toHaveClass('dnb-height-animation--is-visible')
    expect(getElement()).toHaveClass('dnb-height-animation--animating')
    expect(getElement()).not.toHaveClass('dnb-height-animation--parallax')
    expect(getElement()).not.toHaveClass('dnb-height-animation--hidden')

    runAnimation()

    expect(getElement()).not.toHaveClass(
      'dnb-height-animation--is-visible'
    )
    expect(getElement()).not.toHaveClass('dnb-height-animation--animating')
    expect(getElement()).not.toHaveClass('dnb-height-animation--parallax')
    expect(getElement()).toHaveClass('dnb-height-animation--hidden')

    mockHeight(150)
    rerender(<HeightAnimation open={true} keepInDOM />)

    expect(getElement()).toHaveClass('dnb-height-animation--is-visible')
    expect(getElement()).toHaveClass('dnb-height-animation--animating')
    expect(getElement()).toHaveClass('dnb-height-animation--parallax')
    expect(getElement()).not.toHaveClass('dnb-height-animation--hidden')

    runAnimation()

    expect(getElement()).toHaveClass('dnb-height-animation--is-visible')
    expect(getElement()).not.toHaveClass('dnb-height-animation--animating')
    expect(getElement()).toHaveClass('dnb-height-animation--parallax')
    expect(getElement()).not.toHaveClass('dnb-height-animation--hidden')
  })

  it('should have correct classes when animation is disabled', () => {
    const { rerender } = render(
      <HeightAnimation animate={false} keepInDOM />
    )

    expect(getElement()).toHaveClass('dnb-height-animation--is-visible')
    expect(getElement()).not.toHaveClass('dnb-height-animation--animating')
    expect(getElement()).not.toHaveClass('dnb-height-animation--parallax')
    expect(getElement()).not.toHaveClass('dnb-height-animation--hidden')

    rerender(<HeightAnimation open={false} animate={false} keepInDOM />)

    expect(getElement()).not.toHaveClass(
      'dnb-height-animation--is-visible'
    )
    expect(getElement()).not.toHaveClass('dnb-height-animation--animating')
    expect(getElement()).not.toHaveClass('dnb-height-animation--parallax')
    expect(getElement()).toHaveClass('dnb-height-animation--hidden')
  })

  it('should have constant of _supportsSpacingProps="children"', () => {
    expect(
      (HeightAnimation as ComponentMarkers)._supportsSpacingProps
    ).toBe('children')
  })

  it('should use given "element"', () => {
    render(<HeightAnimation element="span" />)

    expect(getElement().tagName).toBe('SPAN')
  })

  it('should not animate when globalThis.IS_TEST is true', () => {
    globalThis.IS_TEST = true

    const { rerender } = render(<HeightAnimation />)

    const element = document.querySelector('.dnb-height-animation')

    rerender(<HeightAnimation open={false} />)

    expect(element).not.toHaveClass('dnb-height-animation--animating')

    globalThis.IS_TEST = false
  })
})

describe('HeightAnimation without initializeTestSetup()', () => {
  beforeEach(() => {
    globalThis.IS_TEST = false
  })
  afterEach(() => {
    globalThis.IS_TEST = undefined
    window.requestAnimationFrame = undefined
  })

  it('should open without animation', () => {
    window.requestAnimationFrame = vi.fn(
      (callback: FrameRequestCallback) =>
        window.setTimeout(() => callback(0), 0)
    ) as typeof window.requestAnimationFrame

    const { rerender } = render(
      <HeightAnimation open={false}>visible content</HeightAnimation>
    )

    expect(getElement()).toBeNull()

    rerender(
      <HeightAnimation open={true}>visible content</HeightAnimation>
    )

    expect(getElement()).toHaveTextContent('visible content')
    expect(getElement()).toHaveClass('dnb-height-animation--is-visible')
    expect(window.requestAnimationFrame).toHaveBeenCalled()
  })

  it('gets valid ref element', () => {
    let ref: RefObject<HTMLElement>

    function MockComponent() {
      ref = useRef<HTMLElement | null>(null)
      return <HeightAnimation ref={ref}>content</HeightAnimation>
    }

    render(<MockComponent />)

    expect(ref.current instanceof HTMLDivElement).toBe(true)
    expect(ref.current.tagName).toBe('DIV')
    expect(ref.current.classList).toContain('dnb-height-animation')
  })
})

describe('HeightAnimation SSR', () => {
  it('should not include CSS custom properties in server-rendered HTML', () => {
    const html = renderToString(
      <HeightAnimation duration={600} delay={200}>
        content
      </HeightAnimation>
    )

    expect(html).not.toContain('--duration')
    expect(html).not.toContain('--delay')
  })

  it('should remove stale CSS custom properties when props are cleared', () => {
    const { rerender } = render(
      <HeightAnimation duration={600} delay={200}>
        content
      </HeightAnimation>
    )

    const element = document.querySelector(
      '.dnb-height-animation'
    ) as HTMLElement
    expect(element.style.getPropertyValue('--duration')).toBe('600ms')
    expect(element.style.getPropertyValue('--delay')).toBe('200ms')

    rerender(<HeightAnimation>content</HeightAnimation>)

    expect(element.style.getPropertyValue('--duration')).toBe('')
    expect(element.style.getPropertyValue('--delay')).toBe('')
  })

  it('should render with is-visible class when open', () => {
    const html = renderToString(
      <HeightAnimation open>content</HeightAnimation>
    )

    expect(html).toContain('dnb-height-animation--is-visible')
  })

  it('should not render element when open is false', () => {
    const html = renderToString(
      <HeightAnimation open={false}>content</HeightAnimation>
    )

    expect(html).not.toContain('dnb-height-animation')
  })
})

describe('HeightAnimation aria', () => {
  it('should validate', async () => {
    const Component = render(
      <HeightAnimation>visible content</HeightAnimation>
    )
    expect(await axeComponent(Component)).toHaveNoViolations()
  })
})
