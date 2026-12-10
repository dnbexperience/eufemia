import type { ValueNumberProps as NumberValueProps } from '../Number';
import type { CurrencyISO } from '../../constants/currencies';
export type ValueCurrencyProps = NumberValueProps & {
    /**
     * Defines what format to show the currency value in, e.g. `NOK` or `USD`. Use `true` for the default currency. Defaults to the `currency` of the [Provider](/web/styling-and-themes/configuration/provider/), which is `NOK` unless set.
     */
    currency?: CurrencyISO | true;
};
declare function Currency(props: ValueCurrencyProps): import("react").JSX.Element;
export default Currency;
