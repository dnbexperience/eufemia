import type { HTMLAttributes, ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { clsx } from 'clsx'
import type { AriaLiveAllProps } from './types'
import { extendPropsWithContext } from '../../shared/component-helper'

const variantConfig: {
  [key: string]: {
    /**
     * Delay in milliseconds before the announcement is made. Defaults to `1000` for the `text` variant and `-1` (announced as content changes, without a delay) for the `content` variant.
     */
    delay: AriaLiveAllProps['delay']
    /**
     * Whether to show the children or not. Defaults to `false` for the `text` variant and `true` for the `content` variant.
     */
    showAnnouncement: AriaLiveAllProps['showAnnouncement']
    /**
     * If `true`, assistive technologies will present the entire region as a whole. If `false`, only additions will be announced. Defaults to `true` for the `text` variant and `false` for the `content` variant.
     */
    atomic?: AriaLiveAllProps['atomic']
  }
} = {
  text: {
    delay: 1000,
    atomic: true,
    showAnnouncement: false,
  },
  content: {
    delay: -1,
    atomic: false,
    showAnnouncement: true,
  },
}

const priorityConfig: {
  [key: string]: {
    /**
     * The politeness level of the announcement. Can be `off`, `polite`, or `assertive`.
     */
    politeness: AriaLiveAllProps['politeness']
  }
} = {
  low: {
    politeness: 'polite',
  },
  high: {
    politeness: 'assertive',
  },
}

type UseAriaLiveReturn = Omit<
  AriaLiveAllProps,
  | 'disabled'
  | 'delay'
  | 'atomic'
  | 'politeness'
  | 'relevant'
  | 'className'
  | 'children'
  | 'showAnnouncement'
  | 'variant'
  | 'priority'
  | 'aria-live'
  | 'aria-atomic'
  | 'aria-relevant'
> & {
  'aria-live': HTMLAttributes<HTMLElement>['aria-live']
  'aria-atomic': HTMLAttributes<HTMLElement>['aria-atomic']
  'aria-relevant': HTMLAttributes<HTMLElement>['aria-relevant']
  className: string
  /**
   * The content that will be announced to the user.
   */
  children: ReactNode
}

export default function useAriaLive(
  props: AriaLiveAllProps
): UseAriaLiveReturn {
  const [announcement, setAnnouncement] = useState<ReactNode>('')
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  const {
    disabled = false,
    delay,
    atomic,
    politeness,
    relevant,
    className,
    children,
    showAnnouncement,
    variant,
    priority,
    ...rest
  } = extendPropsWithContext(
    props,
    variantConfig[props.variant || 'text'],
    priorityConfig[props.priority || 'low']
  )

  const showTextAnnouncement = delay > -1
  const hasAnnouncement =
    children !== null &&
    children !== undefined &&
    children !== false &&
    children !== ''

  useEffect(() => {
    if (showTextAnnouncement) {
      setAnnouncement('')

      // An idle live region stays mounted, but has nothing to announce.
      if (!hasAnnouncement) {
        return undefined
      }

      const isTest = process.env.NODE_ENV === 'test'
      const timer = setTimeout(
        () => {
          if (!disabled) {
            setAnnouncement(children)
          }

          clearTimeout(timeoutRef.current)
          timeoutRef.current = setTimeout(
            () => setAnnouncement(''),
            isTest ? 100 : delay + 1000
          )
        },
        (isTest ? 0 : delay) ?? 1000
      )

      return () => {
        clearTimeout(timer)
        clearTimeout(timeoutRef.current)
      }
    }

    return undefined
  }, [delay, children, disabled, hasAnnouncement, showTextAnnouncement])

  return {
    'aria-live': disabled && !showTextAnnouncement ? 'off' : politeness,
    'aria-atomic': atomic,
    'aria-relevant': relevant,
    className: clsx(
      'dnb-aria-live',
      !showAnnouncement && 'dnb-sr-only',
      className
    ),
    children: showTextAnnouncement ? announcement : children,
    ...rest,
  }
}
