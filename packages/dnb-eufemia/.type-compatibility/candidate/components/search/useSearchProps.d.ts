import type { SearchProps } from '../../../baseline/components/search/types';
import type { AutocompleteAllProps } from '../../../baseline/components/autocomplete/Autocomplete';
/** Asynchronous results are already filtered by their source. */
export declare function getSearchOptions({ mode, search, }: Pick<AutocompleteAllProps, 'mode' | 'search'>): import("../../../baseline/shared/search/index").SearchOptions;
export default function useSearchProps<Props extends SearchProps>(localProps: Props, defaults: Partial<Props>): Omit<Props & {}, "className" | "shape" | "shortcut" | "variant"> & {
    variant: "compact" | "default" | "hero";
    className: string;
    'aria-keyshortcuts': string | (Props & {})["aria-keyshortcuts"];
    submitElement: import("react").JSX.Element | (Props & {})["submitElement"];
};
