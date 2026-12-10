import { act, createRef } from 'react'
import { render, fireEvent } from '@testing-library/react'
import Menu from '../Menu'

// NO Popover mock — tests use the real Popover for integration testing

describe('Menu integration with real Popover', () => {
  it('navigates up from last item and skips disabled/non-action items', () => {
    vi.useFakeTimers()

    render(
      <Menu.Root>
        <Menu.Button text="Edit" icon="chevron_down" />
        <Menu.List>
          <Menu.Header text="Clipboard" />
          <Menu.Action text="Cut" />
          <Menu.Action text="Copy" />
          <Menu.Action text="Paste" disabled />
          <Menu.Divider />
          <Menu.Header text="Selection" />
          <Menu.Action text="Select All" />
        </Menu.List>
      </Menu.Root>
    )

    const button = document.querySelector('.dnb-button') as HTMLElement
    fireEvent.click(button)
    act(() => {
      vi.advanceTimersByTime(100)
    })

    const firstItem = Array.from(
      document.querySelectorAll('[role="menuitem"]')
    ).find((item) => item.textContent?.includes('Cut')) as HTMLElement
    firstItem.focus()

    fireEvent.keyDown(firstItem, { key: 'Home' }) // Ensure activeIndex starts at Cut
    fireEvent.keyDown(document.activeElement as HTMLElement, {
      key: 'ArrowDown',
    }) // Copy
    fireEvent.keyDown(document.activeElement as HTMLElement, {
      key: 'ArrowDown',
    }) // Skip disabled Paste -> Select All
    expect(document.activeElement?.textContent).toContain('Select All')

    fireEvent.keyDown(document.activeElement as HTMLElement, {
      key: 'ArrowUp',
    }) // Skip disabled Paste and separators/headers -> Copy
    expect(document.activeElement?.textContent).toContain('Copy')

    vi.useRealTimers()
  })

  it('focuses the first item when the popover needs to retry focus', () => {
    vi.useFakeTimers()
    const focus = HTMLElement.prototype.focus
    const focusSpy = vi
      .spyOn(HTMLElement.prototype, 'focus')
      .mockImplementation(function (this: HTMLElement, options) {
        if (!this.closest('[role="menu"]') || isReady) {
          focus.call(this, options)
        }
      })
    let isReady = false

    try {
      render(
        <Menu.Root>
          <Menu.Button text="Edit" />
          <Menu.List>
            <Menu.Action text="Cut" />
            <Menu.Action text="Copy" />
          </Menu.List>
        </Menu.Root>
      )

      const trigger = document.querySelector<HTMLElement>('.dnb-button')
      trigger.focus()
      fireEvent.keyDown(trigger, { key: 'ArrowDown' })
      act(() => vi.advanceTimersByTime(16))
      expect(trigger).toHaveFocus()

      isReady = true
      act(() => vi.advanceTimersByTime(100))
      const [cut, copy] = document.querySelectorAll('[role="menuitem"]')
      expect(cut).toHaveFocus()

      fireEvent.keyDown(cut, { key: 'ArrowDown' })
      expect(copy).toHaveFocus()
    } finally {
      focusSpy.mockRestore()
      vi.useRealTimers()
    }
  })

  it('waits for the first item to take focus before it marks it as active', () => {
    vi.useFakeTimers()
    const focus = HTMLElement.prototype.focus
    let isReady = false
    const focusSpy = vi
      .spyOn(HTMLElement.prototype, 'focus')
      .mockImplementation(function (this: HTMLElement, options) {
        // The list can take focus, but its items are still hidden
        if (this.getAttribute('role') !== 'menuitem' || isReady) {
          focus.call(this, options)
        }
      })

    try {
      render(
        <Menu.Root>
          <Menu.Button text="Edit" />
          <Menu.List>
            <Menu.Action text="Cut" />
            <Menu.Action text="Copy" />
          </Menu.List>
        </Menu.Root>
      )

      const trigger = document.querySelector<HTMLElement>('.dnb-button')
      trigger.focus()
      fireEvent.keyDown(trigger, { key: 'ArrowDown' })
      act(() => vi.advanceTimersByTime(100))

      const menu = document.querySelector('[role="menu"]')
      expect(menu).toHaveFocus()

      isReady = true
      act(() => vi.advanceTimersByTime(16))
      const [cut, copy] = document.querySelectorAll('[role="menuitem"]')
      expect(cut).toHaveFocus()

      fireEvent.keyDown(cut, { key: 'ArrowDown' })
      expect(copy).toHaveFocus()
    } finally {
      focusSpy.mockRestore()
      vi.useRealTimers()
    }
  })

  it('stops waiting for the first item when focus has left the menu', () => {
    vi.useFakeTimers()
    const focus = HTMLElement.prototype.focus
    let isReady = false
    const focusSpy = vi
      .spyOn(HTMLElement.prototype, 'focus')
      .mockImplementation(function (this: HTMLElement, options) {
        if (this.getAttribute('role') !== 'menuitem' || isReady) {
          focus.call(this, options)
        }
      })

    try {
      render(
        <>
          <Menu.Root>
            <Menu.Button text="Edit" />
            <Menu.List>
              <Menu.Action text="Cut" />
              <Menu.Action text="Copy" />
            </Menu.List>
          </Menu.Root>
          <input id="elsewhere" />
        </>
      )

      const trigger = document.querySelector<HTMLElement>('.dnb-button')
      trigger.focus()
      fireEvent.keyDown(trigger, { key: 'ArrowDown' })
      act(() => vi.advanceTimersByTime(100))
      expect(document.querySelector('[role="menu"]')).toHaveFocus()

      const elsewhere = document.getElementById('elsewhere')
      elsewhere.focus()

      isReady = true
      act(() => vi.advanceTimersByTime(32))
      expect(elsewhere).toHaveFocus()
    } finally {
      focusSpy.mockRestore()
      vi.useRealTimers()
    }
  })

  it('stops waiting for the first item when the menu closes', () => {
    vi.useFakeTimers()
    const focus = HTMLElement.prototype.focus
    let isReady = false
    const focusSpy = vi
      .spyOn(HTMLElement.prototype, 'focus')
      .mockImplementation(function (this: HTMLElement, options) {
        if (this.getAttribute('role') !== 'menuitem' || isReady) {
          focus.call(this, options)
        }
      })

    try {
      render(
        <Menu.Root>
          <Menu.Button text="Edit" />
          <Menu.List>
            <Menu.Action text="Cut" />
            <Menu.Action text="Copy" />
          </Menu.List>
        </Menu.Root>
      )

      const trigger = document.querySelector<HTMLElement>('.dnb-button')
      trigger.focus()
      fireEvent.keyDown(trigger, { key: 'ArrowDown' })
      act(() => vi.advanceTimersByTime(100))
      expect(document.querySelector('[role="menu"]')).toHaveFocus()

      fireEvent.click(trigger)
      isReady = true
      act(() => vi.advanceTimersByTime(100))
      expect(trigger).toHaveFocus()

      fireEvent.click(trigger)
      act(() => vi.advanceTimersByTime(100))
      const menu = document.querySelector<HTMLElement>('[role="menu"]')
      expect(menu).toHaveFocus()

      fireEvent.keyDown(menu, { key: 'ArrowDown' })
      const [cut] = document.querySelectorAll('[role="menuitem"]')
      expect(cut).toHaveFocus()
    } finally {
      focusSpy.mockRestore()
      vi.useRealTimers()
    }
  })

  it('waits for the first item when ArrowDown is pressed on the trigger of an open menu', () => {
    vi.useFakeTimers()
    const focus = HTMLElement.prototype.focus
    let isReady = true
    const focusSpy = vi
      .spyOn(HTMLElement.prototype, 'focus')
      .mockImplementation(function (this: HTMLElement, options) {
        if (this.getAttribute('role') !== 'menuitem' || isReady) {
          focus.call(this, options)
        }
      })

    try {
      render(
        <Menu.Root>
          <Menu.Button text="Edit" />
          <Menu.List>
            <Menu.Action text="Cut" />
            <Menu.Action text="Copy" />
          </Menu.List>
        </Menu.Root>
      )

      const trigger = document.querySelector<HTMLElement>('.dnb-button')
      fireEvent.click(trigger)
      act(() => vi.advanceTimersByTime(100))
      expect(document.querySelector('[role="menu"]')).toBeInTheDocument()

      isReady = false
      trigger.focus()
      expect(trigger).toHaveFocus()
      fireEvent.keyDown(trigger, { key: 'ArrowDown' })
      expect(trigger).toHaveFocus()

      isReady = true
      act(() => vi.advanceTimersByTime(16))
      const [cut, copy] = document.querySelectorAll('[role="menuitem"]')
      expect(cut).toHaveFocus()

      fireEvent.keyDown(cut, { key: 'ArrowDown' })
      expect(copy).toHaveFocus()
    } finally {
      focusSpy.mockRestore()
      vi.useRealTimers()
    }
  })

  it('opens nested menu on ArrowRight without closing parent', async () => {
    vi.useFakeTimers()

    const parentOnOpenChange = vi.fn()
    const nestedOnOpenChange = vi.fn()

    render(
      <Menu.Root onOpenChange={parentOnOpenChange}>
        <Menu.Button text="File" icon="chevron_down" />
        <Menu.List>
          <Menu.Action text="New" />
          <Menu.Root placement="right" onOpenChange={nestedOnOpenChange}>
            <Menu.Action text="Export as" />
            <Menu.List>
              <Menu.Action text="PDF" />
              <Menu.Action text="PNG" />
            </Menu.List>
          </Menu.Root>
          <Menu.Action text="Close" />
        </Menu.List>
      </Menu.Root>
    )

    // Open the parent menu by clicking the button
    const button = document.querySelector('.dnb-button') as HTMLElement
    fireEvent.click(button)

    // Wait for open
    act(() => {
      vi.advanceTimersByTime(100)
    })

    expect(parentOnOpenChange).toHaveBeenCalledWith(true)
    parentOnOpenChange.mockClear()

    // Find all menu items
    const items = document.querySelectorAll('[role="menuitem"]')
    expect(items.length).toBeGreaterThanOrEqual(2)

    // Focus the "Export as" sub-menu trigger
    const exportTrigger = Array.from(items).find((item) =>
      item.textContent?.includes('Export as')
    ) as HTMLElement
    expect(exportTrigger).toBeTruthy()
    exportTrigger.focus()

    // Press ArrowRight to open sub-menu
    fireEvent.keyDown(exportTrigger, { key: 'ArrowRight' })
    expect(document.documentElement.getAttribute('data-whatinput')).toBe(
      'keyboard'
    )

    act(() => {
      vi.advanceTimersByTime(100)
    })

    // After the sub-menu opens and focuses its content,
    // check what element has focus
    const focusedAfterOpen = document.activeElement

    // In a real browser, keyup fires on the currently focused element.
    // If focus moved to the sub-menu content, keyup fires THERE,
    // which is outside the parent Popover's content → parent closes.
    if (focusedAfterOpen && focusedAfterOpen !== exportTrigger) {
      // Simulate keyup on the newly focused element
      focusedAfterOpen.dispatchEvent(
        new KeyboardEvent('keyup', {
          key: 'ArrowRight',
          bubbles: true,
        })
      )
    } else {
      exportTrigger.dispatchEvent(
        new KeyboardEvent('keyup', {
          key: 'ArrowRight',
          bubbles: true,
        })
      )
    }

    act(() => {
      vi.advanceTimersByTime(100)
    })

    // Sub-menu should have opened
    expect(nestedOnOpenChange).toHaveBeenCalledWith(true)

    // Parent should NOT have closed
    expect(parentOnOpenChange).not.toHaveBeenCalledWith(false)

    vi.useRealTimers()
  })

  it('parent menu stays open when sub-menu opens via click', () => {
    vi.useFakeTimers()

    const parentOnOpenChange = vi.fn()
    const nestedOnOpenChange = vi.fn()

    render(
      <Menu.Root onOpenChange={parentOnOpenChange}>
        <Menu.Button text="File" icon="chevron_down" />
        <Menu.List>
          <Menu.Action text="New" />
          <Menu.Root placement="right" onOpenChange={nestedOnOpenChange}>
            <Menu.Action text="Export as" />
            <Menu.List>
              <Menu.Action text="PDF" />
            </Menu.List>
          </Menu.Root>
        </Menu.List>
      </Menu.Root>
    )

    // Open parent
    const button = document.querySelector('.dnb-button') as HTMLElement
    fireEvent.click(button)
    act(() => {
      vi.advanceTimersByTime(100)
    })
    parentOnOpenChange.mockClear()

    // Click the "Export as" trigger
    const exportTrigger = Array.from(
      document.querySelectorAll('[role="menuitem"]')
    ).find((el) => el.textContent?.includes('Export as')) as HTMLElement
    fireEvent.click(exportTrigger)
    act(() => {
      vi.advanceTimersByTime(100)
    })

    // Nested should have opened
    expect(nestedOnOpenChange).toHaveBeenCalledWith(true)

    // Parent should NOT have closed
    expect(parentOnOpenChange).not.toHaveBeenCalledWith(false)

    vi.useRealTimers()
  })

  it('focuses first action item instead of ul when nested menu opens', () => {
    vi.useFakeTimers()

    render(
      <Menu.Root>
        <Menu.Button text="File" icon="chevron_down" />
        <Menu.List>
          <Menu.Action text="New" />
          <Menu.Root placement="right">
            <Menu.Action text="Export as" />
            <Menu.List>
              <Menu.Action text="PDF" />
              <Menu.Action text="PNG" />
            </Menu.List>
          </Menu.Root>
        </Menu.List>
      </Menu.Root>
    )

    // Open parent
    const button = document.querySelector('.dnb-button') as HTMLElement
    fireEvent.click(button)
    act(() => {
      vi.advanceTimersByTime(100)
    })

    // Click "Export as" to open nested menu
    const exportTrigger = Array.from(
      document.querySelectorAll('[role="menuitem"]')
    ).find((el) => el.textContent?.includes('Export as')) as HTMLElement
    fireEvent.click(exportTrigger)
    act(() => {
      vi.advanceTimersByTime(100)
    })

    // The focused element should be the first action item, not the <ul>
    expect(document.activeElement?.tagName).not.toBe('UL')
    expect(document.activeElement?.getAttribute('role')).toBe('menuitem')
    expect(document.activeElement?.textContent).toContain('PDF')

    vi.useRealTimers()
  })

  it('skips disabled actions when focusing the first item of a nested menu', () => {
    vi.useFakeTimers()

    render(
      <Menu.Root>
        <Menu.Button text="File" icon="chevron_down" />
        <Menu.List>
          <Menu.Action text="New" />
          <Menu.Root placement="right">
            <Menu.Action text="Export as" />
            <Menu.List>
              <Menu.Action text="PDF" disabled />
              <Menu.Action text="PNG" />
            </Menu.List>
          </Menu.Root>
        </Menu.List>
      </Menu.Root>
    )

    const button = document.querySelector('.dnb-button') as HTMLElement
    fireEvent.click(button)
    act(() => {
      vi.advanceTimersByTime(100)
    })

    const exportTrigger = Array.from(
      document.querySelectorAll('[role="menuitem"]')
    ).find((el) => el.textContent?.includes('Export as')) as HTMLElement
    fireEvent.click(exportTrigger)
    act(() => {
      vi.advanceTimersByTime(100)
    })

    expect(document.activeElement?.getAttribute('role')).toBe('menuitem')
    expect(document.activeElement?.textContent).toContain('PNG')
    expect(document.activeElement?.getAttribute('tabindex')).toBe('0')

    vi.useRealTimers()
  })

  it('verifies nested trigger is inside parent popover content', () => {
    vi.useFakeTimers()

    render(
      <Menu.Root>
        <Menu.Button text="File" icon="chevron_down" />
        <Menu.List>
          <Menu.Action text="New" />
          <Menu.Root placement="right">
            <Menu.Action text="Export as" />
            <Menu.List>
              <Menu.Action text="PDF" />
            </Menu.List>
          </Menu.Root>
        </Menu.List>
      </Menu.Root>
    )

    // Open parent
    const button = document.querySelector('.dnb-button') as HTMLElement
    fireEvent.click(button)
    act(() => {
      vi.advanceTimersByTime(100)
    })

    // Find the nested trigger
    const exportTrigger = Array.from(
      document.querySelectorAll('[role="menuitem"]')
    ).find((el) => el.textContent?.includes('Export as')) as HTMLElement
    expect(exportTrigger).toBeTruthy()

    // The parent popover content should contain the nested trigger.
    // With skipPortal on nested menus, the content renders inline
    // rather than in a portal, so we check the top-level .dnb-menu element.
    const parentMenu = document.querySelector('.dnb-menu')
    expect(parentMenu).toBeTruthy()
    expect(parentMenu.contains(exportTrigger)).toBe(true)

    vi.useRealTimers()
  })

  it('opens on click and sets the given ref when Menu.Button has an onClick and a ref', () => {
    vi.useFakeTimers()

    const onClick = vi.fn()
    const ref = createRef<HTMLElement>()

    render(
      <Menu.Root>
        <Menu.Button text="Edit" onClick={onClick} ref={ref} />
        <Menu.List>
          <Menu.Action text="Cut" />
        </Menu.List>
      </Menu.Root>
    )

    const button = document.querySelector('.dnb-button') as HTMLElement
    expect(ref.current).toBe(button)

    fireEvent.click(button)
    act(() => {
      vi.advanceTimersByTime(100)
    })

    expect(onClick).toHaveBeenCalledTimes(1)
    expect(document.querySelector('[role="menu"]')).toBeInTheDocument()

    vi.useRealTimers()
  })

  it('opens on ArrowDown when Menu.Button has an onKeyDown', () => {
    vi.useFakeTimers()

    const onKeyDown = vi.fn()

    render(
      <Menu.Root>
        <Menu.Button text="Edit" onKeyDown={onKeyDown} />
        <Menu.List>
          <Menu.Action text="Cut" />
        </Menu.List>
      </Menu.Root>
    )

    const button = document.querySelector('.dnb-button') as HTMLElement
    fireEvent.keyDown(button, { key: 'ArrowDown' })
    act(() => {
      vi.advanceTimersByTime(100)
    })

    expect(onKeyDown).toHaveBeenCalledTimes(1)
    expect(document.querySelector('[role="menu"]')).toBeInTheDocument()

    vi.useRealTimers()
  })

  it('shows no arrow on the menu or an opened sub-menu by default', () => {
    vi.useFakeTimers()

    render(
      <Menu.Root open noAnimation>
        <Menu.Button text="File" />
        <Menu.List>
          <Menu.Root open noAnimation placement="right">
            <Menu.Action text="Export as" />
            <Menu.List>
              <Menu.Action text="PDF" />
            </Menu.List>
          </Menu.Root>
        </Menu.List>
      </Menu.Root>
    )
    act(() => {
      vi.advanceTimersByTime(100)
    })

    expect(document.querySelectorAll('[role="menu"]')).toHaveLength(2)
    expect(
      document.querySelector('.dnb-popover__arrow')
    ).not.toBeInTheDocument()

    vi.useRealTimers()
  })

  it('shows the arrow at the given arrowPosition', () => {
    vi.useFakeTimers()

    render(
      <Menu.Root open noAnimation arrowPosition="left">
        <Menu.Button text="File" />
        <Menu.List>
          <Menu.Root
            open
            noAnimation
            placement="right"
            arrowPosition="top"
          >
            <Menu.Action text="Export as" />
            <Menu.List>
              <Menu.Action text="PDF" />
            </Menu.List>
          </Menu.Root>
        </Menu.List>
      </Menu.Root>
    )
    act(() => {
      vi.advanceTimersByTime(100)
    })

    expect(document.querySelectorAll('.dnb-popover__arrow')).toHaveLength(
      2
    )
    expect(
      document.querySelector('.dnb-popover__arrow__arrow--left')
    ).toBeInTheDocument()
    expect(
      document.querySelector('.dnb-popover__arrow__arrow--top')
    ).toBeInTheDocument()

    vi.useRealTimers()
  })
})
