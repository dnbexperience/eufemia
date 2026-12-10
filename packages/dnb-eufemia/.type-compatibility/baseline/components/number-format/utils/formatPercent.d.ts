import type { NumberFormatOptionParams, NumberFormatReturnValue, NumberFormatValue } from './types';
export declare function formatPercent(value: NumberFormatValue | null | undefined, options: NumberFormatOptionParams & {
    returnAria: true;
}): NumberFormatReturnValue;
export declare function formatPercent(value: NumberFormatValue | null | undefined, options?: NumberFormatOptionParams): string;
