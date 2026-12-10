import { type CurrencyType, type CurrencyLang, type CurrencyISO } from '../../constants/currencies';
import type { FieldPropsWithExtraValue } from '../../types';
import type { FieldBlockWidth } from '../../FieldBlock';
import type { AutocompleteAllProps } from '../../../../components/autocomplete/Autocomplete';
import type { DrawerListDriver } from '../../../../fragments/DrawerList';
export type CurrencyFilterSet = 'Scandinavia' | 'Nordic' | 'Europe' | 'Prioritized';
export type { CurrencyType };
export type FieldSelectCurrencyProps = FieldPropsWithExtraValue<CurrencyISO, CurrencyType, undefined | string> & {
    /**
     * List only a certain set of currencies: `Scandinavia`, `Nordic`, `Europe` or `Prioritized` (all currencies [sorted by priority](/web/forms/feature-fields/SelectCurrency/#filter-or-prioritize-currency-listing)). Defaults to `Prioritized`.
     */
    currencies?: CurrencyFilterSet;
    /**
     * Use this property to filter out certain currencies. The function receives the currency object and should return a boolean. Returning `false` will omit the currency.
     */
    filterCurrencies?: (currency: CurrencyType) => boolean;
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
declare function SelectCurrency(props: FieldSelectCurrencyProps): import("react").JSX.Element;
type GetCurrencyData = {
    lang?: CurrencyLang;
    filter?: FieldSelectCurrencyProps['filterCurrencies'];
    enableSort?: Extract<CurrencyFilterSet, 'Prioritized'>;
    enableSearch?: boolean;
    makeObject?: (currency: CurrencyType, lang: string) => {
        selectedKey: string;
        selectedValue: string;
        content: string[];
    };
};
export declare function getCurrencyData({ lang, filter, enableSort, enableSearch, makeObject, }?: GetCurrencyData): {
    selectedKey: string;
    selectedValue: string;
    content: string[];
}[];
export declare function currencyFilter(currency: CurrencyType, filterCurrencies: (currency: CurrencyType) => boolean, ccFilter: CurrencyFilterSet): boolean;
export declare function makeCurrencyFilterSet(ccFilter: CurrencyFilterSet): (currency: CurrencyType) => boolean;
export default SelectCurrency;
