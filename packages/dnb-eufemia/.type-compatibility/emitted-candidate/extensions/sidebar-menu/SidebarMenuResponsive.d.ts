import type { ComponentPropsWithRef, CSSProperties, ReactNode } from 'react';
import type { ButtonProps } from '../../components/button/Button';
import type { DrawerAllProps } from '../../components/drawer/Drawer';
import type { MediaQuerySizes } from '../../shared/MediaQueryUtils';
import type { WebStorageType } from '../../shared/helpers/webStorage';
import type { SidebarMenuResponsiveContextValue } from './SidebarMenuResponsiveContext';
export { useOptionalSidebarMenuResponsive } from './SidebarMenuResponsiveContext';
export type SidebarMenuResponsiveValue = Pick<SidebarMenuResponsiveContextValue, 'close' | 'collapseInline' | 'inlineCollapsed' | 'isCompact' | 'isSmallScreen' | 'open' | 'restoreInline' | 'setOpen' | 'toggle'>;
type BreakpointLength = `${number}em` | `${number}rem`;
export type SidebarMenuResponsiveProviderProps = {
    children: ReactNode;
    /** Named controller shared with other applications in the same window. */
    controllerId?: string;
    /** Unique scope used by first-paint CSS and Toggles outside this provider. */
    scopeId?: string;
    /** Maximum viewport width at which the Drawer is used. */
    drawerAt?: MediaQuerySizes | BreakpointLength;
    /** @deprecated Use drawerAt instead. */
    breakpoint?: MediaQuerySizes | BreakpointLength;
    /** Maximum viewport width at which the inline menu becomes icon-only. */
    compactAt?: MediaQuerySizes | BreakpointLength;
    /** Additional viewport width added to the compactAt threshold. */
    compactOffset?: BreakpointLength;
    /** CSP nonce forwarded to custom first-paint breakpoint CSS. */
    styleNonce?: string;
    /** Controlled Drawer state. */
    open?: boolean;
    /** Initial uncontrolled Drawer state. */
    defaultOpen?: boolean;
    /** Called whenever the responsive Drawer opens or closes. */
    onOpenChange?: (open: boolean) => void;
    /** Controlled collapsed state of the inline navigation. */
    inlineCollapsed?: boolean;
    /** Initial uncontrolled collapsed state of the inline navigation. */
    defaultInlineCollapsed?: boolean;
    /** Storage key used to persist uncontrolled inline dismissal. */
    inlineCollapsedStorageKey?: string;
    /** Storage used for inline dismissal. Default: session. */
    inlineCollapsedStorage?: WebStorageType;
    /** Called whenever the inline navigation collapses or restores. */
    onInlineCollapsedChange?: (collapsed: boolean) => void;
};
export declare function SidebarMenuResponsiveProvider(props: SidebarMenuResponsiveProviderProps): import("react").JSX.Element;
export declare function useSidebarMenuResponsive(): SidebarMenuResponsiveValue;
export type SidebarMenuResponsiveTriggerProps = Omit<ButtonProps, 'aria-expanded' | 'aria-haspopup'> & {
    /** Overrides the aria-controls Drawer id. Defaults to the ResponsiveDrawer id. */
    controls?: string;
    /** Id of the inline navigation restored by this button. */
    inlineControls?: string;
};
export declare function SidebarMenuResponsiveTrigger({ controls, inlineControls, icon, ref, variant, title, onClick, ...props }: SidebarMenuResponsiveTriggerProps): import("react").JSX.Element;
export type SidebarMenuResponsiveInlineProps = Omit<ComponentPropsWithRef<'div'>, 'children'> & {
    children: ReactNode;
    /** Width of the full inline menu. Default: 18rem. */
    expandedWidth?: CSSProperties['width'];
    /** Width reserved while the inline menu is compact. Minimum and default: 4rem. */
    compactWidth?: CSSProperties['width'];
    /** Show an embedded toggle at full width. Compact mode always includes its toggle. */
    showToggle?: boolean;
};
export declare function SidebarMenuResponsiveInline({ children, expandedWidth, compactWidth, showToggle, ref, className, style, onClick, onClickCapture, onFocusCapture, onBlurCapture, onKeyDownCapture, onPointerDownCapture, onPointerEnter, onPointerLeave, onPointerMove, ...props }: SidebarMenuResponsiveInlineProps): import("react").JSX.Element;
export type SidebarMenuResponsiveDrawerProps = Omit<DrawerAllProps, 'onClose' | 'open' | 'id' | 'dialogTitle'> & {
    /**
     * Id of the Drawer. Toggle and ResponsiveTrigger reference it with `aria-controls` automatically.
     * Default: `"sidebar-menu-responsive-drawer"`
     */
    id?: string;
    /**
     * Accessible name of the Drawer. Defaults to the translated menu label.
     */
    dialogTitle?: DrawerAllProps['dialogTitle'];
    onClose?: DrawerAllProps['onClose'];
};
export declare function SidebarMenuResponsiveDrawer({ id, dialogTitle, containerPlacement, fullscreen, minWidth, maxWidth, spacing, scrollbarGutter, scrollRef, className, onOpen, onClose, ...props }: SidebarMenuResponsiveDrawerProps): import("react").JSX.Element;
