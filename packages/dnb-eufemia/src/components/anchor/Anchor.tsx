/**
 * HTML Element
 *
 */

import withComponentMarkers from '../../shared/helpers/withComponentMarkers'
import { createElement, useCallback, useContext, useRef } from 'react'
import type {
  AnchorHTMLAttributes,
  ComponentType,
  HTMLProps,
  ReactNode,
  Ref,
  RefObject,
} from 'react'
import { clsx } from 'clsx'
import type { ElementAllProps } from '../../elements/Element'
import E from '../../elements/Element'
import Context from '../../shared/Context'
import { extendPropsWithContext } from '../../shared/component-helper'
import useId from '../../shared/helpers/useId'
import { getOffsetTop } from '../../shared/helpers'
import decodeHashId from '../../shared/helpers/decodeHashId'
import { isDangerousHref } from '../../shared/helpers/isDangerousHref'
import { opensNewTab } from '../../shared/helpers/opensNewTab'
import IconPrimary from '../icon-primary/IconPrimary'
import Tooltip from '../tooltip/Tooltip'
import LaunchIcon from '../../icons/launch'
import type { IconIcon } from '../icon/Icon'
import type { SkeletonShow } from '../skeleton/Skeleton'
import type { DynamicElement, SpacingProps } from '../../shared/types'

// Local type for react-router-dom link with only the necessary props. Done this way to prevent react-router-dom dependency.
type ReactRouterLink = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  'href'
> & {
  /**
   * Use this property only if you are using a router Link component as the `element` that uses the `to` property to declare the navigation url. Values using a script-executing protocol (`javascript:` or `vbscript:`) are removed for security reasons.
   */
  to: string | { pathname?: string; search?: string; has?: string }
}

export type AnchorProps = {
  /**
   * Define what HTML or React element should be used (e.g. `element={Link}`). Defaults to semantic `a` element.
   */
  element?:
    | DynamicElement<HTMLAnchorElement | AnchorAllProps>
    | ComponentType<
        ReactRouterLink & {
          /**
           * Ref forwarded to the rendered anchor element.
           */
          ref?: Ref<HTMLAnchorElement>
        }
      >
  /**
   * Relative or absolute url. Values using a script-executing protocol (`javascript:` or `vbscript:`) are removed for security reasons.
   */
  href?: string
  /**
   * Use this property only if you are using a router Link component as the `element` that uses the `to` property to declare the navigation url. Values using a script-executing protocol (`javascript:` or `vbscript:`) are removed for security reasons.
   */
  to?: string
  /**
   * The title shown as a tooltip when target is set to `_blank`.
   */
  targetBlankTitle?: string
  /**
   * Defines the opening method. Use `_blank` to open a new browser window/tab.
   */
  target?: string
  /**
   * Provide a string or a React Element to be shown as the tooltip content.
   */
  tooltip?: ReactNode
  /**
   * [Primary Icons](/collections/icons) can be set as a string (e.g. `icon="chevron_right"`), other icons should be set as React elements.
   */
  icon?: IconIcon
  /**
   * `left` (default) or `right`. Places icon to the left or to the right of the text.
   */
  iconPosition?: 'left' | 'right'
  /**
   * If set to `true`, an overlaying skeleton with animation will be shown.
   */
  skeleton?: SkeletonShow
  /**
   * @internal
   */
  omitClass?: boolean
  /**
   * Ref forwarded to the rendered anchor element.
   */
  ref?: Ref<HTMLAnchorElement>

  /**
   * Removes animations if set to `true`. Defaults to `false`.
   */
  noAnimation?: boolean
  /**
   * Removes styling if set to `true`. Defaults to `false`.
   */
  noStyle?: boolean
  /**
   * Removes hover effects if set to `true`. Defaults to `false`.
   */
  noHover?: boolean
  /**
   * Removes underline if set to `true`. Defaults to `false`.
   */
  noUnderline?: boolean
  /**
   * Removes icons if set to `true`. Defaults to `false`.
   */
  noIcon?: boolean
  /**
   * Removes launch icon if set to `true`. Defaults to `false`.
   */
  noLaunchIcon?: boolean
  /**
   * Set to `true` to inherit the font family from the parent element instead of using the action font. Defaults to `false`.
   */
  inheritFont?: boolean
  /**
   * Disables the Anchor (no navigation, no hover). A custom `element`, such as a router `Link`, keeps its `href` or `to`, so the browser menu can still open it in a new tab. Keep a short reason nearby (e.g. using the `tooltip` property).
   */
  disabled?: boolean
}

export type AnchorAllProps = AnchorProps &
  Omit<HTMLProps<HTMLAnchorElement>, 'ref'> &
  SpacingProps

const anchorDefaultProps: AnchorProps = {
  noAnimation: false,
  noStyle: false,
  noHover: false,
  noUnderline: false,
  noIcon: false,
  noLaunchIcon: false,
  inheritFont: false,
}

export function AnchorComponent(localProps: AnchorAllProps) {
  const context = useContext(Context)
  const allProps = extendPropsWithContext(
    localProps,
    anchorDefaultProps,
    { skeleton: context?.skeleton },
    context?.getTranslation(localProps as AnchorAllProps).Anchor,
    context?.Anchor
  )

  const fallbackRef = useRef<HTMLAnchorElement>(null)

  if (!allProps.ref) {
    allProps.ref = fallbackRef
  }

  const tooltipRef = useRef<HTMLAnchorElement | null>(null)

  const {
    id,
    element,
    className,
    children,
    tooltip,
    icon,
    iconPosition = 'left',
    omitClass,
    ref: refProp,
    targetBlankTitle,
    noAnimation,
    noHover,
    noStyle,
    noUnderline,
    noIcon,
    noLaunchIcon,
    inheritFont,
    disabled,
    ...rest
  } = allProps

  const attributes = rest as ElementAllProps & {
    /**
     * Use this property only if you are using a router Link component as the `element` that uses the `to` property to declare the navigation url. Values using a script-executing protocol (`javascript:` or `vbscript:`) are removed for security reasons.
     */
    to: string | undefined
  }
  const internalId = useId(id)
  const as = element || 'a'
  const isDisabled = disabled
  const hasNoHover = noHover || isDisabled
  const hasNoAnimation = noAnimation || isDisabled
  const hasNoUnderline = noUnderline || isDisabled

  // Security: drop javascript:/vbscript: URLs, which can execute script on
  // click and have no legitimate navigation use. This protects consumers that
  // pass untrusted input to the href/to props.
  if (isDangerousHref(attributes.href)) {
    delete attributes.href
  }
  if (isDangerousHref(attributes.to)) {
    delete attributes.to
  }

  const href = attributes.href || (attributes.to as string)
  const _opensNewTab = opensNewTab(allProps.target, href)
  const showLaunchIcon =
    _opensNewTab &&
    !isDisabled &&
    !noIcon &&
    !noLaunchIcon &&
    !className?.includes('dnb-anchor--no-icon') &&
    !className?.includes('dnb-anchor--no-launch-icon') &&
    !omitClass
  const showTooltip = (tooltip || _opensNewTab) && !allProps.title

  // Security: Add rel="noopener noreferrer" to prevent reverse tabnabbing when opening in new tab
  if (_opensNewTab && !attributes.rel) {
    attributes.rel = 'noopener noreferrer'
  }

  const iconNode = icon && getIcon(icon)

  const suffix =
    (iconPosition === 'right' && iconNode) ||
    (showLaunchIcon && (
      <IconPrimary className="dnb-anchor__launch-icon" icon={LaunchIcon} />
    ))

  const prefix = iconPosition === 'left' && iconNode

  const anchorRef = useCallback(
    (elem: HTMLAnchorElement | null) => {
      tooltipRef.current = elem

      if (typeof refProp === 'function') {
        refProp(elem)
      } else if (refProp) {
        ;(refProp as RefObject<HTMLAnchorElement | null>).current = elem
      }
    },
    [refProp]
  )

  if (isDisabled) {
    attributes.disabled = true
  }

  // A custom element, such as a router Link, renders a link too
  const isCustomElement = typeof as !== 'string'

  if (
    (isDisabled || attributes.skeleton) &&
    (as === 'a' || isCustomElement)
  ) {
    attributes.tabIndex = -1
    attributes['aria-disabled'] = true

    // A custom element may need href or to to render, so it keeps them
    if (as === 'a') {
      // Without href, an "a" has no role, which does not allow aria-disabled or a name
      if (!attributes.role) {
        attributes.role = 'link'
      }

      if (attributes.href) {
        delete attributes.href
      }
      if (attributes.to) {
        delete attributes.to
      }
    }

    attributes.onClick = (event) => {
      event.preventDefault()
      event.stopPropagation()
    }

    // A custom element keeps its href, so a middle-click would open it in a new tab
    attributes.onAuxClick = (event) => {
      event.preventDefault()
    }
  }

  return (
    <>
      <E
        as={as}
        id={id}
        internalClass={as !== 'button'}
        className={clsx(
          omitClass !== true &&
            clsx(
              'dnb-anchor',
              prefix && 'dnb-anchor--icon-left',
              suffix && 'dnb-anchor--icon-right',
              typeof children !== 'string' && 'dnb-anchor--was-node',
              hasNoAnimation && 'dnb-anchor--no-animation',
              hasNoHover && 'dnb-anchor--no-hover',
              noStyle && 'dnb-anchor--no-style',
              hasNoUnderline && 'dnb-anchor--no-underline',
              inheritFont && 'dnb-anchor--inherit-font',
              isDisabled && 'dnb-anchor--disabled',
              noIcon &&
                !className?.includes('dnb-anchor--no-icon') &&
                'dnb-anchor--no-icon',
              noLaunchIcon &&
                !className?.includes('dnb-anchor--no-launch-icon') &&
                'dnb-anchor--no-launch-icon',
              context?.theme?.surface === 'dark' &&
                'dnb-anchor--surface-dark'
            ),
          className
        )}
        {...attributes}
        ref={anchorRef}
      >
        {prefix}
        {children}
        {suffix}
      </E>

      {showTooltip && (
        <Tooltip
          showDelay={100}
          id={internalId + '-tooltip'}
          targetElement={tooltipRef}
          tooltip={tooltip}
          {...(_opensNewTab && { hideDelay: 100 })}
        >
          {allProps.title || targetBlankTitle}
        </Tooltip>
      )}
    </>
  )
}

function Anchor(props: AnchorAllProps) {
  return <AnchorComponent {...props} />
}

withComponentMarkers(Anchor, {
  _supportsSpacingProps: true,
})

export default Anchor

export function scrollToHash(hash: string) {
  if (typeof document === 'undefined' || !hash || !hash.includes('#')) {
    return undefined // stop here
  }

  // Only continue, when we are sure we are on the same page,
  // because, the same ID may exists occasionally on the current page.
  const id = hash.split(/#/g).reverse()[0]
  const anchorElem =
    document.getElementById(id) ||
    document.getElementById(decodeHashId(id))

  if (anchorElem instanceof HTMLElement) {
    try {
      const scrollPadding = parseFloat(
        window.getComputedStyle(document.documentElement).scrollPaddingTop
      )
      const top = getOffsetTop(anchorElem) - scrollPadding || 0

      window.scroll({ top })

      return { element: anchorElem }
    } catch (error) {
      console.error('Anchor: Failed to scroll to element:', error)
    }
  }
  return undefined
}

function getIcon(icon) {
  return pickIcon(icon) || <IconPrimary icon={icon} />
}

export function pickIcon(icon, className?: string) {
  if (icon?.props?.icon || icon?.props?.className?.includes('dnb-icon')) {
    return createElement(icon.type, {
      ...icon.props,
      key: 'button-icon-clone',
      className: clsx(icon.props?.className, className),
    })
  }

  return null
}

export { opensNewTab }

// Re-exported from the shared helper so importing it does not pull the whole
// Anchor module (and its dependency chain) into lightweight consumers.
export { isDangerousHref }
