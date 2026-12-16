import { Children, Fragment, isValidElement } from 'react'
import type { HTMLProps, ReactNode } from 'react'
import { clsx } from 'clsx'
import Space from '../space/Space'
import type { SpacingProps } from '../../shared/types'
import { warn } from '../../shared/component-helper'
import type { SkeletonShow } from '../skeleton/Skeleton'
import StatRootContext from './StatRootContext'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'

type RootOwnProps = {
  /**
   * Visual order of label and content while keeping semantic `dt`/`dd` markup in DOM.
   * Default: `"label-content"`
   */
  visualOrder?: 'label-content' | 'content-label'
  /**
   * Applies skeleton loading state to all Stat sub-components.
   */
  skeleton?: SkeletonShow
}

export type RootProps = Omit<
  HTMLProps<HTMLElement>,
  keyof RootOwnProps | 'ref'
> &
  RootOwnProps &
  SpacingProps

function Root(props: RootProps) {
  const {
    children,
    id = null,
    className = null,
    style = null,
    visualOrder = 'label-content',
    skeleton = null,
    ...rest
  } = props

  if (!hasOnlySupportedChildren(children)) {
    warn('Stat.Root should only contain Stat.Label and Stat.Content.')
  }
  const hasLabel = hasRequiredLabel(children)
  if (!hasLabel) {
    warn('Stat.Root should contain a Stat.Label.')
  }
  if (hasLabel && !hasValidLabelContentOrder(children)) {
    warn(
      'Stat.Root: every Stat.Content should be preceded by a Stat.Label for valid dt/dd pairing.'
    )
  }

  return (
    <StatRootContext value={{ inRoot: true, skeleton }}>
      <Space
        element="dl"
        id={id}
        style={style}
        className={clsx(
          'dnb-stat',
          'dnb-stat__root',
          `dnb-stat__root--${visualOrder}`,
          className
        )}
        {...rest}
      >
        {children}
      </Space>
    </StatRootContext>
  )
}

withComponentMarkers(Root, {
  _supportsSpacingProps: true,
})

export default Root

function hasOnlySupportedChildren(children: ReactNode): boolean {
  return Children.toArray(children).every((child) =>
    isSupportedChild(child)
  )
}

function isSupportedChild(child: ReactNode): boolean {
  if (
    !isValidElement<{
      /**
       * Trend value content, e.g. `+12.4%` or `-2.1%`.
       */
      children?: ReactNode
    }>(child)
  ) {
    // allow null/boolean and whitespace-only text nodes
    if (typeof child === 'string') {
      return child.trim().length === 0
    }
    return true
  }

  if (child.type === Fragment) {
    return hasOnlySupportedChildren(child.props.children)
  }

  const role = (child.type as { _statRole?: string })?._statRole
  return role === 'label' || role === 'content'
}

function hasRequiredLabel(children: ReactNode): boolean {
  return Children.toArray(children).some((child) => hasLabelChild(child))
}

function hasLabelChild(child: ReactNode): boolean {
  if (
    !isValidElement<{
      /**
       * Trend value content, e.g. `+12.4%` or `-2.1%`.
       */
      children?: ReactNode
    }>(child)
  ) {
    return false
  }

  if (child.type === Fragment) {
    return hasRequiredLabel(child.props.children)
  }

  const role = (child.type as { _statRole?: string })?._statRole
  return role === 'label'
}

function flattenRoles(children: ReactNode): Array<'label' | 'content'> {
  const roles: Array<'label' | 'content'> = []

  for (const child of Children.toArray(children)) {
    if (
      !isValidElement<{
        /**
         * Trend value content, e.g. `+12.4%` or `-2.1%`.
         */
        children?: ReactNode
      }>(child)
    ) {
      continue
    }

    if (child.type === Fragment) {
      roles.push(...flattenRoles(child.props.children))
      continue
    }

    const role = (child.type as { _statRole?: string })?._statRole
    if (role === 'label' || role === 'content') {
      roles.push(role)
    }
  }

  return roles
}

function hasValidLabelContentOrder(children: ReactNode): boolean {
  const roles = flattenRoles(children)
  let hasSeenLabel = false

  for (const role of roles) {
    if (role === 'label') {
      hasSeenLabel = true
    } else if (role === 'content') {
      if (!hasSeenLabel) {
        return false
      }
    }
  }

  return true
}
