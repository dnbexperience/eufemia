import type { HTMLProps, RefObject } from 'react';
import type { UseHeightAnimationOptions } from './useHeightAnimation';
import type { DynamicElement, SpacingProps } from '../../shared/types';
export type HeightAnimationProps = {
    /**
     * Set to `true` to ensure the nested children content will be kept in the DOM. Defaults to `false`.
     */
    keepInDOM?: boolean;
    /**
     * Set to `true` to keep closed content available to the browser find-in-page feature with `hidden="until-found"`. This implies `keepInDOM`. Unsupported browsers fall back to regular `keepInDOM` hiding. Defaults to `false`.
     */
    openOnFind?: boolean;
    /**
     * Deprecated. Use `openOnFind` instead.
     * @deprecated Use `openOnFind` instead.
     */
    untilFound?: boolean;
    /**
     * Is called after matching content inside a closed animation is opened using `openOnFind`. Use it to synchronize external open state and controls.
     */
    onBeforeMatch?: (event: Event) => void;
    /**
     * Set to `true` to omit the usage of "overflow: hidden;". Defaults to `false`.
     */
    showOverflow?: boolean;
    /**
     * Custom duration of the animation in milliseconds. Defaults to `400`.
     */
    duration?: number;
    /**
     * Custom delay of the animation in milliseconds. Defaults to `0`.
     */
    delay?: number;
    /**
     * Custom HTML element for the component. Defaults to `div` HTML Element.
     */
    element?: DynamicElement;
    /**
     * Send along a custom `React.Ref`.
     */
    ref?: RefObject<HTMLElement>;
} & UseHeightAnimationOptions;
export type HeightAnimationAllProps = HeightAnimationProps & SpacingProps & Omit<HTMLProps<HTMLElement>, 'ref' | 'onAnimationEnd' | 'onAnimationStart'>;
export declare function supportsOpenOnFind(): boolean;
declare function HeightAnimation({ open, animate, keepInDOM, openOnFind, untilFound, showOverflow, element, duration, delay, className, style, ref, children, compensateForGap, onInit, onOpen, onAnimationStart, onAnimationEnd, onBeforeMatch, ...rest }: HeightAnimationAllProps): import("react").JSX.Element;
export default HeightAnimation;
