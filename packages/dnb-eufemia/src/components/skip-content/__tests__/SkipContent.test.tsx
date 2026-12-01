import { createRef } from 'react'
import { act, fireEvent, render, waitFor } from '@testing-library/react'
import type { SkipContentAllProps } from '../SkipContent'
import SkipContent from '../SkipContent'
import Section from '../../Section'
import { axeComponent, loadScss } from '../../../core/test-utils/testSetup'

describe('SkipContent', () => {
  it('renders with properties as object', () => {
    const props: SkipContentAllProps = { selector: '#unique-id' }
    render(
      <>
        <SkipContent {...props} />
        <Section id="unique-id">content</Section>
      </>
    )

    expect(document.querySelector('.dnb-skip-content')).toBeInTheDocument()
  })

  it('should have one button child with dnb-sr-only class', () => {
    render(
      <>
        <SkipContent selector="#unique-id" text="Text" />
        <Section id="unique-id">content</Section>
      </>
    )

    const element = document.querySelector('.dnb-skip-content')
    expect(element.childNodes).toHaveLength(1)
    expect((element.childNodes[0] as HTMLButtonElement).className).toBe(
      'dnb-sr-only'
    )
    expect((element.childNodes[0] as HTMLButtonElement).tagName).toBe(
      'BUTTON'
    )
  })

  it('should have no aria-hidden on button', () => {
    render(
      <>
        <SkipContent selector="#unique-id" text="Text" />
        <Section id="unique-id">content</Section>
      </>
    )

    const element = document.querySelector('.dnb-skip-content')
    expect(element.childNodes[0] as HTMLButtonElement).not.toHaveAttribute(
      'aria-hidden'
    )
  })

  it('should have a certain amount of attributes on button', () => {
    render(
      <>
        <SkipContent selector="#unique-id" text="Text" />
        <Section id="unique-id">content</Section>
      </>
    )

    const element = document.querySelector('.dnb-skip-content')
    expect((element.childNodes[0] as HTMLButtonElement).attributes)
      .toMatchInlineSnapshot(`
      NamedNodeMap {
        "class": "dnb-sr-only",
        "type": "button",
      }
    `)
  })

  it('should have given text in DOM', () => {
    render(
      <>
        <SkipContent
          selector="#unique-id"
          text="Skip table with enter key – or continue tabbing"
        />
        <Section id="unique-id">content</Section>
      </>
    )

    const element = document.querySelector('.dnb-skip-content')
    expect(element.textContent).toBe(
      'Skip table with enter key – or continue tabbing'
    )
  })

  it('should show button and set focus on content element', async () => {
    render(
      <>
        <SkipContent selector="#unique-id" focusDelay={1}>
          Aria
        </SkipContent>
        <Section id="unique-id">content</Section>
      </>
    )

    expect(document.activeElement.tagName).toBe('BODY')

    const element = document.querySelector('.dnb-skip-content')

    // 1. make it visible
    fireEvent.keyUp(element.querySelector('button.dnb-sr-only'), {
      key: 'Tab',
    })

    expect(element.querySelector('button.dnb-sr-only')).toHaveAttribute(
      'tabindex',
      '-1'
    )
    expect(element.querySelector('button.dnb-sr-only')).toHaveAttribute(
      'aria-hidden',
      'true'
    )

    // 2. make focus action
    fireEvent.click(element.querySelector('.dnb-button'))

    await waitFor(() => {
      expect(document.activeElement.tagName).toBe('SECTION')
      expect(element.querySelector('.dnb-button')).not.toBeInTheDocument()
    })
    expect(document.activeElement.classList).toContain(
      'dnb-skip-content__focus'
    )
  })

  it('should focus the shown button when a ref is given', () => {
    const ref = createRef<HTMLButtonElement>()

    render(
      <>
        <SkipContent selector="#unique-id" ref={ref}>
          Aria
        </SkipContent>
        <Section id="unique-id">content</Section>
      </>
    )

    const element = document.querySelector('.dnb-skip-content')

    fireEvent.keyUp(element.querySelector('button.dnb-sr-only'), {
      key: 'Tab',
    })

    const button = element.querySelector('.dnb-button')

    expect(document.activeElement).toBe(button)
    expect(ref.current).toBe(button)
  })

  it('should keep setting focus when an onClick is given', async () => {
    const onClick = vi.fn()

    render(
      <>
        <SkipContent
          selector="#unique-id"
          focusDelay={1}
          onClick={onClick}
        >
          Aria
        </SkipContent>
        <Section id="unique-id">content</Section>
      </>
    )

    const element = document.querySelector('.dnb-skip-content')

    fireEvent.keyUp(element.querySelector('button.dnb-sr-only'), {
      key: 'Tab',
    })
    fireEvent.click(element.querySelector('.dnb-button'))

    expect(onClick).toHaveBeenCalledTimes(1)

    await waitFor(() => {
      expect(document.activeElement.tagName).toBe('SECTION')
    })
    expect(element.querySelector('.dnb-button')).not.toBeInTheDocument()
  })

  it('should set focus on a target whose id is not a valid CSS identifier', async () => {
    render(
      <>
        <SkipContent selector="#unique:id" focusDelay={0}>
          Aria
        </SkipContent>
        <button id="unique:id">content</button>
      </>
    )

    const element = document.querySelector('.dnb-skip-content')
    fireEvent.keyUp(element.querySelector('button.dnb-sr-only'), {
      key: 'Tab',
    })
    fireEvent.click(element.querySelector('.dnb-button'))

    await waitFor(() => {
      expect(document.activeElement).toHaveAttribute('id', 'unique:id')
    })
  })

  it('should not add a supplemental focus ring to interactive targets', async () => {
    render(
      <>
        <SkipContent selector="#unique-id" focusDelay={0}>
          Aria
        </SkipContent>
        <button id="unique-id">content</button>
      </>
    )

    const element = document.querySelector('.dnb-skip-content')
    fireEvent.keyUp(element.querySelector('button.dnb-sr-only'), {
      key: 'Tab',
    })
    fireEvent.click(element.querySelector('.dnb-button'))

    await waitFor(() => {
      expect(document.activeElement).toHaveAttribute('id', 'unique-id')
    })
    expect(document.activeElement).not.toHaveClass(
      'dnb-skip-content__focus'
    )
  })

  describe('when the button is hidden for some frames', () => {
    let frames: FrameRequestCallback[]
    let buttonIsHidden: boolean

    const runNextFrame = () => {
      const callbacks = frames
      frames = []
      act(() => {
        callbacks.forEach((callback) => callback(performance.now()))
      })
    }

    beforeEach(() => {
      frames = []
      buttonIsHidden = true

      vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
        (callback) => frames.push(callback)
      )

      // In a browser, a hidden button does not take focus, for example
      // during its short visibility transition with reduced motion
      const focus = HTMLElement.prototype.focus
      vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(
        function (this: HTMLElement, ...args) {
          if (
            buttonIsHidden &&
            this.matches('.dnb-skip-content .dnb-button')
          ) {
            return
          }
          focus.apply(this, args)
        }
      )
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('should move focus from the helper to the button once it can take focus', () => {
      render(
        <>
          <SkipContent selector="#unique-id">Aria</SkipContent>
          <Section id="unique-id">content</Section>
        </>
      )

      const element = document.querySelector('.dnb-skip-content')
      const helper = element.querySelector<HTMLElement>(
        'button.dnb-sr-only'
      )
      helper.focus()

      fireEvent.keyUp(helper, { key: 'Tab' })
      runNextFrame()

      expect(document.activeElement).toBe(helper)

      buttonIsHidden = false
      runNextFrame()

      expect(document.activeElement).toBe(
        element.querySelector('.dnb-button')
      )
    })

    it('should not take focus back when focus has moved on', () => {
      render(
        <>
          <SkipContent selector="#unique-id">Aria</SkipContent>
          <Section id="unique-id">content</Section>
          <input id="other" />
        </>
      )

      const element = document.querySelector('.dnb-skip-content')
      const helper = element.querySelector<HTMLElement>(
        'button.dnb-sr-only'
      )
      helper.focus()

      fireEvent.keyUp(helper, { key: 'Tab' })

      const other = document.getElementById('other')
      other.focus()

      buttonIsHidden = false
      runNextFrame()

      expect(element.querySelector('.dnb-button')).toBeInTheDocument()
      expect(document.activeElement).toBe(other)
    })
  })

  it('should hide button when pressing tab key two times (blur second button)', async () => {
    render(
      <>
        <SkipContent selector="#unique-id" focusDelay={1}>
          Aria
        </SkipContent>
        <Section id="unique-id">content</Section>
      </>
    )

    expect(document.activeElement.tagName).toBe('BODY')

    const element = document.querySelector('.dnb-skip-content')

    // 1. make it visible
    fireEvent.keyUp(element.querySelector('button.dnb-sr-only'), {
      key: 'Tab',
    })

    await waitFor(() => {
      // because of requestAnimationFrame
      expect(document.activeElement.tagName).toBe('BUTTON')
    })

    // 2. blur the event
    fireEvent.blur(element.querySelector('.dnb-button'))

    await waitFor(() => {
      expect(element.querySelector('.dnb-button')).not.toBeInTheDocument()
    })
    expect(document.activeElement.tagName).toBe('BODY')
  })

  it('should keep hiding the button when an onBlur is given', async () => {
    const onBlur = vi.fn()

    render(
      <>
        <SkipContent selector="#unique-id" focusDelay={1} onBlur={onBlur}>
          Aria
        </SkipContent>
        <Section id="unique-id">content</Section>
      </>
    )

    const element = document.querySelector('.dnb-skip-content')

    fireEvent.keyUp(element.querySelector('button.dnb-sr-only'), {
      key: 'Tab',
    })
    fireEvent.blur(element.querySelector('.dnb-button'))

    expect(onBlur).toHaveBeenCalledTimes(1)

    await waitFor(() => {
      expect(element.querySelector('.dnb-button')).not.toBeInTheDocument()
    })
  })

  it('should have aria-live with polite when visible', async () => {
    render(
      <>
        <SkipContent selector="#unique-id" />
        <Section id="unique-id">content</Section>
      </>
    )

    const element = document.querySelector('.dnb-skip-content')

    expect(element).toBeInTheDocument()

    // make it visible
    fireEvent.keyUp(element.querySelector('button.dnb-sr-only'), {
      key: 'Tab',
    })

    expect(
      document.querySelector('.dnb-height-animation')
    ).toHaveAttribute('aria-live', 'polite')
  })

  it('should validate axe test', async () => {
    const Component = render(
      <>
        <SkipContent selector="#unique-id">Aria</SkipContent>
        <Section id="unique-id">
          <SkipContent.Return selector="#unique-id">
            return
          </SkipContent.Return>
          content
        </Section>
      </>
    )

    const element = document.querySelector('.dnb-skip-content')

    // make it visible
    fireEvent.keyUp(element.querySelector('button.dnb-sr-only'), {
      key: 'Tab',
    })

    expect(await axeComponent(Component)).toHaveNoViolations()
  })

  it('scss has to match snapshot', () => {
    const css = loadScss(require.resolve('../style/deps.scss'))
    expect(css).toMatchSnapshot()
  })
})

describe('SkipContent.Return', { retry: 3 }, () => {
  it('should show button and set focus on content element', async () => {
    render(
      <>
        <SkipContent selector="#unique-id" focusDelay={1}>
          Aria
        </SkipContent>
        <Section id="unique-id">
          <SkipContent.Return selector="#unique-id" focusDelay={1}>
            return
          </SkipContent.Return>
          content
        </Section>
      </>
    )

    expect(document.activeElement.tagName).toBe('BODY')

    const element = document.querySelector('.dnb-skip-content')

    // 1. make it visible
    fireEvent.keyUp(element.querySelector('button.dnb-sr-only'), {
      key: 'Tab',
    })

    expect(element.querySelector('button.dnb-sr-only')).toHaveAttribute(
      'tabindex',
      '-1'
    )
    expect(element.querySelector('button.dnb-sr-only')).toHaveAttribute(
      'aria-hidden',
      'true'
    )

    // 2. make focus action
    fireEvent.click(element.querySelector('.dnb-button'))

    await waitFor(() => {
      expect(document.activeElement.tagName).toBe('SECTION')
      expect(element.querySelector('.dnb-button')).not.toBeInTheDocument()
      expect(document.activeElement.classList).toContain(
        'dnb-skip-content__focus'
      )
    })

    const section = document.querySelector('#unique-id')

    // 3. make "return" visible
    fireEvent.keyUp(section.querySelector('button.dnb-sr-only'), {
      key: 'Tab',
    })

    expect(section.querySelector('button.dnb-sr-only')).toHaveAttribute(
      'tabindex',
      '-1'
    )
    expect(section.querySelector('button.dnb-sr-only')).toHaveAttribute(
      'aria-hidden',
      'true'
    )

    // 4. make focus action
    fireEvent.click(section.querySelector('.dnb-button'))

    await waitFor(() => {
      expect(document.activeElement.tagName).toBe('BUTTON')
      expect(section.querySelector('.dnb-button')).not.toBeInTheDocument()
      expect(
        // First parent is HeightAnimation, second is span.dnb-skip-content
        document.activeElement.parentElement.parentElement.getAttribute(
          'id'
        )
      ).toBe('unique-id--alias')
    })
  })
})
