import { type AmountProps } from './Amount';
export type CurrencyProps = Omit<AmountProps, 'percent'> & {
    percent?: never;
};
declare function Currency(props: CurrencyProps): import("react").JSX.Element;
export default Currency;
