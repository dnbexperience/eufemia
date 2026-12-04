import type { RefObject } from 'react'
import { renderToString } from 'react-dom/server'
import { render, screen } from '@testing-library/react'
import type { BadgeProps } from '../Badge'
import Badge from '../Badge'
import { confetti as Confetti } from '../../../icons'
import Icon from '../../Icon'
import Avatar from '../../Avatar'
import Button from '../../Button'
import CountryFlag from '../../CountryFlag'

import { loadScss, axeComponent } from '../../../core/test-utils/testSetup'
import { Provider } from '../../../shared'

describe('Badge', () => {
  it('renders without properties', () => {
    const props: BadgeProps = {}
    render(<Badge {...props} />)

    expect(document.querySelector('.dnb-badge')).toBeInTheDocument()
  })

  it('renders content as text', () => {
    const string = 'A'
    render(<Badge content={string} />)

    expect(screen.queryByText(string)).toBeInTheDocument()
  })

  it('keeps text and inline elements of the content in one flex item', () => {
    render(
      <Badge
        content={
          <>
            Due <strong>today</strong>
          </>
        }
      />
    )

    // Each direct text node would become its own flex item and lose the space at its edge
    const badge = document.querySelector('.dnb-badge')
    expect(badge.childNodes).toHaveLength(1)
    expect(badge.firstElementChild).toHaveClass('dnb-badge__content')
    expect(badge.firstElementChild.innerHTML).toBe(
      'Due <strong>today</strong>'
    )
  })

  it('renders string content without a wrapper', () => {
    render(<Badge content="Due today" />)

    const badge = document.querySelector('.dnb-badge')
    expect(badge.childNodes).toHaveLength(1)
    expect(badge.firstChild.nodeType).toBe(Node.TEXT_NODE)
  })

  it('renders content as number', () => {
    const number = 1
    const label = 'Notifications:'
    render(<Badge content={number} label={label} />)

    expect(screen.queryByText(number)).toBeInTheDocument()
    expect(screen.queryByText(label)).toBeInTheDocument()
  })

  it('supports variant content', () => {
    render(<Badge variant="content" content="content" />)

    const element = document.querySelector('.dnb-badge')

    expect(element).toHaveClass('dnb-badge dnb-badge--inline', {
      exact: true,
    })
  })

  it('renders formatted number when content is a number with notification variant', () => {
    const number = 10
    const label = 'Notifications:'
    render(<Badge content={number} variant="notification" label={label} />)

    // NumberFormat will format the number, so we check for the number value
    expect(screen.queryByText('10')).toBeInTheDocument()
    expect(screen.queryByText(label)).toBeInTheDocument()

    const element = document.querySelector('.dnb-badge')
    expect(element).toHaveClass('dnb-badge--variant-notification')
  })

  it('isolates context for NumberFormat in notification variant', () => {
    const { rerender } = render(
      <Provider NumberFormat={{ decimals: 2 }}>
        <Badge content={1} variant="notification" label="Amount:" />
      </Provider>
    )

    const badge = document.querySelector('.dnb-badge')
    expect(badge.textContent).toContain('Amount: 1')

    rerender(
      <Provider locale="de-DE" NumberFormat={{ decimals: 2 }}>
        <Badge content={1234} variant="notification" label="Amount:" />
      </Provider>
    )

    expect(badge.textContent).toContain('Amount: 1.234')
  })

  it('renders the label as string', () => {
    const label = 'Money:'
    const content = 100
    render(<Badge label={label} content={content} />)

    expect(screen.queryByText(label)).toBeInTheDocument()
    expect(screen.queryByText(content)).toBeInTheDocument()
  })

  it('renders the label as a react node', () => {
    const label = <span data-testid="react-node">ReactNode</span>
    render(<Badge label={label} content="something" />)

    expect(screen.queryByTestId('react-node')).toBeInTheDocument()
  })

  it('renders children as content', () => {
    render(
      <Badge content={<Icon icon={Confetti} />}>
        <Avatar.Group label="children:">
          <Avatar>A</Avatar>
        </Avatar.Group>
      </Badge>
    )

    expect(screen.queryByTestId('confetti icon')).toBeInTheDocument()
  })

  it('does not warn when notification badge content is a number', () => {
    process.env.NODE_ENV = 'development'
    global.console.log = vi.fn()
    render(
      <Badge variant="notification" content={1} label="Notifications:" />
    )
    expect(global.console.log).not.toHaveBeenCalled()
  })

  it('supports inline styling', () => {
    render(<Badge style={{ color: 'red' }}>A</Badge>)

    expect(
      document.querySelector('.dnb-badge').getAttribute('style')
    ).toBe('color: red;')
  })

  it('warns when Badge content is a number and is missing a label', () => {
    process.env.NODE_ENV = 'development'
    global.console.log = vi.fn()
    render(<Badge content={1} />)
    expect(global.console.log).toHaveBeenCalled()
  })

  it('does not warn when Badge content is a string and label is missing', () => {
    process.env.NODE_ENV = 'development'
    global.console.log = vi.fn()
    render(<Badge content="text" />)
    expect(global.console.log).not.toHaveBeenCalled()
  })

  describe('notification indicator', () => {
    it('renders an indicator when the notification variant has no content', () => {
      render(<Badge variant="notification" label="New messages" />)

      const badge = document.querySelector('.dnb-badge')
      expect(badge).toHaveClass(
        'dnb-badge--variant-notification',
        'dnb-badge--indicator'
      )
      expect(badge).toHaveTextContent('New messages')
    })

    it('renders an indicator on top of children', () => {
      render(
        <Badge variant="notification" label="New messages">
          <Avatar.Group label="Persons">
            <Avatar>A</Avatar>
          </Avatar.Group>
        </Badge>
      )

      expect(
        document.querySelector('.dnb-badge__root .dnb-badge--indicator')
      ).toBeInTheDocument()
    })

    it('does not render an indicator when there is content', () => {
      render(
        <Badge variant="notification" label="Notifications" content={0} />
      )

      expect(document.querySelector('.dnb-badge')).not.toHaveClass(
        'dnb-badge--indicator'
      )
    })

    it('does not render an indicator for the information variant', () => {
      render(<Badge variant="information" />)

      expect(document.querySelector('.dnb-badge')).not.toHaveClass(
        'dnb-badge--indicator'
      )
    })

    it('warns when the indicator is missing a label', () => {
      process.env.NODE_ENV = 'development'
      global.console.log = vi.fn()
      render(<Badge variant="notification" />)
      expect(global.console.log).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.stringContaining('Label required')
      )
    })

    it('does not warn when the indicator has a label', () => {
      process.env.NODE_ENV = 'development'
      global.console.log = vi.fn()
      render(<Badge variant="notification" label="New messages" />)
      expect(global.console.log).not.toHaveBeenCalled()
    })
  })

  it('does not warn when Badge content is a number and has a label', () => {
    process.env.NODE_ENV = 'development'
    global.console.log = vi.fn()
    render(<Badge content="text" label="Notifications:" />)
    expect(global.console.log).not.toHaveBeenCalled()
  })

  it('should support spacing props', () => {
    render(
      <Badge
        top="2rem"
        aria-label="Info about the badge"
        content="content"
      />
    )

    const element = document.querySelector('.dnb-badge')
    const attributes = Array.from(element.attributes).map(
      (attr) => attr.name
    )

    expect(attributes).toEqual(['role', 'class', 'aria-label'])
    expect(element).toHaveClass(
      'dnb-badge dnb-space__top--large dnb-badge--variant-information dnb-badge--inline dnb-badge--status-default',
      { exact: true }
    )
  })

  it('should place spacing classes on root element', () => {
    render(
      <Badge top="2rem" content="content">
        <span>Child content</span>
      </Badge>
    )

    const element = document.querySelector('.dnb-badge__root')

    expect(element).toHaveClass('dnb-badge__root dnb-space__top--large', {
      exact: true,
    })

    expect(
      Array.from(document.querySelector('.dnb-badge').classList)
    ).not.toContain('dnb-space__top--large')
  })

  it('should have role="status"', () => {
    render(<Badge content="content" />)

    const element = document.querySelector('.dnb-badge')

    expect(element.getAttribute('role')).toBe('status')
  })

  it('should inherit skeleton prop from provider', () => {
    render(
      <Provider skeleton>
        <Badge content="content" />
      </Provider>
    )

    const element = document.querySelector('.dnb-badge')

    expect(element).toHaveClass(
      'dnb-badge dnb-skeleton dnb-skeleton--shape dnb-badge--variant-information dnb-badge--inline dnb-badge--status-default',
      { exact: true }
    )
  })

  it('should support vertical alignment when used inline', () => {
    render(
      <p>
        This is text with a <Badge content={9} vertical="top" />
      </p>
    )

    const badge = document.querySelector('.dnb-badge')

    expect(badge).toHaveClass('dnb-badge--inline')
  })

  describe('default values', () => {
    it('has variant information as default', () => {
      render(<Badge />)

      expect(
        document.getElementsByClassName('dnb-badge--variant-information')
      ).toHaveLength(1)
    })

    it('has status neutral as default', () => {
      render(<Badge content="test" />)

      const element = document.querySelector('.dnb-badge')
      expect(element).toHaveClass('dnb-badge--status-default')
    })
  })

  describe('status and subtle props', () => {
    it('applies status class correctly', () => {
      const { rerender } = render(
        <Badge content="test" status="positive" />
      )
      let element = document.querySelector('.dnb-badge')
      expect(element).toHaveClass('dnb-badge--status-positive')

      rerender(<Badge content="test" status="warning" />)
      element = document.querySelector('.dnb-badge')
      expect(element).toHaveClass('dnb-badge--status-warning')

      rerender(<Badge content="test" status="negative" />)
      element = document.querySelector('.dnb-badge')
      expect(element).toHaveClass('dnb-badge--status-negative')
    })

    it('applies subtle class when subtle prop is true', () => {
      render(<Badge content="test" status="positive" subtle />)
      const element = document.querySelector('.dnb-badge')
      expect(element).toHaveClass('dnb-badge--status-positive')
      expect(element).toHaveClass('dnb-badge--subtle')
    })

    it('does not apply status or subtle classes for non-information variants', () => {
      render(
        <Badge
          content="test"
          variant="notification"
          status="positive"
          subtle
        />
      )
      const element = document.querySelector('.dnb-badge')
      expect(element).not.toHaveClass('dnb-badge--status-positive')
      expect(element).not.toHaveClass('dnb-badge--subtle')
      expect(element).toHaveClass('dnb-badge--variant-notification')
    })
  })

  describe('icon prop', () => {
    it('renders a primary icon by name before the content', () => {
      render(<Badge content="Due today" icon="calendar" />)

      const badge = document.querySelector('.dnb-badge')
      const icon = badge.querySelector('.dnb-badge__icon')

      expect(icon).toHaveClass('dnb-icon')
      expect(icon.querySelector('svg')).toBeInTheDocument()
      expect(icon).toHaveAttribute('aria-hidden', 'true')
      expect(badge.firstElementChild).toBe(icon)
      expect(badge).toHaveTextContent('Due today')
    })

    it('renders an icon component', () => {
      render(<Badge content="Party" icon={Confetti} />)

      expect(
        document.querySelector('.dnb-badge .dnb-badge__icon svg')
      ).toBeInTheDocument()
    })

    it('renders an Icon element without wrapping it in another icon', () => {
      render(
        <Badge
          content="Party"
          icon={<Icon icon={Confetti} className="custom" />}
        />
      )

      const icons = document.querySelectorAll('.dnb-badge .dnb-icon')

      expect(icons).toHaveLength(1)
      expect(icons[0]).toHaveClass('dnb-badge__icon', 'custom')
    })

    it('renders other elements, such as a CountryFlag, inside the icon', () => {
      render(<Badge content="Norway" icon={<CountryFlag iso="NO" />} />)

      expect(
        document.querySelector('.dnb-badge__icon .dnb-country-flag')
      ).toBeInTheDocument()
    })

    it('places the icon after the label', () => {
      render(<Badge content="Due today" label="Status" icon="calendar" />)

      const badge = document.querySelector('.dnb-badge')

      expect(badge.children[0]).toHaveClass('dnb-sr-only')
      expect(badge.children[1]).toHaveClass('dnb-badge__icon')
    })

    it('places the icon before the wrapper of formatted content', () => {
      render(
        <Badge
          icon="calendar"
          content={
            <>
              Due <strong>today</strong>
            </>
          }
        />
      )

      const badge = document.querySelector('.dnb-badge')

      expect(badge.children).toHaveLength(2)
      expect(badge.children[0]).toHaveClass('dnb-badge__icon')
      expect(badge.children[1]).toHaveClass('dnb-badge__content')
      expect(badge.children[1].innerHTML).toBe(
        'Due <strong>today</strong>'
      )
    })

    it('does not render the icon for non-information variants', () => {
      render(
        <Badge
          content={1}
          label="Notifications"
          variant="notification"
          icon="calendar"
        />
      )

      expect(
        document.querySelector('.dnb-badge__icon')
      ).not.toBeInTheDocument()
    })
  })

  describe('on a Button', () => {
    it('reserves label space on the side of a notification badge', () => {
      render(
        <Badge
          content={1}
          label="Notifications"
          variant="notification"
          horizontal="left"
          vertical="top"
        >
          <Button text="Messages" />
        </Badge>
      )

      expect(document.querySelector('.dnb-badge__root')).toHaveClass(
        'dnb-badge__root--button-left'
      )
    })

    it('does not reserve label space for a notification badge without content', () => {
      render(
        <Badge
          label="New messages"
          variant="notification"
          horizontal="right"
          vertical="top"
        >
          <Button text="Messages" />
        </Badge>
      )

      expect(document.querySelector('.dnb-badge__root').className).toBe(
        'dnb-badge__root'
      )
    })

    it('does not reserve label space for other variants or children', () => {
      render(
        <>
          <Badge content="New" horizontal="right" vertical="top">
            <Button text="Messages" />
          </Badge>
          <Badge
            content={1}
            label="Notifications"
            variant="notification"
            horizontal="right"
            vertical="top"
          >
            <Avatar.Group label="Persons">
              <Avatar>A</Avatar>
            </Avatar.Group>
          </Badge>
        </>
      )

      document.querySelectorAll('.dnb-badge__root').forEach((root) => {
        expect(root.className).toBe('dnb-badge__root')
      })
    })

    it('estimates the badge width in the server markup', () => {
      const html = renderToString(
        <Badge
          content={1234}
          label="Notifications"
          variant="notification"
          horizontal="right"
          vertical="top"
        >
          <Button text="Messages" />
        </Badge>
      )

      expect(html).toContain('dnb-badge__root--button-right')
      expect(html).toContain(
        '--badge-width:max(1.5rem, calc(2.7 * var(--font-size-x-small) + 0.5rem))'
      )
    })

    it('observes the badge width once across re-renders', () => {
      const original = window.ResizeObserver
      const observe = vi.fn()
      window.ResizeObserver = class {
        observe = observe
        unobserve = vi.fn()
        disconnect = vi.fn()
      }

      try {
        const renderBadge = () => (
          <Badge
            content={1}
            label="Notifications"
            variant="notification"
            horizontal="right"
            vertical="top"
          >
            <Button text="Messages" />
          </Badge>
        )
        const { rerender } = render(renderBadge())
        rerender(renderBadge())
        rerender(renderBadge())

        expect(observe).toHaveBeenCalledTimes(1)
        expect(observe).toHaveBeenCalledWith(
          document.querySelector('.dnb-badge')
        )
      } finally {
        window.ResizeObserver = original
      }
    })
  })

  describe('hideBadge prop', () => {
    it('hides the badge when hideBadge is true', () => {
      render(
        <Badge content="test" hideBadge>
          Hello
        </Badge>
      )
      expect(document.querySelector('.dnb-badge')).not.toBeInTheDocument()
    })

    it('shows the badge when hideBadge is false', () => {
      render(
        <Badge content="test" hideBadge={false}>
          Hello
        </Badge>
      )
      expect(document.querySelector('.dnb-badge')).toBeInTheDocument()
    })

    it('keeps children visible when hideBadge is true', () => {
      render(
        <Badge content="badge content" hideBadge>
          <span data-testid="child">Child content</span>
        </Badge>
      )
      expect(screen.queryByTestId('child')).toBeInTheDocument()
      expect(
        document.querySelector('.dnb-badge__root')
      ).toBeInTheDocument()
      expect(document.querySelector('.dnb-badge')).not.toBeInTheDocument()
    })
  })

  it('should forward ref', () => {
    const ref: RefObject<HTMLElement | null> = { current: null }

    render(<Badge ref={ref} content="1" />)

    const element = document.querySelector('.dnb-badge')
    expect(ref.current).toBe(element)
  })

  it('should forward ref as a function', () => {
    let refElement: HTMLElement | null = null
    const refFn = (elem: HTMLElement) => {
      refElement = elem
    }

    render(<Badge ref={refFn} content="1" />)

    const element = document.querySelector('.dnb-badge')
    expect(refElement).toBe(element)
  })
})

describe('Badge aria', () => {
  it('should validate', async () => {
    const Component = render(<Badge content="1" />)
    expect(await axeComponent(Component)).toHaveNoViolations()
  })
})

describe('Badge scss', () => {
  it('should match style dependencies css', () => {
    const css = loadScss(require.resolve('../style/deps.scss'))
    expect(css).toMatchSnapshot()
  })
})

describe('Badge with a scoped Provider skeleton', () => {
  it('lets a scoped Provider skeleton={false} override the Provider skeleton', () => {
    render(
      <Provider skeleton Badge={{ skeleton: false }}>
        <Badge content="3" />
      </Provider>
    )

    expect(document.querySelectorAll('.dnb-skeleton')).toHaveLength(0)
  })
})
