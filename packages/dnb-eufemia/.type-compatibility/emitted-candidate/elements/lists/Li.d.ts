/**
 * HTML Element
 *
 */
import type { AllHTMLAttributes } from 'react';
import type { ElementProps } from '../Element';
export type LiAllProps = AllHTMLAttributes<HTMLLIElement> & ElementProps;
declare const Li: ({ className, ...props }?: LiAllProps) => import("react").JSX.Element;
export default Li;
