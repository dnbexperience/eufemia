import type { FlexItemAllProps as FlexItemProps } from '../flex/Item';
import ItemOverline from './ItemOverline';
import ItemSubline from './ItemSubline';
import type { SkeletonShow } from '../Skeleton';
import type { DynamicElement } from '../../shared/types';
/**
 * Props for List.Cell.Title (ItemTitle).
 * Extends Flex.Item; supports spacing props.
 */
export type ItemTitleProps = FlexItemProps & {
    /**
     * Font size of the title content. Defaults to `basis`. Use `small` for smaller text.
     * Default: `"basis"`
     */
    fontSize?: 'small' | 'basis';
    /**
     * Font weight of the start content. Defaults to `regular`.
     * Default: `"regular"`
     */
    fontWeight?: 'regular' | 'medium';
    /**
     * When `true`, applies skeleton font styling to all child items inside the scroll view. Propagated via context so nested `List.Container` and items inherit it.
     */
    skeleton?: SkeletonShow;
    /**
     * Define the HTML element used for the cell. Defaults to `div`. When the row is rendered outside a `List.Container` inside phrasing markup (for example a `Dropdown` or `Autocomplete` option, where the row is a `span`), set this to `span` so the cell stays valid phrasing content.
     * Default: `'div'`
     */
    element?: DynamicElement;
};
declare function ItemTitleBase({ className, fontSize, fontWeight, skeleton, children, ...rest }: ItemTitleProps): import("react").JSX.Element;
type ItemTitleComponent = typeof ItemTitleBase & {
    Overline: typeof ItemOverline;
    Subline: typeof ItemSubline;
};
declare const ItemTitle: ItemTitleComponent;
export default ItemTitle;
