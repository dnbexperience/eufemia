/**
 * HTML Element
 *
 */
import type { HTMLAttributes } from 'react';
import type { SpacingProps } from '../../shared/types';
type HrProps = SpacingProps & HTMLAttributes<HTMLHRElement> & {
    /**
     * To make the hr full width.
     */
    breakout?: boolean;
    /**
     * To make the hr dashed.
     */
    dashed?: boolean;
};
declare const Hr: ({ breakout, dashed, className, ...props }?: HrProps) => import("react").JSX.Element;
export default Hr;
