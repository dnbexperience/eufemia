import type { ValueProps } from '../../../../../baseline/extensions/forms/types';
import useCurrency from '../../../../../baseline/extensions/forms/Value/SelectCurrency/useCurrency';
import type { CurrencyISO } from '../../../../../baseline/extensions/forms/constants/currencies';
export type ValueSelectCurrencyProps = ValueProps<CurrencyISO>;
declare function SelectCurrency(props: ValueSelectCurrencyProps): import("react").JSX.Element;
declare namespace SelectCurrency {
    export { useCurrency };
}
export default SelectCurrency;
