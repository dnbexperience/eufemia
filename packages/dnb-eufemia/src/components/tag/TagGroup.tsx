import { useContext } from 'react'
import type { HTMLAttributes, HTMLProps, ReactNode } from 'react'
import { clsx } from 'clsx'

// Components
import { useSpacing } from '../space/SpacingUtils'

// Shared
import {
  validateDOMAttributes,
  extendPropsWithContext,
} from '../../shared/component-helper'
import Context from '../../shared/Context'
import type { SpacingProps } from '../../shared/types'
import { TagGroupContext } from './TagContext'
import type { SkeletonShow } from '../skeleton/Skeleton'
import withComponentMarkers from '../../shared/helpers/withComponentMarkers'

export type TagGroupProps = {
  /**
   * The label description of the group of tags.
   */
  label: ReactNode

  /**
   * Custom `className` for the component root.
   */
  className?: string

  /**
   * The Tag elements to group, e.g. `<Tag {...properties} />`.
   */
  children?: ReactNode

  /**
   * If set to `true`, an overlaying skeleton with animation will be shown.
   */
  skeleton?: SkeletonShow
}

const tagGroupDefaultProps: Partial<TagGroupProps> = {}

const TagGroup = (
  localProps: TagGroupProps &
    SpacingProps &
    Omit<HTMLProps<HTMLElement>, 'label'>
) => {
  // Every component should have a context
  const context = useContext(Context)
  // Extract additional props from global context
  const {
    label,
    className,
    children: childrenProp,
    ...props
  } = extendPropsWithContext(
    localProps,
    tagGroupDefaultProps,
    {
      skeleton: context?.skeleton,
    },
    context?.TagGroup
  )

  let children = childrenProp

  if (Array.isArray(childrenProp)) {
    children = [...childrenProp].map((child) => {
      return child
    })
  }

  const spacingProps = useSpacing(props, {
    className: clsx('dnb-tag__group', className),
  })
  const { skeleton, ...attributes } = validateDOMAttributes({}, {
    ...props,
    ...spacingProps,
  } as Record<string, unknown>)

  return (
    // Share only what the Tags need. Other props, such as id and aria-label, belong to the group
    <TagGroupContext value={{ skeleton }}>
      <span {...(attributes as HTMLAttributes<HTMLSpanElement>)}>
        <span className="dnb-sr-only">{label}</span>
        {children}
      </span>
    </TagGroupContext>
  )
}

withComponentMarkers(TagGroup, {
  _supportsSpacingProps: true,
})

export default TagGroup
