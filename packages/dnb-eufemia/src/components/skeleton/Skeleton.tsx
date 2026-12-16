/**
 * Web Skeleton Component
 */

import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import type { ComponentProps, HTMLProps, ReactNode } from 'react'
import { clsx } from 'clsx'
import {
  extendExistingPropsWithContext,
  removeUndefinedProps,
  validateDOMAttributes,
} from '../../shared/component-helper'
import { LOCALE } from '../../shared/defaults'
import Space from '../space/Space'
import { useSpacing } from '../space/SpacingUtils'
import Context from '../../shared/Context'
import Provider from '../../shared/Provider'
import type { SpacingProps } from '../../shared/types'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'

export type SkeletonShow = boolean

export type SkeletonFigure = string | (() => ReactNode) | ReactNode

export type SkeletonChildren = string | (() => ReactNode) | ReactNode

export type SkeletonProps = {
  /**
   * Use `true` to enable/show the skeleton for the component used inside. Defaults to `false`.
   */
  show?: boolean
  /**
   * Use `true` to disable the animation.
   */
  noAnimation?: boolean
  /**
   * Define a figure to use, like `article`. The wrapped content will be hidden while the skeleton figure is shown.
   */
  figure?: SkeletonFigure
  /**
   * Is used for screen reader text translation, defined in the translation files. You can set a custom text if needed.
   */
  ariaBusy?: string
  /**
   * Is used for screen reader text translation, defined in the translation files. You can set a custom text if needed.
   */
  ariaReady?: string
  /**
   * Set any HTML element type you have to use. A couple of aria attributes will be set on this element while active. Defaults to `div`.
   */
  element?: ReactNode
  /**
   * Used instead of `show` when `show` is not set. Inherited from the `skeleton` property of the Provider.
   */
  skeleton?: boolean
  className?: string
  /**
   * The content to wrap. Nested Eufemia components show their skeleton while `show` is `true`. When `figure` is set, the content is hidden while the skeleton figure is shown.
   */
  children?: SkeletonChildren
} & Omit<HTMLProps<HTMLElement>, 'ref' | 'children'> &
  SpacingProps

const skeletonDefaultProps: Partial<SkeletonProps> = {
  show: null,
  skeleton: null,
  noAnimation: null,
  figure: null,
  ariaBusy: null,
  ariaReady: null,
  element: null,
  className: null,
  children: null,
}

function Skeleton(props: SkeletonProps) {
  const context = useContext(Context)
  const [ariaLiveUpdate, setAriaLiveUpdate] = useState(null)
  const ariaLiveUpdateTimeoutRef = useRef(null)
  const prevShowRef = useRef(props.show)

  const getProps = useCallback(
    (propsToExtend = props, ctx = context) => {
      return extendExistingPropsWithContext(
        {
          ...skeletonDefaultProps,
          ...removeUndefinedProps({ ...propsToExtend }),
        },
        skeletonDefaultProps,
        {
          skeleton: ctx.Skeleton || ctx.skeleton,
          noAnimation: (ctx as Record<string, unknown>)
            .skeletonNoAnimation,
        },
        ctx.getTranslation(propsToExtend).Skeleton
      )
    },
    [props, context]
  )

  const updateAriaLive = useCallback(() => {
    // this is only to make a better screen reader ux
    clearTimeout(ariaLiveUpdateTimeoutRef.current)
    ariaLiveUpdateTimeoutRef.current = setTimeout(() => {
      const { ariaBusy, ariaReady } = getProps()

      let newString: string | null

      if (props.show) {
        newString = ariaBusy
      } else {
        newString = ariaReady
      }

      if (newString) {
        setAriaLiveUpdate(newString)
        ariaLiveUpdateTimeoutRef.current = setTimeout(() => {
          setAriaLiveUpdate(null)
        }, 1e3)
      }
    }, 1e3) // so that the input gets read out first, and then the results
  }, [props.show, getProps])

  useEffect(() => {
    if (prevShowRef.current !== props.show) {
      updateAriaLive()
    }
    prevShowRef.current = props.show
  }, [props.show, updateAriaLive])

  useEffect(() => {
    return () => {
      clearTimeout(ariaLiveUpdateTimeoutRef.current)
    }
  }, [])

  // consume the skeleton context
  const extendedProps = getProps()

  const {
    show,
    noAnimation,
    figure,
    skeleton,
    ariaBusy,
    ariaReady,
    className,
    children,

    ...attributes
  } = extendedProps

  const showSkeleton =
    typeof show === 'boolean' || typeof show === 'string' ? show : skeleton

  // A div or span has no role, and ARIA does not allow a name without one
  const { element } = attributes
  const isGenericElement =
    !element || element === 'div' || element === 'span'

  const params = useSpacing(extendedProps, {
    className: clsx(
      figure ? 'dnb-skeleton__figure' : 'dnb-skeleton__root',
      showSkeleton && 'dnb-skeleton',
      noAnimation && 'dnb-skeleton--no-animation',
      className
    ),
    role:
      showSkeleton && ariaBusy && isGenericElement ? 'group' : undefined,
    'aria-busy': showSkeleton,
    'aria-label': showSkeleton ? ariaBusy : undefined,
    lang: context.locale || LOCALE,
    ...attributes,
  })

  validateDOMAttributes(props, params)

  return (
    <Space {...params}>
      {figure ? (
        showSkeleton ? (
          typeof figure === 'function' ? (
            figure()
          ) : (
            figure
          )
        ) : (
          children
        )
      ) : (
        <Provider
          skeleton={showSkeleton}
          skeletonNoAnimation={noAnimation}
        >
          {children}
        </Provider>
      )}
      <span className="dnb-sr-only" aria-live="assertive">
        {ariaLiveUpdate}
      </span>
    </Space>
  )
}

export default Skeleton

function Exclude(props: ComponentProps<typeof Provider>) {
  return <Provider {...props} skeleton={false} />
}

Skeleton.Exclude = Exclude

withComponentMarkers(Skeleton, { _supportsSpacingProps: true })
