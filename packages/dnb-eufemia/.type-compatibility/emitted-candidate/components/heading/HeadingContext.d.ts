/**
 * Web Heading Context
 *
 */
import type { SkeletonContextValue } from '../skeleton/SkeletonHelper';
import type { HeadingProps } from './Heading';
import type { createHeadingOrder } from './useHeadingOrder';
export type HeadingContextValue = {
    heading?: HeadingProps & {
        revision?: number;
        recalculate?: () => void;
        order?: ReturnType<typeof createHeadingOrder>;
    };
} & SkeletonContextValue;
declare const HeadingContext: import("react").Context<HeadingContextValue>;
export default HeadingContext;
