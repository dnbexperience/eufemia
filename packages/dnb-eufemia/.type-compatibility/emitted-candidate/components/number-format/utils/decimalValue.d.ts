/** Normalize a decimal without first passing its digits through a double. */
export declare function parseDecimal(input: string): {
    sign: string;
    integer: string;
    fraction: string;
};
type Decimal = ReturnType<typeof parseDecimal>;
export type DecimalRounding = 'omit' | 'half-even' | 'half-up';
/** Round the magnitude so positive and negative ties use the same rule. */
export declare function roundDecimal({ sign, integer, fraction }: Decimal, places: number, mode: DecimalRounding): string;
/** Divide by 100 for Intl percent formatting without losing string digits. */
export declare function percentToFraction(value: string | number): string | number;
export {};
