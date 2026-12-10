import type { ValueProps } from '../../../../../baseline/extensions/forms/types';
import useCountry from '../../../../../baseline/extensions/forms/Value/SelectCountry/useCountry';
import type { CountryISO } from '../../../../../baseline/shared/constants/countries';
export type ValueSelectCountryProps = ValueProps<CountryISO>;
declare function SelectCountry(props: ValueSelectCountryProps): import("react").JSX.Element;
declare namespace SelectCountry {
    export { useCountry };
}
export default SelectCountry;
