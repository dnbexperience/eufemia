import type { ValueProps } from '../../types';
import useCurrency from './useCurrency';
import type { CurrencyISO } from '../../constants/currencies';
export type ValueSelectCurrencyProps = ValueProps<CurrencyISO>;
declare function SelectCurrency(props: ValueSelectCurrencyProps): import("react").JSX.Element;
declare namespace SelectCurrency {
    export { useCurrency };
}
export default SelectCurrency;
