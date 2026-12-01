import { useCallback, useEffect, useRef, useState } from 'react'
import type {
  FocusEvent as ReactFocusEvent,
  KeyboardEvent,
  ReactNode,
  SyntheticEvent,
} from 'react'
import { clsx } from 'clsx'
import type { ButtonClickEvent, ButtonProps } from '../button/Button'
import Button from '../button/Button'
import HeightAnimation from '../height-animation/HeightAnimation'
import { applyPageFocus } from '../../shared/helpers'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import useCombinedRef from '../../shared/helpers/useCombinedRef'

export type SkipContentProps = {
  /**
   * Define an existing HTML element selector to focus when the inner button got pressed.
   */
  selector: string

  /**
   * Define a clear message describing the choices the user has.
   */
  text?: ReactNode

  /**
   * Defines the delay after the enter key has been pressed.
   */
  focusDelay?: number
}

export type SkipContentAllProps = SkipContentProps & ButtonProps

type FocusEvent<T = Element> = {
  target: EventTarget & T
} & SyntheticEvent<T>

const SkipContent = (localProps: SkipContentAllProps) => {
  const {
    selector,
    text,
    children,
    className,
    focusDelay = 400,
    onClick,
    onBlur,
    ref: buttonRef,
    ...props
  } = localProps

  useEffect(
    () => () => {
      clearTimeout(timeout.current)
      clearTimeout(blurTimeout.current)
      cancelAnimationFrame(focusFrame.current)
    },
    []
  )

  const [visible, setVisible] = useState(false)
  const [keepReturnActive, setKeepReturnActive] = useState(false)
  const ref = useRef<HTMLElement>(undefined)
  const helperRef = useRef<HTMLButtonElement>(null)
  const timeout = useRef<NodeJS.Timeout>(undefined)
  const blurTimeout = useRef<NodeJS.Timeout>(undefined)
  const focusFrame = useRef<number>(undefined)

  const classes = clsx(
    'dnb-skip-content',
    visible && 'dnb-skip-content--visible',
    keepReturnActive && 'dnb-skip-content__return--active',
    className
  )
  const returnSelector = selector.replace(/^(\.|#)/, '')
  const returnId = `${returnSelector}--alias`

  // An id may contain characters that are invalid in a CSS identifier, so a
  // plain id selector is resolved by id rather than parsed as a selector
  const targetId = /^#[^\s>+~,]+$/.test(selector) ? returnSelector : null

  const getTargetElement = useCallback(
    () =>
      targetId
        ? document.getElementById(targetId)
        : document.querySelector<HTMLElement>(selector),
    [selector, targetId]
  )

  const handleBlur = useCallback(
    (event: ReactFocusEvent<HTMLButtonElement | HTMLAnchorElement>) => {
      onBlur?.(event)
      blurTimeout.current = setTimeout(() => setVisible(false), 0)
    },
    [onBlur]
  )

  const handleButtonRef = useCallback((element: HTMLElement | null) => {
    element?.focus()
  }, [])
  const combinedButtonRef = useCombinedRef(buttonRef, handleButtonRef)

  const handleClick = useCallback(
    (args: ButtonClickEvent) => {
      // ButtonOnClick is a union of signatures, and only Button knows which one it calls
      const givenOnClick = onClick as (event: ButtonClickEvent) => void
      givenOnClick?.(args)

      // Scroll to the element at first
      const element = getTargetElement()
      element?.scrollIntoView?.({ behavior: 'smooth' })

      if (element && !isInteractive(element)) {
        element.classList.add('dnb-skip-content__focus')
      }

      const focusTarget = () => {
        applyPageFocus(getTargetElement() ?? selector)

        // Tell the linked return component, it should stay active (if it gets focused as well)
        document
          .getElementById(`${returnSelector}--alias--alias`)
          ?.classList.add('dnb-skip-content__return--active')
      }

      if (focusDelay === 0) {
        focusTarget()
      } else {
        setVisible(false)
        // Delay the focus, so the UX is smoother
        timeout.current = setTimeout(focusTarget, focusDelay)
      }
    },
    [onClick, focusDelay, getTargetElement, returnSelector, selector]
  )

  const setFocus = useCallback(() => {
    setVisible(true)

    // Ensure the __return button stays active
    if (ref.current?.getAttribute('class').includes('__return--active')) {
      setKeepReturnActive(true)
    }
  }, [])

  const handleFocus = useCallback(
    (e: FocusEvent) => {
      if (e.target.tagName === 'SPAN') {
        setFocus()
      }
    },
    [setFocus]
  )

  // Move focus from the helper button to the shown button. The shown button
  // can stay hidden for some frames, for example with reduced motion, where
  // it gets a short visibility transition. A hidden button does not take
  // focus, so try again in the next frame.
  const focusButton = useCallback(() => {
    let frames = 0
    const tryFocus = () => {
      if (document.activeElement !== helperRef.current) {
        return // Focus has moved on, so do not take it back
      }

      ref.current?.querySelector<HTMLElement>('.dnb-button')?.focus()

      if (
        document.activeElement === helperRef.current &&
        ++frames < maxFocusFrames
      ) {
        focusFrame.current = requestAnimationFrame(tryFocus)
      }
    }

    cancelAnimationFrame(focusFrame.current)
    focusFrame.current = requestAnimationFrame(tryFocus)
  }, [])

  const handleKeyUp = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        setFocus()
        focusButton()
      }
    },
    [setFocus, focusButton]
  )

  return (
    <span
      className={classes}
      ref={ref}
      onFocus={handleFocus}
      id={returnId}
    >
      <>
        <button
          ref={helperRef}
          className="dnb-sr-only"
          type="button"
          tabIndex={visible ? -1 : undefined}
          aria-hidden={visible || undefined}
          onKeyUp={handleKeyUp}
        >
          {text || children}
        </button>
        <HeightAnimation open={visible} aria-live="polite">
          <Button
            ref={combinedButtonRef}
            wrap
            variant="secondary"
            onClick={handleClick}
            onBlur={handleBlur}
            {...(props as Record<string, unknown>)}
          >
            {text || children}
          </Button>
        </HeightAnimation>
      </>
    </span>
  )
}

// About one second at 60 frames per second
const maxFocusFrames = 60

function isInteractive(element: HTMLElement) {
  return (
    element.matches('a, button, input, textarea, select, label, menu') ||
    [
      'a',
      'button',
      'input',
      'textarea',
      'select',
      'label',
      'menu',
    ].includes(element.getAttribute('role') || '')
  )
}

export type SkipContentReturnProps = SkipContentAllProps

const SkipContentReturn = (localProps: SkipContentReturnProps) => {
  const { selector, className, ...props } = localProps

  const classes = clsx('dnb-skip-content__return', className)

  return (
    <SkipContent
      selector={`${selector}--alias`}
      className={classes}
      {...props}
    />
  )
}

SkipContent.Return = SkipContentReturn

withComponentMarkers(SkipContent, {
  _supportsSpacingProps: true,
})

export default SkipContent
