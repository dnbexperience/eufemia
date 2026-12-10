import type { ComponentPropsWithRef, HTMLAttributes, ReactNode } from 'react';
import type { ScrollViewAllProps } from '../../components/scroll-view/ScrollView';
import type { SidebarMenuResizeHandleProps } from './SidebarMenuResizeHandle';
import type { SidebarMenuResponsiveInlineProps } from './SidebarMenuResponsive';
export type SidebarMenuResponsiveAsideProps = Omit<ComponentPropsWithRef<'aside'>, 'children'> & {
    children: ReactNode;
    /** Width of the full inline sidebar. Default: 18rem. */
    expandedWidth?: SidebarMenuResponsiveInlineProps['expandedWidth'];
    /** Width reserved while the inline sidebar is compact. Minimum and default: 4rem. */
    compactWidth?: SidebarMenuResponsiveInlineProps['compactWidth'];
    /** Show the embedded full-width toggle. Default: true. Keep an external restore control available. */
    showToggle?: SidebarMenuResponsiveInlineProps['showToggle'];
    /** Enables the inline ResizeHandle. Default: false. */
    resizable?: boolean;
    /** Properties forwarded to the ScrollView. */
    scrollViewProps?: Omit<ScrollViewAllProps, 'children'>;
    /** Properties forwarded to the content wrapper inside ScrollView. */
    contentProps?: HTMLAttributes<HTMLDivElement>;
    /** Properties forwarded to ResizeHandle. */
    resizeHandleProps?: Omit<SidebarMenuResizeHandleProps, 'cssProperty' | 'scopeSelector' | 'targetRef'>;
    /** Called when the width reserved by the inline sidebar changes. */
    onWidthChange?: (width: number) => void;
};
export default function SidebarMenuResponsiveAside({ children, expandedWidth, compactWidth, showToggle, resizable, scrollViewProps, contentProps, resizeHandleProps, onWidthChange, className, id, ref, style, ...props }: SidebarMenuResponsiveAsideProps): import("react").JSX.Element;
