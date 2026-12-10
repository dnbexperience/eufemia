import type { DropdownAllProps } from '../dropdown/Dropdown';
import type { DrawerListChangeEvent } from '../../fragments/drawer-list/DrawerList';
export type FilterSortButtonProps = {
    /**
     * Sort options passed to the underlying Dropdown. Each item should have a `selectedKey` and `content`.
     */
    data: DropdownAllProps['data'];
    /**
     * Called when the user selects a sort option. Receives the Dropdown change event.
     */
    onChange?: (event: DrawerListChangeEvent) => void;
    /**
     * The currently selected sort value.
     */
    value?: DropdownAllProps['value'];
    /**
     * Default sort value on mount.
     */
    defaultValue?: DropdownAllProps['defaultValue'];
} & Omit<DropdownAllProps, 'data' | 'onChange' | 'value' | 'defaultValue' | 'variant' | 'icon' | 'iconPosition' | 'independentWidth' | 'title' | 'children'>;
declare function FilterSortButton({ data, onChange, value, defaultValue, size, ...rest }: FilterSortButtonProps): import("react").JSX.Element;
export default FilterSortButton;
