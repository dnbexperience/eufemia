import type { HorizontalProps as FlexHorizontalProps } from '../flex/Horizontal';
import type { SkeletonShow } from '../skeleton/Skeleton';
export type InlineProps = Omit<FlexHorizontalProps, 'layoutEngine'> & {
    id?: string;
    /**
     * Select the internal Flex layout engine. Defaults to `css`. Use `legacy` as a temporary compatibility fallback for custom integrations that depend on the previous wrapper-based layout.
     * Default: `'css'`
     */
    layoutEngine?: FlexHorizontalProps['layoutEngine'];
    /**
     * Applies skeleton state to the inline container.
     */
    skeleton?: SkeletonShow;
};
declare function Inline({ children, className, gap, align, layoutEngine, skeleton, ...rest }: InlineProps): import("react").JSX.Element;
export default Inline;
