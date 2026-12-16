import type { CSSProperties, HTMLProps, ReactNode, RefObject } from 'react'
import type { SpacingProps } from '../../shared/types'

export type TooltipPlacement = 'top' | 'right' | 'bottom' | 'left'

export type TooltipArrow =
  | null
  | 'center'
  | 'top'
  | 'right'
  | 'bottom'
  | 'left'
export type TooltipAlign = null | 'center' | 'right' | 'left'

export type TooltipSize = 'default' | 'large'

export type TooltipProps = {
  /**
   * The `id` of the tooltip content element. It is also the base for the `id` of the hidden description that the target references with `aria-describedby`. Defaults to a generated `id`.
   */
  id?: string
  /**
   * Defines the spacing size of the tooltip. Can be `large` or `default`. Defaults to `default`.
   */
  size?: TooltipSize
  /**
   * Controls visibility. When provided as a boolean, Tooltip is controlled and ignores DOM events (hover/focus/touch). `true` keeps it visible; `false` keeps it hidden. When not provided (undefined), the Tooltip uses default hover/focus behavior.
   */
  open?: boolean
  /**
   * Defines the offset position to the target element the arrow appears. Can be `top`, `right`, `left` and `bottom`. Defaults to `top`.
   */
  placement?: TooltipPlacement
  /**
   * Defines the direction where the arrow appears. Can be `center`, `top`, `right`, `bottom` and `left`. Defaults to `center`.
   */
  arrow?: TooltipArrow
  /**
   * Defines the offset alignment to the target element the arrow appears. Can be `left`, `center` and `right`. Defaults to `center`.
   */
  align?: TooltipAlign
  /**
   * If set to `true`, the Tooltip will be fixed in its scroll position by using CSS `position: fixed;`. Defaults to `false`.
   */
  fixedPosition?: boolean
  /**
   * Ref forwarded to the outer `.dnb-tooltip` element.
   */
  contentRef?: RefObject<HTMLSpanElement>
  /**
   * Skip rendering the tooltip in a React Portal. When `true`, the tooltip renders inline in the DOM tree instead of being portaled to document.body. Useful for cases where you need the tooltip to be part of the same DOM hierarchy for styling or event handling. Defaults to `false`.
   */
  skipPortal?: boolean
  /**
   * Set to `true` if no fade-in animation should be used.
   */
  noAnimation?: boolean
  /**
   * Define the delay (in milliseconds) until the tooltip should show up after the initial hover / active state. Defaults to `300`.
   */
  showDelay?: number
  /**
   * Define the delay (in milliseconds) until the tooltip should disappear after initial visibility. Defaults to `500`.
   */
  hideDelay?: number
  /**
   * CSS class name applied to the Tooltip portal root element. Has effect only when not using `skipPortal`.
   */
  portalRootClass?: string
  /**
   * Specify a vanilla HTML selector by a string as the target element.
   */
  targetSelector?: string
  /**
   * Provide an element directly as a `React.ReactNode` or a `React.Ref` that will be wrapped and rendered.
   */
  targetElement?: ReactNode | RefObject<unknown> | HTMLElement
  /**
   * The tooltip content, as an alternative to `children`, which it takes precedence over. When it is a `Tooltip` element, its properties are used.
   */
  tooltip?: ReactNode
  className?: string
  /**
   * Provide a string or a React Element to be shown as the tooltip content.
   */
  children?: ReactNode
  style?: CSSProperties
  /**
   * Set to `true` to omit the `aria-describedby` attribute on the target element. Defaults to `false`.
   */
  omitDescribedBy?: boolean
  /**
   * Keep the tooltip portal mounted in the DOM even when closed. When `true`, the tooltip remains in the DOM when inactive. Defaults to `false`.
   */
  keepInDOM?: boolean
  /**
   * Adjust the pixel gap between the tooltip content and its trigger. Use positive values to place the tooltip further away (e.g., to match custom spacing). Defaults to `16`.
   */
  triggerOffset?: number
  /**
   * Forces the tooltip to re-evaluate the target position when the provided key changes.
   */
  targetRefreshKey?: unknown
}

export type TooltipAllProps = TooltipProps &
  SpacingProps &
  Omit<HTMLProps<HTMLElement>, keyof TooltipProps>
