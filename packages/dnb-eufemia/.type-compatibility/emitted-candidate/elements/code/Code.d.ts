/**
 * HTML Element
 *
 */
import type { HTMLAttributes, Ref } from 'react';
import type { SpacingProps } from '../../shared/types';
type CodeProps = SpacingProps & HTMLAttributes<HTMLElement>;
declare function Code({ className, ref, ...props }: CodeProps & {
    ref?: Ref<HTMLElement>;
}): import("react").JSX.Element;
export default Code;
