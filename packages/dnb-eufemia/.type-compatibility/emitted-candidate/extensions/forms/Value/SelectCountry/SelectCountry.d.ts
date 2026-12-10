import type { ValueProps } from '../../types';
import useCountry from './useCountry';
import type { CountryISO } from '../../../../shared/constants/countries';
export type ValueSelectCountryProps = ValueProps<CountryISO>;
declare function SelectCountry(props: ValueSelectCountryProps): import("react").JSX.Element;
declare namespace SelectCountry {
    export { useCountry };
}
export default SelectCountry;
