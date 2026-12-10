/**
 * Web Skeleton Helpers
 *
 */
import type { CSSProperties, ElementType, HTMLProps, ReactNode } from 'react';
import type { SkeletonShow } from './Skeleton';
import type { ContextProps } from '../../shared/Context';
export type SkeletonMethods = 'shape' | 'font' | 'code';
export type SkeletonContextValue = ContextProps & {
    translation?: {
        Skeleton?: {
            ariaBusy?: string;
        };
    };
};
export declare const skeletonDOMAttributes: (params: HTMLProps<HTMLElement>, skeleton: SkeletonShow, context?: SkeletonContextValue, 
/** The rendered element. When it can't have a name, no aria-label is set. */
element?: ElementType | string) => HTMLProps<HTMLElement>;
export declare const createSkeletonClass: (method: SkeletonMethods, skeleton: SkeletonShow, context?: SkeletonContextValue, className?: string) => string;
export type SkeletonAutoSizeProps = {
    __element?: ElementType;
    children?: ReactNode;
    className?: string;
    style?: CSSProperties;
};
export declare function AutoSize({ __element: Comp, children, className, style, ...props }: SkeletonAutoSizeProps): import("react").JSX.Element;
