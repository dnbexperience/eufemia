/**
 * Types for GlobalStatus
 *
 */

import type { HTMLProps, ReactNode } from 'react'
import type { GlobalStatusResult } from './GlobalStatusProvider'
import type { FormStatusText } from '../FormStatus'
import type { IconIcon, IconSize } from '../Icon'
import type { SkeletonShow } from '../Skeleton'
import type { SpacingProps } from '../../shared/types'

export type GlobalStatusTitle = ReactNode | boolean

export type GlobalStatusText = string | ReactNode

export type GlobalStatusItem =
  | string
  | {
      text?: ReactNode
      id?: string | number
      itemId?: string
      statusAnchorLabel?: ReactNode
      statusAnchorText?: string
      statusAnchorUrl?: string | boolean
      [key: string]: unknown
    }

export type GlobalStatusState =
  | 'error'
  | 'information'
  | 'warning'
  | 'success'

export type GlobalStatusShow = 'auto' | boolean

export type GlobalStatusDelay = string | number

export type GlobalStatusConfigObject = {
  /**
   * The main ID. Defaults to `main`.
   */
  id?: string
  message?: FormStatusText
}

export type GlobalStatusChildren = string | ReactNode

export type GlobalStatusProps = {
  /**
   * The main ID. Defaults to `main`.
   */
  id?: string
  /**
   * The stack ID of the status defined by the properties of this component, so you can remove it with the same ID later on. Defaults to a generated ID.
   */
  statusId?: string
  /**
   * The title appears as a part of the status content. Besides plain text, you can send in inline content, such as bold text and links. Defaults to a title that matches the `state`, such as `En feil har skjedd` for `error` and `Informasjon` for `information`.
   */
  title?: GlobalStatusTitle
  /**
   * The title used when `title` is not set. Replaces the default title that matches the `state`.
   */
  defaultTitle?: string
  /**
   * The text appears as the status content. Besides plain text, you can send in a React component as well. Defaults to `null`.
   */
  text?: GlobalStatusText
  /**
   * The items (list items) appear as a part of the status content. You can both use a JSON array, or a vanilla array with a string or an object content. See **Item Object** example below.
   */
  items?: GlobalStatusItem[]
  /**
   * The icon shown before the status title. Defaults to `exclamation`.
   */
  icon?: IconIcon
  /**
   * The size of the title icon. Defaults to `medium`.
   */
  iconSize?: IconSize
  /**
   * Defines the visual appearance of the status. There are four main statuses `error`, `warning`, `information` and `success`. The default status is `error`.
   */
  state?: GlobalStatusState
  /**
   * Set to `true` or `false` to manually make the global status visible. Defaults to `auto`.
   */
  show?: GlobalStatusShow
  /**
   * Set to `true` to automatically scroll the page to the appeared global status. Defaults to `true`.
   */
  autoScroll?: boolean
  /**
   * Set to `true` to automatically close the global status if there are no more left items in the provider stack. Defaults to `true`.
   */
  autoClose?: boolean
  /**
   * Set to `true` to disable the show/hide/slide/fade/grow/shrink animation. Defaults to `false`.
   */
  noAnimation?: boolean
  /**
   * Defines the delay on how long the automated visibility should wait before it appears to the user. Defaults to `0`.
   */
  delay?: GlobalStatusDelay
  /**
   * Text of the close button. Defaults to `Lukk`.
   */
  closeText?: ReactNode
  /**
   * Set to `true` if the close button should be hidden for the user. Defaults to `false`.
   */
  hideCloseButton?: boolean
  /**
   * Set to `true` to omit setting the focus during visibility. Defaults to `false`. Additionally, there is `omitSetFocusOnUpdate` which is set to `true` by default.
   */
  omitSetFocus?: boolean
  /**
   * Set to `true` to omit setting the focus during update. Defaults to `true`.
   */
  omitSetFocusOnUpdate?: boolean
  /**
   * Defines the anchor text showing up after every item that has a go-to link (`statusAnchorUrl`). Defaults to `Gå til %s`. The `%s` represents the optional and internal handled label addition.
   */
  statusAnchorText?: ReactNode
  /**
   * If set to `true`, an overlaying skeleton with animation will be shown. Your own content inside the GlobalStatus is shown as a skeleton too.
   */
  skeleton?: SkeletonShow
  className?: string
  /**
   * The text appears as the status content. Besides plain text, you can send in a React component as well. Defaults to `null`.
   */
  children?: GlobalStatusChildren
  /**
   * Gets triggered once the GlobalStatus is getting new content by the user. Returns `{ id, statusId, ...properties }`.
   */
  onAdjust?: (globalStatus: GlobalStatusResult) => void
  /**
   * Gets triggered the first time the GlobalStatus appears on the screen. In other words, it has to have been hidden before. Returns `{ id, statusId, ...properties }`.
   */
  onOpen?: (globalStatus: GlobalStatusResult) => void
  /**
   * Gets triggered for the first time and for every new content update the GlobalStatus gets. Returns `{ id, statusId, ...properties }`.
   */
  onShow?: (globalStatus: GlobalStatusResult) => void
  /**
   * Gets triggered once the GlobalStatus disappears from the screen. Works only if `noAnimation` is not `true`. Returns `{ id, statusId, ...properties }`.
   */
  onClose?: (globalStatus: GlobalStatusResult) => void
  /**
   * Gets triggered once the GlobalStatus is getting closed/hidden by the user. Returns `{ id, statusId, ...properties }`.
   */
  onHide?: (globalStatus: GlobalStatusResult) => void
} & Omit<
  HTMLProps<HTMLElement>,
  'ref' | 'children' | 'onClose' | 'onAdjust' | 'onShow' | 'title'
> &
  SpacingProps

export type GlobalStatusStatusId = string

export type GlobalStatusAddProps = {
  /**
   * The main ID. Defaults to `main`.
   */
  id: string
  statusId: GlobalStatusStatusId
  /**
   * The title appears as a part of the status content. Defaults to a title that matches the `state`, such as `En feil har skjedd` for `error` and `Informasjon` for `information`.
   */
  title?: string
  /**
   * The text appears as the status content. Besides plain text, you can send in a React component as well. Defaults to `null`.
   */
  text: string
  item?: GlobalStatusItem
  /**
   * The items (list items) appear as a part of the status content. You can both use a JSON array, or a vanilla array with a string or an object content. See **Item Object** example below.
   */
  items?: GlobalStatusItem[]
  onClose?: ({ statusId }: { statusId: GlobalStatusStatusId }) => void
}

export type GlobalStatusUpdateProps = {
  /**
   * The main ID. Defaults to `main`.
   */
  id: string
  /**
   * The text appears as the status content. Besides plain text, you can send in a React component as well. Defaults to `null`.
   */
  text: string
}

export type GlobalStatusRemoveProps = {
  /**
   * The main ID. Defaults to `main`.
   */
  id: string
  statusId: GlobalStatusStatusId
  bufferDelay?: number
}

export type GlobalStatusInterceptorProps = {
  /**
   * The main ID. Defaults to `main`.
   */
  id: string
  /**
   * The title appears as a part of the status content. Defaults to a title that matches the `state`, such as `En feil har skjedd` for `error` and `Informasjon` for `information`.
   */
  title?: string
  /**
   * The text appears as the status content. Besides plain text, you can send in a React component as well. Defaults to `null`.
   */
  text?: string
  statusId?: GlobalStatusStatusId
  /**
   * Set to `true` or `false` to manually make the global status visible. Defaults to `auto`.
   */
  show?: boolean
  item?: GlobalStatusItem
}

export type GlobalStatusInterceptorUpdateEvents = {
  onShow?: (globalStatus: GlobalStatusResult) => void
  onHide?: (globalStatus: GlobalStatusResult) => void
  onClose?: (globalStatus: GlobalStatusResult) => void
  /**
   * Set to `true` or `false` to manually make the global status visible. Defaults to `true`.
   */
  show?: boolean
  /**
   * The text appears as the status content. Besides plain text, you can send in a React component as well. Defaults to `null`.
   */
  text?: string
}
