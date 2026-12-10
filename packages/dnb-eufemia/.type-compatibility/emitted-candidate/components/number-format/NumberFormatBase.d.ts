/**
 * Web NumberFormat Component
 */
import type { NumberFormatAllProps } from './types';
export type * from './types';
export type { NumberFormatOptions } from './utils';
export type { NumberFormatInternalFormatter, NumberFormatInternalProps, } from './internal-types';
export declare const COPY_TOOLTIP_TIMEOUT = 3000;
declare function NumberFormatComponent(ownProps: NumberFormatAllProps): import("react").JSX.Element;
declare const NumberFormat: import("react").MemoExoticComponent<typeof NumberFormatComponent>;
export default NumberFormat;
