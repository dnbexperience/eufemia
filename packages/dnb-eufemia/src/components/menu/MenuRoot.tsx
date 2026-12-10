import {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type {
  KeyboardEvent,
  ReactElement,
  ReactNode,
  RefObject,
} from 'react'
import { clsx } from 'clsx'
import Popover from '../popover/Popover'
import {
  MenuContext,
  MenuTriggerContext,
  useMenuContext,
} from './MenuContext'
import type { MenuRootProps, MenuContextValue } from './types'
import type { PopoverTriggerRenderProps } from '../popover/types'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import MenuButton from './MenuButton'
import MenuAction from './MenuAction'
import { focusMenuItem } from './menuFocus'

export default function MenuRoot(props: MenuRootProps) {
  const {
    id,
    className,
    children,
    placement = 'bottom',
    arrowPosition,
    alignOnTarget,
    arrowPositionSelector,
    open,
    onOpenChange,
    skipPortal = false,
    noAnimation = false,
    autoAlignMode = 'initial',
  } = props

  // Scan children for trigger (Menu.Button or Menu.Action) and content
  let triggerChild: ReactElement | null = null
  const contentChildren: ReactNode[] = []

  Children.forEach(children, (child) => {
    if (
      !triggerChild &&
      isValidElement(child) &&
      (child.type === MenuButton || child.type === MenuAction)
    ) {
      triggerChild = child
    } else {
      contentChildren.push(child)
    }
  })

  const parentContext = useMenuContext()
  const level = parentContext ? parentContext.level + 1 : 0

  const activeIndexRef = useRef(-1)
  const [activeIndex, setActiveIndexState] = useState(-1)
  const itemRefsRef = useRef<Array<RefObject<HTMLElement>>>([])
  const nextIndexRef = useRef(0)
  const menuRef = useRef<HTMLUListElement>(null)
  const focusItemOnOpenRef = useRef(false)
  const focusRetryRef = useRef<number | null>(null)

  const [isOpenInternal, setIsOpenInternal] = useState(false)
  const isControlled = typeof open === 'boolean'
  const isOpen = isControlled ? open : isOpenInternal

  // Holds Popover's close function so closeAll can use it for focus restore
  const popoverCloseRef = useRef<(() => void) | null>(null)

  const setOpenState = useCallback(
    (next: boolean) => {
      if (!isControlled) {
        setIsOpenInternal(next)
      }
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange]
  )

  const closeAll = useCallback(() => {
    // Use Popover's close which handles both state + focus restore to trigger
    if (popoverCloseRef.current) {
      popoverCloseRef.current()
    } else {
      setOpenState(false)
    }
    parentContext?.closeAll()
  }, [setOpenState, parentContext])

  // Close only this level (e.g. ArrowLeft in sub-menu)
  const closeSelf = useCallback(() => {
    if (popoverCloseRef.current) {
      popoverCloseRef.current()
    } else {
      setOpenState(false)
    }
  }, [setOpenState])

  const setActiveIndex = useCallback((index: number) => {
    activeIndexRef.current = index
    setActiveIndexState(index)
  }, [])

  const registerItem = useCallback((ref: RefObject<HTMLElement>) => {
    const index = nextIndexRef.current
    nextIndexRef.current += 1
    itemRefsRef.current[index] = ref
    return index
  }, [])

  const unregisterItem = useCallback((index: number) => {
    itemRefsRef.current[index] =
      undefined as unknown as RefObject<HTMLElement>
  }, [])

  const contextValue: MenuContextValue = useMemo(
    () => ({
      level,
      closeAll,
      closeSelf,
      activeIndex,
      setActiveIndex,
      registerItem,
      unregisterItem,
      itemRefs: itemRefsRef,
      menuRef,
      isOpen,
    }),
    [
      level,
      closeAll,
      closeSelf,
      activeIndex,
      setActiveIndex,
      registerItem,
      unregisterItem,
      isOpen,
    ]
  )

  // Reset item registration on each render cycle so indices stay correct
  useEffect(() => {
    if (!isOpen) {
      cancelAnimationFrame(focusRetryRef.current)
      focusItemOnOpenRef.current = false
      nextIndexRef.current = 0
      itemRefsRef.current = []
      setActiveIndex(-1)
    }
  }, [isOpen, setActiveIndex])

  useEffect(() => {
    return () => cancelAnimationFrame(focusRetryRef.current)
  }, [])

  // Focus the <ul> when the menu opens — it's always in the DOM before items
  const focusOnOpenElement = useCallback(() => {
    return menuRef.current ?? null
  }, [])

  const focusFirstItem = useCallback(() => {
    const index = itemRefsRef.current.findIndex(
      (ref) =>
        ref?.current &&
        ref.current.getAttribute('aria-disabled') !== 'true'
    )
    if (index === -1) {
      return // stop here
    }

    // The item can still be hidden when the popover reports that its
    // focus is done (for example with reduced motion). Only mark the item
    // as active once it really has focus, so the next arrow key does not
    // skip it.
    // Stop retrying once the user has moved focus somewhere else or the
    // menu has closed.
    const item = itemRefsRef.current[index].current
    const focusedBefore = document.activeElement
    const focusItem = (retries: number) => {
      focusMenuItem(item)

      if (document.activeElement === item) {
        setActiveIndex(index)
      } else if (retries > 0) {
        focusRetryRef.current = requestAnimationFrame(() => {
          if (document.activeElement === focusedBefore) {
            focusItem(retries - 1)
          }
        })
      }
    }

    cancelAnimationFrame(focusRetryRef.current)
    focusItem(20)
  }, [setActiveIndex])

  const handleFocusComplete = useCallback(() => {
    const shouldFocusItem = level > 0 || focusItemOnOpenRef.current
    focusItemOnOpenRef.current = false

    if (shouldFocusItem && document.activeElement === menuRef.current) {
      focusFirstItem()
    }
  }, [level, focusFirstItem])

  const handleOpenChange = useCallback(
    (next: boolean) => {
      focusItemOnOpenRef.current = false
      setOpenState(next)
    },
    [setOpenState]
  )

  // Handle ArrowDown/ArrowUp/ArrowRight on trigger to open menu or move focus into it.
  // ArrowRight is used by nested menus (sub-menu trigger items).
  const handleTriggerKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'ArrowRight'
      ) {
        event.preventDefault()
        if (isOpen) {
          focusFirstItem()
        } else {
          focusItemOnOpenRef.current = true
          setOpenState(true)
        }
      }
    },
    [isOpen, setOpenState, focusFirstItem]
  )

  // Build the trigger for Popover from Menu.Button or Menu.Action child
  const resolvedTrigger = triggerChild
    ? (renderProps: PopoverTriggerRenderProps) => {
        // Spread only copies enumerable props (ref, aria-*, onKeyDown).
        // Non-enumerable active/open/close/toggle are excluded from spread.
        const domProps = { ...renderProps }
        const {
          active,
          open: openFn,
          close: closeFn,
          toggle: toggleFn,
        } = renderProps

        return (
          <MenuTriggerContext
            value={{
              active,
              triggerProps: domProps,
              open: openFn,
              close: closeFn,
              toggle: toggleFn,
            }}
          >
            {triggerChild}
          </MenuTriggerContext>
        )
      }
    : undefined

  return (
    <Popover
      id={id}
      className={clsx('dnb-menu', className)}
      trigger={resolvedTrigger}
      triggerProps={{
        'aria-haspopup': 'menu',
        onKeyDown: handleTriggerKeyDown,
      }}
      placement={placement}
      open={isOpen}
      onOpenChange={handleOpenChange}
      skipPortal={level > 0 ? true : skipPortal}
      autoAlignMode={autoAlignMode}
      arrowPosition={arrowPosition}
      hideArrow={!arrowPosition}
      alignOnTarget={alignOnTarget}
      arrowPositionSelector={arrowPositionSelector}
      noAnimation={noAnimation}
      hideCloseButton
      noInnerSpace
      focusOnOpenElement={focusOnOpenElement}
      onFocusComplete={handleFocusComplete}
      contentClassName="dnb-menu__popover-content"
    >
      {({ close }) => {
        popoverCloseRef.current = close
        return (
          <MenuContext value={contextValue}>{contentChildren}</MenuContext>
        )
      }}
    </Popover>
  )
}

withComponentMarkers(MenuRoot, { _supportsSpacingProps: true })
