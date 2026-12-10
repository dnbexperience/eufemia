/**
 * HTML Element
 *
 */
import type { HTMLAttributes, Ref } from 'react';
import type { SpacingProps } from '../../shared/types';
type BlockquoteProps = SpacingProps & HTMLAttributes<HTMLElement> & {
    /**
     * Hides the blockquote background by making it transparent.
     */
    noBackground?: boolean;
    /**
     * Determines the flow direction of the content inside of blockquote. Can be either `horizontal` or `vertical`. Defaults to `horizontal`.
     */
    direction?: 'horizontal' | 'vertical';
};
declare function Blockquote({ noBackground, direction, className, children, ref, ...props }: BlockquoteProps & {
    ref?: Ref<HTMLQuoteElement>;
}): import("react").JSX.Element;
export default Blockquote;
