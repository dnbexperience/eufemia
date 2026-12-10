import type listOfCountries from '../../../../shared/constants/countries';
import { type CountryType, type CountryLang, type CountryISO } from '../../../../shared/constants/countries';
import type { FieldPropsWithExtraValue } from '../../types';
import type { FieldBlockWidth } from '../../FieldBlock';
import type { AutocompleteAllProps } from '../../../../components/autocomplete/Autocomplete';
import type { DrawerListDriver } from '../../../../fragments/DrawerList';
export type CountryFilterSet = 'Scandinavia' | 'Nordic' | 'Europe' | 'Prioritized';
export type { CountryType };
export type FieldSelectCountryProps = FieldPropsWithExtraValue<CountryISO, CountryType, undefined | string> & {
    /**
     * List only a certain set of countries: `Scandinavia`, `Nordic`, `Europe` or `Prioritized` (all countries [sorted by priority](/web/forms/feature-fields/SelectCountry/#filter-or-prioritize-country-listing)). Defaults to `Prioritized`.
     */
    countries?: CountryFilterSet;
    /**
     * Use this property to filter out certain countries. The function receives the country object and should return a boolean. Returning `false` will omit the country.
     */
    filterCountries?: (country: CountryType) => boolean;
    /**
     * For internal testing purposes
     */
    noAnimation?: boolean;
    /**
     * The width of the component.
     */
    width?: FieldBlockWidth;
    /**
     * The size of the component.
     */
    size?: AutocompleteAllProps['size'];
    /**
     * Opt in to a custom list renderer. Use `createDrawerListVirtualization` from `@dnb/eufemia/fragments/drawer-list/Virtualization` for large data sets. Install the optional `@tanstack/react-virtual` peer dependency when using this driver.
     */
    listDriver?: DrawerListDriver;
};
declare function SelectCountry(props: FieldSelectCountryProps): import("react").JSX.Element;
type GetCountryData = {
    countries: typeof listOfCountries;
    lang?: CountryLang;
    filter?: FieldSelectCountryProps['filterCountries'];
    sort?: Extract<CountryFilterSet, 'Prioritized'>;
    makeObject?: (country: CountryType, lang: string) => {
        selectedKey: string;
        content: string | Array<string>;
    };
};
export declare function getCountryData({ countries, lang, filter, sort, makeObject, }: GetCountryData): {
    selectedKey: string;
    content: string | Array<string>;
}[];
export declare function countryFilter(country: CountryType, filterCountries: (country: CountryType) => boolean, ccFilter: CountryFilterSet): boolean;
export declare function makeCountryFilterSet(ccFilter: CountryFilterSet): (country: CountryType) => boolean;
export default SelectCountry;
