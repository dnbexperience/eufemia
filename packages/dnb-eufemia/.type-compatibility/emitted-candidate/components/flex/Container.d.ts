import type { HTMLAttributes } from 'react';
import type { SpaceProps } from '../space/Space';
import type { MediaQueryBreakpoints } from '../../shared/MediaQueryUtils';
import type { UseMediaQueries } from '../../shared/useMedia';
import type { FlexGap } from './types';
export type FlexContainerProps = {
    direction?: 'horizontal' | 'vertical';
    /**
     * Select the Flex layout engine. The legacy engine remains the default for backwards compatibility. Use `css` to opt in to native CSS gaps, or set `Flex={{ layoutEngine: "css" }}` on [Provider](/web/styling-and-themes/configuration/provider/) for all nested Flex containers. An explicit property overrides Provider.
     * Default: `'legacy'`
     */
    layoutEngine?: 'legacy' | 'css';
    wrap?: boolean;
    /**
     * Deprecated. Controls intrinsic-element wrapping only when `layoutEngine="legacy"` is used.
     * Default: `true`
     */
    wrapChildrenInSpace?: boolean;
    rowGap?: FlexGap;
    /**
     * Define how many parts your layout should be divided in. Should be used in combination with a [Flex.Item](/web/layout-and-typography/layout/flex/item).
     * Default: `12`
     */
    sizeCount?: number;
    /**
     * Distribute sub components along the main axis (CSS `justify-content`). In horizontal direction, this controls left-to-right placement. In vertical direction, this controls top-to-bottom placement.
     * Default: `'flex-start'`
     */
    justify?: 'flex-start' | 'flex-end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';
    /**
     * Align sub components along the cross axis (CSS `align-items`). In horizontal direction, this controls vertical alignment. In vertical direction, this controls horizontal alignment.
     * Default: `'flex-start'`
     */
    align?: 'flex-start' | 'flex-end' | 'center' | 'stretch' | 'baseline';
    /**
     * Align the container itself when it is a flex item in an outer container (CSS `align-self`).
     */
    alignSelf?: 'flex-start' | 'flex-end' | 'center' | 'baseline' | 'stretch';
    /**
     * How to separate sub components.
     * Default: `'space'`
     */
    divider?: 'space' | 'line' | 'line-framed';
    /**
     * How much space between child items. Use `false` for no spacing. If in vertical layout: if both `rowGap` and `gap` is set, `rowGap` will be used.
     * Default: `'small'`
     */
    gap?: FlexGap;
    breakpoints?: MediaQueryBreakpoints;
    queries?: UseMediaQueries;
};
export type FlexContainerAllProps = FlexContainerProps & SpaceProps & Omit<HTMLAttributes<HTMLDivElement>, 'ref' | 'wrap' | 'value' | 'label' | 'title' | 'placeholder'>;
export declare function pickFlexContainerProps<T extends FlexContainerAllProps>(props: T, defaults?: Partial<FlexContainerAllProps>, skip?: Array<keyof FlexContainerAllProps>): Omit<FlexContainerAllProps, 'children'>;
declare function FlexContainer(props: FlexContainerAllProps): import("react").JSX.Element;
export default FlexContainer;
