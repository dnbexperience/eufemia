import type { ComponentType, CSSProperties, ReactNode, Ref, RefObject } from 'react';
import type { FieldBlockWidth } from '../../FieldBlock';
import type { DefaultErrorMessages, FieldProps, Path } from '../../types';
import type { SearchOptions } from '../../../../shared/search';
export type MultiSelectionItem = {
    value: number | string;
    title: ReactNode;
    text?: ReactNode;
    description?: ReactNode;
    disabled?: boolean;
    children?: Array<MultiSelectionItem>;
};
export type MultiSelectionListDriverRowProps = {
    ref?: Ref<HTMLLIElement>;
    className?: string;
    style?: CSSProperties;
    'data-index'?: number;
    'data-multi-selection-index'?: number;
};
export type MultiSelectionListDriverRow = {
    key: string;
    disabled?: boolean;
    render: (props?: MultiSelectionListDriverRowProps) => ReactNode;
};
export type MultiSelectionListDriverProps = {
    rows: MultiSelectionListDriverRow[];
    open: boolean;
    scrollRef: RefObject<HTMLDivElement>;
    registerListDriver: (driver: {
        focusIndex: (index: number, direction?: -1 | 1) => void;
        itemCount: number;
    }) => () => void;
};
export type MultiSelectionListDriver = {
    Renderer: ComponentType<MultiSelectionListDriverProps>;
};
type MultiSelectionData = Array<MultiSelectionItem>;
type MultiSelectionFieldBlockWidth = Exclude<FieldBlockWidth, 'small' | 'stretch'>;
export type FieldMultiSelectionProps = FieldProps<Array<number | string> | undefined> & {
    /**
     * Array of objects where each object contains at least `value` and `title`. Can also include `text` for an optional primary extra line, `description` for an optional secondary gray line, plus `disabled`, `help`, and `className`.
     */
    data?: MultiSelectionData;
    /**
     * Path to data in Form.Handler context. The context data array should contain objects with `value` and `title` properties.
     */
    dataPath?: Path;
    /**
     * Defines the variant of the component. `popover` renders a trigger button that opens a popover with the item list. `inline` renders the item list inline as checkboxes.
     */
    variant?: 'popover' | 'inline';
    /**
     * The width of the component. Supported values: `"medium"` and `"large"`. Defaults to `"large"`.
     */
    width?: MultiSelectionFieldBlockWidth;
    /**
     * Show a search/filter input field to search through items.
     */
    showSearchField?: boolean;
    /**
     * Show a "Select all" checkbox at the top of the list.
     */
    showSelectAll?: boolean;
    /**
     * Show selected items as removable tags inside the popover. When enabled and nothing is selected, a placeholder text is shown.
     */
    showSelectedTags?: boolean;
    /**
     * Sets the maximum height of the scrollable item list for the `inline` variant. Numbers are interpreted as rem.
     */
    maxHeight?: string | number;
    /**
     * Opt in to a custom item-list renderer. Use `createMultiSelectionVirtualization` from `@dnb/eufemia/extensions/forms/Field/MultiSelection/Virtualization` for large data sets. Install the optional `@tanstack/react-virtual` peer dependency when using this driver. The inline variant defaults to a `32rem` maximum height when virtualized; use `maxHeight` to override it.
     */
    listDriver?: MultiSelectionListDriver;
    /**
     * When the total number of items exceeds this threshold, the selected items are hidden by default and can be toggled with a header. Defaults to `10`.
     */
    selectedItemsCollapsibleThreshold?: number;
    /**
     * Keeps collapsed selected tags findable by the browser's find-in-page feature. Matching content expands the selected tags. Defaults to `false`.
     */
    openOnFind?: boolean;
    /**
     * Configure search behavior when `showSearchField` is enabled. An object with optional keys: `filter` (enable result filtering, default `true`), `reorder` (enable relevance reordering, default `true`), `numbers` (enable number-optimized matching, default `false`), `matchInsideWordsFrom` (threshold for in-word search, default `3`), and `match` (matching mode `"word"` or `"starts-with"`, default `"word"`). When `filter` is `false`, items are not filtered out but are still reordered by relevance unless `reorder` is also `false`. Example: `search={{ numbers: true }}`.
     */
    search?: Omit<SearchOptions, 'highlight'>;
    /**
     * Show confirm and cancel buttons at the bottom of the popover. Selections are only applied when the user confirms.
     */
    showConfirmButton?: boolean;
    /**
     * Minimum number of items required to be selected. Triggers a validation error if fewer items are selected.
     */
    minItems?: number;
    /**
     * Maximum number of items allowed to be selected. Triggers a validation error if more items are selected.
     */
    maxItems?: number;
    errorMessages?: DefaultErrorMessages & {
        minItems?: string;
        maxItems?: string;
    };
};
declare function MultiSelection(props: FieldMultiSelectionProps): import("react").JSX.Element;
export default MultiSelection;
