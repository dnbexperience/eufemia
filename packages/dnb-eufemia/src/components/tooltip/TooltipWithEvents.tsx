/**
 * Web Tooltip Component
 *
 */

import {
  createElement,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type {
  AnimationEvent,
  ComponentType,
  HTMLAttributes,
  MouseEvent,
} from 'react'
import { clsx } from 'clsx'
import { createPortal } from 'react-dom'
import { combineDescribedBy, warn } from '../../shared/component-helper'
import { isTouch } from './TooltipHelpers'
import Popover from '../popover/Popover'
import getRefElement from '../../shared/internal/getRefElement'
import { opensNewTab } from '../../shared/helpers/opensNewTab'
import useCanUseDOM from '../../shared/helpers/useCanUseDOM'
import type { TooltipProps } from './types'
import { TooltipContext } from './TooltipContext'
import { MODAL_OPEN_EVENT } from '../modal/ModalContext'

type TooltipWithEventsProps = {
  target: TooltipProps['targetElement']
  attributes?: HTMLAttributes<HTMLElement>
  /**
   * Forces the tooltip to re-evaluate the target position when the provided key changes.
   */
  targetRefreshKey?: TooltipProps['targetRefreshKey']
}

function TooltipWithEvents(props: TooltipProps & TooltipWithEventsProps) {
  const { children, attributes, ...restProps } = props
  const {
    open,
    target,
    skipPortal,
    noAnimation,
    showDelay,
    hideDelay,
    arrow,
    placement,
    align,
    fixedPosition,
    portalRootClass,
    triggerOffset,
    contentRef,
    size,
    keepInDOM = false,
    targetRefreshKey,
    omitDescribedBy,
  } = restProps

  const hideDelayMs = Math.max(0, parseFloat(String(hideDelay)) || 0)
  const shouldDelayHide =
    skipPortal || (!noAnimation && !globalThis.IS_TEST)

  const { internalId, isControlled } = useContext(TooltipContext)
  const canUseDOM = useCanUseDOM()

  const [isOpen, setIsOpen] = useState(open)
  const [isOverlayHovered, setOverlayHovered] = useState(false)
  const [skipShowAnimation, setSkipShowAnimation] = useState(false)

  const delayTimeout = useRef<NodeJS.Timeout>(undefined)
  const overlayDelayTimeout = useRef<NodeJS.Timeout>(undefined)
  const linkClickTimeout = useRef<NodeJS.Timeout>(undefined)
  const isHideAnimationRunning = useRef(false)
  const dismissedByTargetClick = useRef<'hover' | 'hover-and-focus'>(null)
  const cloneRef = useRef<HTMLElement>(undefined)
  const previousDescribedByIdRef = useRef<string | null>(null)

  const clearTimers = () => {
    clearTimeout(delayTimeout.current)
  }

  const clearOverlayTimers = () => {
    clearTimeout(overlayDelayTimeout.current)
  }

  const markHideAnimationStarted = useCallback(() => {
    isHideAnimationRunning.current =
      (isOpen || isOverlayHovered) && !noAnimation && !globalThis.IS_TEST
  }, [isOpen, isOverlayHovered, noAnimation])

  const resumeHideAnimation = useCallback(() => {
    if (!isHideAnimationRunning.current) {
      return false
    }

    isHideAnimationRunning.current = false
    setSkipShowAnimation(true)
    setIsOpen(true)
    return true
  }, [])

  const onMouseEnter = useCallback(
    function showTooltip(e: Event) {
      const elem = e.currentTarget as HTMLElement

      if (dismissedByTargetClick.current) {
        // Returning to a tab can restore focus and hover on the clicked link.
        if ('relatedTarget' in e && !e.relatedTarget) {
          if (
            e.type === 'focus' &&
            dismissedByTargetClick.current === 'hover-and-focus'
          ) {
            return
          }
          if (e.type === 'mouseenter') {
            // Wait for pointer movement to distinguish a fresh hover.
            elem.addEventListener('mousemove', showTooltip, { once: true })
            return
          }
        }

        elem.removeEventListener('mousemove', showTooltip)
        dismissedByTargetClick.current = null
      }

      try {
        if (elem.getAttribute('data-autofocus')) {
          return undefined // stop here
        }

        if (isTouch(e.type)) {
          elem.style.userSelect = 'none'
        }
      } catch (e) {
        warn('Tooltip: Failed to handle mouse enter event:', e)
      }

      const run = () => {
        setIsOpen(true)
      }

      clearTimers()
      clearOverlayTimers()
      setOverlayHovered(false)
      if (resumeHideAnimation()) {
        return
      }

      if (noAnimation || globalThis.IS_TEST) {
        run()
      } else {
        delayTimeout.current = setTimeout(
          run,
          parseFloat(String(showDelay)) || 1
        ) // have min 1 to make sure we are after onMouseLeave
      }
    },
    [noAnimation, resumeHideAnimation, showDelay]
  )

  const onFocus = useCallback(
    (e: Event) => {
      /**
       * VoiceOver needs to show the Tooltip in order to read the aria-describedby
       */
      return onMouseEnter(e)
    },
    [onMouseEnter]
  )

  const onMouseLeave = useCallback(
    (e: Event) => {
      if (dismissedByTargetClick.current) {
        if (e.type === 'mouseleave') {
          e.currentTarget?.removeEventListener('mousemove', onMouseEnter)
        }
        if (
          e.type === 'blur' &&
          document.hasFocus() &&
          document.activeElement !== e.currentTarget
        ) {
          dismissedByTargetClick.current = null
        }
      }

      if (open) {
        return // stop here, because it is set to true by the original prop
      }

      try {
        if (isTouch(e.type)) {
          const elem = e.currentTarget as HTMLElement
          elem.style.userSelect = ''
        }
      } catch (e) {
        warn('Tooltip: Failed to handle mouse leave event:', e)
      }

      clearTimers()

      const run = () => {
        setSkipShowAnimation(false)
        setIsOpen(false)
        markHideAnimationStarted()
      }

      if (shouldDelayHide && hideDelayMs > 0) {
        delayTimeout.current = setTimeout(run, hideDelayMs)
      } else {
        run()
      }
    },
    [
      onMouseEnter,
      open,
      hideDelayMs,
      markHideAnimationStarted,
      shouldDelayHide,
    ]
  )

  const dismiss = useCallback(() => {
    clearTimers()
    clearOverlayTimers()
    isHideAnimationRunning.current = false
    setSkipShowAnimation(false)
    setOverlayHovered(false)
    setIsOpen(false)
  }, [])

  const onLinkClick = useCallback(
    (event: Event) => {
      const link = event.currentTarget as HTMLAnchorElement

      if (
        link.hasAttribute('href') &&
        opensNewTab(link.target, link.href) &&
        !link.hasAttribute('download') &&
        !link.hasAttribute('disabled') &&
        link.getAttribute('aria-disabled') !== 'true'
      ) {
        const wasFocused = link.ownerDocument.activeElement === link

        clearTimeout(linkClickTimeout.current)
        // React and other delegated click handlers can still cancel navigation.
        linkClickTimeout.current = setTimeout(() => {
          if (
            !event.defaultPrevented &&
            getRefElement(cloneRef) === link
          ) {
            dismissedByTargetClick.current = wasFocused
              ? 'hover-and-focus'
              : 'hover'
            dismiss()
          }
        })
      }
    },
    [dismiss]
  )

  const addEvents = useCallback(
    (element: HTMLElement) => {
      try {
        element.addEventListener('focus', onFocus)
        element.addEventListener('blur', onMouseLeave)
        element.addEventListener('mouseenter', onMouseEnter)
        element.addEventListener('mouseleave', onMouseLeave)
        element.addEventListener('touchstart', onMouseEnter)
        element.addEventListener('touchend', onMouseLeave)
        if (element instanceof HTMLAnchorElement) {
          element.addEventListener('click', onLinkClick)
        }
        document.addEventListener(MODAL_OPEN_EVENT, dismiss)
      } catch (e) {
        warn(
          'Tooltip: Failed to add event listeners to target element:',
          e
        )
      }
    },
    [onFocus, onMouseLeave, onMouseEnter, onLinkClick, dismiss]
  )

  const removeEvents = useCallback(
    (element: HTMLElement) => {
      if (!(element instanceof HTMLElement)) {
        return undefined // stop here
      }
      try {
        element.removeEventListener('focus', onFocus)
        element.removeEventListener('blur', onMouseLeave)
        element.removeEventListener('mouseenter', onMouseEnter)
        element.removeEventListener('mouseleave', onMouseLeave)
        element.removeEventListener('touchstart', onMouseEnter)
        element.removeEventListener('touchend', onMouseLeave)
        if (element instanceof HTMLAnchorElement) {
          element.removeEventListener('click', onLinkClick)
          element.removeEventListener('mousemove', onMouseEnter)
        }
        document.removeEventListener(MODAL_OPEN_EVENT, dismiss)
      } catch (e) {
        warn(
          'Tooltip: Failed to remove event listeners from target element:',
          e
        )
      }
    },
    [onFocus, onMouseEnter, onMouseLeave, onLinkClick, dismiss]
  )

  const overlayOpen = Boolean(isOpen || isOverlayHovered)

  useEffect(() => {
    if (!overlayOpen || isControlled) {
      return undefined // stop here
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dismiss()
      }
    }

    // Capture on window, so Popover's Escape handler on document can't stop it
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [overlayOpen, isControlled, dismiss])

  // A hidden copy is in the DOM at focus time, so screen readers read it.
  // It is placed outside the content, so it doesn't add to the text around the trigger.
  const describedById =
    omitDescribedBy || !canUseDOM ? null : `${internalId}-description`

  /**
   * Get our "target"
   */
  const componentWrapper = useMemo(() => {
    if (isValidElement<Record<string, unknown>>(target)) {
      return createElement(target.type as ComponentType<any>, {
        ...target.props,
        ref: cloneRef,
        ...(!omitDescribedBy && {
          'aria-describedby': combineDescribedBy(
            target.props['aria-describedby'],
            describedById
          ),
        }),
      })
    }

    cloneRef.current = target as HTMLElement
    return null
  }, [describedById, omitDescribedBy, target])

  useEffect(() => {
    if (!target) {
      return () => clearTimers()
    }

    const element = getRefElement(cloneRef)

    if (!(element instanceof HTMLElement) || isControlled) {
      return () => clearTimers()
    }

    addEvents(element)

    return () => {
      clearTimers()
      removeEvents(element)
    }
  }, [addEvents, removeEvents, isControlled, target])

  useEffect(() => {
    if (isControlled) {
      setIsOpen(open)
    } else {
      setIsOpen(false)
    }
  }, [open, isControlled])

  // The target may overwrite aria-describedby without changing its identity.
  useEffect(() => {
    const targetElement = getRefElement(cloneRef)
    if (!(targetElement instanceof HTMLElement)) {
      previousDescribedByIdRef.current = null
      return undefined
    }

    const updateAriaDescribedBy = (nextId: string | null) => {
      const existingValues =
        targetElement
          .getAttribute('aria-describedby')
          ?.split(/\s+/)
          .map((value) => value.trim())
          .filter(Boolean) ?? []

      const withoutPrevious =
        previousDescribedByIdRef.current !== null
          ? existingValues.filter(
              (value) => value !== previousDescribedByIdRef.current
            )
          : existingValues

      let nextValues = withoutPrevious
      if (nextId) {
        nextValues = nextValues.filter((value) => value !== nextId)
        nextValues = [...nextValues, nextId]
      }

      if (nextValues.length > 0) {
        targetElement.setAttribute(
          'aria-describedby',
          nextValues.join(' ')
        )
      } else {
        targetElement.removeAttribute('aria-describedby')
      }

      previousDescribedByIdRef.current = nextId
    }

    updateAriaDescribedBy(describedById)

    return () => {
      updateAriaDescribedBy(null)
    }
  })

  useEffect(() => {
    return () => {
      clearOverlayTimers()
      clearTimeout(linkClickTimeout.current)
    }
  }, [])

  const {
    className: attributeClassName,
    onAnimationEnd,
    onMouseEnter: onOverlayMouseEnter,
    onMouseLeave: onOverlayMouseLeave,
    ...restAttributes
  } = attributes || {}

  const handleOverlayMouseEnter = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      onOverlayMouseEnter?.(event)

      clearTimers()
      clearOverlayTimers()
      if (!isControlled) {
        if (!resumeHideAnimation()) {
          setOverlayHovered(true)
        }
      }
    },
    [isControlled, onOverlayMouseEnter, resumeHideAnimation]
  )

  const handleOverlayMouseLeave = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      onOverlayMouseLeave?.(event)

      if (isControlled) {
        return undefined
      }

      const targetElement = getRefElement(cloneRef)
      if (
        targetElement instanceof HTMLElement &&
        event.relatedTarget instanceof Node &&
        targetElement.contains(event.relatedTarget)
      ) {
        clearTimers()
        setIsOpen(true)
        setOverlayHovered(false)
        return undefined
      }

      const run = () => {
        setSkipShowAnimation(false)
        setIsOpen(false)
        setOverlayHovered(false)
        markHideAnimationStarted()
      }
      clearOverlayTimers()

      if (shouldDelayHide && hideDelayMs > 0) {
        overlayDelayTimeout.current = setTimeout(run, hideDelayMs)
      } else {
        run()
      }
    },
    [
      hideDelayMs,
      isControlled,
      markHideAnimationStarted,
      onOverlayMouseLeave,
      shouldDelayHide,
    ]
  )

  const handleAnimationEnd = useCallback(
    (event: AnimationEvent<HTMLElement>) => {
      if (event.currentTarget === event.target) {
        isHideAnimationRunning.current = false
      }

      onAnimationEnd?.(event)
    },
    [onAnimationEnd]
  )

  // Keep the Popover active until Tooltip's cancelable hide delay expires.
  return (
    <>
      <Popover
        baseClassName="dnb-tooltip"
        className={clsx(
          attributeClassName,
          'dnb-tooltip',
          size && size !== 'default' && `dnb-tooltip--${size}`
        )}
        id={internalId}
        open={overlayOpen}
        targetElement={cloneRef}
        arrowEdgeOffset={4}
        hideDelay={0}
        skipPortal={skipPortal}
        keepInDOM={keepInDOM}
        noAnimation={noAnimation || skipShowAnimation}
        triggerOffset={triggerOffset}
        targetRefreshKey={targetRefreshKey}
        arrowPosition={arrow}
        placement={placement}
        alignOnTarget={align}
        fixedPosition={fixedPosition}
        portalRootClass={portalRootClass}
        contentClassName="dnb-tooltip__content"
        contentRef={contentRef}
        focusOnOpen={false}
        restoreFocus={false}
        preventClose={false}
        noInnerSpace
        hideOutline
        hideCloseButton
        disableFocusTrap
        onMouseEnter={handleOverlayMouseEnter}
        onMouseLeave={handleOverlayMouseLeave}
        role="tooltip"
        {...(restAttributes as HTMLAttributes<HTMLElement>)}
        onAnimationEnd={handleAnimationEnd}
      >
        {children}
      </Popover>

      {describedById &&
        createPortal(
          <span
            id={describedById}
            className="dnb-tooltip__description"
            hidden
          >
            {children}
          </span>,
          getDescriptionRoot()
        )}

      {componentWrapper}
    </>
  )
}

export default TooltipWithEvents

function getDescriptionRoot() {
  const id = 'eufemia-tooltip-descriptions'
  let root = document.getElementById(id)

  if (!root) {
    root = document.createElement('div')
    root.id = id
    document.body.appendChild(root)
  }

  return root
}
