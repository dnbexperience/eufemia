/**
 * Suffix helper
 *
 */
import type { HTMLAttributes, ReactNode } from 'react';
import type { SkeletonShow } from '../../components/skeleton/Skeleton';
declare const SuffixContext: import("react").Context<any>;
export type SuffixChildren = ReactNode;
export type SuffixProps = {
    className: string;
    children: SuffixChildren;
    context: Record<string, unknown>;
    skeleton?: SkeletonShow;
};
declare const Suffix: ({ className, children, context, skeleton, ...props }: SuffixProps & HTMLAttributes<HTMLSpanElement>) => import("react").JSX.Element;
export { SuffixContext };
export default Suffix;
