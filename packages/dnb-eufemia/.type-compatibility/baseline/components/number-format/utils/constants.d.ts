import type { NumberFormatValue } from './types';
export declare const NUMBER_CHARS = "\\-0-9,.";
export declare const NUMBER_MINUS = "-|\u2212|\u2010|\u2012|\u2013|\u2014|\u2015";
export declare const NUMBER_MINUS_SIGN = "\u2212";
export declare const ABSENT_VALUE_FORMAT = "\u2013";
export declare function isAbsent(value: NumberFormatValue | null | undefined): boolean;
