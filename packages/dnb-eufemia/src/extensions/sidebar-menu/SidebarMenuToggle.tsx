import { useContext } from 'react'
import { clsx } from 'clsx'
import Button from '../../components/button/Button'
import type { ButtonProps } from '../../components/button/Button'
import sidebar from '../../icons/sidebar'
import sidebarMedium from '../../icons/sidebar_medium'
import Context from '../../shared/Context'
import useCombinedRef from '../../shared/helpers/useCombinedRef'
import { useSharedState } from '../../shared/helpers/useSharedState'
import useTranslation from '../../shared/useTranslation'
import {
  SidebarMenuInlineToggleContext,
  sidebarMenuResponsiveStateOptions,
  useOptionalSidebarMenuResponsive,
} from './SidebarMenuResponsiveContext'
import type { SidebarMenuResponsiveContextValue } from './SidebarMenuResponsiveContext'

export type SidebarMenuToggleProps = Omit<
  ButtonProps,
  'aria-expanded' | 'aria-haspopup' | 'aria-controls'
> & {
  /**
   * scopeId of the ResponsiveProvider to control. Allows the toggle to render outside the provider, including across separate React roots and independently bundled Eufemia copies in the same window. Without it, the surrounding provider is used. The toggle is disabled until its provider mounts, including during server rendering.
   */
  scopeId?: string
  /**
   * Overrides the `aria-controls` value used at or below `drawerAt`, which tells assistive technology which Drawer the toggle opens. It does not change which Drawer opens. Defaults to the `ResponsiveDrawer` id of the connected provider, so you rarely need it.
   */
  controls?: string
  /**
   * Id of the inline navigation. Defaults to the ResponsiveAside id in the same provider. The embedded toggle controls its own inline content.
   */
  inlineControls?: string
}

export default function SidebarMenuToggle({
  scopeId,
  controls,
  inlineControls,
  icon,
  iconSize,
  size,
  variant = 'secondary',
  className,
  onClick,
  ref,
  ...props
}: SidebarMenuToggleProps) {
  const parentContext = useOptionalSidebarMenuResponsive()
  const { data: targetContext } =
    useSharedState<SidebarMenuResponsiveContextValue>(
      scopeId && scopeId !== parentContext?.scopeId ? scopeId : undefined,
      undefined,
      null,
      sidebarMenuResponsiveStateOptions
    )
  const context =
    !scopeId || scopeId === parentContext?.scopeId
      ? parentContext
      : targetContext
  const inlineContext = useContext(SidebarMenuInlineToggleContext)
  const inline = context === parentContext ? inlineContext : undefined
  const combinedRef = useCombinedRef(
    ref,
    inline ? undefined : context?.triggerRef
  )
  const expanded = context
    ? (inline?.open ??
      (context.isSmallScreen ? context.open : !context.inlineCollapsed))
    : undefined
  const translation = useTranslation().SidebarMenu
  const { Button: buttonDefaults } = useContext(Context)
  const buttonSize = size ?? buttonDefaults?.size
  const iconPosition = props.iconPosition ?? buttonDefaults?.iconPosition
  const hasLabel = (props.text ?? buttonDefaults?.text) || props.children
  const usesSidebarIcon = icon === undefined
  const sidebarIconSize =
    iconSize ??
    buttonDefaults?.iconSize ??
    (buttonSize === 'large' ||
    (buttonSize === 'default' && !hasLabel) ||
    (variant === 'tertiary' && iconPosition === 'top')
      ? 'medium'
      : 'default')
  const sidebarIcon =
    sidebarIconSize === 'medium' ||
    sidebarIconSize === 'large' ||
    sidebarIconSize === 'x-large' ||
    sidebarIconSize === 'xx-large' ||
    parseFloat(String(sidebarIconSize)) >= 24
      ? sidebarMedium
      : sidebar

  if (!context && !scopeId) {
    throw new Error(
      'SidebarMenu.Toggle requires ResponsiveProvider or a scopeId targeting one'
    )
  }

  return (
    <Button
      {...props}
      disabled={props.disabled || !context}
      ref={combinedRef}
      className={clsx(
        'dnb-sidebar-menu-toggle',
        usesSidebarIcon && 'dnb-sidebar-menu-toggle--sidebar-icon',
        className
      )}
      icon={usesSidebarIcon ? sidebarIcon : icon}
      iconSize={usesSidebarIcon ? sidebarIconSize : iconSize}
      size={size}
      variant={variant}
      aria-label={
        props['aria-label'] ??
        (props.text || props.children
          ? undefined
          : expanded
            ? translation.closeMenu
            : translation.openMenu)
      }
      aria-expanded={expanded}
      aria-haspopup={
        !inline && context?.isSmallScreen ? 'dialog' : undefined
      }
      aria-controls={
        inline?.controls ??
        (context?.isSmallScreen
          ? (controls ??
            context.drawerId ??
            'sidebar-menu-responsive-drawer')
          : (inlineControls ?? context?.inlineId))
      }
      onClick={(event) => {
        onClick?.(event)
        if (event.event?.defaultPrevented || !context) {
          return
        }
        if (inline) {
          inline.toggle()
        } else if (context.isSmallScreen) {
          context.triggerRef.current = event.event.currentTarget
          context.toggle()
        } else if (context.inlineCollapsed) {
          context.restoreInline()
        } else {
          context.collapseInline()
        }
      }}
    />
  )
}
