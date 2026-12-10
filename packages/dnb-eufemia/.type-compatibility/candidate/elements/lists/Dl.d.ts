/**
 * HTML Element
 *
 */
import type { AllHTMLAttributes } from 'react';
import type { ElementProps } from '../../../baseline/elements/Element';
import type { SpacingProps } from '../../../baseline/shared/types';
export type DlProps = {
    /**
     * Sets the layout of the list. Can be `vertical`, `horizontal` or `grid`. Defaults to `vertical`.
     */
    layout?: 'vertical' | 'horizontal' | 'grid';
};
export type DlAllProps = DlProps & AllHTMLAttributes<HTMLDListElement> & Omit<ElementProps, 'skeleton' | 'skeletonMethod'>;
declare function Dl({ layout, ...props }: DlAllProps): import("react").JSX.Element;
declare namespace Dl {
    var Item: ({ className, children, ...props }: AllHTMLAttributes<HTMLSpanElement> & SpacingProps) => import("react").JSX.Element;
}
export default Dl;
