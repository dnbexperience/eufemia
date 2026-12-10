import { type AmountProps } from './Amount';
export type PercentProps = Omit<AmountProps, 'currency' | 'currencyDisplay' | 'currencyPosition'>;
declare function Percent(props: PercentProps): import("react").JSX.Element;
export default Percent;
