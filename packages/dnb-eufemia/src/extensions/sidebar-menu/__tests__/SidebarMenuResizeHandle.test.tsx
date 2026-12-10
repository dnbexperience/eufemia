import { act, fireEvent, render } from '@testing-library/react'
import { createRef } from 'react'
import { axeComponent } from '../../../core/test-utils/testSetup'
import SidebarMenu from '../SidebarMenu'

describe('SidebarMenuResizeHandle', () => {
  function renderHandle({
    maxWidth,
    layoutMaxWidth,
    layoutMaxWidthValue,
    runningAnimation,
  }: {
    maxWidth?: number
    layoutMaxWidth?: number
    layoutMaxWidthValue?: string
    runningAnimation?: boolean
  } = {}) {
    const targetRef = createRef<HTMLElement>()
    const result = render(
      <div className="layout">
        <aside
          ref={(element) => {
            targetRef.current = element
            if (element) {
              if (runningAnimation) {
                element.getAnimations = () =>
                  [{ playState: 'running' }] as Animation[]
              }
              element.getBoundingClientRect = () => {
                if (runningAnimation) {
                  return { width: 320 } as DOMRect
                }

                const writtenWidth = Number.parseFloat(
                  element
                    .closest<HTMLElement>('.layout')
                    ?.style.getPropertyValue('--aside-width') || '320'
                )

                return {
                  width: Math.min(
                    writtenWidth,
                    layoutMaxWidth ?? Infinity
                  ),
                } as DOMRect
              }
            }
          }}
          id="sidebar"
          style={{
            width: '320px',
            maxWidth:
              layoutMaxWidthValue ??
              (layoutMaxWidth && String(layoutMaxWidth) + 'px'),
          }}
        />
        <SidebarMenu.ResizeHandle
          targetRef={targetRef}
          scopeSelector=".layout"
          cssProperty="--aside-width"
          maxWidth={maxWidth}
          aria-controls="sidebar"
        />
      </div>
    )

    const root = document.querySelector('.layout') as HTMLElement
    const handle = document.querySelector('button') as HTMLButtonElement

    return { ...result, handle, root }
  }

  it('exposes window splitter semantics and its current width', () => {
    const { handle } = renderHandle()

    expect(handle).toHaveAttribute('role', 'separator')
    expect(handle).toHaveAttribute('aria-orientation', 'vertical')
    expect(handle).toHaveAttribute('aria-valuemin', '240')
    expect(handle).toHaveAttribute('aria-valuemax', '560')
    expect(handle).toHaveAttribute('aria-valuenow', '320')
  })

  it('remeasures after the responsive parent layout settles', () => {
    let width = 240
    let measure: FrameRequestCallback
    const requestAnimationFrame = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        measure = callback
        return 1
      })
    const targetRef = createRef<HTMLElement>()

    render(
      <>
        <aside
          ref={(element) => {
            targetRef.current = element
            if (element) {
              element.getBoundingClientRect = () => ({ width }) as DOMRect
            }
          }}
        />
        <SidebarMenu.ResizeHandle targetRef={targetRef} />
      </>
    )

    const handle = document.querySelector('button')
    expect(handle).toHaveAttribute('aria-valuenow', '240')

    width = 320
    act(() => measure(performance.now()))

    expect(handle).toHaveAttribute('aria-valuenow', '320')
    requestAnimationFrame.mockRestore()
  })

  it('resizes with the keyboard and resets with Enter or double click', () => {
    const { handle, root } = renderHandle()

    fireEvent.keyDown(handle, { key: 'ArrowRight' })
    expect(root.style.getPropertyValue('--aside-width')).toBe('336px')
    expect(handle).toHaveAttribute('aria-valuenow', '336')

    fireEvent.keyDown(handle, { key: 'ArrowLeft', shiftKey: true })
    expect(root.style.getPropertyValue('--aside-width')).toBe('288px')

    fireEvent.keyDown(handle, { key: 'Enter' })
    expect(root.style.getPropertyValue('--aside-width')).toBe('')
    expect(handle).toHaveAttribute('aria-valuenow', '320')

    fireEvent.keyDown(handle, { key: 'ArrowRight' })
    expect(root.style.getPropertyValue('--aside-width')).toBe('336px')

    fireEvent.doubleClick(handle)
    expect(root.style.getPropertyValue('--aside-width')).toBe('')
    expect(handle).toHaveAttribute('aria-valuenow', '320')
    expect(
      handle.style.getPropertyValue(
        '--sidebar-menu-resize-handle-position'
      )
    ).toBe('var(--aside-width)')

    fireEvent.keyDown(handle, { key: 'ArrowRight' })
    expect(root.style.getPropertyValue('--aside-width')).toBe('336px')
  })

  it('does not resize beyond the maximum width', () => {
    const { handle, root } = renderHandle({ maxWidth: 340 })

    fireEvent.keyDown(handle, { key: 'ArrowRight', shiftKey: true })

    expect(root.style.getPropertyValue('--aside-width')).toBe('340px')
    expect(handle).toHaveAttribute('aria-valuemax', '340')
    expect(handle).toHaveAttribute('aria-valuenow', '340')
  })

  it.each([undefined, 340])(
    'resizes to the minimum and resolved maximum with Home and End (CSS maximum: %s)',
    (layoutMaxWidth) => {
      const { handle, root } = renderHandle({ layoutMaxWidth })
      const maximum = layoutMaxWidth ?? 560

      expect(fireEvent.keyDown(handle, { key: 'Home' })).toBe(false)
      expect(root.style.getPropertyValue('--aside-width')).toBe('240px')
      expect(handle).toHaveAttribute('aria-valuenow', '240')

      fireEvent.keyDown(handle, { key: 'ArrowLeft', shiftKey: true })
      expect(handle).toHaveAttribute('aria-valuenow', '240')

      expect(fireEvent.keyDown(handle, { key: 'End' })).toBe(false)
      expect(root.style.getPropertyValue('--aside-width')).toBe(
        `${maximum}px`
      )
      expect(handle).toHaveAttribute('aria-valuemax', String(maximum))
      expect(handle).toHaveAttribute('aria-valuenow', String(maximum))

      fireEvent.keyDown(handle, { key: 'ArrowRight', shiftKey: true })
      expect(handle).toHaveAttribute('aria-valuenow', String(maximum))
    }
  )

  it('uses the CSS maximum width for keyboard and ARIA state', () => {
    const { handle, root } = renderHandle({ layoutMaxWidth: 340 })

    for (let i = 0; i < 5; i += 1) {
      fireEvent.keyDown(handle, { key: 'ArrowRight' })
    }

    expect(root.style.getPropertyValue('--aside-width')).toBe('340px')
    expect(handle).toHaveAttribute('aria-valuemax', '340')
    expect(handle).toHaveAttribute('aria-valuenow', '340')
  })

  it('does not treat percentage maximum width as pixels', () => {
    const { handle, root } = renderHandle({
      layoutMaxWidthValue: '50%',
    })

    fireEvent.keyDown(handle, { key: 'ArrowRight' })

    expect(root.style.getPropertyValue('--aside-width')).toBe('336px')
    expect(handle).toHaveAttribute('aria-valuemax', '560')
  })

  it('keeps the handle at the rendered edge when CSS limits the width', () => {
    const { handle, root } = renderHandle({
      layoutMaxWidth: 330,
      layoutMaxWidthValue: 'calc(100% - 12rem)',
    })

    fireEvent.keyDown(handle, { key: 'ArrowRight', shiftKey: true })

    expect(root.style.getPropertyValue('--aside-width')).toBe('368px')
    expect(
      handle.style.getPropertyValue(
        '--sidebar-menu-resize-handle-position'
      )
    ).toBe('330px')
    expect(handle).toHaveAttribute('aria-valuenow', '330')

    fireEvent.keyDown(handle, { key: 'ArrowLeft' })

    expect(root.style.getPropertyValue('--aside-width')).toBe('314px')
    expect(
      handle.style.getPropertyValue(
        '--sidebar-menu-resize-handle-position'
      )
    ).toBe('314px')
    expect(handle).toHaveAttribute('aria-valuenow', '314')
  })

  it('keeps keyboard resizing ahead of a running width animation', () => {
    const { handle, root } = renderHandle({ runningAnimation: true })

    for (let i = 0; i < 5; i += 1) {
      fireEvent.keyDown(handle, { key: 'ArrowRight' })
    }

    expect(root.style.getPropertyValue('--aside-width')).toBe('400px')
    expect(
      handle.style.getPropertyValue(
        '--sidebar-menu-resize-handle-position'
      )
    ).toBe('400px')
    expect(handle).toHaveAttribute('aria-valuenow', '400')
  })

  it('refreshes its maximum width when the viewport changes', () => {
    const { handle } = renderHandle({ maxWidth: 900 })
    const initialWidth = window.innerWidth

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: 640,
    })
    fireEvent(window, new Event('resize'))
    expect(handle).toHaveAttribute('aria-valuemax', '640')

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: initialWidth,
    })
  })

  it('preserves its width while the target is hidden', () => {
    const { handle, root } = renderHandle()
    fireEvent.keyDown(handle, { key: 'ArrowRight' })

    const target = document.querySelector('aside')
    target.getBoundingClientRect = () => ({ width: 0 }) as DOMRect
    fireEvent(window, new Event('resize'))

    expect(root.style.getPropertyValue('--aside-width')).toBe('336px')
    expect(handle).toHaveAttribute('aria-valuenow', '336')
  })

  it('collapses after dragging past half the minimum width', () => {
    const onCollapse = vi.fn()
    const targetRef = createRef<HTMLElement>()
    render(
      <>
        <aside
          ref={(element) => {
            targetRef.current = element
            if (element) {
              element.getBoundingClientRect = () =>
                ({ width: 320 }) as DOMRect
            }
          }}
        />
        <SidebarMenu.ResizeHandle
          targetRef={targetRef}
          onCollapse={onCollapse}
        />
      </>
    )
    const handle = document.querySelector('button')

    fireEvent.pointerDown(handle, { button: 0, clientX: 320 })
    fireEvent.pointerMove(window, { clientX: 119 })

    expect(onCollapse).toHaveBeenCalledTimes(1)
    expect(
      handle.style.getPropertyValue(
        '--sidebar-menu-resize-handle-position'
      )
    ).toBe('228px')
    expect(document.documentElement).not.toHaveClass(
      'dnb-sidebar-menu-resize-handle--resizing'
    )
  })

  it('resists dragging below the minimum width', () => {
    const onCollapse = vi.fn()
    const { handle, root } = renderHandle()

    render(
      <SidebarMenu.ResizeHandle
        targetRef={{ current: document.querySelector('aside') }}
        scopeSelector=".layout"
        cssProperty="--aside-width"
        onCollapse={onCollapse}
      />
    )
    const rubberBandHandle = document.querySelectorAll('button')[1]
    fireEvent.pointerDown(rubberBandHandle, {
      button: 0,
      clientX: 320,
    })
    fireEvent.pointerMove(window, { clientX: 220 })

    expect(root.style.getPropertyValue('--aside-width')).toBe('238px')
    expect(onCollapse).not.toHaveBeenCalled()

    fireEvent.pointerUp(window)
    expect(root.style.getPropertyValue('--aside-width')).toBe('240px')
    expect(handle).toBeInTheDocument()
  })

  it('positions itself from the target without a shared root', () => {
    const targetRef = createRef<HTMLElement>()
    const { rerender } = render(
      <aside
        ref={(element) => {
          targetRef.current = element
          if (element) {
            element.getBoundingClientRect = () =>
              ({ width: 320 }) as DOMRect
          }
        }}
        style={{ width: '320px' }}
      />
    )

    rerender(
      <>
        <aside
          ref={(element) => {
            targetRef.current = element
            if (element) {
              element.getBoundingClientRect = () =>
                ({ width: 320 }) as DOMRect
            }
          }}
          style={{ width: '320px' }}
        />
        <SidebarMenu.ResizeHandle targetRef={targetRef} />
      </>
    )

    expect(
      document
        .querySelector('button')
        .style.getPropertyValue('--sidebar-menu-resize-handle-position')
    ).toBe('320px')
  })

  it('resizes with pointer movement and cleans up after release', () => {
    const { handle, root } = renderHandle()

    fireEvent.pointerDown(handle, { button: 0, clientX: 320 })
    expect(document.documentElement).not.toHaveClass(
      'dnb-sidebar-menu-resize-handle--resizing'
    )
    expect(root).toHaveClass('dnb-sidebar-menu-resize-handle--dragging')
    expect(root).toHaveClass(
      'dnb-sidebar-menu-resize-handle--transition-ready'
    )

    fireEvent.pointerMove(window, { clientX: 400 })

    expect(root.style.getPropertyValue('--aside-width')).toBe('400px')
    expect(document.documentElement).toHaveClass(
      'dnb-sidebar-menu-resize-handle--resizing'
    )

    fireEvent.pointerUp(window)
    expect(document.documentElement).not.toHaveClass(
      'dnb-sidebar-menu-resize-handle--resizing'
    )
    expect(root).not.toHaveClass(
      'dnb-sidebar-menu-resize-handle--dragging'
    )
  })

  it('cleans up an aborted pointer resize', () => {
    const { handle, root } = renderHandle()

    fireEvent.pointerDown(handle, {
      button: 0,
      clientX: 320,
      pointerId: 1,
    })
    fireEvent.pointerMove(window, { clientX: 400 })
    fireEvent.pointerCancel(window, { pointerId: 1 })
    fireEvent.pointerMove(window, { clientX: 500 })

    expect(root.style.getPropertyValue('--aside-width')).toBe('400px')
    expect(document.documentElement).not.toHaveClass(
      'dnb-sidebar-menu-resize-handle--resizing'
    )
  })

  it('has no automated accessibility violations', async () => {
    const { container } = renderHandle()

    // Let the initial measure frame run before axe
    await act(
      () => new Promise((resolve) => requestAnimationFrame(resolve))
    )

    expect(await axeComponent(container)).toHaveNoViolations()
  })
})
