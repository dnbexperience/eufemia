/**
 * HTML Element
 *
 */
import type { HTMLAttributes, Ref } from 'react';
import type { SpacingProps } from '../../shared/types';
export type DivProps = SpacingProps & HTMLAttributes<HTMLElement>;
declare function Div({ ref, ...props }: DivProps & {
    ref?: Ref<HTMLElement>;
}): import("react").JSX.Element;
export default Div;
