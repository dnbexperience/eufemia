import type { ListVariant } from './ListContext';
import type { StackProps as FlexProps } from '../flex/Stack';
import type { SkeletonShow } from '../Skeleton';
export type ListContainerProps = {
    id?: string;
    /**
     * Select the internal Flex layout engine. Defaults to `css`. Use `legacy` only as a temporary compatibility fallback while migrating an existing custom list integration.
     * Default: `'css'`
     */
    layoutEngine?: FlexProps['layoutEngine'];
    /**
     * Define the HTML element used for the list. Defaults to `ul`. Change the `element` of the items too, so the markup stays valid.
     * Default: `'ul'`
     */
    element?: FlexProps['element'];
    visibleCount?: number;
    /**
     * Makes items hidden by `visibleCount` findable with browser find-in-page. Matching content is revealed and expands a list connected to `List.ShowMoreButton`. Defaults to `true` when `visibleCount` is used.
     * Default: `true`
     */
    openOnFind?: boolean;
    variant?: ListVariant;
    separated?: boolean;
    /**
     * Applies alternating row background colors to the list items. Use `true` or `odd` to color odd items, or `even` to color even items.
     * Default: `false`
     */
    striped?: boolean | 'odd' | 'even';
    skeleton?: SkeletonShow;
    disabled?: boolean;
} & Omit<FlexProps, 'layoutEngine' | 'element'>;
declare function ListContainer(props: ListContainerProps): import("react").JSX.Element;
export default ListContainer;
