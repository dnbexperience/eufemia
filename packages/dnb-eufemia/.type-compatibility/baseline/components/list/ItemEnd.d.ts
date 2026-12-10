import type { FlexItemAllProps as FlexItemProps } from '../flex/Item';
import type { SkeletonShow } from '../Skeleton';
import type { DynamicElement } from '../../shared/types';
/**
 * Props for List.Cell.End (ItemEnd).
 * Extends Flex.Item; supports spacing props.
 */
export type ItemEndProps = {
    /**
     * Font weight of the end content. Defaults to `medium`.
     * Default: `"medium"`
     */
    fontWeight?: 'regular' | 'medium';
    /**
     * Font size of the end content. Defaults to `basis`. Use `small` for smaller text.
     * Default: `"basis"`
     */
    fontSize?: 'small' | 'basis';
    /**
     * When `true`, applies skeleton font styling to all child items inside the scroll view. Propagated via context so nested `List.Container` and items inherit it.
     */
    skeleton?: SkeletonShow;
    /**
     * Define the HTML element used for the cell. Defaults to `div`. When the row is rendered outside a `List.Container` inside phrasing markup (for example a `Dropdown` or `Autocomplete` option, where the row is a `span`), set this to `span` so the cell stays valid phrasing content.
     * Default: `'div'`
     */
    element?: DynamicElement;
} & FlexItemProps;
declare function ItemEnd(props: ItemEndProps): import("react").JSX.Element;
export default ItemEnd;
