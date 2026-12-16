import type { ModalAllProps } from '../modal/Modal'
import type { IconIcon } from '../Icon'
import type { DialogActionProps } from './parts/DialogAction'
import type {
  ModalFullscreen,
  ModalAlignContent,
  ModalContentMinWidth,
  ModalContentMaxWidth,
} from '../modal/types'
import type { ReactNode } from 'react'

export type DialogProps = ModalAllProps & {
  /**
   * The dialog title. Displays on the very top of the content.
   */
  title?: ReactNode
}

export type DialogContentProps = Omit<DialogActionProps, 'children'> & {
  /**
   * The minimum Dialog content width, defined by a CSS width value like `50vw` (50% of the viewport). Be careful when using fixed `minWidth` so you don't break responsiveness. Defaults to `320px` (the average width is `60vw`). The `confirmation` variant has no default minimum width.
   */
  minWidth?: ModalContentMinWidth

  /**
   * The maximum Dialog content width, defined by a CSS width value like `20rem`. Defaults to `49rem` (`40rem` for the `confirmation` variant).
   */
  maxWidth?: ModalContentMaxWidth

  /**
   * Give the Dialog content a class name (maps to `dnb-dialog`).
   */
  className?: string

  /**
   * If set to `false` then the dialog content will be shown without any spacing. Defaults to `true`.
   */
  spacing?: boolean

  /**
   * By default the dialog content gets added the core style class `dnb-core-style`. Use `false` to disable this behavior.
   */
  preventCoreStyle?: boolean

  /**
   * The content which will appear in the navigation, above the header, and side-by-side the close button.
   */
  navContent?: ReactNode

  /**
   * The content which will appear in the header of the dialog.
   */
  headerContent?: ReactNode

  /**
   * The content which will appear when triggering the dialog.
   */
  modalContent?: ReactNode | ((props: DialogContentProps) => ReactNode)

  /**
   * Define the inner horizontal alignment of the content. Can be set to `left`, `center`, `right` and `centered`. If `centered`, then the content will also be centered vertically. Defaults to `left` for the `information` variant and `centered` for the `confirmation` variant.
   */
  alignContent?: ModalAlignContent

  /**
   * Use `true` for fullscreen or `false` to disable automatic fullscreen. With `auto`, Dialog fills the viewport below the `small` width breakpoint, or below `medium` when the viewport height is at most `30em`. Defaults to `auto` for information dialogs and `false` for confirmation dialogs.
   */
  fullscreen?: ModalFullscreen

  /**
   * If set to `true`, no open/close animation will be shown. Defaults to `false`.
   */
  noAnimation?: boolean

  /**
   * Same as `noAnimation`, but gets triggered only if the viewport width is less than `40em`. Defaults to `false`.
   */
  noAnimationOnMobile?: boolean

  /**
   * The dialog variant. Can either be `information` or `confirmation`. Defaults to `information`.
   */
  variant?: 'information' | 'confirmation'

  /**
   * An icon to display at the top of the component. Should be of size medium, so make sure you import the `_medium` version of the Eufemia icon.
   */
  icon?: IconIcon

  /**
   * For variant confirmation, the dialog is either an informational (`information`) or a warning (`warning`) message. Defaults to `information`.
   */
  confirmType?: 'information' | 'warning'

  /**
   * A description will be positioned below the title, but before the content. Used for Dialog variant `confirmation` to further describe what the actions will do.
   */
  description?: ReactNode

  /**
   * Reserves space for the scrollbar gutter, preventing layout shifts when content overflows. By default, it enables `stable` for the `information` variant with spacing. Set to `false` to disable.
   */
  scrollbarGutter?: 'stable' | false

  /**
   * The content of the dialog. If a function is given, it gets the dialog properties and a `close` method as arguments, e.g. `({ close }) => ...`. Not used when `modalContent` is set.
   */
  children?: ReactNode | ((props: DialogContentProps) => ReactNode)
}

export type DialogAllProps = DialogProps & DialogContentProps
