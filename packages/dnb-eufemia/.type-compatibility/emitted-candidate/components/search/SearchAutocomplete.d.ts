import type { AutocompleteAllProps } from '../autocomplete/Autocomplete';
import type { SearchProps } from './types';
export type SearchAutocompleteProps = AutocompleteAllProps & SearchProps;
declare function SearchAutocomplete(localProps: SearchAutocompleteProps): import("react").JSX.Element;
export default SearchAutocomplete;
