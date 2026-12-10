import type { NumberFormatAllProps } from './NumberFormatBase';
export type NumberFormatBankAccountNumberProps = Omit<NumberFormatAllProps, 'currency' | 'currencyDisplay' | 'currencyPosition' | 'compact' | 'decimals' | 'rounding' | 'signDisplay'>;
declare const NumberFormatBankAccountNumber: {
    (props: NumberFormatBankAccountNumberProps): import("react").JSX.Element;
    displayName: string;
};
export default NumberFormatBankAccountNumber;
