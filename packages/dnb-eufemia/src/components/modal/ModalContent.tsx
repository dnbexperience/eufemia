/**
 * Web Modal Component
 *
 */

import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import type { RefObject, SyntheticEvent } from 'react'
import useMountEffect from '../../shared/helpers/useMountEffect'
import { useIsomorphicLayoutEffect as useLayoutEffect } from '../../shared/helpers/useIsomorphicLayoutEffect'
import { clsx } from 'clsx'
import {
  disableBodyScroll,
  enableBodyScroll,
  clearAllBodyScrollLocks,
} from './bodyScrollLock'
import useId from '../../shared/helpers/useId'
import idSelector from '../../shared/helpers/idSelector'
import {
  warn,
  InteractionInvalidation,
  combineLabelledBy,
  combineDescribedBy,
  dispatchCustomElementEvent,
} from '../../shared/component-helper'
import ModalContext from './ModalContext'
import { isAndroid } from '../../shared/helpers'
import type {
  ModalCloseHandlerParams,
  ModalContentProps,
  ModalTriggeredBy,
} from './types'
import {
  getListOfModalRoots,
  getModalRoot,
  addToIndex,
  removeFromIndex,
} from './helpers'
import type { ModalStackEntry } from './helpers'
import { Context } from '../../shared'

declare global {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  interface Window {
    __modalStack: ModalStackEntry[]
  }
}

export default function ModalContent(props: ModalContentProps) {
  const {
    hide,
    title,
    labelledBy,
    id: idProp,
    closeTitle,
    dialogTitle,
    hideCloseButton = false,
    closeButtonProps: closeButtonPropsProp,
    closeButtonAttributes: closeButtonAttributesProp,
    noAnimation = false,
    noAnimationOnMobile = false,
    fullscreen = 'auto',
    containerPlacement = 'right',
    verticalAlignment = 'center',
    close,
    contentClass,
    overlayClass,
    contentId: contentIdProp,
    children,
    dialogRole = null,
    focusSelector = null,
    animationDuration = null,
    preventOverlayClose,
    open,
    contentRef: contentRefProp,
    scrollRef: scrollRefProp,
    modalContentCloseRef,
    bypassInvalidationSelectors,
    ...rest
  } = props

  const closeButtonAttributes =
    closeButtonPropsProp || closeButtonAttributesProp

  const context = useContext(Context)

  const internalContentRef = useRef<HTMLElement>(null)
  const contentRef = contentRefProp || internalContentRef
  const internalScrollRef = useRef<HTMLElement>(null)
  const scrollRef = scrollRefProp || internalScrollRef
  const overlayClickRef = useRef<HTMLElement | null>(null)
  const lockTimeoutRef = useRef<NodeJS.Timeout>(null)
  const focusTimeoutRef = useRef<NodeJS.Timeout>(null)
  const androidFocusTimeoutRef = useRef<NodeJS.Timeout>(null)
  const iiRef = useRef<InteractionInvalidation>(null)
  const mountedRef = useRef(0)
  const lastFocusTimeRef = useRef(0)
  // True until the first focus run in which this modal is on top
  const isOpeningRef = useRef(true)
  const triggeredByRef = useRef<ModalTriggeredBy>(undefined)
  const triggeredByEventRef = useRef<SyntheticEvent>(undefined)

  // Stable identity for the modal stack
  const selfRef = useRef<ModalStackEntry>(null)
  if (!selfRef.current) {
    selfRef.current = {
      _id: idProp,
      _scrollRef: scrollRef,
      _contentRef: contentRef,
      _iiLocal: undefined,
    }
  }
  // Keep refs in sync
  selfRef.current._id = idProp
  selfRef.current._scrollRef = scrollRef
  selfRef.current._contentRef = contentRef

  const setModalContentState = useCallback(
    (event: SyntheticEvent, { triggeredBy }: ModalCloseHandlerParams) => {
      triggeredByRef.current = triggeredBy
      triggeredByEventRef.current = event
    },
    []
  )

  // Sync modalContentCloseRef
  useEffect(() => {
    if (modalContentCloseRef) {
      const mutableRef = modalContentCloseRef as RefObject<any>
      mutableRef.current = setModalContentState
    }
  }, [modalContentCloseRef, setModalContentState])

  const usedContentId = useId(contentIdProp)

  const wasOpenedManually = useCallback(() => {
    if (triggeredByRef.current) {
      return true
    }

    if (typeof open === 'boolean') {
      if (process.env.NODE_ENV !== 'test') {
        const delay = Date.now() - mountedRef.current
        return delay > 30
      }

      return true
    }

    return false
  }, [open])

  const removeScrollPossibility = useCallback(() => {
    if (scrollRef.current) {
      disableBodyScroll(scrollRef.current)
    }
  }, [scrollRef])

  const revertScrollPossibility = useCallback(() => {
    enableBodyScroll(scrollRef.current)
    clearAllBodyScrollLocks()
  }, [scrollRef])

  const setFocus = useCallback(() => {
    const elem = contentRef.current
    const timeoutDuration: number =
      typeof animationDuration === 'string'
        ? parseFloat(animationDuration)
        : animationDuration

    if (elem) {
      if (
        lastFocusTimeRef.current &&
        Date.now() - lastFocusTimeRef.current > 2000
      ) {
        return // stop here
      }
      lastFocusTimeRef.current = Date.now()

      clearTimeout(focusTimeoutRef.current)
      focusTimeoutRef.current = setTimeout(
        () => {
          try {
            // A modal opened on top of this one manages focus
            if (getModalRoot(-1) !== selfRef.current) {
              return // stop here
            }

            const dialogContainer = document.getElementById(
              usedContentId
            ) as HTMLElement

            // Drawer renders its header and close button outside of contentRef
            const root = dialogContainer || elem

            // setFocus also runs when the children change, for example on
            // each key press in a controlled field. Keep focus where it
            // already is: inside the modal, or in a portal that is not a
            // modal, such as an open Dropdown list. Move focus only when it
            // is on the page or on a modal behind this one.
            //
            // In the first run after the modal opened, a portal that is not
            // a modal still belongs to the page behind it, for example the
            // Popover whose button opened the modal. Move focus from there.
            const isOpening = isOpeningRef.current
            isOpeningRef.current = false

            const active = document.activeElement
            if (
              active &&
              active !== elem &&
              // focusSelector still applies when only the dialog is focused
              (active !== dialogContainer ||
                typeof focusSelector !== 'string') &&
              (root.contains(active) ||
                (!isOpening &&
                  active.closest('.eufemia-portal-root') &&
                  !active.closest('.dnb-modal__content')))
            ) {
              return // stop here
            }

            let focusElement = elem as HTMLElement

            const headerElem = root.querySelector(
              '.dnb-drawer__header, .dnb-dialog__header'
            )
            const firstHeading = (headerElem?.querySelector(
              'h1, h2, h3'
            ) || root.querySelector('h1, h2, h3')) as HTMLElement

            if (firstHeading) {
              if (firstHeading.tagName !== 'H1') {
                warn(
                  'A Dialog or Drawer needs an h1 as its first element!'
                )
              }

              // Focus the dialog container instead of the heading to
              // prevent VoiceOver from announcing the title twice —
              // once via aria-labelledby and once as the focused heading.
              if (dialogContainer) {
                focusElement = dialogContainer
              }
            } else {
              const focusHelper = root.querySelector(
                '.dnb-modal__close-button, .dnb-modal__focus-helper'
              ) as HTMLElement
              focusElement = focusHelper
            }

            if (typeof focusSelector === 'string') {
              // Look in the content first, so that a broad selector such as
              // "button" keeps its target; then in the whole dialog, which
              // in a Drawer also holds the header and the close button.
              focusElement = (elem.querySelector(focusSelector) ||
                root.querySelector(focusSelector)) as HTMLElement
            }

            if (focusElement !== document.activeElement) {
              focusElement?.focus({ preventScroll: true })
            }
          } catch (e) {
            warn('ModalContent: Failed to set initial focus:', e)
          }
        },
        noAnimation ? 0 : timeoutDuration || 0
      )
    }
  }, [
    contentRef,
    animationDuration,
    focusSelector,
    noAnimation,
    usedContentId,
  ])

  const androidFocusHelperRef = useRef<() => void>(null)
  androidFocusHelperRef.current = () => {
    const timeoutDuration: number =
      typeof animationDuration === 'string'
        ? parseFloat(animationDuration)
        : animationDuration

    clearTimeout(androidFocusTimeoutRef.current)
    androidFocusTimeoutRef.current = setTimeout(() => {
      try {
        const elem = contentRef.current
        if (elem?.tagName === 'INPUT' || elem?.tagName === 'TEXTAREA') {
          elem.scrollIntoView()
        }
      } catch (e) {
        //
      }
    }, timeoutDuration / 2)
  }

  // Stable function reference for addEventListener/removeEventListener
  // so removal always matches the registered listener.
  const stableAndroidFocusHelper = useCallback(() => {
    androidFocusHelperRef.current?.()
  }, [])

  const closeModalContent = useCallback(
    (
      event: SyntheticEvent,
      {
        triggeredBy,
        ...params
      }: ModalCloseHandlerParams & { ifIsLatest?: boolean }
    ) => {
      close(event, {
        triggeredBy,
        ...params,
      })
    },
    [close]
  )

  const onCloseClickHandler = useCallback(
    (event: SyntheticEvent) => {
      closeModalContent(event, { triggeredBy: 'button' })
    },
    [closeModalContent]
  )

  const onContentMouseDownHandler = useCallback(
    (event: SyntheticEvent) => {
      overlayClickRef.current =
        event.target === event.currentTarget
          ? (event.target as HTMLElement)
          : null
    },
    []
  )

  const onContentClickHandler = useCallback(
    (event: SyntheticEvent) => {
      if (overlayClickRef.current !== event.target) {
        return // stop here
      }
      overlayClickRef.current = null

      if (!preventOverlayClose) {
        closeModalContent(event, {
          triggeredBy: 'overlay',
          ifIsLatest: false,
        })
      }
    },
    [preventOverlayClose, closeModalContent]
  )

  const onKeyDownHandlerRef = useRef<(event: KeyboardEvent) => void>(null)
  onKeyDownHandlerRef.current = (event) => {
    if (event.key === 'Escape') {
      const mostCurrent = getModalRoot(-1)

      if (mostCurrent === selfRef.current) {
        event.preventDefault()
        closeModalContent(event as unknown as SyntheticEvent, {
          triggeredBy: 'keyboard',
        })
      }
    }
  }

  // Stable function reference for addEventListener/removeEventListener
  // so removal always matches the registered listener.
  const stableOnKeyDownHandler = useCallback((event: KeyboardEvent) => {
    onKeyDownHandlerRef.current?.(event)
  }, [])

  const preventClick = useCallback((event: React.SyntheticEvent) => {
    if (event) {
      event.stopPropagation()
    }
  }, [])

  const lockBody = useCallback(() => {
    const modalRoots = getListOfModalRoots()
    const firstLevel = modalRoots[0]

    if (firstLevel === selfRef.current) {
      const contentElement =
        contentRef.current || document.getElementById(usedContentId)
      const parentElements = getParents(contentElement)
      const contentSelector = idSelector(usedContentId)

      const ii = new InteractionInvalidation()
      ii.setBypassElements(parentElements)
      ii.setBypassSelector(
        [
          '#eufemia-portal-root',
          '#eufemia-portal-root *',
          contentSelector,
          `${contentSelector} *`,
          '.dnb-modal--bypass-invalidation',
          '.dnb-modal--bypass-invalidation-deep *',
          ...(bypassInvalidationSelectors || []),
        ].filter(Boolean)
      )
      ii.activate()
      iiRef.current = ii
    } else {
      modalRoots.forEach((modal) => {
        if (
          modal !== selfRef.current &&
          typeof modal._iiLocal === 'undefined' &&
          typeof modal._scrollRef !== 'undefined'
        ) {
          modal._iiLocal = new InteractionInvalidation()
          modal._iiLocal.activate(modal._scrollRef.current)
        }
      })
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('keydown', stableOnKeyDownHandler)
    }
  }, [
    contentRef,
    usedContentId,
    bypassInvalidationSelectors,
    stableOnKeyDownHandler,
  ])

  const removeLocks = useCallback(() => {
    const modalRoots = getListOfModalRoots()
    const firstLevel = modalRoots[0]

    removeFromIndex(selfRef.current)

    if (firstLevel === selfRef.current) {
      iiRef.current?.revert()
      revertScrollPossibility()
    } else {
      try {
        const modal = modalRoots[modalRoots.length - 2]
        if (modal !== selfRef.current && modal._iiLocal) {
          modal._iiLocal.revert()
          delete modal._iiLocal
        }
      } catch (e) {
        warn(
          'ModalContent: Failed to revert inert state on parent modal:',
          e
        )
      }
    }

    // Remove Android helper
    window.removeEventListener('resize', stableAndroidFocusHelper)
    clearTimeout(androidFocusTimeoutRef.current)

    if (wasOpenedManually()) {
      dispatchCustomElementEvent(props, 'onClose', {
        id: idProp,
        event: triggeredByEventRef.current,
        triggeredBy: triggeredByRef.current || 'unmount',
      })
    }

    if (typeof document !== 'undefined') {
      document.removeEventListener('keydown', stableOnKeyDownHandler)
    }
  }, [
    revertScrollPossibility,
    stableAndroidFocusHelper,
    wasOpenedManually,
    props,
    idProp,
    stableOnKeyDownHandler,
  ])

  // Keep latest removeLocks available for cleanup
  const removeLocksRef = useRef(removeLocks)
  removeLocksRef.current = removeLocks

  // Mount
  useMountEffect(() => {
    const timeoutDuration: number =
      typeof animationDuration === 'string'
        ? parseFloat(animationDuration)
        : animationDuration

    addToIndex(selfRef.current)

    removeScrollPossibility()
    setFocus()

    if (typeof window !== 'undefined' && isAndroid()) {
      window.addEventListener('resize', stableAndroidFocusHelper)
    }

    dispatchCustomElementEvent(props, 'onOpen', {
      id: idProp,
    })

    if (noAnimation || process.env.NODE_ENV === 'test') {
      lockBody()
    } else {
      lockTimeoutRef.current = setTimeout(lockBody, timeoutDuration * 1.2)
    }

    mountedRef.current = Date.now()

    return () => {
      clearTimeout(focusTimeoutRef.current)
      clearTimeout(lockTimeoutRef.current)
      removeLocksRef.current()
      mountedRef.current = 0
    }
  })

  // Re-focus when children change
  const prevChildrenRef = useRef(children)
  useEffect(() => {
    if (prevChildrenRef.current !== children) {
      prevChildrenRef.current = children
      setFocus()
    }
  }, [children, setFocus])

  const role = dialogRole || 'dialog'

  // The base Modal renders neither a title element nor a content wrapper,
  // so only reference elements that exist
  const dialogRef = useRef<HTMLDivElement>(null)
  const [missingTargets, setMissingTargets] = useState({
    title: false,
    content: false,
  })
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) {
      return // stop here
    }

    const titleMissing =
      Boolean(title) &&
      !dialog.querySelector(idSelector(usedContentId + '-title'))
    const contentMissing = !dialog.querySelector(
      idSelector(usedContentId + '-content')
    )
    if (
      titleMissing !== missingTargets.title ||
      contentMissing !== missingTargets.content
    ) {
      setMissingTargets({ title: titleMissing, content: contentMissing })
    }
  }, [title, usedContentId, children, missingTargets])

  const titleId =
    title && !missingTargets.title ? usedContentId + '-title' : null

  const contentParams = {
    role,
    tabIndex: -1,
    'aria-modal': true,
    'aria-labelledby': combineLabelledBy(props, titleId, labelledBy),
    'aria-describedby': combineDescribedBy(
      props,
      missingTargets.content ? null : usedContentId + '-content'
    ),
    'aria-label':
      !titleId && !labelledBy
        ? typeof title === 'string'
          ? title
          : dialogTitle
        : undefined,
    className: clsx(
      'dnb-modal__content',
      'dnb-no-focus',
      fullscreen === true
        ? 'dnb-modal__content--fullscreen'
        : fullscreen === 'auto' && 'dnb-modal__content--auto-fullscreen',
      containerPlacement
        ? `dnb-modal__content--${containerPlacement}`
        : null,
      `dnb-modal__vertical-alignment--${verticalAlignment}`,
      contentClass
    ),
    onMouseDown: onContentMouseDownHandler,
    onClick: onContentClickHandler,
  }

  const content =
    typeof children === 'function'
      ? children({ ...rest, close })
      : children

  const { colorScheme } = context?.theme || {}

  return (
    <ModalContext
      value={{
        id: idProp,
        title,
        hideCloseButton,
        closeButtonAttributes,
        closeTitle,
        hide,
        onCloseClickHandler,
        preventClick,
        onKeyDownHandler: stableOnKeyDownHandler,
        contentRef,
        scrollRef,
        contentId: usedContentId,
        close,
      }}
    >
      <div id={usedContentId} ref={dialogRef} {...contentParams}>
        {content}
      </div>

      <span
        className={clsx(
          'dnb-modal__overlay',
          colorScheme && `dnb-modal__color-scheme--${colorScheme}`,
          hide && 'dnb-modal__overlay--hide',
          noAnimation && 'dnb-modal__overlay--no-animation',
          noAnimationOnMobile &&
            'dnb-modal__overlay--no-animation-on-mobile',
          overlayClass
        )}
        aria-hidden={true}
      />
    </ModalContext>
  )
}

function getParents(elem?: HTMLElement | null) {
  if (!elem || typeof document === 'undefined') {
    return [] as HTMLElement[]
  }

  const parents: HTMLElement[] = []
  let current: HTMLElement | null = elem.parentElement

  while (current && current !== document.body) {
    parents.push(current)
    current = current.parentElement
  }

  return parents
}
