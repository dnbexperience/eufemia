export type ValidatorRunOnSubmit = 'always' | 'never' | 'when-changed';
export type ValidatorOptions = {
    runOnSubmit?: ValidatorRunOnSubmit;
};
type ValidatorFunction = (...args: Array<any>) => unknown;
export declare function withValidatorOptions<ValidatorFn extends ValidatorFunction>(validator: ValidatorFn, options: ValidatorOptions): ValidatorFn;
export declare function hasAsyncValidatorBehavior(validator: unknown): boolean;
export declare function setAsyncValidatorBehavior<ValidatorFn extends ValidatorFunction>(validator: ValidatorFn): ValidatorFn;
export declare function getValidatorOptions(validator: unknown): ValidatorOptions | undefined;
export {};
