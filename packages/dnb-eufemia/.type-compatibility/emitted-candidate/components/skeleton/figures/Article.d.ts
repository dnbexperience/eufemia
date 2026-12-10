/**
 * Web Skeleton Figure
 *
 */
import type { HTMLProps, ReactNode } from 'react';
export type SkeletonArticleRows = string | number;
export type SkeletonArticleChildren = string | (() => ReactNode) | ReactNode;
export type SkeletonArticleProps = {
    rows?: SkeletonArticleRows;
    children?: SkeletonArticleChildren;
} & Omit<HTMLProps<HTMLDivElement>, 'rows' | 'children'>;
declare function SkeletonArticle({ rows, children, className, ...rest }: SkeletonArticleProps): import("react").JSX.Element;
export default SkeletonArticle;
