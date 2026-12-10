/**
 * Decimal helpers (rounding, formatting fraction digits).
 */
import type { NumberFormatValue, InternalNumberFormatOptions } from './types';
/** Rounds a decimal tie to the nearest even digit. */
export declare function roundHalfEven(num: number, decimalPlaces?: number): number;
/** Sets fraction digit options and applies the requested decimal rounding. */
export declare const formatDecimals: (value: NumberFormatValue, decimals: number | string | null, rounding: string | boolean | null | undefined, opts?: InternalNumberFormatOptions) => NumberFormatValue;
/**
 * Find the amount of decimals.
 */
export declare const countDecimals: (value: NumberFormatValue, decimalSeparator?: string) => number;
