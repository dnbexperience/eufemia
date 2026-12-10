import type { NumberFormatAllProps } from './NumberFormatBase';
export type NumberFormatOrganizationNumberProps = Omit<NumberFormatAllProps, 'currency' | 'currencyDisplay' | 'currencyPosition' | 'compact' | 'decimals' | 'rounding' | 'signDisplay'>;
declare const NumberFormatOrganizationNumber: {
    (props: NumberFormatOrganizationNumberProps): import("react").JSX.Element;
    displayName: string;
};
export default NumberFormatOrganizationNumber;
