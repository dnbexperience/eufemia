/**
 * Web Popover Component
 */
import type { HTMLAttributes, ReactNode, Ref, RefObject } from 'react';
import type { PopoverAlign, PopoverArrow, PopoverAutoAlignMode, PopoverPlacement, PopoverResolvedTargetElement } from './types';
type PopoverContainerProps = {
    baseClassNames?: string[];
    active?: boolean;
    showDelay?: number;
    attributes?: HTMLAttributes<HTMLElement> & {
        ref?: Ref<HTMLElement>;
    };
    arrowPosition?: PopoverArrow;
    placement?: PopoverPlacement;
    alignOnTarget?: PopoverAlign;
    horizontalOffset?: number;
    arrowPositionSelector?: string;
    hideDelay?: number;
    fixedPosition?: boolean;
    noAnimation?: boolean;
    skipPortal?: boolean;
    contentRef?: RefObject<HTMLSpanElement>;
    children?: ReactNode;
    targetElement?: PopoverResolvedTargetElement;
    triggerOffset?: number;
    keepInDOM?: boolean;
    autoAlignMode?: PopoverAutoAlignMode;
    autoAlignViewportThreshold?: number;
    hideArrow?: boolean;
    arrowEdgeOffset?: number;
    targetRefreshKey?: unknown;
};
type NestedEventListener = (event: Event) => void;
export declare const PopoverNestedEventsContext: import("react").Context<(listener: NestedEventListener) => () => void>;
declare function PopoverContainer(props: PopoverContainerProps): import("react").JSX.Element;
export default PopoverContainer;
