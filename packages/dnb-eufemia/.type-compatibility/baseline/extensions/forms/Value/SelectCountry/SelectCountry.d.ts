import type { ValueProps } from '../../types';
import type { CountryISO } from '../../../../shared/constants/countries';
export type ValueSelectCountryProps = ValueProps<CountryISO>;
declare function SelectCountry(props: ValueSelectCountryProps): import("react").JSX.Element;
declare namespace SelectCountry {
    var useCountry: typeof import("./useCountry").default;
}
export default SelectCountry;
