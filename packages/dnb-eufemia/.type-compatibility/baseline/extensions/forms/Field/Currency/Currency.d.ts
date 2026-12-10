import type { CurrencyISO } from '../../constants/currencies';
import type { FieldNumberProps as NumberFieldProps } from '../Number';
import type { PathStrict } from '../../types';
export type FieldCurrencyProps = NumberFieldProps & {
    /**
     * Defines what format to show the currency value in, e.g. `NOK` or `USD`. You can also set a path as the value, e.g. `/myCurrencyPath`. Defaults to the `currency` of the [Provider](/web/styling-and-themes/configuration/provider/), which is `NOK` unless set.
     */
    currency?: PathStrict | CurrencyISO;
};
declare function Currency(props: FieldCurrencyProps): import("react").JSX.Element;
export default Currency;
