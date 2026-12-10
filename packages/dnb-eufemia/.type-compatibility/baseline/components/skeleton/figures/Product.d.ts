/**
 * Web Skeleton Figure
 *
 */
import type { HTMLProps, ReactNode } from 'react';
export type SkeletonProductRows = string | number;
export type SkeletonProductChildren = string | (() => ReactNode) | ReactNode;
export type SkeletonProductProps = {
    rows?: SkeletonProductRows;
    children?: SkeletonProductChildren;
} & Omit<HTMLProps<HTMLDivElement>, 'rows' | 'children'>;
declare function SkeletonProduct({ rows, children, className, ...rest }: SkeletonProductProps): import("react").JSX.Element;
export default SkeletonProduct;
