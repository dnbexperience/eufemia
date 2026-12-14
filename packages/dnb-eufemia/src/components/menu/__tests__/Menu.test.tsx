import { act } from 'react'
import type { ComponentType, ReactNode } from 'react'
import { render, fireEvent } from '@testing-library/react'
import { axeComponent, loadScss } from '../../../core/test-utils/testSetup'
import Menu from '../Menu'

vi.mock('../../popover/Popover', async () => {
  return {
    default: (
      await vi.importActual<typeof import('./testHelpers')>(
        './testHelpers'
      )
    ).MockPopover,
  }
})

describe('Menu integration', () => {
  it('renders a complete menu with root, content, and actions', () => {
    render(
      <Menu.Root open={true}>
        <Menu.Button>
          {({ active, ...props }) => <button {...props}>Open Menu</button>}
        </Menu.Button>
        <Menu.List aria-label="File actions">
          <Menu.Action text="Copy" />
          <Menu.Action text="Paste" />
          <Menu.Divider />
          <Menu.Action text="Delete" />
        </Menu.List>
      </Menu.Root>
    )

    const menu = document.querySelector('[role="menu"]')
    expect(menu).toBeInTheDocument()

    const items = document.querySelectorAll('[role="menuitem"]')
    expect(items).toHaveLength(3)

    const divider = document.querySelector('[role="separator"]')
    expect(divider).toBeInTheDocument()
  })

  it('renders with render function trigger', () => {
    render(
      <Menu.Root open={true}>
        <Menu.Button>
          {({ active, ...triggerProps }) => (
            <button {...triggerProps} data-active={active}>
              Menu
            </button>
          )}
        </Menu.Button>
        <Menu.List aria-label="Actions">
          <Menu.Action text="Item 1" />
        </Menu.List>
      </Menu.Root>
    )

    const trigger = document.querySelector('button')
    expect(trigger).toBeInTheDocument()
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu')
  })

  it('fires action onClick and closes menu', () => {
    const onClick = vi.fn()
    const onOpenChange = vi.fn()

    render(
      <Menu.Root open={true} onOpenChange={onOpenChange}>
        <Menu.Button>
          {({ active, ...props }) => <button {...props}>Menu</button>}
        </Menu.Button>
        <Menu.List aria-label="Actions">
          <Menu.Action text="Click me" onClick={onClick} />
        </Menu.List>
      </Menu.Root>
    )

    const item = document.querySelector('[role="menuitem"]')
    fireEvent.click(item)

    expect(onClick).toHaveBeenCalledTimes(1)
    // closeAll triggers onOpenChange(false)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('keeps the keyboard navigation when the list has an onKeyDown', () => {
    const onKeyDown = vi.fn()

    render(
      <Menu.Root open={true}>
        <Menu.Button>
          {({ active, ...props }) => <button {...props}>Menu</button>}
        </Menu.Button>
        <Menu.List aria-label="Actions" onKeyDown={onKeyDown}>
          <Menu.Action text="Item 1" />
          <Menu.Action text="Item 2" />
        </Menu.List>
      </Menu.Root>
    )

    const list = document.querySelector('[role="menu"]')
    fireEvent.keyDown(list, { key: 'ArrowDown' })

    expect(onKeyDown).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(
      document.querySelectorAll('[role="menuitem"]')[0]
    )
  })

  it('renders menu with icons', () => {
    render(
      <Menu.Root open={true}>
        <Menu.Button>
          {({ active, ...props }) => <button {...props}>Menu</button>}
        </Menu.Button>
        <Menu.List aria-label="Actions">
          <Menu.Action icon="bell" text="Alert" />
          <Menu.Action icon="trash" text="Delete" />
        </Menu.List>
      </Menu.Root>
    )

    const icons = document.querySelectorAll('.dnb-menu__action__icon')
    expect(icons).toHaveLength(2)
  })

  it('renders menu with mixed action types', () => {
    render(
      <Menu.Root open={true}>
        <Menu.Button>
          {({ active, ...props }) => <button {...props}>Menu</button>}
        </Menu.Button>
        <Menu.List aria-label="Actions">
          <Menu.Action text="Button action" onClick={vi.fn()} />
          <Menu.Action text="Link action" href="/path" />
          <Menu.Action text="Disabled" disabled />
        </Menu.List>
      </Menu.Root>
    )

    const items = document.querySelectorAll('[role="menuitem"]')
    expect(items).toHaveLength(3)

    expect(
      document.querySelector('.dnb-menu__action--link')
    ).toBeInTheDocument()
    expect(
      document.querySelector('.dnb-menu__action--disabled')
    ).toBeInTheDocument()
  })

  it('disabled action does not fire onClick', () => {
    const onClick = vi.fn()

    render(
      <Menu.Root open={true}>
        <Menu.Button>
          {({ active, ...props }) => <button {...props}>Menu</button>}
        </Menu.Button>
        <Menu.List aria-label="Actions">
          <Menu.Action text="Disabled" disabled onClick={onClick} />
        </Menu.List>
      </Menu.Root>
    )

    const item = document.querySelector('[role="menuitem"]')
    fireEvent.click(item)

    expect(onClick).not.toHaveBeenCalled()
  })

  it('renders action with to and custom element for router navigation', () => {
    const MockLink = ({
      to,
      children,
      ...rest
    }: {
      to: string
      children: ReactNode
    }) => (
      <a href={to} data-router-link {...rest}>
        {children}
      </a>
    )

    render(
      <Menu.Root open={true}>
        <Menu.Button>
          {({ active, ...props }) => <button {...props}>Menu</button>}
        </Menu.Button>
        <Menu.List aria-label="Navigation">
          <Menu.Action
            text="Dashboard"
            to="/dashboard"
            element={MockLink as ComponentType}
          />
        </Menu.List>
      </Menu.Root>
    )

    const link = document.querySelector('[data-router-link]')
    expect(link).toBeInTheDocument()
    expect(
      document.querySelector('.dnb-menu__action--link')
    ).toBeInTheDocument()
  })

  it('renders action with to as a link even without href', () => {
    render(
      <Menu.Root open={true}>
        <Menu.Button>
          {({ active, ...props }) => <button {...props}>Menu</button>}
        </Menu.Button>
        <Menu.List aria-label="Navigation">
          <Menu.Action text="Route" to="/route" />
        </Menu.List>
      </Menu.Root>
    )

    const link = document.querySelector('.dnb-menu__action__link')
    expect(link).toBeInTheDocument()
    expect(
      document.querySelector('.dnb-menu__action--link')
    ).toBeInTheDocument()
  })

  describe('keyboard navigation', () => {
    it('navigates actions, radio items, and checkbox items after mouse-open', () => {
      render(
        <Menu.Root open={true}>
          <Menu.Button>
            {({ active, ...props }) => <button {...props}>Menu</button>}
          </Menu.Button>
          <Menu.List aria-label="Actions">
            <Menu.Action text="Copy" />
            <Menu.Action text="Norsk" role="menuitemradio" aria-checked />
            <Menu.Action
              text="English"
              role="menuitemradio"
              aria-checked={false}
              disabled
            />
            <Menu.Action
              text="Svenska"
              role="menuitemradio"
              aria-checked={false}
            />
            <Menu.Action
              text="Show details"
              role="menuitemcheckbox"
              aria-checked={false}
            />
          </Menu.List>
        </Menu.Root>
      )

      // Simulate mouse-open: focus lands on the <ul>, no item is active
      const menu = document.querySelector('[role="menu"]') as HTMLElement
      menu.focus()
      expect(document.activeElement).toBe(menu)

      const action = document.querySelector('[role="menuitem"]')
      const [norsk, english, svenska] = document.querySelectorAll(
        '[role="menuitemradio"]'
      )
      expect(norsk).toHaveAttribute('aria-checked', 'true')
      expect(english).toHaveAttribute('aria-disabled', 'true')
      expect(svenska).toHaveAttribute('aria-checked', 'false')

      fireEvent.keyDown(menu, { key: 'ArrowDown' })
      expect(action).toHaveFocus()

      fireEvent.keyDown(action, { key: 'ArrowDown' })
      expect(norsk).toHaveFocus()

      fireEvent.keyDown(norsk, { key: 'ArrowDown' })
      expect(svenska).toHaveFocus()

      const checkbox = document.querySelector('[role="menuitemcheckbox"]')
      fireEvent.keyDown(svenska, { key: 'ArrowDown' })
      expect(checkbox).toHaveFocus()

      fireEvent.keyDown(checkbox, { key: 'n' })
      expect(norsk).toHaveFocus()
    })

    it('skips collapsed findable items and navigates to them after expansion', () => {
      render(
        <Menu.Root open>
          <Menu.List>
            <Menu.Accordion text="Export as" openOnFind>
              <Menu.Action text="PDF" />
            </Menu.Accordion>
            <Menu.Action text="Save" />
          </Menu.List>
        </Menu.Root>
      )

      const [accordion, pdf, save] =
        document.querySelectorAll<HTMLElement>('[role="menuitem"]')
      expect(pdf.closest('[aria-hidden="true"]')).toBeInTheDocument()
      accordion.focus()

      fireEvent.keyDown(accordion, { key: 'ArrowDown' })
      expect(save).toHaveFocus()

      fireEvent.keyDown(save, { key: 'ArrowUp' })
      expect(accordion).toHaveFocus()

      fireEvent.click(accordion)
      fireEvent.keyDown(accordion, { key: 'ArrowDown' })
      expect(pdf).toHaveFocus()
    })

    it('navigates with ArrowUp after mouse-open (focuses last item)', () => {
      render(
        <Menu.Root open={true}>
          <Menu.Button>
            {({ active, ...props }) => <button {...props}>Menu</button>}
          </Menu.Button>
          <Menu.List aria-label="Actions">
            <Menu.Action text="Item 1" />
            <Menu.Action text="Item 2" />
            <Menu.Action text="Item 3" />
          </Menu.List>
        </Menu.Root>
      )

      const menu = document.querySelector('[role="menu"]')
      fireEvent.focus(menu)

      // ArrowUp with no active item should focus the last item
      fireEvent.keyDown(menu, { key: 'ArrowUp' })
      const items = document.querySelectorAll('[role="menuitem"]')
      expect(document.activeElement).toBe(items[2])
    })

    it('moves focus into menu on ArrowDown when already open', () => {
      vi.useFakeTimers()

      render(
        <Menu.Root open={true}>
          <Menu.Button>
            {({ active, ...triggerProps }) => (
              <button {...triggerProps}>Menu</button>
            )}
          </Menu.Button>
          <Menu.List aria-label="Actions">
            <Menu.Action text="Item 1" />
            <Menu.Action text="Item 2" />
          </Menu.List>
        </Menu.Root>
      )

      const trigger = document.querySelector('button')
      trigger.focus()

      fireEvent.keyDown(trigger, { key: 'ArrowDown' })

      // Flush the requestAnimationFrame that focuses the first item
      act(() => {
        vi.advanceTimersByTime(16)
      })

      const items = document.querySelectorAll('[role="menuitem"]')
      expect(document.activeElement).toBe(items[0])

      vi.useRealTimers()
    })

    it('skips disabled actions when moving focus into the menu on ArrowDown', () => {
      vi.useFakeTimers()

      render(
        <Menu.Root open={true}>
          <Menu.Button>
            {({ active, ...triggerProps }) => (
              <button {...triggerProps}>Menu</button>
            )}
          </Menu.Button>
          <Menu.List aria-label="Actions">
            <Menu.Action text="Item 1" disabled />
            <Menu.Action text="Item 2" />
          </Menu.List>
        </Menu.Root>
      )

      const trigger = document.querySelector('button')
      trigger.focus()

      fireEvent.keyDown(trigger, { key: 'ArrowDown' })

      act(() => {
        vi.advanceTimersByTime(16)
      })

      const items = document.querySelectorAll('[role="menuitem"]')
      expect(document.activeElement).toBe(items[1])
      expect(items[1].getAttribute('tabindex')).toBe('0')

      vi.useRealTimers()
    })

    it('does not redundantly handle Escape — Popover manages it', () => {
      const onOpenChange = vi.fn()

      render(
        <Menu.Root open={true} onOpenChange={onOpenChange}>
          <Menu.Button>
            {({ active, ...props }) => <button {...props}>Menu</button>}
          </Menu.Button>
          <Menu.List aria-label="Actions">
            <Menu.Action text="Item 1" />
            <Menu.Action text="Item 2" />
          </Menu.List>
        </Menu.Root>
      )

      const menu = document.querySelector('[role="menu"]')
      fireEvent.keyDown(menu, { key: 'Escape' })

      // Menu lets Popover's capture-phase handler close and restore focus
      expect(onOpenChange).not.toHaveBeenCalled()
    })

    it('activates action on Enter key', () => {
      const onClick = vi.fn()

      render(
        <Menu.Root open={true}>
          <Menu.Button>
            {({ active, ...props }) => <button {...props}>Menu</button>}
          </Menu.Button>
          <Menu.List aria-label="Actions">
            <Menu.Action text="Enter me" onClick={onClick} />
          </Menu.List>
        </Menu.Root>
      )

      const item = document.querySelector('[role="menuitem"]')
      fireEvent.keyDown(item, { key: 'Enter' })

      expect(onClick).toHaveBeenCalledTimes(1)
    })

    it('activates action on Space key', () => {
      const onClick = vi.fn()

      render(
        <Menu.Root open={true}>
          <Menu.Button>
            {({ active, ...props }) => <button {...props}>Menu</button>}
          </Menu.Button>
          <Menu.List aria-label="Actions">
            <Menu.Action text="Space me" onClick={onClick} />
          </Menu.List>
        </Menu.Root>
      )

      const item = document.querySelector('[role="menuitem"]')
      fireEvent.keyDown(item, { key: ' ' })

      expect(onClick).toHaveBeenCalledTimes(1)
    })
  })

  describe('nested menu', () => {
    it('navigates to nested menu trigger with ArrowDown', () => {
      render(
        <Menu.Root open={true}>
          <Menu.Button>
            {({ active, ...props }) => <button {...props}>Menu</button>}
          </Menu.Button>
          <Menu.List aria-label="Main menu">
            <Menu.Action text="Simple" />
            <Menu.Root>
              <Menu.Action text="More options" />
              <Menu.List aria-label="Sub menu">
                <Menu.Action text="Sub item 1" />
              </Menu.List>
            </Menu.Root>
            <Menu.Action text="Last" />
          </Menu.List>
        </Menu.Root>
      )

      const menu = document.querySelector('[role="menu"]') as HTMLElement
      menu.focus()

      // ArrowDown from <ul> → first item "Simple"
      fireEvent.keyDown(menu, { key: 'ArrowDown' })
      expect(document.activeElement?.textContent).toContain('Simple')

      // ArrowDown → nested trigger "More options"
      fireEvent.keyDown(menu, { key: 'ArrowDown' })
      expect(document.activeElement?.textContent).toContain('More options')

      // ArrowDown → "Last"
      fireEvent.keyDown(menu, { key: 'ArrowDown' })
      expect(document.activeElement?.textContent).toContain('Last')
    })

    it('renders nested menu structure', () => {
      render(
        <Menu.Root open={true}>
          <Menu.Button>
            {({ active, ...props }) => <button {...props}>Menu</button>}
          </Menu.Button>
          <Menu.List aria-label="Main menu">
            <Menu.Action text="Simple" />
            <Menu.Root open={true}>
              <Menu.Action text="More options" />
              <Menu.List aria-label="Sub menu">
                <Menu.Action text="Sub item 1" />
                <Menu.Action text="Sub item 2" />
              </Menu.List>
            </Menu.Root>
          </Menu.List>
        </Menu.Root>
      )

      const menus = document.querySelectorAll('[role="menu"]')
      expect(menus).toHaveLength(2)

      const allItems = document.querySelectorAll('[role="menuitem"]')
      // "Simple" + "More options" (trigger) + "Sub item 1" + "Sub item 2"
      expect(allItems.length).toBeGreaterThanOrEqual(3)
    })

    it('opens nested menu on ArrowRight', () => {
      vi.useFakeTimers()
      const onOpenChange = vi.fn()

      render(
        <Menu.Root open={true}>
          <Menu.Button>
            {({ active, ...props }) => <button {...props}>Menu</button>}
          </Menu.Button>
          <Menu.List aria-label="Main menu">
            <Menu.Action text="Simple" />
            <Menu.Root onOpenChange={onOpenChange}>
              <Menu.Action text="More options" />
              <Menu.List aria-label="Sub menu">
                <Menu.Action text="Sub item 1" />
                <Menu.Action text="Sub item 2" />
              </Menu.List>
            </Menu.Root>
          </Menu.List>
        </Menu.Root>
      )

      // Focus the sub-menu trigger item
      const items = document.querySelectorAll('[role="menuitem"]')
      const subMenuTrigger = items[1] // "More options"
      ;(subMenuTrigger as HTMLElement).focus()

      // ArrowRight should open the nested menu
      fireEvent.keyDown(subMenuTrigger, { key: 'ArrowRight' })
      expect(onOpenChange).toHaveBeenCalledWith(true)

      vi.useRealTimers()
    })

    it('auto-detects hasSubMenu and active-trigger on nested trigger', () => {
      render(
        <Menu.Root open={true}>
          <Menu.Button>
            {({ active, ...props }) => <button {...props}>Menu</button>}
          </Menu.Button>
          <Menu.List aria-label="Main menu">
            <Menu.Root open={true}>
              <Menu.Action text="Sub trigger" />
              <Menu.List aria-label="Sub menu">
                <Menu.Action text="Sub item" />
              </Menu.List>
            </Menu.Root>
          </Menu.List>
        </Menu.Root>
      )

      const trigger = document.querySelector(
        '.dnb-menu__action--has-submenu'
      )
      expect(trigger).toBeInTheDocument()
      expect(trigger.getAttribute('aria-haspopup')).toBe('menu')
      expect(trigger.textContent).toContain('Sub trigger')

      // active-trigger class is auto-set when sub-menu is open
      expect(trigger.classList).toContain(
        'dnb-menu__action--active-trigger'
      )
    })
  })

  describe('accessibility', () => {
    it('has no axe violations for basic menu', async () => {
      const { container } = render(
        <Menu.Root open={true}>
          <Menu.Button>
            {({ active, ...props }) => <button {...props}>Menu</button>}
          </Menu.Button>
          <Menu.List aria-label="Actions">
            <Menu.Action text="Copy" />
            <Menu.Action text="Paste" />
          </Menu.List>
        </Menu.Root>
      )

      expect(await axeComponent(container)).toHaveNoViolations()
    })

    it('has no axe violations with dividers', async () => {
      const { container } = render(
        <Menu.Root open={true}>
          <Menu.Button>
            {({ active, ...props }) => <button {...props}>Menu</button>}
          </Menu.Button>
          <Menu.List aria-label="Actions">
            <Menu.Action text="Copy" />
            <Menu.Divider />
            <Menu.Action text="Delete" />
          </Menu.List>
        </Menu.Root>
      )

      expect(await axeComponent(container)).toHaveNoViolations()
    })

    it('has no axe violations with disabled items', async () => {
      const { container } = render(
        <Menu.Root open={true}>
          <Menu.Button>
            {({ active, ...props }) => <button {...props}>Menu</button>}
          </Menu.Button>
          <Menu.List aria-label="Actions">
            <Menu.Action text="Enabled" />
            <Menu.Action text="Disabled" disabled />
          </Menu.List>
        </Menu.Root>
      )

      expect(await axeComponent(container)).toHaveNoViolations()
    })

    it('has no axe violations with links', async () => {
      const { container } = render(
        <Menu.Root open={true}>
          <Menu.Button>
            {({ active, ...props }) => <button {...props}>Menu</button>}
          </Menu.Button>
          <Menu.List aria-label="Navigation">
            <Menu.Action text="Home" href="/" />
            <Menu.Action text="Settings" href="/settings" />
          </Menu.List>
        </Menu.Root>
      )

      expect(await axeComponent(container)).toHaveNoViolations()
    })

    it('has no axe violations with icons', async () => {
      const { container } = render(
        <Menu.Root open={true}>
          <Menu.Button>
            {({ active, ...props }) => <button {...props}>Menu</button>}
          </Menu.Button>
          <Menu.List aria-label="Actions">
            <Menu.Action icon="bell" text="Alert" />
            <Menu.Action icon="trash" text="Delete" />
          </Menu.List>
        </Menu.Root>
      )

      expect(await axeComponent(container)).toHaveNoViolations()
    })
  })
})

describe('Menu scss', () => {
  it('has to match style dependencies css', () => {
    const css = loadScss(require.resolve('../style/dnb-menu.scss'))
    expect(css).toMatchSnapshot()
  })
})
