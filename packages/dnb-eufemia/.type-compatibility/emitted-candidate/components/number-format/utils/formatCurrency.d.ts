import type { NumberFormatOptionParams, NumberFormatReturnValue, NumberFormatValue } from './types';
export declare function formatCurrency(value: NumberFormatValue | null | undefined, options: NumberFormatOptionParams & {
    returnAria: true;
}): NumberFormatReturnValue;
export declare function formatCurrency(value: NumberFormatValue | null | undefined, options?: NumberFormatOptionParams): string;
