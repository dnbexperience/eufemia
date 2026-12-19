import { useCallback, useEffect, useRef } from 'react'
import type { CSSProperties, ReactNode, RefObject } from 'react'
import { clsx } from 'clsx'
import Autocomplete from '../autocomplete/Autocomplete'
import Popover from '../popover/Popover'
import type { PopoverProps } from '../popover/types'
import type { SearchAutocompleteProps } from './SearchAutocomplete'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import { combineDescribedBy } from '../../shared/component-helper'
import useId from '../../shared/helpers/useId'
import useSearchProps, { getSearchOptions } from './useSearchProps'
import { useIsomorphicLayoutEffect } from '../../shared/helpers/useIsomorphicLayoutEffect'
import getAvailableSpace from '../../shared/helpers/getAvailableSpace'

const interactiveSelector =
  'a[href], button, input, select, textarea, label, summary, [contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex="-1"])'

export type SearchPanelContentProps = {
  results: ReactNode
  close: () => void
}

export type SearchPanelProps = Omit<
  SearchAutocompleteProps,
  | 'inline'
  | 'resultsRender'
  | 'skipPortal'
  | 'preventClose'
  | 'children'
  | 'align'
> & {
  /**
   * Describe the results and any controls available in the panel, such as filtering and sorting. Include how to reach those controls with Tab. This screen reader description is attached to the input, including while the panel is closed. Provide localized text. Result counts are announced separately by Autocomplete.
   */
  panelDescription: string
  /**
   * Align the results surface with the input using `left`, `center`, or `right`. Defaults to `left`. The surface stays within the viewport when there is insufficient space.
   */
  align?: 'left' | 'center' | 'right'
  /**
   * Render custom controls alongside `results`, the inline Autocomplete list. Keep controls outside the listbox. The `close` callback closes the surface. Defaults to rendering only the results.
   */
  children?: (props: SearchPanelContentProps) => ReactNode
  /**
   * Configure the underlying [Popover](/web/components/popover/properties) with `fixedPosition`, `placement`, `triggerOffset`, `autoAlignMode`, `className`, `noAnimation`, or `hideCloseButton`. Use `fixedPosition: true` for a fixed or sticky header. Defaults to `triggerOffset: 8` pixels and `autoAlignMode: "initial"`, keeping the opening direction while the panel is open. The close button is hidden by default. Set `hideCloseButton: false` to show it.
   */
  popoverProps?: Pick<
    PopoverProps,
    | 'fixedPosition'
    | 'placement'
    | 'triggerOffset'
    | 'autoAlignMode'
    | 'className'
    | 'noAnimation'
    | 'hideCloseButton'
  >
}

function SearchPanel(localProps: SearchPanelProps) {
  const {
    children,
    variant: _variant,
    panelDescription,
    popoverProps,
    inputRef,
    minHeight = 10,
    maxHeight,
    align = 'left',
    ...props
  } = useSearchProps(localProps, {
    preventSelection: true,
    keepValue: true,
    openOnFocus: true,
    showAll: false,
  })
  const descriptionId = `${useId()}-panel-description`
  const triggerOffset = popoverProps?.triggerOffset ?? 8
  const hideCloseButton = popoverProps?.hideCloseButton ?? true
  const targetRef = useRef<HTMLInputElement>(null)
  const nestedInteractionRef = useRef(false)
  const setInputRef = useCallback(
    (element: HTMLInputElement | null) => {
      targetRef.current = element
      if (typeof inputRef === 'function') {
        inputRef(element)
      } else if (inputRef) {
        inputRef.current = element
      }
    },
    [inputRef]
  )

  return (
    <>
      <Autocomplete
        {...props}
        search={getSearchOptions(props)}
        maxHeight={0}
        aria-describedby={combineDescribedBy(props, descriptionId)}
        inputRef={setInputRef}
        onClose={(args) =>
          nestedInteractionRef.current ? false : props.onClose?.(args)
        }
        resultsRender={({ results, open, close, resultsRef }) => (
          <SearchPanelSurface
            {...popoverProps}
            hideCloseButton={hideCloseButton}
            className={clsx(
              'dnb-search__panel',
              hideCloseButton && 'dnb-search__panel--no-close',
              popoverProps?.className
            )}
            inputRef={targetRef}
            nestedInteractionRef={nestedInteractionRef}
            close={close}
            minHeight={minHeight}
            maxHeight={maxHeight}
            contentRef={resultsRef}
            triggerOffset={triggerOffset}
            targetElement={targetRef}
            alignOnTarget={align}
            arrowPosition={align}
            arrowEdgeOffset={0}
            horizontalOffset={
              align === 'left'
                ? triggerOffset
                : align === 'right'
                  ? -triggerOffset
                  : 0
            }
            open={open && !props.disabled}
            preventClose
            restoreFocus={false}
            focusOnOpen={false}
            disableFocusTrap
            closeButtonProps={{
              // Keep pointer focus from scrolling the surface before click.
              onMouseDown: (event) => event.preventDefault(),
              onClick: (event) => {
                event.preventDefault()
                close()
              },
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && !event.defaultPrevented) {
                event.preventDefault()
                event.stopPropagation()
                close()
              }
            }}
            hideArrow
            noInnerSpace
            noMaxWidth
            omitDescribedBy
          >
            <span
              className="dnb-search__panel-content"
              role="presentation"
              onMouseDown={(event) => {
                // Keep focus, typing and result navigation in the input.
                if (
                  !(event.target as Element).closest(interactiveSelector)
                ) {
                  event.preventDefault()
                }
              }}
            >
              {children ? children({ results, close }) : results}
            </span>
          </SearchPanelSurface>
        )}
      />
      <span id={descriptionId} className="dnb-sr-only">
        {panelDescription}
      </span>
    </>
  )
}

function SearchPanelSurface({
  inputRef,
  nestedInteractionRef,
  close,
  minHeight,
  maxHeight,
  ...props
}: PopoverProps & {
  inputRef: RefObject<HTMLInputElement>
  nestedInteractionRef: RefObject<boolean>
  contentRef: RefObject<HTMLSpanElement>
  close: () => void
  minHeight?: SearchPanelProps['minHeight']
  maxHeight?: SearchPanelProps['maxHeight']
}) {
  const { open, contentRef } = props

  useEffect(() => {
    if (!open) {
      return undefined
    }

    // Window capture runs before the surface marks a nested interaction.
    const reset = () => {
      nestedInteractionRef.current = false
    }
    const events = ['pointerdown', 'keydown', 'click'] as const
    events.forEach((type) => window.addEventListener(type, reset, true))
    return () => {
      reset()
      events.forEach((type) =>
        window.removeEventListener(type, reset, true)
      )
    }
  }, [open, nestedInteractionRef])

  useIsomorphicLayoutEffect(() => {
    const input = inputRef.current
    if (!open || !input) {
      return undefined
    }

    const minimumSurfaceHeight =
      7 *
      parseFloat(
        getComputedStyle(input.ownerDocument.documentElement).fontSize
      )
    const { above, below } = getAvailableSpace(
      input.getBoundingClientRect(),
      { margin: 16, offset: props.triggerOffset }
    )
    const initialAvailableHeight =
      props.autoAlignMode === 'never'
        ? props.placement === 'top'
          ? above
          : below
        : Math.max(above, below)
    if (initialAvailableHeight < minimumSurfaceHeight) {
      close()
      return undefined
    }

    const surface = contentRef.current
    if (!surface) {
      return undefined
    }

    const results = surface.querySelector<HTMLElement>('[role="listbox"]')
    const content = surface.querySelector<HTMLElement>(
      '.dnb-search__panel-content'
    )
    if (!results || !content) {
      return undefined
    }

    const updateWidth = () => {
      surface.style.setProperty(
        '--search-panel-input-width',
        input.getBoundingClientRect().width + 'px'
      )
    }

    const updateHeight = (checkSpace = false) => {
      const availableHeight = parseFloat(
        getComputedStyle(surface).getPropertyValue(
          '--popover-available-height'
        )
      )
      // Reopening can briefly retain the closing surface's measurements.
      if (
        checkSpace &&
        surface.classList.contains('dnb-popover--active') &&
        availableHeight < minimumSurfaceHeight
      ) {
        close()
        return
      }
      const reservedHeight = Math.max(
        0,
        content.scrollHeight -
          results.offsetHeight +
          parseFloat(
            getComputedStyle(content.closest('.dnb-popover__content'))
              .paddingTop
          )
      )
      surface.style.setProperty(
        '--search-panel-reserved-height',
        reservedHeight + 'px'
      )
    }
    updateWidth()
    updateHeight()
    if (typeof ResizeObserver === 'undefined') {
      return undefined
    }
    let frame: number
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        updateWidth()
        updateHeight(true)
      })
    })
    observer.observe(input)
    observer.observe(content)
    observer.observe(results)
    observer.observe(surface)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [
    open,
    close,
    contentRef,
    inputRef,
    props.children,
    props.triggerOffset,
    props.autoAlignMode,
    props.placement,
  ])

  useEffect(() => {
    const input = inputRef.current
    if (!open || !input) {
      return undefined
    }

    // Wrapped controls can require scrolling the surface as well as the list.
    const revealResults = () => {
      if (
        input.ownerDocument.activeElement !== input ||
        !input.getAttribute('aria-activedescendant')
      ) {
        return
      }
      const content = contentRef.current?.querySelector<HTMLElement>(
        '.dnb-search__panel-content'
      )
      const results =
        content?.querySelector<HTMLElement>('[role="listbox"]')
      if (content && results) {
        const viewport = content.getBoundingClientRect()
        // DrawerList reveals the active option inside this viewport.
        const item = results.getBoundingClientRect()
        const offset =
          item.bottom > viewport.bottom - 8
            ? item.bottom - viewport.bottom + 8
            : item.top < viewport.top + 8
              ? item.top - viewport.top - 8
              : 0
        content.scrollTop += offset
      }
    }
    let navigating = false
    const onKeyDown = (event: KeyboardEvent) => {
      navigating = [
        'ArrowDown',
        'ArrowUp',
        'Home',
        'End',
        'PageUp',
        'PageDown',
      ].includes(event.key)
      if (navigating) {
        revealResults()
      }
    }
    input.addEventListener('keydown', onKeyDown)
    const observer = new MutationObserver(() => {
      if (navigating) {
        revealResults()
      }
    })
    observer.observe(input, {
      attributes: true,
      attributeFilter: ['aria-activedescendant'],
    })
    return () => {
      input.removeEventListener('keydown', onKeyDown)
      observer.disconnect()
    }
  }, [open, inputRef, contentRef, props.children])

  useIsomorphicLayoutEffect(() => {
    if (!open) {
      return undefined
    }

    // Keep Tab order beside the input even though the surface is portaled.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || event.defaultPrevented) {
        return
      }

      const input = inputRef.current
      const surface = contentRef.current
      if (!input || !surface) {
        return
      }

      const controls = getTabbableElements(surface, event.shiftKey)
      const fieldControls = getTabbableElements(
        input.closest('.dnb-search') || input
      )
      // Clear and submit buttons follow the input before the surface.
      const fieldEnd = fieldControls[fieldControls.length - 1] || input
      const fieldIndex = fieldControls.indexOf(event.target as HTMLElement)
      let next: HTMLElement | undefined
      if (
        fieldIndex !== -1 &&
        (event.shiftKey ? fieldIndex > 0 : event.target !== fieldEnd)
      ) {
        // Safari skips buttons on Tab unless we move focus explicitly.
        next = fieldControls[fieldIndex + (event.shiftKey ? -1 : 1)]
      } else if (event.target === fieldEnd && !event.shiftKey) {
        // Without custom controls, Tab leaves instead of stopping at Close.
        next = controls.find(
          (element) => !element.closest('.dnb-popover__close')
        )
      } else if (surface.contains(event.target as Node)) {
        const index = controls.findIndex(
          (control) =>
            control === event.target ||
            isSameRadioGroup(control, event.target)
        )
        if (event.shiftKey && index === 0) {
          next = fieldEnd
        } else if (!event.shiftKey && index === controls.length - 1) {
          const pageControls = getTabbableElements(
            input.ownerDocument
          ).filter((element) => !surface.contains(element))
          const inputIndex = pageControls.indexOf(input)
          next = pageControls
            .slice(inputIndex + 1)
            .find(
              (element) => !input.closest('.dnb-search')?.contains(element)
            )
        } else {
          next = controls[index + (event.shiftKey ? -1 : 1)]
        }
      }

      if (next) {
        event.preventDefault()
        next.focus({
          preventScroll:
            fieldControls.includes(next) || surface.contains(next),
        })
        const content = surface.querySelector<HTMLElement>(
          '.dnb-search__panel-content'
        )
        if (content?.contains(next)) {
          const viewport = content.getBoundingClientRect()
          const control = next.getBoundingClientRect()
          content.scrollTop +=
            control.bottom > viewport.bottom
              ? control.bottom - viewport.bottom
              : control.top < viewport.top
                ? control.top - viewport.top
                : 0
        }
      }
    }

    const ownerDocument = inputRef.current?.ownerDocument
    ownerDocument?.addEventListener('keydown', onKeyDown)
    return () => ownerDocument?.removeEventListener('keydown', onKeyDown)
  }, [open, inputRef, contentRef])

  const heightLimit = parseFloat(String(maxHeight))
  const style = {
    '--search-panel-min-height':
      Math.max(0, parseFloat(String(minHeight)) || 0) + 'rem',
    '--search-panel-max-height':
      heightLimit > 0 ? heightLimit + 'rem' : undefined,
  } as CSSProperties

  return (
    <Popover
      {...props}
      style={style}
      onPointerDownCapture={(event) => {
        // React events from nested portals bubble through the surface.
        nestedInteractionRef.current = !contentRef.current?.contains(
          event.target as Node
        )
      }}
      onKeyUpCapture={(event) => {
        nestedInteractionRef.current = !contentRef.current?.contains(
          event.target as Node
        )
      }}
    />
  )
}

function getTabbableElements(root: ParentNode, backward = false) {
  const elements = Array.from(
    root.querySelectorAll<HTMLElement>(
      'a[href], button, input, select, textarea, [tabindex], [contenteditable="true"], summary'
    )
  ).filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(':disabled') &&
      !element.closest('[hidden], [inert]') &&
      (element.checkVisibility?.({ checkVisibilityCSS: true }) ?? true)
  )

  // Like the browser, give each named radio group one Tab stop.
  return elements.filter((element) => {
    const group = elements.filter((other) =>
      isSameRadioGroup(other, element)
    ) as HTMLInputElement[]
    return (
      group.length === 0 ||
      element ===
        (group.find((radio) => radio.checked) ??
          group[backward ? group.length - 1 : 0])
    )
  })
}

function isSameRadioGroup(element: Element, other: EventTarget) {
  return (
    element instanceof HTMLInputElement &&
    other instanceof HTMLInputElement &&
    element.type === 'radio' &&
    other.type === 'radio' &&
    element.name !== '' &&
    element.name === other.name &&
    element.form === other.form
  )
}

withComponentMarkers(SearchPanel, {
  _formElement: true,
})

export default SearchPanel
