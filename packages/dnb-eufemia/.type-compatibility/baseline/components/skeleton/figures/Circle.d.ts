/**
 * Web Skeleton Figure
 *
 */
import type { HTMLProps, ReactNode } from 'react';
export type SkeletonCircleRows = string | number;
export type SkeletonCircleChildren = string | (() => ReactNode) | ReactNode;
export type SkeletonCircleProps = {
    rows?: SkeletonCircleRows;
    children?: SkeletonCircleChildren;
} & Omit<HTMLProps<HTMLDivElement>, 'rows' | 'children'>;
declare function SkeletonCircle({ rows, children, className, ...rest }: SkeletonCircleProps): import("react").JSX.Element;
export default SkeletonCircle;
