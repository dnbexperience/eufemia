import type { ListVariant } from './ListContext';
import type { FlexContainerAllProps as FlexProps } from '../flex/Container';
import type { SkeletonShow } from '../Skeleton';
import type { DynamicElement } from '../../shared/types';
export type ItemContentProps = {
    id?: string;
    variant?: ListVariant;
    selected?: boolean;
    pending?: boolean;
    disabled?: boolean;
    skeleton?: SkeletonShow;
    /**
     * Define the HTML element used for the row. Defaults to `li` for correct list semantics. Use an element that is valid inside the surrounding markup when the row is rendered inside markup that already provides the list item. For example, use `span` for a `Dropdown` or `Autocomplete` option.
     * Default: `'li'`
     */
    element?: DynamicElement;
} & Omit<FlexProps, 'element'>;
declare function ItemContent(props: ItemContentProps): import("react").JSX.Element;
export default ItemContent;
