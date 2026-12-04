import { act, render, fireEvent, waitFor } from '@testing-library/react'
import Menu from '../Menu'
import { MenuContext } from '../MenuContext'
import { createMockContext } from './testHelpers'

vi.mock('../../popover/Popover', async () => {
  return {
    default: (
      await vi.importActual<typeof import('./testHelpers')>(
        './testHelpers'
      )
    ).MockPopover,
  }
})

describe('MenuAccordion', () => {
  it('renders with text and icon', () => {
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as" icon="download">
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const trigger = document.querySelector('[role="menuitem"]')
    expect(trigger).toBeInTheDocument()
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu')
    expect(trigger.textContent).toContain('Export as')
  })

  it('keeps toggling when an onClick is given', () => {
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion
            text="Export as"
            {...({ onClick: vi.fn() } as Record<string, unknown>)}
          >
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const trigger = document.querySelector('.dnb-menu__accordion__trigger')

    fireEvent.click(trigger)

    expect(trigger.getAttribute('aria-expanded')).toBe('true')
  })

  it('toggles open/close on click', () => {
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as">
            <Menu.Action text="PDF" />
            <Menu.Action text="PNG" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const trigger = document.querySelector('.dnb-menu__accordion__trigger')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')

    // Nested items should not be visible
    expect(document.querySelectorAll('[role="menuitem"]')).toHaveLength(1)

    // Click to open
    fireEvent.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')

    // Nested items should now be visible
    const allItems = document.querySelectorAll('[role="menuitem"]')
    expect(allItems).toHaveLength(3) // trigger + 2 children

    // Click to close
    fireEvent.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('renders its list as a direct child of the height animation', () => {
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as">
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    fireEvent.click(
      document.querySelector('.dnb-menu__accordion__trigger')
    )

    // The padding-top in dnb-menu.scss depends on this structure
    expect(
      document.querySelector(
        '.dnb-menu__accordion > .dnb-height-animation > .dnb-menu__list'
      ).textContent
    ).toBe('PDF')
  })

  it('opens on Enter key', () => {
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as">
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const trigger = document.querySelector('.dnb-menu__accordion__trigger')
    fireEvent.keyDown(trigger, { key: 'Enter' })

    expect(trigger.getAttribute('aria-expanded')).toBe('true')
  })

  it('keeps opening on Enter key when an onKeyDown is given', () => {
    const ctx = createMockContext()
    const onKeyDown = vi.fn()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as" onKeyDown={onKeyDown}>
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const trigger = document.querySelector('.dnb-menu__accordion__trigger')
    fireEvent.keyDown(trigger, { key: 'Enter' })

    expect(onKeyDown).toHaveBeenCalledTimes(1)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
  })

  it('closes on Enter key when already open', () => {
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as">
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const trigger = document.querySelector('.dnb-menu__accordion__trigger')
    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(trigger.getAttribute('aria-expanded')).toBe('true')

    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('closes on Space key when already open', () => {
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as">
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const trigger = document.querySelector('.dnb-menu__accordion__trigger')
    fireEvent.keyDown(trigger, { key: ' ' })
    expect(trigger.getAttribute('aria-expanded')).toBe('true')

    fireEvent.keyDown(trigger, { key: ' ' })
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('opens on Space key', () => {
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as">
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const trigger = document.querySelector('.dnb-menu__accordion__trigger')
    fireEvent.keyDown(trigger, { key: ' ' })

    expect(trigger.getAttribute('aria-expanded')).toBe('true')
  })

  it('focuses an accordion radio item on ArrowRight and closes on ArrowLeft', async () => {
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as">
            <Menu.Action text="PDF" role="menuitemradio" aria-checked />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const trigger = document.querySelector('.dnb-menu__accordion__trigger')

    // ArrowRight opens
    fireEvent.keyDown(trigger, { key: 'ArrowRight' })
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    await waitFor(() => {
      expect(
        document.querySelector('[role="menuitemradio"]')
      ).toHaveFocus()
    })

    // ArrowLeft on trigger closes
    fireEvent.keyDown(trigger, { key: 'ArrowLeft' })
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('allows application handlers to prevent accordion navigation', () => {
    render(
      <MenuContext value={createMockContext()}>
        <ul role="menu">
          <Menu.Accordion
            text="Export as"
            onKeyDown={(event) => event.preventDefault()}
          >
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )
    const trigger = document.querySelector('.dnb-menu__accordion__trigger')
    fireEvent.keyDown(trigger, { key: 'ArrowRight' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes accordion and restores focus to trigger on ArrowLeft from child item', () => {
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as">
            <Menu.Action text="PDF" />
            <Menu.Action text="PNG" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const trigger = document.querySelector(
      '.dnb-menu__accordion__trigger'
    ) as HTMLElement

    // Open accordion
    fireEvent.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')

    // Focus a child item
    const childItem = Array.from(
      document.querySelectorAll('[role="menuitem"]')
    ).find((el) => el.textContent?.includes('PDF')) as HTMLElement
    childItem.focus()

    // ArrowLeft on child closes accordion and restores focus to trigger
    fireEvent.keyDown(childItem, { key: 'ArrowLeft' })
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger)
  })

  it('does not toggle when disabled', () => {
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as" disabled>
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const trigger = document.querySelector('.dnb-menu__accordion__trigger')
    expect(trigger.getAttribute('aria-disabled')).toBe('true')

    fireEvent.click(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')

    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  })

  it('applies correct CSS classes', () => {
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as" className="custom">
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const wrapper = document.querySelector('.dnb-menu__accordion')
    expect(wrapper).toBeInTheDocument()
    expect(wrapper.classList.contains('custom')).toBe(true)
    expect(wrapper.classList.contains('dnb-menu__accordion--open')).toBe(
      false
    )

    // Open it
    const trigger = document.querySelector('.dnb-menu__accordion__trigger')
    fireEvent.click(trigger)
    expect(wrapper.classList.contains('dnb-menu__accordion--open')).toBe(
      true
    )
  })

  it('applies disabled CSS class', () => {
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as" disabled>
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const wrapper = document.querySelector('.dnb-menu__accordion')
    expect(
      wrapper.classList.contains('dnb-menu__accordion--disabled')
    ).toBe(true)
  })

  it('renders nested items with their own menu context', () => {
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as">
            <Menu.Action text="PDF" />
            <Menu.Divider />
            <Menu.Action text="PNG" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const trigger = document.querySelector('.dnb-menu__accordion__trigger')
    fireEvent.click(trigger)

    // Nested list should have role="group"
    const groups = document.querySelectorAll('[role="group"]')
    expect(groups.length).toBeGreaterThanOrEqual(1)

    // Child items rendered
    const items = document.querySelectorAll('[role="menuitem"]')
    expect(items).toHaveLength(3) // trigger + PDF + PNG

    // Divider rendered
    const dividers = document.querySelectorAll('[role="separator"]')
    expect(dividers).toHaveLength(1)
  })

  it('closes all menus when child action is clicked', () => {
    const closeAll = vi.fn()
    const ctx = createMockContext({ closeAll })

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as">
            <Menu.Action text="PDF" onClick={() => null} />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    // Open accordion
    const trigger = document.querySelector('.dnb-menu__accordion__trigger')
    fireEvent.click(trigger)

    // Click child action
    const pdfAction = Array.from(
      document.querySelectorAll('[role="menuitem"]')
    ).find((el) => el.textContent?.includes('PDF'))
    fireEvent.click(pdfAction)

    // closeAll on parent should have been called
    expect(closeAll).toHaveBeenCalled()
  })

  it('works inside Menu.Root', () => {
    render(
      <Menu.Root open>
        <Menu.Button text="File" />
        <Menu.List>
          <Menu.Action text="New" />
          <Menu.Accordion text="Export as">
            <Menu.Action text="PDF" />
            <Menu.Action text="PNG" />
          </Menu.Accordion>
          <Menu.Action text="Close" />
        </Menu.List>
      </Menu.Root>
    )

    const items = document.querySelectorAll('[role="menuitem"]')
    // New + Export as trigger + Close = 3 (accordion children hidden)
    expect(items).toHaveLength(3)

    // Open accordion
    const exportTrigger = Array.from(items).find((el) =>
      el.textContent?.includes('Export as')
    )
    fireEvent.click(exportTrigger)

    // Now all items visible: New + Export as trigger + PDF + PNG + Close = 5
    const allItems = document.querySelectorAll('[role="menuitem"]')
    expect(allItems).toHaveLength(5)
  })

  it('registers in parent context', () => {
    const registerItem = vi.fn().mockReturnValue(2)
    const ctx = createMockContext({ registerItem })

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as">
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    expect(registerItem).toHaveBeenCalled()
  })

  it('renders indicator icon that changes on open', () => {
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as">
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const indicator = document.querySelector(
      '.dnb-menu__accordion__indicator'
    )
    expect(indicator).toBeTruthy()

    // Open
    const trigger = document.querySelector('.dnb-menu__accordion__trigger')
    fireEvent.click(trigger)

    // Indicator should still be present when open
    expect(
      document.querySelector('.dnb-menu__accordion__indicator')
    ).toBeTruthy()
  })

  it('calls onOpenChange when opened via click', () => {
    const onOpenChange = vi.fn()
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as" onOpenChange={onOpenChange}>
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const trigger = document.querySelector('.dnb-menu__accordion__trigger')
    fireEvent.click(trigger)
    expect(onOpenChange).toHaveBeenCalledWith(true)

    fireEvent.click(trigger)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onOpenChange).toHaveBeenCalledTimes(2)
  })

  it('opens matching content when openOnFind is true', () => {
    const onOpenChange = vi.fn()
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion
            text="Export as"
            openOnFind
            onOpenChange={onOpenChange}
          >
            <Menu.Action text="Findable PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const trigger = document.querySelector('.dnb-menu__accordion__trigger')
    const animation = document.querySelector('.dnb-height-animation')

    expect(animation).toHaveAttribute('hidden', 'until-found')

    act(() => {
      animation.dispatchEvent(new Event('beforematch'))
    })

    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(onOpenChange).toHaveBeenCalledWith(true)
  })

  it('does not register collapsed findable menu items', () => {
    const registerItem = vi.fn().mockReturnValue(0)
    const ctx = createMockContext({ registerItem })

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as" openOnFind>
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    expect(registerItem).toHaveBeenCalledTimes(1)

    act(() => {
      document
        .querySelector('.dnb-height-animation')
        .dispatchEvent(new Event('beforematch'))
    })

    expect(registerItem).toHaveBeenCalledTimes(2)
  })

  it('calls onOpenChange when opened via keyboard', () => {
    const onOpenChange = vi.fn()
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as" onOpenChange={onOpenChange}>
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const trigger = document.querySelector('.dnb-menu__accordion__trigger')
    fireEvent.keyDown(trigger, { key: 'Enter' })
    expect(onOpenChange).toHaveBeenCalledWith(true)
  })

  it('calls onOpenChange with false when closed via ArrowLeft', () => {
    const onOpenChange = vi.fn()
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion text="Export as" onOpenChange={onOpenChange}>
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const trigger = document.querySelector('.dnb-menu__accordion__trigger')
    fireEvent.click(trigger)
    onOpenChange.mockClear()

    fireEvent.keyDown(trigger, { key: 'ArrowLeft' })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('does not call onOpenChange when disabled', () => {
    const onOpenChange = vi.fn()
    const ctx = createMockContext()

    render(
      <MenuContext value={ctx}>
        <ul role="menu">
          <Menu.Accordion
            text="Export as"
            disabled
            onOpenChange={onOpenChange}
          >
            <Menu.Action text="PDF" />
          </Menu.Accordion>
        </ul>
      </MenuContext>
    )

    const trigger = document.querySelector('.dnb-menu__accordion__trigger')
    fireEvent.click(trigger)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  describe('cross-boundary keyboard navigation', () => {
    it('moves focus to next parent item on ArrowDown from last child', () => {
      render(
        <Menu.Root open>
          <Menu.Button text="File" />
          <Menu.List>
            <Menu.Action text="New" />
            <Menu.Accordion text="Export as">
              <Menu.Action text="PDF" />
              <Menu.Action text="PNG" />
            </Menu.Accordion>
            <Menu.Action text="Close" />
          </Menu.List>
        </Menu.Root>
      )

      // Open accordion
      const exportTrigger = Array.from(
        document.querySelectorAll('[role="menuitem"]')
      ).find((el) => el.textContent?.includes('Export as')) as HTMLElement
      fireEvent.click(exportTrigger)

      // Focus the last child item (PNG)
      const pngItem = Array.from(
        document.querySelectorAll('[role="menuitem"]')
      ).find((el) => el.textContent?.includes('PNG')) as HTMLElement
      pngItem.focus()

      // ArrowDown from last child should move focus to "Close" (next parent item)
      const menu = document.querySelector('[role="menu"]') as HTMLElement
      fireEvent.keyDown(menu, { key: 'ArrowDown' })

      const closeItem = Array.from(
        document.querySelectorAll('[role="menuitem"]')
      ).find((el) => el.textContent?.includes('Close')) as HTMLElement
      expect(document.activeElement).toBe(closeItem)
    })

    it('moves focus to accordion trigger on ArrowUp from first child', () => {
      render(
        <Menu.Root open>
          <Menu.Button text="File" />
          <Menu.List>
            <Menu.Action text="New" />
            <Menu.Accordion text="Export as">
              <Menu.Action text="PDF" />
              <Menu.Action text="PNG" />
            </Menu.Accordion>
            <Menu.Action text="Close" />
          </Menu.List>
        </Menu.Root>
      )

      // Open accordion
      const exportTrigger = Array.from(
        document.querySelectorAll('[role="menuitem"]')
      ).find((el) => el.textContent?.includes('Export as')) as HTMLElement
      fireEvent.click(exportTrigger)

      // Focus the first child item (PDF)
      const pdfItem = Array.from(
        document.querySelectorAll('[role="menuitem"]')
      ).find((el) => el.textContent?.includes('PDF')) as HTMLElement
      pdfItem.focus()

      // ArrowUp from first child should move focus to accordion trigger
      const menu = document.querySelector('[role="menu"]') as HTMLElement
      fireEvent.keyDown(menu, { key: 'ArrowUp' })

      expect(document.activeElement).toBe(exportTrigger)
    })

    it('keeps accordion open after cross-boundary navigation', () => {
      render(
        <Menu.Root open>
          <Menu.Button text="File" />
          <Menu.List>
            <Menu.Action text="New" />
            <Menu.Accordion text="Export as">
              <Menu.Action text="PDF" />
            </Menu.Accordion>
            <Menu.Action text="Close" />
          </Menu.List>
        </Menu.Root>
      )

      const exportTrigger = Array.from(
        document.querySelectorAll('[role="menuitem"]')
      ).find((el) => el.textContent?.includes('Export as')) as HTMLElement
      fireEvent.click(exportTrigger)

      const pdfItem = Array.from(
        document.querySelectorAll('[role="menuitem"]')
      ).find((el) => el.textContent?.includes('PDF')) as HTMLElement
      pdfItem.focus()

      const menu = document.querySelector('[role="menu"]') as HTMLElement
      fireEvent.keyDown(menu, { key: 'ArrowDown' })

      // Accordion should remain open
      expect(exportTrigger.getAttribute('aria-expanded')).toBe('true')
    })

    it('navigates into accordion children from trigger on ArrowDown', () => {
      render(
        <Menu.Root open>
          <Menu.Button text="File" />
          <Menu.List>
            <Menu.Action text="New" />
            <Menu.Accordion text="Export as">
              <Menu.Action text="PDF" />
              <Menu.Action text="PNG" />
            </Menu.Accordion>
            <Menu.Action text="Close" />
          </Menu.List>
        </Menu.Root>
      )

      // Open accordion
      const exportTrigger = Array.from(
        document.querySelectorAll('[role="menuitem"]')
      ).find((el) => el.textContent?.includes('Export as')) as HTMLElement
      fireEvent.click(exportTrigger)

      // Focus the trigger
      exportTrigger.focus()

      // ArrowDown from trigger should go to first child (PDF)
      const menu = document.querySelector('[role="menu"]') as HTMLElement
      fireEvent.keyDown(menu, { key: 'ArrowDown' })

      const pdfItem = Array.from(
        document.querySelectorAll('[role="menuitem"]')
      ).find((el) => el.textContent?.includes('PDF')) as HTMLElement
      expect(document.activeElement).toBe(pdfItem)
    })
  })
})
