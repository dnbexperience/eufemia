/**
 * HTML Element
 *
 */
import type { AllHTMLAttributes } from 'react';
import type { ElementProps } from '../Element';
export type OlProps = {
    /**
     * Defines the position of the marker.
     */
    inside?: boolean;
    /**
     * Defines the position of the marker (default).
     */
    outside?: boolean;
    /**
     * Will ensure a nested structure of several lists.
     */
    nested?: boolean;
};
export type OlAllProps = OlProps & AllHTMLAttributes<HTMLOListElement> & Omit<ElementProps, 'skeleton' | 'skeletonMethod'>;
declare const Ol: ({ nested, inside, outside, ...props }?: OlAllProps) => import("react").JSX.Element;
export default Ol;
