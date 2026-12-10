import type { NumberFormatAllProps } from './NumberFormatBase';
export type NumberFormatNationalIdentityNumberProps = Omit<NumberFormatAllProps, 'currency' | 'currencyDisplay' | 'currencyPosition' | 'compact' | 'decimals' | 'rounding' | 'signDisplay'>;
declare const NumberFormatNationalIdentityNumber: {
    (props: NumberFormatNationalIdentityNumberProps): import("react").JSX.Element;
    displayName: string;
};
export default NumberFormatNationalIdentityNumber;
