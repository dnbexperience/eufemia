/**
 * Norwegian BBAN: 11 digits, mod-11 checksum.
 * Format: XXXX XX XXXXX
 */
export declare function norwegianBbanValidator(value: string, errorMessages: {
    errorBankAccountNumber: string;
    errorBankAccountNumberLength: string;
}): Error | undefined;
