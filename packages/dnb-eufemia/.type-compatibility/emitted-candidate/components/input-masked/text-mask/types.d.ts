export type MaskParams = {
    decimalSymbol?: string;
    thousandsSeparatorSymbol?: string;
    allowDecimal?: boolean;
    decimalLimit?: number;
    integerLimit?: number;
    allowNegative?: boolean;
    prefix?: string;
    suffix?: string;
    disallowLeadingZeroes?: boolean;
    min?: number;
    max?: number;
    onRejectSafeInteger?: (num: number) => void;
};
