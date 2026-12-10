import type { ButtonHTMLAttributes, RefObject } from 'react';
export type SidebarMenuResizeHandleProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onDoubleClick' | 'onKeyDown' | 'onMouseDown' | 'onPointerDown'> & {
    /** Element whose rendered width is used while resizing. */
    targetRef: RefObject<HTMLElement | null>;
    /** CSS custom property updated with the new width. */
    cssProperty?: `--${string}`;
    /** Closest ancestor receiving cssProperty. Defaults to the target element. */
    scopeSelector?: string;
    /** Smallest allowed width in pixels. Default: 240. */
    minWidth?: number;
    /** Largest allowed width in pixels. Default: 560. */
    maxWidth?: number;
    /** Width in pixels at which continued pointer dragging collapses the sidebar. Default: half of minWidth. */
    collapseThreshold?: number;
    /** Called when pointer dragging reaches collapseThreshold. */
    onCollapse?: () => void;
    /** Keyboard resize step in pixels. Default: 16. */
    step?: number;
    /** Keyboard resize step in pixels when Shift is pressed. Default: 48. */
    largeStep?: number;
};
export default function SidebarMenuResizeHandle({ targetRef, cssProperty, scopeSelector, minWidth, maxWidth, collapseThreshold, onCollapse, step, largeStep, className, style, 'aria-label': ariaLabel, ...rest }: SidebarMenuResizeHandleProps): import("react").JSX.Element;
