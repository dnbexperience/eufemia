/**
 * Types for FormStatus
 *
 */

import type { HTMLProps, ReactNode, SVGProps } from 'react'
import type { GlobalStatusConfigObject } from '../GlobalStatus'
import type { IconIcon, IconSize } from '../Icon'
import type { SkeletonShow } from '../Skeleton'
import type { SpacingProps, SpaceTypeAll } from '../../shared/types'

export type FormStatusText =
  | string
  | boolean
  | (() => ReactNode)
  | ReactNode

export type FormStatusState =
  | 'error'
  | 'warning'
  | 'information'
  | 'success'
  | 'marketing'

export type FormStatusVariant = 'plain' | 'outlined'

export type FormStatusSize = 'default' | 'large'

export type FormStatusAttributes = string | Record<string, unknown>

export type FormStatusChildren = string | (() => ReactNode) | ReactNode

export type FormStatusBaseProps = {
  /**
   * Text with a status message. The style defaults to an error message. You can use `true` to only get the status color, without a message. A color change alone is not enough, so then show the message yourself, for example in a [FormStatus](/web/components/form-status/) or a [GlobalStatus](/web/components/global-status/).
   */
  status?: FormStatusText
  /**
   * Defines the state of the status. Valid states are `error`, `warning`, `information`, `success` and `marketing`. Defaults to `error`.
   */
  statusState?: FormStatusState
  /**
   * Use an object to define additional FormStatus properties.
   */
  statusProps?: FormStatusProps
  /**
   * Set to `true` to disable the status animation. Defaults to `false`.
   */
  statusNoAnimation?: boolean
  /**
   * The [configuration](/web/components/global-status/properties/#configuration-object) used for the target [GlobalStatus](/web/components/global-status).
   */
  globalStatus?: GlobalStatusConfigObject
}

export type FormStatusProps = {
  /**
   * The `id` of the root element. Defaults to a generated `id`.
   */
  id?: string
  /**
   * The label of the link to this status in the GlobalStatus. Only used when `state` is `error`.
   */
  label?: ReactNode
  /**
   * Set to `false` to hide the status. The change is only animated when `noAnimation` is `false`. Defaults to `true`.
   */
  show?: boolean
  /**
   * The status message. Prefer plain text that explains the status and how to resolve it. React content supports inline links and grouped messages. Custom content or actions beyond the documented patterns need a use case approved by DNB UX.
   */
  text?: FormStatusText
  /**
   * The [configuration](/web/components/global-status/properties/#configuration-object) used for the target [GlobalStatus](/web/components/global-status).
   */
  globalStatus?: GlobalStatusConfigObject
  /**
   * The icon shown before the status message. The default icon is selected by `state`. Keep this default unless DNB UX has approved a use case for replacing or removing it.
   */
  icon?: IconIcon
  /**
   * The size of the icon. Defaults to `medium`. Keep this default unless DNB UX has approved a use case for a different size.
   */
  iconSize?: IconSize
  /**
   * Defines the visual appearance of the status. These are the statuses `error`, `warning`, `information`, `success` and `marketing`. The default status is `error`.
   */
  state?: FormStatusState
  /**
   * As of now, there is the `plain` and the `outlined` variant. Defaults to `plain`.
   */
  variant?: FormStatusVariant
  /**
   * Defines the appearance size. Available sizes are `default` and `large`. The default size is `default`.
   */
  size?: FormStatusSize
  /**
   * An object with additional HTML attributes that are set on the root element.
   */
  attributes?: FormStatusAttributes
  /**
   * The `id` of the element containing the status message. Use it to link the message to a form element with `aria-describedby`.
   */
  textId?: string
  /**
   * Comma-separated element ids or class selectors (starting with `.`). Their combined width, but at least `30rem`, is used as the `max-width` of the status.
   */
  widthSelector?: string
  /**
   * A ref to an element whose width, but at least `30rem`, is used as the `max-width` of the status. Takes precedence over `widthSelector`.
   */
  widthElement?: { current: HTMLElement | null } | null
  /**
   * ~~Use `true` to omit the animation on content visibility. Defaults to `false`.~~ **NB:** Animation is disabled as of now.
   */
  noAnimation?: boolean
  /**
   * If set to `true`, an overlaying skeleton with animation will be shown.
   */
  skeleton?: SkeletonShow
  /**
   * If set to `true`, then the FormStatus will be 100% in available `width`. **NB:** Only use this on independent status messages.
   */
  stretch?: boolean
  /**
   * The `role` attribute for accessibility. Defaults to `status` when `state` is `information`, otherwise `alert`.
   */
  role?: string
  /**
   * Use it to set an inner margin. It supports the same properties as [Space](/web/layout-and-typography/layout/space/properties). Useful for animation.
   */
  shellSpace?: SpaceTypeAll
  className?: string
  /**
   * Alternative to `text`, with the same usage guidance. Supports inline links and the grouped messages rendered by FieldBlock. Custom content or actions beyond the documented patterns need a use case approved by DNB UX.
   */
  children?: FormStatusChildren
} & Omit<
  HTMLProps<HTMLElement>,
  'ref' | 'label' | 'value' | 'onFocus' | 'onBlur' | 'children' | 'size'
> &
  SpacingProps

export type ErrorIconProps = SVGProps<SVGSVGElement> & {
  /**
   * The `title` attribute in the status.
   */
  title?: string
  /**
   * Defines the visual appearance of the status. These are the statuses `error`, `warning`, `information`, `success` and `marketing`. The default status is `error`.
   */
  state?: FormStatusState
}

export type WarnIconProps = SVGProps<SVGSVGElement> & {
  /**
   * The `title` attribute in the status.
   */
  title?: string
  /**
   * Defines the visual appearance of the status. These are the statuses `error`, `warning`, `information`, `success` and `marketing`. The default status is `error`.
   */
  state?: FormStatusState
}

export type InfoIconProps = SVGProps<SVGSVGElement> & {
  /**
   * The `title` attribute in the status.
   */
  title?: string
  /**
   * Defines the visual appearance of the status. These are the statuses `error`, `warning`, `information`, `success` and `marketing`. The default status is `error`.
   */
  state?: FormStatusState
}

export type SuccessIconProps = SVGProps<SVGSVGElement> & {
  /**
   * The `title` attribute in the status.
   */
  title?: string
  /**
   * Defines the visual appearance of the status. These are the statuses `error`, `warning`, `information`, `success` and `marketing`. The default status is `error`.
   */
  state?: FormStatusState
}

export type MarketingIconProps = SVGProps<SVGSVGElement> & {
  /**
   * The `title` attribute in the status.
   */
  title?: string
  /**
   * Defines the visual appearance of the status. These are the statuses `error`, `warning`, `information`, `success` and `marketing`. The default status is `error`.
   */
  state?: FormStatusState
}
