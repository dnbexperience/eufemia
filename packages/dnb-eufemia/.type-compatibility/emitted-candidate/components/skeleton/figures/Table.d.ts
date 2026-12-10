/**
 * Web Skeleton Figure
 *
 */
import type { HTMLProps, ReactNode } from 'react';
export type SkeletonTableRows = string | number;
export type SkeletonTableChildren = string | (() => ReactNode) | ReactNode;
export type SkeletonTableProps = {
    rows?: SkeletonTableRows;
    children?: SkeletonTableChildren;
} & Omit<HTMLProps<HTMLDivElement>, 'rows' | 'children'>;
declare function SkeletonTable({ rows, children, className, ...rest }: SkeletonTableProps): import("react").JSX.Element;
export default SkeletonTable;
